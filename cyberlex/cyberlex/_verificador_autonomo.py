"""Verificador autónomo de paquetes probatorios .clex (CYBERLEX-BUNDLE-v1).

Este archivo cumple dos papeles con el MISMO código:
  1. Módulo del núcleo: `cyberlex verificar-paquete` lo importa.
  2. Script autónomo: `bundle.py` lo concatena después de `ed25519.py` y lo
     guarda dentro de cada paquete como `verify_standalone.py`. Cualquiera puede
     ejecutarlo sin instalar nada:  python3 verify_standalone.py paquete.clex

Sólo biblioteca estándar. Sin red. Códigos de salida: 0 íntegro · 1 no íntegro ·
2 no se pudo leer · 3 la clave del titular no es la esperada (--clave-esperada).

Límite declarado: un paquete íntegro prueba que nadie alteró un byte después de
empaquetarlo y que las firmas corresponden a las claves del registro incluido.
NO prueba quién es el titular: compare la huella de su clave pública por un
canal independiente o use --clave-esperada. La firma de la TSA (RFC 3161) no se
verifica aquí; use `openssl ts -verify` con el certificado de la TSA.
"""
import hashlib
import io
import json
import re
import sys
import zipfile

try:
    from .ed25519 import verify as _ed25519_verify
except ImportError:  # ejecución autónoma: el código Ed25519 (RFC 8032) va concatenado arriba
    _ed25519_verify = verify  # noqa: F821

VERSION = "CYBERLEX-BUNDLE-v1"
DOMINIOS = {
    "SESSION": b"CYBERLEX:SESSION:v1\x00",
    "SCOPE": b"CYBERLEX:SCOPE:v1\x00",
    "ACTA": b"CYBERLEX:ACTA:v1\x00",
    "PROTOCOLO": b"CYBERLEX:PROTOCOLO:v1\x00",
}
CLAVE_DEMO_PUBLICA_HEX = "bda254812eeb27ebbea7167cefd7dd874281a65bfaf0976b4c17a40bc9b06b14"
ROLES = ("notario_titular", "docente", "auditor")
MANIFIESTO = "manifest.json"
TSR = "timestamp.tsr"
OBLIGATORIOS = ("acta.firmada.json", "alcance.firmado.json", MANIFIESTO, "registro.publico.json",
                "sesion.firmada.json", "verify_standalone.py")
MAX_MIEMBRO = 16 * 1024 * 1024
OID_SHA256 = bytes.fromhex("608648016503040201")  # 2.16.840.1.101.3.4.2.1
_HEX64 = re.compile(r"^[0-9a-f]{64}$")
_HEX128 = re.compile(r"^[0-9a-f]{128}$")


class Falla(Exception):
    """Una comprobación de integridad no se cumple."""


def canonical(obj) -> bytes:
    return json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def serializar(obj) -> bytes:
    """Serialización determinista de los JSON del paquete (legible, claves ordenadas)."""
    return (json.dumps(obj, sort_keys=True, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def sha256_hex(datos: bytes) -> str:
    return hashlib.sha256(datos).hexdigest()


# ---- DER mínimo (lectura) ------------------------------------------------------

def der_leer(b: bytes, i: int = 0):
    """Lee un TLV DER en la posición i. Devuelve (tag, contenido, siguiente)."""
    if i + 2 > len(b):
        raise ValueError("DER truncado")
    tag = b[i]
    if tag & 0x1F == 0x1F:
        raise ValueError("etiquetas DER de varios bytes no admitidas")
    n = b[i + 1]
    j = i + 2
    if n & 0x80:
        k = n & 0x7F
        if k == 0 or k > 4 or j + k > len(b):
            raise ValueError("longitud DER no admitida")
        n = int.from_bytes(b[j:j + k], "big")
        j += k
    if j + n > len(b):
        raise ValueError("DER truncado")
    return tag, b[j:j + n], j + n


def der_elementos(b: bytes) -> list:
    """Todos los TLV consecutivos de b; error si sobra algo."""
    salida, i = [], 0
    while i < len(b):
        tag, contenido, i = der_leer(b, i)
        salida.append((tag, contenido))
    return salida


def der_recorrer(b: bytes, profundidad: int = 0):
    """Recorre recursivamente (tag, contenido), entrando en construidos y en OCTET STRING que contengan DER."""
    if profundidad > 32:
        return
    try:
        elementos = der_elementos(b)
    except ValueError:
        return
    for tag, contenido in elementos:
        yield tag, contenido
        if tag & 0x20 or tag == 0x04:
            yield from der_recorrer(contenido, profundidad + 1)


def imprints_sha256(der: bytes) -> set:
    """Huellas SHA-256 de toda estructura MessageImprint ::= SEQUENCE { AlgorithmIdentifier, OCTET STRING }."""
    huellas = set()
    for tag, contenido in der_recorrer(der):
        if tag != 0x30:
            continue
        try:
            elems = der_elementos(contenido)
        except ValueError:
            continue
        if len(elems) == 2 and elems[0][0] == 0x30 and elems[1][0] == 0x04 and len(elems[1][1]) == 32:
            try:
                alg = der_elementos(elems[0][1])
            except ValueError:
                continue
            if alg and alg[0] == (0x06, OID_SHA256):
                huellas.add(elems[1][1])
    return huellas


def estado_tsr(tsr: bytes) -> int:
    """PKIStatus de un TimeStampResp (0 concedido, 1 concedido con modificaciones)."""
    tag, cuerpo, fin = der_leer(tsr)
    if tag != 0x30 or fin != len(tsr):
        raise ValueError("TimeStampResp no es una SEQUENCE DER única")
    estado = der_elementos(cuerpo)[0]
    if estado[0] != 0x30:
        raise ValueError("falta PKIStatusInfo")
    primero = der_elementos(estado[1])[0]
    if primero[0] != 0x02:
        raise ValueError("PKIStatus no es INTEGER")
    return int.from_bytes(primero[1], "big", signed=True)


# ---- Comprobaciones ------------------------------------------------------------

def _json(contenidos, nombre):
    try:
        return json.loads(contenidos[nombre].decode("utf-8"))
    except (UnicodeDecodeError, ValueError):
        raise Falla(f"{nombre} no es JSON UTF-8 válido") from None


def _verificar_firma(clave: bytes, dominio: str, payload: bytes, firma_hex) -> bool:
    if not isinstance(firma_hex, str) or not _HEX128.match(firma_hex):
        return False
    return _ed25519_verify(clave, DOMINIOS[dominio] + payload, bytes.fromhex(firma_hex))


def _artefacto(art, dominio, registro, nombre):
    if not isinstance(art, dict) or set(art) - {"dominio", "cuerpo", "firmante", "firma", "modo_custodia"}:
        raise Falla(f"{nombre}: estructura de artefacto no admitida")
    if art.get("dominio") != dominio:
        raise Falla(f"{nombre}: dominio {art.get('dominio')!r}, se esperaba {dominio}")
    f = registro.get(art.get("firmante"))
    if f is None or f[0] != "notario_titular":
        raise Falla(f"{nombre}: el firmante no es un Notario Titular del registro incluido")
    if not isinstance(art.get("cuerpo"), dict) or not _verificar_firma(f[1], dominio, canonical(art["cuerpo"]), art.get("firma")):
        raise Falla(f"{nombre}: la firma Ed25519 no verifica en el dominio {dominio}")
    return art["cuerpo"]


def verificar_bytes(datos: bytes, clave_esperada_hex: str | None = None) -> list:
    """Devuelve la lista de comprobaciones superadas. Lanza Falla en la primera que no se cumple."""
    ok = []
    try:
        zf = zipfile.ZipFile(io.BytesIO(datos))
        infos = zf.infolist()
    except (zipfile.BadZipFile, ValueError, OSError) as e:
        raise Falla(f"no es un ZIP válido: {e}") from None
    nombres = [i.filename for i in infos]
    if len(set(nombres)) != len(nombres):
        raise Falla("el paquete contiene entradas duplicadas")
    permitidos = set(OBLIGATORIOS) | {TSR}
    if set(nombres) - permitidos:
        raise Falla(f"entradas no admitidas: {sorted(set(nombres) - permitidos)}")
    if set(OBLIGATORIOS) - set(nombres):
        raise Falla(f"faltan entradas: {sorted(set(OBLIGATORIOS) - set(nombres))}")
    contenidos = {}
    for info in infos:
        if info.file_size > MAX_MIEMBRO:
            raise Falla(f"{info.filename}: tamaño excesivo")
        try:
            contenidos[info.filename] = zf.read(info)
        except (zipfile.BadZipFile, OSError, ValueError) as e:
            raise Falla(f"{info.filename}: no se pudo extraer ({e})") from None
    ok.append("estructura ZIP y CRC de cada entrada")

    raw = contenidos[MANIFIESTO]
    m = _json(contenidos, MANIFIESTO)
    if not isinstance(m, dict) or serializar(m) != raw:
        raise Falla("manifest.json no está en forma canónica (fue editado)")
    claves = {"version", "archivos", "acta_sha256", "firmante_id"}
    if set(m) not in (claves, claves | {"tsa_tsr_sha256"}):
        raise Falla("manifest.json con campos no admitidos")
    if m["version"] != VERSION:
        raise Falla(f"versión de paquete no admitida: {m['version']!r}")
    esperados = sorted(n for n in nombres if n != MANIFIESTO)
    lista = m["archivos"]
    if not isinstance(lista, list) or [a.get("nombre") for a in lista if isinstance(a, dict)] != esperados:
        raise Falla("la lista de archivos del manifiesto no coincide con el contenido del paquete")
    for a in lista:
        if set(a) != {"nombre", "sha256", "bytes"}:
            raise Falla("entrada de manifiesto mal formada")
        datos_a = contenidos[a["nombre"]]
        if a["bytes"] != len(datos_a) or a["sha256"] != sha256_hex(datos_a):
            raise Falla(f"{a['nombre']}: el SHA-256 o el tamaño no coinciden con el manifiesto")
    ok.append(f"SHA-256 y tamaño de {len(lista)} archivos contra el manifiesto")

    reg = _json(contenidos, "registro.publico.json")
    registro = {}
    if not isinstance(reg, dict) or set(reg) != {"firmantes"} or not isinstance(reg["firmantes"], list):
        raise Falla("registro.publico.json mal formado")
    for f in reg["firmantes"]:
        if not isinstance(f, dict) or set(f) != {"id", "rol", "nombre", "clave_publica"}:
            raise Falla("firmante mal formado en el registro")
        if f["rol"] not in ROLES or not isinstance(f["clave_publica"], str) or not _HEX64.match(f["clave_publica"]):
            raise Falla(f"firmante {f.get('id')!r} con rol o clave no admitidos")
        if f["clave_publica"] == CLAVE_DEMO_PUBLICA_HEX:
            raise Falla("el registro contiene la clave de DEMOSTRACIÓN")
        if f["id"] in registro:
            raise Falla("firmante repetido en el registro")
        registro[f["id"]] = (f["rol"], bytes.fromhex(f["clave_publica"]))
    ok.append(f"registro público: {len(registro)} firmante(s), sin clave de demostración")

    af = _json(contenidos, "acta.firmada.json")
    if not isinstance(af, dict) or set(af) != {"acta", "firma"} or not isinstance(af["acta"], dict):
        raise Falla("acta.firmada.json mal formada")
    acta, firma = af["acta"], af["firma"]
    h = sha256_hex(canonical(acta))
    if not isinstance(firma, dict) or firma.get("dominio") != "ACTA" or firma.get("acta_sha256") != h:
        raise Falla("la firma no corresponde al acta incluida (acta_sha256 distinto)")
    if m["acta_sha256"] != h or m["firmante_id"] != firma.get("firmante"):
        raise Falla("el manifiesto no corresponde al acta o al firmante")
    f = registro.get(firma.get("firmante"))
    if f is None or f[0] != "notario_titular":
        raise Falla("el firmante del acta no es un Notario Titular del registro incluido")
    if not _verificar_firma(f[1], "ACTA", h.encode("ascii"), firma.get("firma")):
        raise Falla("la firma Ed25519 del acta no verifica")
    ok.append(f"firma Ed25519 del acta (dominio ACTA) por {firma['firmante']}")

    sesion = _artefacto(_json(contenidos, "sesion.firmada.json"), "SESSION", registro, "sesion.firmada.json")
    alcance = _artefacto(_json(contenidos, "alcance.firmado.json"), "SCOPE", registro, "alcance.firmado.json")
    ok.append("firmas Ed25519 de la sesión (SESSION) y del alcance (SCOPE)")

    exp = acta.get("expediente")
    if sesion.get("mode") != "notarial" or sesion.get("case_ref") != exp or alcance.get("expediente") != exp:
        raise Falla("sesión, alcance y acta no corresponden al mismo expediente en modo notarial")
    if acta.get("sesion") != sesion.get("session_id") or (acta.get("alcance") or {}).get("id") != alcance.get("id"):
        raise Falla("el acta no cita la sesión o el alcance incluidos")
    ok.append(f"vinculación acta–sesión–alcance del expediente {exp}")

    if ("tsa_tsr_sha256" in m) != (TSR in contenidos):
        raise Falla("el manifiesto y el paquete no coinciden en el sello de tiempo")
    if TSR in contenidos:
        tsr = contenidos[TSR]
        if m["tsa_tsr_sha256"] != sha256_hex(tsr):
            raise Falla("timestamp.tsr no coincide con el manifiesto")
        try:
            estado = estado_tsr(tsr)
        except (ValueError, IndexError):
            raise Falla("timestamp.tsr no es un TimeStampResp DER") from None
        if estado not in (0, 1):
            raise Falla(f"la TSA no concedió el sello (PKIStatus {estado})")
        if hashlib.sha256(contenidos["acta.firmada.json"]).digest() not in imprints_sha256(tsr):
            raise Falla("el sello RFC 3161 no corresponde a acta.firmada.json")
        ok.append("sello RFC 3161 sobre acta.firmada.json (firma de la TSA: verificar con openssl ts -verify)")

    huella = registro[firma["firmante"]][1].hex()
    if clave_esperada_hex is not None:
        if clave_esperada_hex.strip().lower() != huella:
            raise ClaveNoEsperada(f"la clave del titular es {huella}, no la esperada")
        ok.append("clave pública del titular igual a la esperada")
    return ok


class ClaveNoEsperada(Falla):
    """La clave del firmante no es la que el verificador esperaba."""


def main(argv=None) -> int:
    args = list(sys.argv[1:] if argv is None else argv)
    esperada = None
    if "--clave-esperada" in args:
        i = args.index("--clave-esperada")
        if i + 1 >= len(args):
            print("uso: verify_standalone.py PAQUETE.clex [--clave-esperada HEX]", file=sys.stderr)
            return 2
        esperada = args[i + 1]
        del args[i:i + 2]
    if len(args) != 1:
        print("uso: verify_standalone.py PAQUETE.clex [--clave-esperada HEX]", file=sys.stderr)
        return 2
    try:
        with open(args[0], "rb") as fh:
            datos = fh.read()
    except OSError as e:
        print(f"no se pudo leer {args[0]}: {e}", file=sys.stderr)
        return 2
    print(f"Paquete: {args[0]}\nSHA-256: {sha256_hex(datos)}")
    try:
        for linea in verificar_bytes(datos, esperada):
            print(f"[OK]    {linea}")
    except ClaveNoEsperada as e:
        print(f"[FALLA] {e}\nRESULTADO: CLAVE NO ESPERADA")
        return 3
    except Falla as e:
        print(f"[FALLA] {e}\nRESULTADO: NO ÍNTEGRO")
        return 1
    if esperada is None:
        print("[AVISO] La integridad no prueba quién es el titular: compare la clave pública del registro "
              "con la del notario por un canal independiente, o use --clave-esperada.")
    print("RESULTADO: ÍNTEGRO")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

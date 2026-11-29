"""Firma en dos tiempos: SolicitudFirma → (firmante externo) → SobreFirmado.

Frontera física de custodia. El núcleo PREPARA solicitudes y APLICA sobres; en
ninguno de los dos tiempos toca una clave privada. La firma ocurre en otro
equipo (aislado o con token PKCS#11) mediante el paquete hermano
`cyberlex_signer`. Entre ambos viajan sólo dos archivos JSON.

Esquema determinista (JSON con claves ordenadas, campos EXACTOS, formatos
estrictos). Todo sobre es contenido no confiable hasta pasar `_verificar_sobre`:
request_id, dominio, firmante y payload_sha256 recalculado desde el artefacto
original deben coincidir; la clave pública debe ser la registrada, nunca la de
demostración; y la firma Ed25519 debe verificar en el dominio de la solicitud.
"""
import json
import re
import secrets
from datetime import datetime, timezone

from .acta import sha256_acta, verificar_firma
from .canon import DOMINIOS, canonical, payload_hash, sha256_hex
from .errors import FirmaRechazada, SolicitudInvalida
from .signing import DOMINIOS_ARTEFACTO, es_clave_demo, verificar, verificar_dominio

VERSION_SOLICITUD = "cyberlex.solicitud.v1"
VERSION_SOBRE = "cyberlex.sobre.v1"
CAMPOS_SOLICITUD = ("version", "request_id", "dominio", "firmante_id", "payload_sha256", "cuerpo_o_hash",
                    "emitido_en")
CAMPOS_SOBRE = ("version", "request_id", "dominio", "firmante_id", "clave_publica_hex", "payload_sha256",
                "firma_hex", "modo_custodia")
MODOS_CUSTODIA = ("air_gapped_file", "pkcs11_hardware")
ROLES_FIRMA = ("notario_titular",)

_HEX = {n: re.compile(rf"^[0-9a-f]{{{n}}}$") for n in (32, 64, 128)}
_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$")


def _hex(valor, n: int) -> bool:
    return isinstance(valor, str) and bool(_HEX[n].match(valor))


def a_json(d: dict) -> str:
    """Serialización determinista para archivos de solicitud y sobre."""
    return json.dumps(d, sort_keys=True, ensure_ascii=False, indent=2) + "\n"


def payload_de(dominio: str, cuerpo_o_hash) -> bytes:
    """Payload exacto del dominio: canonical(cuerpo) o el sha256 hexadecimal en ASCII."""
    if dominio in DOMINIOS_ARTEFACTO:
        if not isinstance(cuerpo_o_hash, dict):
            raise SolicitudInvalida(f"el dominio {dominio} exige un cuerpo JSON")
        return canonical(cuerpo_o_hash)
    if dominio in ("ACTA", "PROTOCOLO"):
        try:
            return payload_hash(cuerpo_o_hash)
        except ValueError:
            raise SolicitudInvalida(f"el dominio {dominio} exige un sha256 hexadecimal") from None
    raise SolicitudInvalida(f"dominio desconocido: {dominio!r}")


def _exactos(d, campos, nombre):
    if not isinstance(d, dict) or set(d) != set(campos):
        raise SolicitudInvalida(f"{nombre}: se esperan exactamente los campos {sorted(campos)}")


def validar_solicitud(d: dict) -> dict:
    _exactos(d, CAMPOS_SOLICITUD, "SolicitudFirma")
    if d["version"] != VERSION_SOLICITUD:
        raise SolicitudInvalida(f"versión de solicitud no admitida: {d['version']!r}")
    if not _hex(d["request_id"], 32):
        raise SolicitudInvalida("request_id debe ser 32 caracteres hexadecimales")
    if d["dominio"] not in DOMINIOS:
        raise SolicitudInvalida(f"dominio desconocido: {d['dominio']!r}")
    if not isinstance(d["firmante_id"], str) or not _ID.match(d["firmante_id"]):
        raise SolicitudInvalida("firmante_id con formato no admitido")
    if not _hex(d["payload_sha256"], 64):
        raise SolicitudInvalida("payload_sha256 debe ser un sha256 hexadecimal")
    try:
        datetime.fromisoformat(d["emitido_en"])
    except (TypeError, ValueError):
        raise SolicitudInvalida("emitido_en debe ser una fecha ISO 8601") from None
    if sha256_hex(payload_de(d["dominio"], d["cuerpo_o_hash"])) != d["payload_sha256"]:
        raise SolicitudInvalida("payload_sha256 no corresponde a cuerpo_o_hash")
    return d


def validar_sobre(d: dict) -> dict:
    _exactos(d, CAMPOS_SOBRE, "SobreFirmado")
    if d["version"] != VERSION_SOBRE:
        raise SolicitudInvalida(f"versión de sobre no admitida: {d['version']!r}")
    if not _hex(d["request_id"], 32):
        raise SolicitudInvalida("request_id debe ser 32 caracteres hexadecimales")
    if d["dominio"] not in DOMINIOS:
        raise SolicitudInvalida(f"dominio desconocido: {d['dominio']!r}")
    if not isinstance(d["firmante_id"], str) or not _ID.match(d["firmante_id"]):
        raise SolicitudInvalida("firmante_id con formato no admitido")
    if not _hex(d["clave_publica_hex"], 64) or not _hex(d["payload_sha256"], 64) or not _hex(d["firma_hex"], 128):
        raise SolicitudInvalida("clave_publica_hex, payload_sha256 o firma_hex con formato no admitido")
    if d["modo_custodia"] not in MODOS_CUSTODIA:
        raise SolicitudInvalida(f"modo_custodia debe ser uno de {MODOS_CUSTODIA}")
    return d


def nueva_solicitud(dominio: str, firmante_id: str, cuerpo_o_hash, *, request_id: str | None = None,
                    emitido_en: str | None = None) -> dict:
    s = {
        "version": VERSION_SOLICITUD,
        "request_id": request_id or secrets.token_hex(16),
        "dominio": dominio,
        "firmante_id": firmante_id,
        "payload_sha256": sha256_hex(payload_de(dominio, cuerpo_o_hash)),
        "cuerpo_o_hash": cuerpo_o_hash,
        "emitido_en": emitido_en or datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }
    return validar_solicitud(s)


# ---- Tiempo 1 · preparar (verify-only: no hay clave privada) -----------------

def preparar_firma(cuerpo: dict, dominio: str, firmante_id: str, **kw) -> dict:
    if dominio not in DOMINIOS_ARTEFACTO:
        raise SolicitudInvalida(f"preparar-firma sólo admite {DOMINIOS_ARTEFACTO}")
    return nueva_solicitud(dominio, firmante_id, cuerpo, **kw)


def preparar_firma_acta(acta: dict, firmante_id: str, **kw) -> dict:
    return nueva_solicitud("ACTA", firmante_id, sha256_acta(acta), **kw)


def preparar_sellar(protocolo, datos: bytes, acto: str, archivo: str, firmante_id: str, *,
                    request_id: str | None = None, emitido_en: str | None = None) -> dict:
    """El sello de tiempo del asiento es `emitido_en`: así `aplicar` reconstruye el mismo hash."""
    emitido_en = emitido_en or datetime.now(timezone.utc).isoformat(timespec="seconds")
    try:
        asiento = protocolo.preparar_asiento(datos, acto, archivo, firmante_id, emitido_en)
    except ValueError as e:
        raise SolicitudInvalida(str(e)) from None
    return nueva_solicitud("PROTOCOLO", firmante_id, asiento["hash"], request_id=request_id, emitido_en=emitido_en)


# ---- Tiempo 2 · aplicar (verify-only) -----------------------------------------

def _verificar_sobre(solicitud: dict, sobre: dict, registro, dominios: tuple, payload_original: bytes) -> dict:
    s = validar_solicitud(solicitud)
    o = validar_sobre(sobre)
    if s["dominio"] not in dominios:
        raise FirmaRechazada(f"la solicitud es del dominio {s['dominio']}; esta orden sólo aplica {dominios}")
    if o["request_id"] != s["request_id"]:
        raise FirmaRechazada("el sobre corresponde a otra solicitud (request_id distinto)")
    if o["dominio"] != s["dominio"]:
        raise FirmaRechazada(f"el sobre es del dominio {o['dominio']}, la solicitud de {s['dominio']}")
    if o["firmante_id"] != s["firmante_id"]:
        raise FirmaRechazada("el sobre fue firmado por otro firmante_id")
    recalculado = sha256_hex(payload_original)
    if recalculado != s["payload_sha256"]:
        raise FirmaRechazada("el artefacto cambió entre preparar y aplicar (payload_sha256 recalculado distinto)")
    if o["payload_sha256"] != recalculado:
        raise FirmaRechazada("el sobre firmó otro contenido (payload_sha256 distinto)")
    clave = bytes.fromhex(o["clave_publica_hex"])
    if es_clave_demo(clave):
        raise FirmaRechazada("el sobre usa la clave de DEMOSTRACIÓN: rechazo absoluto")
    f = registro.obtener(s["firmante_id"])
    if f is None or f.rol not in ROLES_FIRMA:
        raise FirmaRechazada(f"{s['firmante_id']} no es un Notario Titular del registro")
    if f.clave_publica != clave:
        raise FirmaRechazada("la clave pública del sobre no es la registrada para el firmante")
    if not verificar_dominio(clave, s["dominio"], payload_original, bytes.fromhex(o["firma_hex"])):
        raise FirmaRechazada(f"la firma Ed25519 no verifica en el dominio {s['dominio']}")
    return o


def aplicar_firma(solicitud: dict, sobre: dict, registro) -> dict:
    """Devuelve el artefacto firmado (sesión o alcance) en el formato de signing.firmar."""
    s = validar_solicitud(solicitud)
    if s["dominio"] not in DOMINIOS_ARTEFACTO:
        raise FirmaRechazada(f"aplicar-firma sólo admite {DOMINIOS_ARTEFACTO}")
    o = _verificar_sobre(s, sobre, registro, DOMINIOS_ARTEFACTO, canonical(s["cuerpo_o_hash"]))
    art = {"dominio": s["dominio"], "cuerpo": s["cuerpo_o_hash"], "firmante": s["firmante_id"],
           "firma": o["firma_hex"], "modo_custodia": o["modo_custodia"]}
    if verificar(art, registro, ROLES_FIRMA, dominio=s["dominio"]) is None:
        raise FirmaRechazada("el artefacto resultante no verifica")
    return art


def aplicar_firma_acta(acta: dict, solicitud: dict, sobre: dict, registro) -> dict:
    """Devuelve la firma del acta en el formato de acta.firmar_acta, apta para `exportar`."""
    h = sha256_acta(acta)  # recalculado desde el acta original, no desde la solicitud
    o = _verificar_sobre(solicitud, sobre, registro, ("ACTA",), payload_hash(h))
    firma = {"dominio": "ACTA", "acta_sha256": h, "firmante": solicitud["firmante_id"], "firma": o["firma_hex"],
             "modo_custodia": o["modo_custodia"]}
    if verificar_firma(acta, firma, registro) is None:
        raise FirmaRechazada("la firma del acta resultante no verifica")
    return firma


def aplicar_sellar(protocolo, datos: bytes, acto: str, archivo: str, solicitud: dict, sobre: dict, registro) -> dict:
    """Reconstruye el asiento desde el documento y el protocolo actuales y lo incorpora."""
    s = validar_solicitud(solicitud)
    if s["dominio"] != "PROTOCOLO":
        raise FirmaRechazada("aplicar-sellar sólo admite el dominio PROTOCOLO")
    if protocolo.asientos and not protocolo.verificar_cadena(registro):
        raise FirmaRechazada("el registro de protocolo no verifica")
    try:
        asiento = protocolo.preparar_asiento(datos, acto, archivo, s["firmante_id"], s["emitido_en"])
    except ValueError as e:
        raise FirmaRechazada(str(e)) from None
    if asiento["hash"] != s["cuerpo_o_hash"]:
        raise FirmaRechazada("el documento, el acto, el nombre de archivo o el protocolo cambiaron entre preparar y aplicar")
    o = _verificar_sobre(s, sobre, registro, ("PROTOCOLO",), payload_hash(asiento["hash"]))
    return protocolo.incorporar(asiento, o["firma_hex"], registro, modo_custodia=o["modo_custodia"])

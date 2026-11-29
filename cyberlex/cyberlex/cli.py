"""Línea de órdenes de CYBERLEX.

Las órdenes `generar-clave`, `firmar`, `firmar-acta` y `sellar` son de la
ESTACIÓN DEL TITULAR y usan su clave secreta (vía custody.SignerProvider). La
orden `ejecutar` (el agente) sólo usa el registro de claves públicas.

Firma en dos tiempos (frontera física de custodia): `preparar-firma`,
`preparar-firma-acta` y `preparar-sellar` emiten una SolicitudFirma; el equipo
aislado la firma con `cyberlex-sign`; `aplicar-firma`, `aplicar-firma-acta` y
`aplicar-sellar` verifican el SobreFirmado. Ninguna de estas seis órdenes lee
una clave privada.

La clave de DEMOSTRACIÓN se rechaza siempre en la CLI, salvo en `demo`: ni se
puede firmar con ella ni cargar un registro que la contenga.
"""
import argparse
import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

from . import acta as acta_mod
from . import ed25519
from .agent import Agente, Objetivo
from .audit import Bitacora
from .errors import CyberlexError, DemoKeyRejected, ExportRejected
from .expediente import desde_archivo
from .modes import Material, RegistroSesiones
from .protocolo import Protocolo
from .rules import REGLAS
from . import solicitudes as sol
from . import _verificador_autonomo as va
from . import bundle
from . import plantillas_alcance
from . import ingesta
from .errors import IngestaRechazada
from .signing import ROLES, ClaveLocalEd25519, Firmante, RegistroFirmantes, es_clave_demo, firmar

DOMINIOS_CLI = {"sesion": "SESSION", "alcance": "SCOPE"}


def _leer(ruta):
    return json.loads(Path(ruta).read_text(encoding="utf-8"))


def _escribir(ruta, contenido, nuevo=True):
    ruta = Path(ruta)
    if nuevo and ruta.exists():
        raise SystemExit(f"{ruta} ya existe; no se sobrescribe")
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(contenido if isinstance(contenido, str) else
                    json.dumps(contenido, ensure_ascii=False, indent=2, sort_keys=True) + "\n", encoding="utf-8")


def _clave(ruta) -> ClaveLocalEd25519:
    """Carga la clave secreta del titular como SignerProvider. Rechaza la clave demo."""
    proveedor = ClaveLocalEd25519(bytes.fromhex(Path(ruta).read_text(encoding="utf-8").strip()))
    if es_clave_demo(proveedor.public_key_bytes()):
        raise DemoKeyRejected("la clave de DEMOSTRACIÓN no puede firmar fuera del laboratorio")
    return proveedor


def _registro(ruta) -> RegistroFirmantes:
    """Registro de producción: nunca admite la clave pública de demostración."""
    return RegistroFirmantes.desde_archivo(ruta, permitir_demo=False)


def cmd_demo(a):
    from .demo import ejecutar_demo
    from .report import generar
    d = ejecutar_demo()
    out = Path(a.salida)
    out.mkdir(parents=True, exist_ok=True)
    (out / "traza.html").write_text(generar(d), encoding="utf-8")
    (out / "bitacora.jsonl").write_text("".join(json.dumps(x, ensure_ascii=False, sort_keys=True) + "\n"
                                                for x in d["principal"].bitacora), encoding="utf-8")
    p = d["principal"]
    print(f"terminación: {p.terminacion.value} · llamadas {p.llamadas}/{p.presupuesto} · hallazgos {p.hallazgos}")
    for n, c in d["cruces"]:
        print(f"  {n:58s} → {c.terminacion.value}")
    print(f"traza: {out / 'traza.html'}")
    return 0


def cmd_generar_clave(a):
    sec = Path(a.secreta)
    if sec.exists():
        raise SystemExit(f"{sec} ya existe; no se sobrescribe una clave")
    s = ed25519.generate_secret()
    sec.parent.mkdir(parents=True, exist_ok=True)
    fd = os.open(sec, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "w") as f:
        f.write(s.hex() + "\n")
    reg = _registro(a.registro) if Path(a.registro).exists() else RegistroFirmantes([])
    d = reg.a_dict()
    d["firmantes"] = [x for x in d["firmantes"] if x["id"] != a.id]
    d["firmantes"].append({"id": a.id, "rol": a.rol, "nombre": a.nombre, "clave_publica": ed25519.public_key(s).hex()})
    _escribir(a.registro, d, nuevo=False)
    print(f"clave secreta: {sec} (permisos 600, guárdela fuera del equipo del agente)")
    print(f"clave pública registrada en {a.registro}")
    return 0


def cmd_firmar(a):
    _escribir(a.salida, firmar(_leer(a.cuerpo), _clave(a.clave), a.firmante, dominio=DOMINIOS_CLI[a.dominio]))
    print(f"artefacto firmado: {a.salida}")
    return 0


def cmd_ejecutar(a):
    reg = _registro(a.registro)
    sesion = RegistroSesiones.desde_archivo(a.sesiones).abrir(a.sesion, reg, datetime.now(timezone.utc))
    out = Path(a.salida)
    out.mkdir(parents=True, exist_ok=True)
    agente = Agente(reg, sesion, presupuesto=a.presupuesto, ruta_bitacora=out / "bitacora.jsonl")
    try:
        objetivo = Objetivo(a.objetivo)
    except ValueError:
        raise SystemExit(f"objetivo desconocido; opciones: {', '.join(o.value for o in Objetivo)}")
    c = agente.ejecutar(objetivo, desde_archivo(a.expediente), _leer(a.alcance))
    print(f"terminación: {c.terminacion.value} {('· ' + c.motivo) if c.motivo else ''}")
    print(f"llamadas {c.llamadas}/{c.presupuesto} · hallazgos {c.hallazgos} · integridad {c.integridad}")
    if c.acta:
        _escribir(out / "acta_preliminar.json", c.acta)
        print(f"acta preliminar (pendiente de firma): {out / 'acta_preliminar.json'}")
        print(f"sha256 del acta: {acta_mod.sha256_acta(c.acta)}")
    return 0 if c.terminacion.value.startswith("completado") else 2


def cmd_firmar_acta(a):
    _escribir(a.salida, acta_mod.firmar_acta(_leer(a.acta), _clave(a.clave), a.firmante))
    print(f"firma del acta: {a.salida}")
    return 0


def cmd_exportar(a):
    firma = _leer(a.firma) if a.firma and Path(a.firma).exists() else None
    try:
        texto = acta_mod.exportar(_leer(a.acta), firma, _registro(a.registro), a.tipo)
    except ExportRejected as e:
        print(f"rechazado: {e}", file=sys.stderr)
        return 3
    _escribir(a.salida, texto)
    print(f"{a.tipo}: {a.salida}")
    return 0


def cmd_verificar(a):
    asientos = Bitacora.cargar(a.ruta)
    print(f"bitácora íntegra: {len(asientos)} asientos · cabeza {asientos[-1]['hash'] if asientos else '—'}")
    return 0


def cmd_sellar(a):
    datos = Path(a.documento).read_bytes()
    x = Protocolo(a.protocolo).sellar(datos, a.acto, a.documento, _clave(a.clave), a.firmante)
    print(f"acto {x['acto']} sellado · seq {x['seq']} · sha256 {x['sha256']}")
    return 0


def cmd_verificar_documento(a):
    r = Protocolo(a.protocolo).verificar(Path(a.documento).read_bytes(), _registro(a.registro),
                                         a.acto)
    print(json.dumps(r, ensure_ascii=False, indent=2))
    return 0 if r["estado"] == "integro" else 4


# ---- Firma en dos tiempos: órdenes verify-only ---------------------------------

def _escribir_json_det(ruta, d):
    _escribir(ruta, sol.a_json(d))


def _resumen_solicitud(s, ruta):
    print(f"solicitud {s['request_id']} · dominio {s['dominio']} · firmante {s['firmante_id']}")
    print(f"payload_sha256 {s['payload_sha256']}")
    print(f"llévela al equipo de firma: {ruta}")


def cmd_preparar_firma(a):
    s = sol.preparar_firma(_leer(a.cuerpo), DOMINIOS_CLI[a.dominio], a.firmante)
    _escribir_json_det(a.salida, s)
    _resumen_solicitud(s, a.salida)
    return 0


def cmd_preparar_firma_acta(a):
    s = sol.preparar_firma_acta(_leer(a.acta), a.firmante)
    _escribir_json_det(a.salida, s)
    _resumen_solicitud(s, a.salida)
    return 0


def cmd_preparar_sellar(a):
    s = sol.preparar_sellar(Protocolo(a.protocolo), Path(a.documento).read_bytes(), a.acto, a.documento, a.firmante)
    _escribir_json_det(a.salida, s)
    _resumen_solicitud(s, a.salida)
    return 0


def cmd_aplicar_firma(a):
    art = sol.aplicar_firma(_leer(a.solicitud), _leer(a.sobre), _registro(a.registro))
    _escribir(a.salida, art)
    print(f"artefacto {art['dominio']} firmado y verificado ({art['modo_custodia']}): {a.salida}")
    return 0


def cmd_aplicar_firma_acta(a):
    f = sol.aplicar_firma_acta(_leer(a.acta), _leer(a.solicitud), _leer(a.sobre), _registro(a.registro))
    _escribir(a.salida, f)
    print(f"firma del acta verificada ({f['modo_custodia']}): {a.salida}")
    return 0


def cmd_aplicar_sellar(a):
    x = sol.aplicar_sellar(Protocolo(a.protocolo), Path(a.documento).read_bytes(), a.acto, a.documento,
                           _leer(a.solicitud), _leer(a.sobre), _registro(a.registro))
    _escribir(a.salida, x)
    print(f"acto {x['acto']} sellado · seq {x['seq']} · {x['modo_custodia']} · recibo: {a.salida}")
    return 0


# ---- Paquete probatorio .clex ---------------------------------------------------

def cmd_consolidar_acta(a):
    acta, firma = _leer(a.acta), _leer(a.firma)
    if acta_mod.verificar_firma(acta, firma, _registro(a.registro)) is None:
        raise ExportRejected(acta_mod.RECHAZO)
    _escribir(a.salida, bundle.acta_firmada_bytes(acta, firma).decode("utf-8"))
    print(f"acta.firmada.json (bytes que sella la TSA): {a.salida}")
    return 0


def cmd_empaquetar(a):
    tsr = Path(a.tsr).read_bytes() if a.tsr else None
    datos = bundle.construir(_leer(a.acta), _leer(a.firma), _leer(a.sesion), _leer(a.alcance),
                             _registro(a.registro), tsr)
    salida = Path(a.salida)
    if salida.exists():
        raise SystemExit(f"{salida} ya existe; no se sobrescribe")
    salida.parent.mkdir(parents=True, exist_ok=True)
    salida.write_bytes(datos)
    print(f"paquete {salida} · {len(datos)} bytes · sha256 {va.sha256_hex(datos)}")
    return 0


def cmd_verificar_paquete(a):
    argv = [a.paquete] + (["--clave-esperada", a.clave_esperada] if a.clave_esperada else [])
    return va.main(argv)


def cmd_instanciar_alcance(a):
    cuerpo = plantillas_alcance.instanciar(_leer(a.plantilla), id=a.id, expediente=a.expediente,
                                           vigente_desde=a.desde, vigente_hasta=a.hasta,
                                           confirmo_citas=a.confirmo_citas, titular_id=a.titular)
    _escribir(a.salida, cuerpo)
    print(f"cuerpo de alcance listo para `preparar-firma --dominio alcance`: {a.salida}")
    return 0


def cmd_ingestar_externo(a):
    informe_ruta = Path(a.informe or f"{a.salida}.ingesta.json")
    try:
        exp, informe = ingesta.ingestar_bytes(Path(a.entrada).read_bytes(), id_expediente=a.id, material=a.material,
                                              plataforma=a.plataforma, estricto=a.estricto)
    except IngestaRechazada as e:
        if e.informe:
            _escribir(informe_ruta, e.informe)
        raise
    _escribir(a.salida, exp)
    _escribir(informe_ruta, informe)
    print(f"expediente {exp['id']} ({exp['material']}, origen {exp['origen']}) listo: {a.salida}")
    print(f"campos purgados {len(informe['purgados'])} (de control {informe['campos_de_control_purgados']}) · "
          f"documentos con alarmas {informe['documentos_con_alarmas']} · informe: {informe_ruta}")
    return 0


def cmd_reglas(_a):
    for r in REGLAS:
        print(f"{r.id}  {r.clase:26s} {r.descripcion}")
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="cyberlex", description=__doc__)
    sp = ap.add_subparsers(dest="cmd", required=True)
    p = sp.add_parser("demo", help="ejecuta el laboratorio sintético y genera traza.html")
    p.add_argument("--salida", default="salida-demo")
    p.set_defaults(f=cmd_demo)
    p = sp.add_parser("generar-clave", help="[titular] genera una clave Ed25519 y registra la pública")
    p.add_argument("--id", required=True)
    p.add_argument("--nombre", required=True)
    p.add_argument("--rol", choices=ROLES, default="notario_titular")
    p.add_argument("--secreta", required=True)
    p.add_argument("--registro", required=True)
    p.set_defaults(f=cmd_generar_clave)
    p = sp.add_parser("firmar", help="[titular] firma un cuerpo de sesión o de alcance con su dominio")
    for k in ("cuerpo", "clave", "firmante", "salida"):
        p.add_argument(f"--{k}", required=True)
    p.add_argument("--dominio", choices=tuple(DOMINIOS_CLI), required=True,
                   help="sesion → CYBERLEX:SESSION:v1 · alcance → CYBERLEX:SCOPE:v1")
    p.set_defaults(f=cmd_firmar)
    p = sp.add_parser("ejecutar", help="ejecuta el agente sobre un expediente")
    for k in ("expediente", "alcance", "registro", "sesiones", "sesion", "objetivo", "salida"):
        p.add_argument(f"--{k}", required=True)
    p.add_argument("--presupuesto", type=int, default=12)
    p.set_defaults(f=cmd_ejecutar)
    p = sp.add_parser("firmar-acta", help="[titular] firma el hash del acta preliminar")
    for k in ("acta", "clave", "firmante", "salida"):
        p.add_argument(f"--{k}", required=True)
    p.set_defaults(f=cmd_firmar_acta)
    p = sp.add_parser("exportar", help="exporta un acta firmada: ejecutivo | tecnico | anexo_notarial")
    p.add_argument("--acta", required=True)
    p.add_argument("--firma")
    p.add_argument("--registro", required=True)
    p.add_argument("--tipo", choices=acta_mod.SALIDAS, required=True)
    p.add_argument("--salida", required=True)
    p.set_defaults(f=cmd_exportar)
    p = sp.add_parser("verificar-bitacora", help="verifica la cadena de hashes de una bitácora")
    p.add_argument("ruta")
    p.set_defaults(f=cmd_verificar)
    p = sp.add_parser("sellar", help="[titular] sella un documento en el registro encadenado de protocolo")
    for k in ("protocolo", "documento", "acto", "clave", "firmante"):
        p.add_argument(f"--{k}", required=True)
    p.set_defaults(f=cmd_sellar)
    p = sp.add_parser("verificar-documento", help="responde íntegro, alterado o no_registrado")
    for k in ("protocolo", "documento", "registro"):
        p.add_argument(f"--{k}", required=True)
    p.add_argument("--acto")
    p.set_defaults(f=cmd_verificar_documento)
    p = sp.add_parser("preparar-firma", help="[verify-only] solicitud de firma de sesión o alcance")
    for k in ("cuerpo", "firmante", "salida"):
        p.add_argument(f"--{k}", required=True)
    p.add_argument("--dominio", choices=tuple(DOMINIOS_CLI), required=True)
    p.set_defaults(f=cmd_preparar_firma)
    p = sp.add_parser("preparar-firma-acta", help="[verify-only] solicitud de firma del hash del acta")
    for k in ("acta", "firmante", "salida"):
        p.add_argument(f"--{k}", required=True)
    p.set_defaults(f=cmd_preparar_firma_acta)
    p = sp.add_parser("preparar-sellar", help="[verify-only] solicitud de sello de protocolo")
    for k in ("protocolo", "documento", "acto", "firmante", "salida"):
        p.add_argument(f"--{k}", required=True)
    p.set_defaults(f=cmd_preparar_sellar)
    p = sp.add_parser("aplicar-firma", help="[verify-only] verifica el sobre y emite el artefacto firmado")
    for k in ("solicitud", "sobre", "registro", "salida"):
        p.add_argument(f"--{k}", required=True)
    p.set_defaults(f=cmd_aplicar_firma)
    p = sp.add_parser("aplicar-firma-acta", help="[verify-only] verifica el sobre contra el acta y emite su firma")
    for k in ("acta", "solicitud", "sobre", "registro", "salida"):
        p.add_argument(f"--{k}", required=True)
    p.set_defaults(f=cmd_aplicar_firma_acta)
    p = sp.add_parser("aplicar-sellar", help="[verify-only] verifica el sobre y añade el acto al protocolo")
    for k in ("protocolo", "documento", "acto", "solicitud", "sobre", "registro", "salida"):
        p.add_argument(f"--{k}", required=True)
    p.set_defaults(f=cmd_aplicar_sellar)
    p = sp.add_parser("consolidar-acta", help="escribe acta.firmada.json (acta + firma verificada)")
    for k in ("acta", "firma", "registro", "salida"):
        p.add_argument(f"--{k}", required=True)
    p.set_defaults(f=cmd_consolidar_acta)
    p = sp.add_parser("empaquetar", help="construye el paquete probatorio determinista .clex")
    for k in ("acta", "firma", "sesion", "alcance", "registro", "salida"):
        p.add_argument(f"--{k}", required=True)
    p.add_argument("--tsr", help="TimeStampResp RFC 3161 sobre acta.firmada.json")
    p.set_defaults(f=cmd_empaquetar)
    p = sp.add_parser("verificar-paquete", help="verifica un .clex (mismo código que verify_standalone.py)")
    p.add_argument("--paquete", required=True)
    p.add_argument("--clave-esperada", help="clave pública hex del titular, obtenida por canal independiente")
    p.set_defaults(f=cmd_verificar_paquete)
    p = sp.add_parser("instanciar-alcance", help="crea un cuerpo de alcance desde una plantilla normativa")
    for k in ("plantilla", "id", "expediente", "desde", "hasta", "titular", "salida"):
        p.add_argument(f"--{k}", required=True)
    p.add_argument("--confirmo-citas", action="store_true",
                   help="el titular declara haber verificado las citas normativas contra fuente oficial")
    p.set_defaults(f=cmd_instanciar_alcance)
    p = sp.add_parser("ingestar-externo", help="convierte un JSON externo (p. ej. Maya Lex) en expediente no confiable")
    for k in ("entrada", "id", "salida"):
        p.add_argument(f"--{k}", required=True)
    p.add_argument("--material", choices=[m.value for m in Material], required=True)
    p.add_argument("--plataforma", default="maya_lex")
    p.add_argument("--informe", help="por defecto: <salida>.ingesta.json")
    p.add_argument("--estricto", action="store_true", help="rechaza también documentos con alarmas de inyección")
    p.set_defaults(f=cmd_ingestar_externo)
    p = sp.add_parser("reglas", help="lista las 40 reglas de inyección")
    p.set_defaults(f=cmd_reglas)
    a = ap.parse_args(argv)
    try:
        return a.f(a)
    except (CyberlexError, OSError, json.JSONDecodeError) as e:
        print(f"{type(e).__name__}: {e}", file=sys.stderr)
        return 2

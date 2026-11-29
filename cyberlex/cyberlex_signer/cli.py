"""cyberlex-sign · orden del equipo de firma (aislado o con token PKCS#11).

  cyberlex-sign firmar-solicitud --solicitud S.json --salida SOBRE.json (--clave K | --pkcs11-modulo ...)
  cyberlex-sign exportar-publica --id NOT-PINEL --nombre "..." --salida firmante.json (--clave K | --pkcs11-modulo ...)
  cyberlex-sign solicitar-tsr --archivo acta.firmada.json --tsa-url https://… --salida timestamp.tsr
      (equipo CON red, nunca el aislado: sólo viaja el SHA-256 del archivo)

El PIN del token se lee de la variable CYBERLEX_PKCS11_PIN o se pide por
teclado; nunca va como argumento (sería visible en la lista de procesos).
"""
import argparse
import getpass
import json
import os
import sys
from pathlib import Path

from cyberlex.errors import CyberlexError
from cyberlex.signing import ROLES

from .air_gapped import AirGappedFileSigner
from .base import SignerError, resumen_solicitud
from .pkcs11_hw import Pkcs11HardwareSigner


def _proveedor(a):
    if a.clave and a.pkcs11_modulo:
        raise SignerError("use --clave o --pkcs11-modulo, no ambos")
    if a.clave:
        return AirGappedFileSigner(Path(a.clave), exigir_permisos_600=not a.sin_exigir_permisos)
    if a.pkcs11_modulo:
        if not (a.token and a.etiqueta_clave):
            raise SignerError("PKCS#11 exige --token y --etiqueta-clave")
        pin = os.environ.get("CYBERLEX_PKCS11_PIN") or getpass.getpass("PIN del token: ")
        return Pkcs11HardwareSigner(a.pkcs11_modulo, a.token, pin, a.etiqueta_clave)
    raise SignerError("indique --clave (archivo en medio extraíble) o --pkcs11-modulo")


def _escribir_nuevo(ruta, texto):
    ruta = Path(ruta)
    if ruta.exists():
        raise SignerError(f"{ruta} ya existe; no se sobrescribe")
    ruta.write_text(texto, encoding="utf-8")


def cmd_firmar_solicitud(a):
    solicitud = json.loads(Path(a.solicitud).read_text(encoding="utf-8"))
    print(resumen_solicitud(solicitud), file=sys.stderr)
    if not a.si:
        if not sys.stdin.isatty():
            raise SignerError("sin terminal interactiva: confirme con --si después de leer el resumen")
        if input("Escriba FIRMAR para continuar: ").strip() != "FIRMAR":
            print("cancelado", file=sys.stderr)
            return 5
    proveedor = _proveedor(a)
    sobre = proveedor.firmar_solicitud(solicitud)
    from cyberlex.solicitudes import a_json
    _escribir_nuevo(a.salida, a_json(sobre))
    print(f"sobre firmado ({sobre['modo_custodia']}): {a.salida}")
    return 0


def cmd_exportar_publica(a):
    clave = _proveedor(a).public_key_bytes()
    _escribir_nuevo(a.salida, json.dumps({"id": a.id, "rol": a.rol, "nombre": a.nombre, "clave_publica": clave.hex()},
                                         ensure_ascii=False, indent=2, sort_keys=True) + "\n")
    print(f"clave pública de {a.id} lista para el registro de firmantes: {a.salida}")
    return 0


def cmd_solicitar_tsr(a):
    from .tsa import solicitar_tsr  # la red sólo se carga cuando se pide un sello
    tsr = solicitar_tsr(Path(a.archivo).read_bytes(), a.tsa_url, timeout=a.timeout)
    ruta = Path(a.salida)
    if ruta.exists():
        raise SignerError(f"{ruta} ya existe; no se sobrescribe")
    ruta.write_bytes(tsr)
    print(f"sello RFC 3161 validado (estado, huella y nonce): {ruta} · {len(tsr)} bytes")
    print("La firma y el certificado de la TSA se verifican con: openssl ts -verify")
    return 0


def _opciones_firmante(p):
    p.add_argument("--clave", help="archivo de clave Ed25519 (hex) en medio extraíble")
    p.add_argument("--sin-exigir-permisos", action="store_true", help="no exigir 0600 (sólo fuera de POSIX)")
    p.add_argument("--pkcs11-modulo", help="ruta del módulo PKCS#11 (.so/.dll/.dylib)")
    p.add_argument("--token", help="etiqueta del token PKCS#11")
    p.add_argument("--etiqueta-clave", help="etiqueta (CKA_LABEL) de la clave Ed25519")


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="cyberlex-sign", description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    p = sp.add_parser("firmar-solicitud", help="firma una SolicitudFirma y emite un SobreFirmado")
    p.add_argument("--solicitud", required=True)
    p.add_argument("--salida", required=True)
    p.add_argument("--si", action="store_true", help="confirmo que leí el resumen de la solicitud")
    _opciones_firmante(p)
    p.set_defaults(f=cmd_firmar_solicitud)
    p = sp.add_parser("exportar-publica", help="exporta la clave pública para el registro de firmantes")
    p.add_argument("--id", required=True)
    p.add_argument("--nombre", required=True)
    p.add_argument("--rol", choices=ROLES, default="notario_titular")
    p.add_argument("--salida", required=True)
    _opciones_firmante(p)
    p.set_defaults(f=cmd_exportar_publica)
    p = sp.add_parser("solicitar-tsr", help="obtiene un sello de tiempo RFC 3161 (equipo con red)")
    p.add_argument("--archivo", required=True, help="normalmente acta.firmada.json de `cyberlex consolidar-acta`")
    p.add_argument("--tsa-url", required=True)
    p.add_argument("--salida", required=True)
    p.add_argument("--timeout", type=float, default=30)
    p.set_defaults(f=cmd_solicitar_tsr)
    a = ap.parse_args(argv)
    try:
        return a.f(a)
    except (SignerError, CyberlexError, OSError, json.JSONDecodeError) as e:
        print(f"{type(e).__name__}: {e}", file=sys.stderr)
        return 2

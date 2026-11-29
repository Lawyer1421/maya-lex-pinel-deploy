"""Paquete probatorio autocontenido .clex (CYBERLEX-BUNDLE-v1).

ZIP determinista: entradas ordenadas por nombre, fecha fija 1980-01-01 00:00:00,
ZIP_DEFLATED nivel 9, atributos fijos. Mismos insumos → mismos bytes → mismo
SHA-256 del paquete (con la misma versión de zlib).

Contenido:
  manifest.json          versión, archivos (nombre, sha256, bytes), acta_sha256,
                         firmante_id y, si hay sello, tsa_tsr_sha256
  acta.firmada.json      {"acta": …, "firma": …}  (dominio ACTA)
  sesion.firmada.json    artefacto SESSION
  alcance.firmado.json   artefacto SCOPE
  registro.publico.json  sólo las claves públicas de quienes firmaron, nunca la demo
  timestamp.tsr          opcional: TimeStampResp RFC 3161 sobre acta.firmada.json
  verify_standalone.py   ed25519.py + _verificador_autonomo.py, sin dependencias

Antes de devolver los bytes, el paquete se verifica con el mismo código que
lleva dentro.
"""
import hashlib
import io
import zipfile
from pathlib import Path

from . import _verificador_autonomo as va
from .acta import sha256_acta, verificar_firma
from .errors import BundleError
from .signing import es_clave_demo, verificar

FECHA_ZIP = (1980, 1, 1, 0, 0, 0)
NOMBRE_VERIFICADOR = "verify_standalone.py"
CABECERA = (
    "#!/usr/bin/env python3\n"
    "# -*- coding: utf-8 -*-\n"
    "# verify_standalone.py · verificador autónomo de paquetes CYBERLEX (.clex)\n"
    "# Uso: python3 verify_standalone.py paquete.clex [--clave-esperada HEX]\n"
    "# Sólo biblioteca estándar de Python 3.10+. Sin red. Código generado; no editar.\n"
    "# Contiene: (1) Ed25519 puro RFC 8032 · (2) verificador CYBERLEX-BUNDLE-v1.\n\n"
)
SEPARADOR = "\n\n# " + "=" * 74 + "\n# (2) Verificador CYBERLEX-BUNDLE-v1\n# " + "=" * 74 + "\n"


def script_verificador() -> bytes:
    base = Path(__file__).resolve().parent
    ed = (base / "ed25519.py").read_text(encoding="utf-8")
    ve = (base / "_verificador_autonomo.py").read_text(encoding="utf-8")
    return (CABECERA + ed + SEPARADOR + ve).encode("utf-8")


def acta_firmada_bytes(acta: dict, firma: dict) -> bytes:
    """Bytes exactos de acta.firmada.json. Son los que se sellan con RFC 3161."""
    return va.serializar({"acta": acta, "firma": firma})


def _zip_determinista(archivos: dict) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for nombre in sorted(archivos):
            zi = zipfile.ZipInfo(nombre, date_time=FECHA_ZIP)
            zi.compress_type = zipfile.ZIP_DEFLATED
            zi.create_system = 3
            permisos = 0o100755 if nombre == NOMBRE_VERIFICADOR else 0o100644
            zi.external_attr = permisos << 16
            z.writestr(zi, archivos[nombre], compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    return buf.getvalue()


def construir(acta: dict, firma: dict, sesion: dict, alcance: dict, registro, tsr: bytes | None = None) -> bytes:
    f_acta = verificar_firma(acta, firma, registro)
    if f_acta is None:
        raise BundleError("el acta no tiene firma válida del Notario Titular")
    f_ses = verificar(sesion, registro, ("notario_titular",), dominio="SESSION")
    if f_ses is None:
        raise BundleError("la sesión no tiene firma válida en el dominio SESSION")
    f_alc = verificar(alcance, registro, ("notario_titular",), dominio="SCOPE")
    if f_alc is None:
        raise BundleError("el alcance no tiene firma válida en el dominio SCOPE")
    firmantes = {f.id: f for f in (f_acta, f_ses, f_alc)}
    if any(es_clave_demo(f.clave_publica) for f in firmantes.values()):
        raise BundleError("la clave de DEMOSTRACIÓN no puede firmar un paquete probatorio")
    registro_publico = {"firmantes": [{"id": f.id, "rol": f.rol, "nombre": f.nombre,
                                       "clave_publica": f.clave_publica.hex()}
                                      for f in sorted(firmantes.values(), key=lambda x: x.id)]}
    acta_firmada = acta_firmada_bytes(acta, firma)
    archivos = {
        "acta.firmada.json": acta_firmada,
        "alcance.firmado.json": va.serializar(alcance),
        "sesion.firmada.json": va.serializar(sesion),
        "registro.publico.json": va.serializar(registro_publico),
        NOMBRE_VERIFICADOR: script_verificador(),
    }
    if tsr is not None:
        try:
            estado = va.estado_tsr(tsr)
        except (ValueError, IndexError):
            raise BundleError("el archivo --tsr no es un TimeStampResp DER") from None
        if estado not in (0, 1):
            raise BundleError(f"la TSA no concedió el sello (PKIStatus {estado})")
        if hashlib.sha256(acta_firmada).digest() not in va.imprints_sha256(tsr):
            raise BundleError("el sello RFC 3161 no corresponde a acta.firmada.json "
                              "(genérelo sobre la salida de `cyberlex consolidar-acta`)")
        archivos[va.TSR] = tsr
    manifiesto = {
        "version": va.VERSION,
        "archivos": [{"nombre": n, "sha256": va.sha256_hex(d), "bytes": len(d)} for n, d in sorted(archivos.items())],
        "acta_sha256": sha256_acta(acta),
        "firmante_id": f_acta.id,
    }
    if tsr is not None:
        manifiesto["tsa_tsr_sha256"] = va.sha256_hex(tsr)
    archivos[va.MANIFIESTO] = va.serializar(manifiesto)
    datos = _zip_determinista(archivos)
    try:
        va.verificar_bytes(datos)
    except va.Falla as e:
        raise BundleError(f"el paquete construido no supera su propia verificación: {e}") from None
    return datos

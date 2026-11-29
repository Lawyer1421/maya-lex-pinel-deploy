"""Puente RFC 3161 (Time-Stamp Protocol). ÚNICO módulo del proyecto con red.

Vive fuera del núcleo: `cyberlex/cyberlex/` no importa urllib ni socket
(tests/test_estatico.py y tests/test_frontera.py). Se ejecuta en un equipo con
conexión, NUNCA en el equipo aislado de firma: a la TSA sólo viaja el SHA-256
de acta.firmada.json, no el acta.

Construye un TimeStampReq DER mínimo (versión 1, SHA-256, nonce aleatorio,
certReq TRUE), lo envía por HTTP POST (application/timestamp-query) y valida la
respuesta: PKIStatus concedido, messageImprint igual al hash enviado y nonce
devuelto. NO valida la firma ni la cadena de certificados de la TSA (requiere
X.509): hágalo con `openssl ts -verify`.
"""
import hashlib
import secrets
import urllib.request

from cyberlex._verificador_autonomo import OID_SHA256, der_elementos, der_leer, der_recorrer, estado_tsr, imprints_sha256

from .base import SignerError

MAX_RESPUESTA = 1024 * 1024
TIPO_SOLICITUD = "application/timestamp-query"
TIPO_RESPUESTA = "application/timestamp-reply"


class TsaError(SignerError):
    """La TSA no devolvió un sello válido para la solicitud enviada."""


def _longitud(n: int) -> bytes:
    if n < 0x80:
        return bytes([n])
    b = n.to_bytes((n.bit_length() + 7) // 8, "big")
    return bytes([0x80 | len(b)]) + b


def tlv(tag: int, contenido: bytes) -> bytes:
    return bytes([tag]) + _longitud(len(contenido)) + contenido


def entero(n: int) -> bytes:
    """INTEGER DER no negativo (con 0x00 inicial si el bit alto está encendido)."""
    if n < 0:
        raise ValueError("sólo enteros no negativos")
    b = n.to_bytes(max(1, (n.bit_length() + 7) // 8), "big")
    if b[0] & 0x80:
        b = b"\x00" + b
    return tlv(0x02, b)


def construir_tsq(digest: bytes, nonce: int, cert_req: bool = True) -> bytes:
    """TimeStampReq ::= SEQUENCE { version 1, messageImprint, nonce, certReq }."""
    if len(digest) != 32:
        raise ValueError("el digest SHA-256 debe tener 32 bytes")
    algoritmo = tlv(0x30, tlv(0x06, OID_SHA256) + b"\x05\x00")
    imprint = tlv(0x30, algoritmo + tlv(0x04, digest))
    cuerpo = entero(1) + imprint + entero(nonce) + (b"\x01\x01\xff" if cert_req else b"")
    return tlv(0x30, cuerpo)


def analizar_tsq(der: bytes) -> dict:
    """Validación estructural de un TimeStampReq construido por este módulo."""
    tag, cuerpo, fin = der_leer(der)
    if tag != 0x30 or fin != len(der):
        raise ValueError("TimeStampReq no es una SEQUENCE única")
    e = der_elementos(cuerpo)
    if len(e) < 2 or e[0] != (0x02, b"\x01") or e[1][0] != 0x30:
        raise ValueError("versión o messageImprint inválidos")
    alg, huella = der_elementos(e[1][1])
    partes_alg = der_elementos(alg[1])
    if alg[0] != 0x30 or partes_alg[0] != (0x06, OID_SHA256) or huella[0] != 0x04 or len(huella[1]) != 32:
        raise ValueError("messageImprint no es SHA-256")
    salida = {"version": 1, "oid": partes_alg[0][1], "parametros_nulos": partes_alg[1:] == [(0x05, b"")],
              "digest": huella[1], "nonce": None, "cert_req": False}
    for tag_x, valor in e[2:]:
        if tag_x == 0x02:
            salida["nonce"] = int.from_bytes(valor, "big")
        elif tag_x == 0x01:
            salida["cert_req"] = valor == b"\xff"
    return salida


def nonces_tstinfo(tsr: bytes) -> set:
    """Nonces de toda estructura TSTInfo { version, policy, messageImprint, serial, genTime, … nonce }."""
    nonces = set()
    for tag, contenido in der_recorrer(tsr):
        if tag != 0x30:
            continue
        try:
            e = der_elementos(contenido)
        except ValueError:
            continue
        if len(e) >= 5 and e[0][0] == 0x02 and e[1][0] == 0x06 and e[2][0] == 0x30 and e[4][0] == 0x18:
            for tag_x, valor in e[5:]:
                if tag_x == 0x02:
                    nonces.add(int.from_bytes(valor, "big"))
    return nonces


def validar_tsr(tsr: bytes, digest: bytes, nonce: int) -> None:
    try:
        estado = estado_tsr(tsr)
    except (ValueError, IndexError):
        raise TsaError("la respuesta no es un TimeStampResp DER") from None
    if estado not in (0, 1):
        raise TsaError(f"la TSA rechazó la solicitud (PKIStatus {estado})")
    if digest not in imprints_sha256(tsr):
        raise TsaError("el sello no corresponde al SHA-256 enviado")
    if nonce not in nonces_tstinfo(tsr):
        raise TsaError("el sello no devuelve el nonce de la solicitud (posible repetición)")


def solicitar_tsr(datos: bytes, url: str, *, timeout: float = 30, abrir=None) -> bytes:
    """`abrir` es inyectable para pruebas; por defecto urllib.request.urlopen, resuelto al llamar."""
    abrir = abrir or urllib.request.urlopen
    if not url.startswith(("https://", "http://")):
        raise TsaError("la URL de la TSA debe ser http:// o https://")
    digest = hashlib.sha256(datos).digest()
    nonce = secrets.randbits(63) | 1
    req = urllib.request.Request(url, data=construir_tsq(digest, nonce), method="POST",
                                 headers={"Content-Type": TIPO_SOLICITUD, "Accept": TIPO_RESPUESTA})
    try:
        with abrir(req, timeout=timeout) as r:
            cuerpo = r.read(MAX_RESPUESTA + 1)
    except OSError as e:
        raise TsaError(f"no se pudo contactar la TSA: {e}") from None
    if len(cuerpo) > MAX_RESPUESTA:
        raise TsaError("respuesta de la TSA demasiado grande")
    validar_tsr(cuerpo, digest, nonce)
    return cuerpo

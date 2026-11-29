"""Serialización canónica, hashes y separación de dominio de firmas.

Todo lo que se firma o se encadena pasa por aquí. Cada firma Ed25519 cubre
PREFIJO_DE_DOMINIO + payload, de modo que una firma emitida para un dominio
(p. ej. una sesión) nunca verifica en otro (p. ej. un alcance o un acta).
Los prefijos terminan en NUL y ninguno es prefijo de otro: no hay ambigüedad.
"""
import hashlib
import json
import re
from types import MappingProxyType


def canonical(obj) -> bytes:
    return json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def sha256_hex(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_obj(obj) -> str:
    return sha256_hex(canonical(obj))


DOMINIOS = MappingProxyType({
    "SESSION": b"CYBERLEX:SESSION:v1\x00",      # payload: canonical(cuerpo de sesión)
    "SCOPE": b"CYBERLEX:SCOPE:v1\x00",          # payload: canonical(cuerpo de alcance)
    "ACTA": b"CYBERLEX:ACTA:v1\x00",            # payload: sha256_acta(acta).encode("ascii")
    "PROTOCOLO": b"CYBERLEX:PROTOCOLO:v1\x00",  # payload: hash_acto.encode("ascii")
})

_HEX64 = re.compile(r"^[0-9a-f]{64}$")


def mensaje_firmado(dominio: str, payload: bytes) -> bytes:
    """Bytes exactos que cubre la firma: prefijo del dominio + payload."""
    if dominio not in DOMINIOS:
        raise ValueError(f"dominio de firma desconocido: {dominio!r}")
    if not isinstance(payload, (bytes, bytearray)):
        raise TypeError("el payload de firma debe ser bytes")
    return DOMINIOS[dominio] + bytes(payload)


def payload_hash(hash_hex: str) -> bytes:
    """Payload de los dominios ACTA y PROTOCOLO: un sha256 hexadecimal en ASCII."""
    if not isinstance(hash_hex, str) or not _HEX64.match(hash_hex):
        raise ValueError("se esperaba un sha256 hexadecimal de 64 caracteres en minúsculas")
    return hash_hex.encode("ascii")

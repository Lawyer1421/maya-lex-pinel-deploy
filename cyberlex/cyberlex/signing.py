"""Artefactos firmados con Ed25519 y registro de firmantes (claves PÚBLICAS)."""
import json
from dataclasses import dataclass
from pathlib import Path

from . import ed25519
from .canon import canonical

ROLES = ("notario_titular", "docente", "auditor")


@dataclass(frozen=True)
class Firmante:
    id: str
    rol: str
    nombre: str
    clave_publica: bytes


class RegistroFirmantes:
    """Registro local del despacho. Sólo contiene claves públicas."""

    def __init__(self, firmantes):
        self._f = {}
        for f in firmantes:
            if f.rol not in ROLES:
                raise ValueError(f"rol desconocido: {f.rol}")
            self._f[f.id] = f

    @classmethod
    def desde_dict(cls, d: dict):
        return cls(Firmante(x["id"], x["rol"], x["nombre"], bytes.fromhex(x["clave_publica"]))
                   for x in d["firmantes"])

    @classmethod
    def desde_archivo(cls, ruta):
        return cls.desde_dict(json.loads(Path(ruta).read_text(encoding="utf-8")))

    def a_dict(self) -> dict:
        return {"firmantes": [{"id": f.id, "rol": f.rol, "nombre": f.nombre,
                               "clave_publica": f.clave_publica.hex()} for f in self._f.values()]}

    def obtener(self, id_: str):
        return self._f.get(id_)


def firmar(cuerpo: dict, clave_secreta: bytes, firmante_id: str) -> dict:
    """Uso exclusivo de la estación del titular (cli `firmar-*`)."""
    return {"cuerpo": cuerpo, "firmante": firmante_id,
            "firma": ed25519.sign(clave_secreta, canonical(cuerpo)).hex()}


def verificar(artefacto: dict, registro: RegistroFirmantes, roles: tuple):
    """Devuelve el Firmante si la firma es válida y el rol está entre `roles`; si no, None."""
    try:
        f = registro.obtener(artefacto["firmante"])
        firma = bytes.fromhex(artefacto["firma"])
        cuerpo = artefacto["cuerpo"]
    except (KeyError, TypeError, ValueError):
        return None
    if f is None or f.rol not in roles:
        return None
    return f if ed25519.verify(f.clave_publica, canonical(cuerpo), firma) else None

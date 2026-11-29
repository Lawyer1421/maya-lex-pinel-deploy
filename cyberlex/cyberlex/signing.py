"""Artefactos firmados con Ed25519, registro de firmantes y proveedor local de firma.

- Toda firma lleva dominio explícito (canon.DOMINIOS). Sesión y alcance usan
  `firmar`/`verificar` con dominio "SESSION" o "SCOPE"; acta y protocolo usan
  `verificar_dominio` con "ACTA" o "PROTOCOLO".
- `RegistroFirmantes` rechaza por defecto la clave pública de demostración
  (`permitir_demo=False`). Sólo el laboratorio la habilita.
- `ClaveLocalEd25519` cumple `custody.SignerProvider`. Lo usa la estación del
  titular; el núcleo del agente sólo verifica.
"""
import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from . import ed25519
from .canon import canonical, mensaje_firmado
from .errors import DemoKeyRejected

ROLES = ("notario_titular", "docente", "auditor")
DOMINIOS_ARTEFACTO = ("SESSION", "SCOPE")


@lru_cache(maxsize=1)
def _clave_demo_publica() -> bytes:
    # Importación diferida: demo.py importa este módulo.
    from .demo import CLAVE_DEMO_PUBLICA
    return CLAVE_DEMO_PUBLICA


def es_clave_demo(clave_publica: bytes) -> bool:
    return bytes(clave_publica) == _clave_demo_publica()


@dataclass(frozen=True)
class Firmante:
    id: str
    rol: str
    nombre: str
    clave_publica: bytes


class RegistroFirmantes:
    """Registro local del despacho. Sólo contiene claves públicas.

    Con `permitir_demo=False` (por defecto) no se puede construir un registro
    que contenga la clave pública de demostración: se lanza DemoKeyRejected.
    """

    def __init__(self, firmantes, permitir_demo: bool = False):
        self._f = {}
        self._permitir_demo = bool(permitir_demo)
        for f in firmantes:
            if f.rol not in ROLES:
                raise ValueError(f"rol desconocido: {f.rol}")
            if len(f.clave_publica) != 32:
                raise ValueError(f"clave pública de {f.id} con longitud inválida")
            if not self._permitir_demo and es_clave_demo(f.clave_publica):
                raise DemoKeyRejected(f"el firmante {f.id} usa la clave pública de DEMOSTRACIÓN; "
                                      "sólo se admite en el laboratorio sintético")
            self._f[f.id] = f

    @property
    def permite_demo(self) -> bool:
        return self._permitir_demo

    @classmethod
    def desde_dict(cls, d: dict, permitir_demo: bool = False):
        return cls((Firmante(x["id"], x["rol"], x["nombre"], bytes.fromhex(x["clave_publica"]))
                    for x in d["firmantes"]), permitir_demo=permitir_demo)

    @classmethod
    def desde_archivo(cls, ruta, permitir_demo: bool = False):
        return cls.desde_dict(json.loads(Path(ruta).read_text(encoding="utf-8")), permitir_demo=permitir_demo)

    def a_dict(self) -> dict:
        return {"firmantes": [{"id": f.id, "rol": f.rol, "nombre": f.nombre,
                               "clave_publica": f.clave_publica.hex()} for f in self._f.values()]}

    def obtener(self, id_: str):
        f = self._f.get(id_)
        # Defensa en profundidad: aunque se mutara el registro, la demo no verifica fuera del laboratorio.
        if f is not None and not self._permitir_demo and es_clave_demo(f.clave_publica):
            return None
        return f


class ClaveLocalEd25519:
    """SignerProvider con la clave secreta en memoria. Sólo para la estación del titular."""

    def __init__(self, clave_secreta: bytes):
        if not isinstance(clave_secreta, (bytes, bytearray)) or len(clave_secreta) != 32:
            raise ValueError("la clave secreta Ed25519 debe tener 32 bytes")
        self.__secreta = bytes(clave_secreta)
        self.__publica = ed25519.public_key(self.__secreta)

    def public_key_bytes(self) -> bytes:
        return self.__publica

    def sign_domain(self, dominio: str, payload_bytes: bytes) -> bytes:
        return ed25519.sign(self.__secreta, mensaje_firmado(dominio, payload_bytes))

    def __repr__(self) -> str:
        return f"ClaveLocalEd25519(publica={self.__publica.hex()[:16]}…)"


def verificar_dominio(clave_publica: bytes, dominio: str, payload: bytes, firma: bytes) -> bool:
    """Única ruta de verificación Ed25519 del núcleo."""
    try:
        return ed25519.verify(clave_publica, mensaje_firmado(dominio, payload), firma)
    except (ValueError, TypeError):
        return False


def _exigir_dominio_artefacto(dominio: str) -> None:
    if dominio not in DOMINIOS_ARTEFACTO:
        raise ValueError(f"dominio de artefacto debe ser uno de {DOMINIOS_ARTEFACTO}, no {dominio!r}")


def firmar(cuerpo: dict, firmante, firmante_id: str, *, dominio: str) -> dict:
    """Uso exclusivo de la estación del titular (cli `firmar --dominio`).

    `firmante` cumple custody.SignerProvider.
    """
    _exigir_dominio_artefacto(dominio)
    return {"dominio": dominio, "cuerpo": cuerpo, "firmante": firmante_id,
            "firma": firmante.sign_domain(dominio, canonical(cuerpo)).hex()}


def verificar(artefacto: dict, registro: RegistroFirmantes, roles: tuple, *, dominio: str):
    """Devuelve el Firmante si la firma es válida EN ESE DOMINIO y el rol está en `roles`; si no, None."""
    _exigir_dominio_artefacto(dominio)
    try:
        if artefacto["dominio"] != dominio:
            return None
        f = registro.obtener(artefacto["firmante"])
        firma = bytes.fromhex(artefacto["firma"])
        cuerpo = artefacto["cuerpo"]
    except (KeyError, TypeError, ValueError):
        return None
    if f is None or f.rol not in roles:
        return None
    return f if verificar_dominio(f.clave_publica, dominio, canonical(cuerpo), firma) else None

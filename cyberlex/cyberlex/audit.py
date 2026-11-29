"""Bitácora append-only encadenada por hash. Es la ÚNICA memoria del agente.

Guarda hechos (estado, conteos, claves, identificadores), nunca reglas y nunca
texto de documentos aportados. Cada asiento contiene el hash del anterior.
"""
import json
import re
from pathlib import Path

from .canon import sha256_obj
from .clock import Reloj
from .errors import IntegrityError

GENESIS = "0" * 64
_CLAVE = re.compile(r"^[a-z][a-z0-9_]{0,40}$")
_MAX_TEXTO = 200


def _validar(valor, ruta="detalle"):
    """Sólo tipos simples y textos cortos de una línea: el texto ajeno no cabe."""
    if valor is None or isinstance(valor, (bool, int, float)):
        return
    if isinstance(valor, str):
        if len(valor) > _MAX_TEXTO or "\n" in valor:
            raise ValueError(f"{ruta}: texto no admitido en bitácora")
        return
    if isinstance(valor, (list, tuple)):
        for i, v in enumerate(valor):
            _validar(v, f"{ruta}[{i}]")
        return
    if isinstance(valor, dict):
        for k, v in valor.items():
            if not isinstance(k, str) or not _CLAVE.match(k):
                raise ValueError(f"{ruta}: clave no admitida {k!r}")
            _validar(v, f"{ruta}.{k}")
        return
    raise ValueError(f"{ruta}: tipo no admitido {type(valor).__name__}")


def _hash_asiento(a: dict) -> str:
    return sha256_obj({k: a[k] for k in ("seq", "ts", "evento", "detalle", "prev")})


class Bitacora:
    def __init__(self, ruta=None, reloj: Reloj | None = None):
        self._asientos = []
        self._ruta = Path(ruta) if ruta else None
        self._reloj = reloj or Reloj()
        if self._ruta and self._ruta.exists():
            raise FileExistsError(f"{self._ruta} ya existe: una bitácora no se sobrescribe")

    @property
    def cabeza(self) -> str:
        return self._asientos[-1]["hash"] if self._asientos else GENESIS

    @property
    def asientos(self) -> tuple:
        return tuple(dict(a) for a in self._asientos)

    def registrar(self, evento: str, detalle: dict) -> dict:
        _validar(detalle)
        a = {
            "seq": len(self._asientos) + 1,
            "ts": self._reloj.ahora().isoformat(),
            "evento": evento,
            "detalle": json.loads(json.dumps(detalle, ensure_ascii=False)),
            "prev": self.cabeza,
        }
        a["hash"] = _hash_asiento(a)
        self._asientos.append(a)
        if self._ruta:
            with self._ruta.open("a", encoding="utf-8") as f:
                f.write(json.dumps(a, ensure_ascii=False, sort_keys=True) + "\n")
        return dict(a)

    @staticmethod
    def verificar(asientos) -> bool:
        prev = GENESIS
        for i, a in enumerate(asientos, start=1):
            if a.get("seq") != i or a.get("prev") != prev or _hash_asiento(a) != a.get("hash"):
                return False
            prev = a["hash"]
        return True

    @staticmethod
    def cargar(ruta) -> list:
        asientos = [json.loads(l) for l in Path(ruta).read_text(encoding="utf-8").splitlines() if l.strip()]
        if not Bitacora.verificar(asientos):
            raise IntegrityError(f"la cadena de hashes de {ruta} no verifica")
        return asientos

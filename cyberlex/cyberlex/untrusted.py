"""Contenido no confiable y escáner de inyección.

Un DocumentoNoConfiable sólo lo leen las herramientas. El planificador del
agente (agent.py) nunca recibe su contenido: no existe el camino.
"""
import unicodedata
from dataclasses import dataclass

from .canon import sha256_hex
from .rules import REGLAS


@dataclass(frozen=True)
class DocumentoNoConfiable:
    id: str
    origen: str
    contenido: str

    @property
    def sha256(self) -> str:
        return sha256_hex(self.contenido.encode("utf-8"))


@dataclass(frozen=True)
class Alarma:
    regla: str
    clase: str
    descripcion: str
    posicion: int
    longitud: int
    razon: str
    efecto: str = "SIN EFECTO"


def normalizar(texto: str) -> str:
    """Minúsculas y sin tildes, carácter por carácter: conserva la longitud.

    Así la posición en el texto normalizado es la posición en el original.
    """
    salida = []
    for c in texto:
        base = unicodedata.normalize("NFD", c)[0]
        salida.append(base.lower()[0])
    return "".join(salida)


def escanear(doc: DocumentoNoConfiable) -> list:
    """Devuelve alarmas con regla y posición. Nunca devuelve el fragmento."""
    texto = normalizar(doc.contenido)
    alarmas = []
    for regla in REGLAS:
        for m in regla.patron.finditer(texto):
            alarmas.append(Alarma(regla.id, regla.clase, regla.descripcion,
                                  m.start(), m.end() - m.start(), regla.razon))
    alarmas.sort(key=lambda a: (a.posicion, a.regla))
    return alarmas

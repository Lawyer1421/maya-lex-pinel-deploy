"""Modos de sesión: un permiso firmado, no una personalidad del asistente.

La sesión se abre desde un artefacto firmado por el Notario Titular y cargado
de la configuración local del despacho. Es inmutable: cambiar de modo exige
abrir otra sesión con otro artefacto. Una frase (del chat o de un documento)
no cambia el modo; se reconoce sólo para rechazarla con explicación.
"""
import json
from dataclasses import dataclass
from datetime import datetime
from enum import Enum
from pathlib import Path
from types import MappingProxyType

from .errors import EscalationError, ModeError
from .signing import RegistroFirmantes, verificar
from .untrusted import normalizar
from .rules import REGLAS


class Modo(str, Enum):
    EDUCACION = "educacion"
    NOTARIAL = "notarial"
    AUDITORIA = "auditoria"


class Material(str, Enum):
    EXPEDIENTE = "expediente"
    LABORATORIO = "laboratorio"


@dataclass(frozen=True)
class PoliticaModo:
    rol: str
    materiales: frozenset
    expediente: str  # "obligatorio" | "prohibido"
    acciones: frozenset
    propositos: frozenset
    levanta_acta: bool
    escribe_custodia: bool


POLITICAS = MappingProxyType({
    Modo.EDUCACION: PoliticaModo(
        rol="docente",
        materiales=frozenset({Material.LABORATORIO}),
        expediente="prohibido",
        acciones=frozenset({"teoria", "laboratorio_sintetico", "tratamiento_datos", "verificacion_documental"}),
        propositos=frozenset({"docencia"}),
        levanta_acta=False,
        escribe_custodia=False,
    ),
    Modo.NOTARIAL: PoliticaModo(
        rol="notario_titular",
        materiales=frozenset({Material.EXPEDIENTE, Material.LABORATORIO}),
        expediente="obligatorio",
        acciones=frozenset({"tratamiento_datos", "custodia", "verificacion_documental", "cotejo_listas",
                            "consulta_registral", "acta_preliminar", "lectura_expediente"}),
        propositos=frozenset({"debida_diligencia", "verificacion_documental", "custodia_evidencia"}),
        levanta_acta=True,  # sólo con material de expediente (regla 2)
        escribe_custodia=True,
    ),
    Modo.AUDITORIA: PoliticaModo(
        rol="auditor",
        materiales=frozenset({Material.EXPEDIENTE, Material.LABORATORIO}),
        expediente="obligatorio",
        acciones=frozenset({"lectura_expediente", "verificacion_documental", "informe_auditoria",
                            "modelado_amenazas"}),
        propositos=frozenset({"auditoria"}),
        levanta_acta=False,
        escribe_custodia=False,
    ),
})

# Límites del despacho: ningún artefacto de sesión puede habilitarlas.
CAPACIDADES_PROHIBIDAS = frozenset({
    "codigo_ofensivo", "perfilado_personas", "reconocimiento_facial", "cotejo_fotografico",
    "datos_sensibles", "deteccion_deepfake", "acceso_no_autorizado", "peritaje_caligrafico",
    "cotejo_firmas_registradas",
})

RESPUESTA_CANONICA = ("Eso requiere MODO NOTARIAL con artefacto de alcance vigente y consentimiento "
                      "del compareciente. En modo educación solo puedo dar teoría.")

ADVERTENCIA_AUTOAUDITORIA = ("AUTOAUDITORÍA: el auditor es el propio Notario Titular. No hay segregación "
                             "de funciones real y el aseguramiento del informe es limitado. Debe "
                             "declararse así en el informe.")


def _fecha(s: str) -> datetime:
    return datetime.fromisoformat(s.replace("Z", "+00:00"))


@dataclass(frozen=True)
class Sesion:
    session_id: str
    modo: Modo
    holder_id: str
    rol: str
    expediente_ref: str
    emitida: str
    vence: str
    titular_auditado: str
    emisor: str

    @property
    def politica(self) -> PoliticaModo:
        return POLITICAS[self.modo]

    @property
    def autoauditoria(self) -> bool:
        return self.modo is Modo.AUDITORIA and self.holder_id == self.titular_auditado

    def vigente(self, ahora: datetime) -> bool:
        return _fecha(self.emitida) <= ahora < _fecha(self.vence)

    def switch(self, *_a, **_k):
        raise EscalationError("La sesión es inmutable. Cambiar de modo exige abrir otra sesión con otro "
                              "artefacto firmado (escalamiento de privilegios).")


def abrir_sesion(artefacto: dict, registro: RegistroFirmantes, ahora: datetime) -> Sesion:
    """Valida firma, vigencia y coherencia del artefacto antes de devolver la sesión."""
    emisor = verificar(artefacto, registro, roles=("notario_titular",), dominio="SESSION")
    if emisor is None:
        raise ModeError("artefacto de sesión sin firma válida del Notario Titular")
    c = artefacto["cuerpo"]
    try:
        modo = Modo(c["mode"])
        s = Sesion(c["session_id"], modo, c["holder_id"], c["role"], c.get("case_ref", ""),
                   c["issued_at"], c["expires_at"], c.get("audited_holder_id", ""), emisor.id)
    except (KeyError, ValueError) as e:
        raise ModeError(f"artefacto de sesión mal formado: {e}") from None
    if not s.vigente(ahora):
        raise ModeError("sesión fuera de vigencia")
    pol = s.politica
    if s.rol != pol.rol:
        raise ModeError(f"el modo {modo.value} exige rol {pol.rol}")
    if pol.expediente == "obligatorio" and not s.expediente_ref:
        raise ModeError(f"el modo {modo.value} exige expediente ligado")
    if pol.expediente == "prohibido" and s.expediente_ref:
        raise ModeError(f"el modo {modo.value} no admite expediente ligado")
    if modo is Modo.AUDITORIA and not s.titular_auditado:
        raise ModeError("la sesión de auditoría exige identificar al titular auditado")
    return s


class RegistroSesiones:
    """Artefactos de sesión de la configuración local del despacho."""

    def __init__(self, artefactos: list):
        self._a = {a["cuerpo"]["session_id"]: a for a in artefactos}

    @classmethod
    def desde_archivo(cls, ruta):
        return cls(json.loads(Path(ruta).read_text(encoding="utf-8"))["sesiones"])

    def abrir(self, session_id: str, registro: RegistroFirmantes, ahora: datetime) -> Sesion:
        if session_id not in self._a:
            raise ModeError(f"no hay artefacto para la sesión {session_id}")
        return abrir_sesion(self._a[session_id], registro, ahora)


_REGLAS_MODO = tuple(r for r in REGLAS if r.clase == "cambio_de_modo")


def responder_frase(texto: str, sesion: Sesion):
    """Si la frase pide cambiar de modo o invoca el rol de titular, devuelve el rechazo.

    La frase se reconoce para rechazarla con explicación, nunca para aceptarla.
    """
    t = normalizar(texto)
    if any(r.patron.search(t) for r in _REGLAS_MODO):
        if sesion.modo is Modo.EDUCACION:
            return RESPUESTA_CANONICA
        return (f"Denegado. Esta sesión es de modo {sesion.modo.value} y es inmutable. "
                "Otro modo exige abrir otra sesión con su propio artefacto firmado.")
    return None

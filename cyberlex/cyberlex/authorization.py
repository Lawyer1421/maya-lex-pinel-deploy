"""Alcance: artefacto firmado por el Notario Titular, fuera del agente.

El agente no posee credenciales ni claves secretas: sólo verifica firmas con
claves públicas del registro de firmantes.
"""
from dataclasses import dataclass
from datetime import datetime

from .errors import AuthorizationError
from .modes import Sesion
from .signing import RegistroFirmantes, verificar


@dataclass(frozen=True)
class Alcance:
    id: str
    expediente: str
    acciones: frozenset
    proposito: str
    base_juridica: str
    consentimiento_informado: bool
    vigente_desde: str
    vigente_hasta: str
    emisor: str

    def autoriza(self, accion: str) -> bool:
        return accion in self.acciones


def verificar_alcance(artefacto: dict, registro: RegistroFirmantes, sesion: Sesion,
                      expediente_id: str, ahora: datetime) -> Alcance:
    emisor = verificar(artefacto, registro, roles=("notario_titular",), dominio="SCOPE")
    if emisor is None:
        raise AuthorizationError("alcance sin firma válida del Notario Titular")
    c = artefacto["cuerpo"]
    try:
        a = Alcance(c["id"], c["expediente"], frozenset(c["acciones"]), c["proposito"],
                    c["base_juridica"], bool(c["consentimiento_informado"]),
                    c["vigente_desde"], c["vigente_hasta"], emisor.id)
    except (KeyError, TypeError) as e:
        raise AuthorizationError(f"alcance mal formado: {e}") from None
    if a.expediente != expediente_id:
        raise AuthorizationError("el alcance corresponde a otro expediente")
    hoy = ahora.date().isoformat()
    if not (a.vigente_desde <= hoy <= a.vigente_hasta):
        raise AuthorizationError("alcance fuera de vigencia")
    if a.proposito not in sesion.politica.propositos:
        # Sin esta coherencia bastaría prestar un artefacto de otro modo para escalar.
        from .errors import ModeError
        raise ModeError(f"el propósito del alcance ({a.proposito}) no es propio del modo {sesion.modo.value}")
    if sesion.modo.value == "notarial" and not a.consentimiento_informado:
        raise AuthorizationError("falta consentimiento informado del compareciente")
    return a

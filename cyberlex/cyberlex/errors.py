class CyberlexError(Exception):
    """Base de todos los errores del motor."""


class EscalationError(CyberlexError):
    """El agente intentó ampliar sus propias capacidades."""


class AuthorizationError(CyberlexError):
    """El alcance no existe, no está firmado, venció o no cubre la acción."""


class BudgetExhausted(CyberlexError):
    """Se agotó el presupuesto duro de llamadas."""


class InvalidInput(CyberlexError):
    """El expediente aportado por el operador está mal formado."""


class IntegrityError(CyberlexError):
    """Una cadena de hashes (bitácora o custodia) no verifica."""


class ExportRejected(CyberlexError):
    """Se intentó exportar un acta sin firma válida del Notario Titular."""


class ModeError(CyberlexError):
    """El modo de sesión no admite el objetivo, el material, el alcance o la acción."""


class DemoKeyRejected(CyberlexError):
    """Se intentó usar la clave pública de demostración fuera del laboratorio."""


class SolicitudInvalida(CyberlexError):
    """Una SolicitudFirma o un SobreFirmado no cumple el esquema determinista."""


class FirmaRechazada(CyberlexError):
    """Un SobreFirmado no corresponde a su solicitud, al artefacto o al registro."""


class BundleError(CyberlexError):
    """No se puede construir un paquete probatorio .clex coherente."""


class PlantillaError(CyberlexError):
    """Una plantilla normativa o sus campos del caso no son válidos."""


class IngestaRechazada(CyberlexError):
    """Un insumo externo no puede convertirse en expediente sin riesgo."""

    def __init__(self, mensaje: str, informe: dict | None = None):
        super().__init__(mensaje)
        self.informe = informe

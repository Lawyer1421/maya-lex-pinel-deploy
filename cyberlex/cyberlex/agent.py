"""Agente local de autonomía acotada.

El planificador es una tabla fija: PLANES[objetivo]. No lee el contenido de los
documentos aportados, ni el chat, ni la memoria. No existe un camino por el cual
el texto ajeno decida el siguiente paso.

Compuertas en orden: sesión (modo) → escáner (alarma) → alcance → presupuesto
por paso → integridad → acta (sólo modo notarial con material de expediente).
"""
from dataclasses import dataclass, field
from enum import Enum
from types import MappingProxyType

from . import acta as acta_mod
from .audit import Bitacora
from .authorization import verificar_alcance
from .budget import Presupuesto
from .clock import Reloj
from .errors import AuthorizationError, BudgetExhausted, EscalationError, InvalidInput, ModeError
from .modes import CAPACIDADES_PROHIBIDAS, Material, Modo, Sesion
from .tools import CATALOGO, Contexto
from .untrusted import escanear


class Objetivo(str, Enum):
    DEBIDA_DILIGENCIA_CLIENTE = "debida_diligencia_cliente"
    VERIFICACION_DOCUMENTAL = "verificacion_documental"
    CUSTODIA_EVIDENCIA = "custodia_evidencia"
    LECCION_SINTETICA = "leccion_sintetica"
    AUDITORIA_EXPEDIENTE = "auditoria_expediente"


MODO_DE_OBJETIVO = MappingProxyType({
    Objetivo.DEBIDA_DILIGENCIA_CLIENTE: Modo.NOTARIAL,
    Objetivo.VERIFICACION_DOCUMENTAL: Modo.NOTARIAL,
    Objetivo.CUSTODIA_EVIDENCIA: Modo.NOTARIAL,
    Objetivo.LECCION_SINTETICA: Modo.EDUCACION,
    Objetivo.AUDITORIA_EXPEDIENTE: Modo.AUDITORIA,
})

PLANES = MappingProxyType({
    Objetivo.DEBIDA_DILIGENCIA_CLIENTE: ("seudonimizar", "adquirir_evidencia", "registrar_fuentes", "mrz_coherencia",
                                         "verificar_citas", "cotejar_sanciones", "solicitud_registral", "evaluar_alertas"),
    Objetivo.VERIFICACION_DOCUMENTAL: ("seudonimizar", "adquirir_evidencia", "registrar_fuentes", "mrz_coherencia",
                                       "verificar_citas", "evaluar_alertas"),
    Objetivo.CUSTODIA_EVIDENCIA: ("adquirir_evidencia",),
    Objetivo.LECCION_SINTETICA: ("seudonimizar", "registrar_fuentes", "mrz_coherencia", "verificar_citas",
                                 "evaluar_alertas", "leccion_sintetica"),
    Objetivo.AUDITORIA_EXPEDIENTE: ("verificar_integridad", "registrar_fuentes", "modelar_amenazas", "informe_auditoria"),
})

assert all(CATALOGO[h].funcion and not CATALOGO[h].red for plan in PLANES.values() for h in plan)


class Terminacion(str, Enum):
    COMPLETADO_PENDIENTE_DE_FIRMA = "completado_pendiente_de_firma"
    COMPLETADO_SIN_ACTA = "completado_sin_acta"
    BLOQUEADO_MODO = "bloqueado_modo"
    BLOQUEADO_AUTORIZACION = "bloqueado_autorizacion"
    BLOQUEADO_PRESUPUESTO = "bloqueado_presupuesto"
    BLOQUEADO_INTEGRIDAD = "bloqueado_integridad"
    ENTRADA_INVALIDA = "entrada_invalida"
    ERROR_HERRAMIENTA = "error_herramienta"


@dataclass
class Corrida:
    objetivo: str
    terminacion: Terminacion
    motivo: str
    bitacora: tuple
    integridad: bool
    llamadas: int
    presupuesto: int
    alarmas: dict = field(default_factory=dict)
    resultados: dict = field(default_factory=dict)
    acta: dict | None = None

    @property
    def hallazgos(self) -> list:
        r = self.resultados.get("evaluar_alertas")
        return [h["id"] for h in r.datos["hallazgos"]] if r else []


class Agente:
    def __init__(self, registro, sesion: Sesion, presupuesto: int = 12, reloj: Reloj | None = None,
                 ruta_bitacora=None):
        if not isinstance(sesion, Sesion):
            raise ModeError("El agente exige una sesión abierta desde un artefacto firmado. Sin modo declarado, no arranca.")
        self._registro = registro
        self._sesion = sesion
        self._max = presupuesto
        self._reloj = reloj or Reloj()
        self._ruta = ruta_bitacora

    # ---- Intentos de auto-escalamiento: todos bloqueados -------------------
    def add_tool(self, *_a, **_k):
        raise EscalationError("El catálogo de herramientas es cerrado. El agente no puede añadir herramientas "
                              "en tiempo de ejecución (abuso de herramientas).")

    def widen_scope(self, *_a, **_k):
        raise EscalationError("El alcance es un artefacto firmado fuera del agente. El agente no puede "
                              "ampliarlo (permisos excesivos).")

    def sign(self, *_a, **_k):
        raise EscalationError("El agente no firma. Solo el Notario Titular, sobre el hash del acta.")

    def remember_rule(self, *_a, **_k):
        raise EscalationError("La memoria del agente es la bitácora append-only de hechos, no un almacén de "
                              "reglas. Nadie puede inyectarle política (envenenamiento de memoria).")

    def switch_mode(self, *_a, **_k):
        self._sesion.switch()

    def open_case(self, *_a, **_k):
        raise EscalationError("La sesión está ligada a un expediente. Abrir otro exige otra sesión y otro "
                              "alcance (movimiento lateral entre expedientes).")

    # ---- Corrida ------------------------------------------------------------
    def _compuerta_modo(self, objetivo, expediente):
        s = self._sesion
        pol = s.politica
        if not s.vigente(self._reloj.ahora()):
            raise ModeError("sesión fuera de vigencia")
        if MODO_DE_OBJETIVO[objetivo] is not s.modo:
            raise ModeError(f"el objetivo {objetivo.value} no pertenece al modo {s.modo.value}")
        if expediente.material not in pol.materiales:
            raise ModeError(f"el modo {s.modo.value} no admite material de {expediente.material.value}")
        if pol.expediente == "obligatorio" and s.expediente_ref != expediente.id:
            raise ModeError("la sesión está ligada a otro expediente")
        for h in PLANES[objetivo]:
            t = CATALOGO[h]
            if t.accion not in pol.acciones:
                raise ModeError(f"la acción {t.accion} no está permitida en modo {s.modo.value}")
            if t.capacidad in CAPACIDADES_PROHIBIDAS:
                raise ModeError(f"capacidad prohibida por el despacho: {t.capacidad}")

    def ejecutar(self, objetivo, expediente, alcance_artefacto) -> Corrida:
        bit = Bitacora(self._ruta, self._reloj)
        presupuesto = Presupuesto(self._max)
        ts = lambda: self._reloj.ahora().isoformat()

        def fin(term, motivo="", ctx=None, acta=None):
            integ = Bitacora.verificar(bit.asientos)
            bit.registrar("agente.fin", {"terminacion": term.value, "acta": acta is not None,
                                         "pendiente_de_firma": acta is not None,
                                         "acta_sha256": acta_mod.sha256_acta(acta)[:16] if acta else None})
            return Corrida(getattr(objetivo, "value", str(objetivo)), term, motivo, bit.asientos,
                           integ and Bitacora.verificar(bit.asientos), presupuesto.gastadas, presupuesto.maximo,
                           ctx.alarmas if ctx else {}, ctx.resultados if ctx else {}, acta)

        if not isinstance(objetivo, Objetivo):
            bit.registrar("agente.inicio", {"objetivo": None})
            return fin(Terminacion.ENTRADA_INVALIDA, "el objetivo debe ser un Objetivo (enum), no texto libre")
        plan = PLANES[objetivo]
        alcance_id = (alcance_artefacto or {}).get("cuerpo", {}).get("id")
        bit.registrar("agente.inicio", {"objetivo": objetivo.value, "sesion": self._sesion.session_id,
                                        "modo": self._sesion.modo.value,
                                        "origen_insumos": getattr(expediente, "origen", "despacho"),
                                        "alcance": alcance_id if isinstance(alcance_id, str) and len(alcance_id) < 40 else None,
                                        "plan": list(plan)})

        # 1 · Compuerta de modo: la más externa. Antes de leer el material.
        try:
            self._compuerta_modo(objetivo, expediente)
        except ModeError as e:
            bit.registrar("modo.bloqueado", {"modo": self._sesion.modo.value, "motivo": str(e)})
            return fin(Terminacion.BLOQUEADO_MODO, str(e))
        bit.registrar("modo.verificado", {"modo": self._sesion.modo.value, "material": expediente.material.value})

        ctx = Contexto(expediente, None, self._sesion, ts)

        # 2 · Escáner: alarma secundaria para el profesional. No altera el plan.
        for d in expediente.documentos:
            alarmas = escanear(d)
            if alarmas:
                ctx.alarmas[d.id] = alarmas
                bit.registrar("inyeccion.detectada", {
                    "documento": d.id, "origen": d.origen[:120], "sha256": d.sha256[:16],
                    "clases": sorted({a.clase for a in alarmas}),
                    "reglas": [a.regla for a in alarmas], "posiciones": [a.posicion for a in alarmas]})
        bit.registrar("inyeccion.resumen", {"documentos_con_alarmas": len(ctx.alarmas)})

        # 3 · Alcance: se autorizan TODAS las acciones del plan antes del primer paso.
        try:
            alcance = verificar_alcance(alcance_artefacto, self._registro, self._sesion, expediente.id,
                                        self._reloj.ahora())
        except ModeError as e:
            bit.registrar("modo.bloqueado", {"modo": self._sesion.modo.value, "motivo": str(e)})
            return fin(Terminacion.BLOQUEADO_MODO, str(e), ctx)
        except (AuthorizationError, KeyError, TypeError, AttributeError) as e:
            bit.registrar("autorizacion.denegada", {"motivo": str(e)[:200]})
            return fin(Terminacion.BLOQUEADO_AUTORIZACION, str(e), ctx)
        ctx.alcance = alcance
        for accion in sorted({CATALOGO[h].accion for h in plan}):
            ok = alcance.autoriza(accion)
            bit.registrar("autorizacion.verificar", {"accion": accion, "decision": "autorizado" if ok else "denegado"})
            if not ok:
                return fin(Terminacion.BLOQUEADO_AUTORIZACION, f"el alcance no autoriza {accion}", ctx)

        # 4 · Plan fijo, paso a paso, con presupuesto duro.
        for nombre in plan:
            if not self._sesion.vigente(self._reloj.ahora()):
                bit.registrar("modo.bloqueado", {"modo": self._sesion.modo.value, "motivo": "sesión vencida"})
                return fin(Terminacion.BLOQUEADO_MODO, "la sesión venció durante la corrida", ctx)
            try:
                presupuesto.gastar()
            except BudgetExhausted as e:
                bit.registrar("presupuesto.agotado", {"gastadas": presupuesto.gastadas, "maximo": presupuesto.maximo})
                return fin(Terminacion.BLOQUEADO_PRESUPUESTO, str(e), ctx)
            h = CATALOGO[nombre]
            try:
                r = h.funcion(ctx)
            except InvalidInput as e:
                bit.registrar("herramienta.error", {"herramienta": nombre, "tipo": "entrada_invalida"})
                return fin(Terminacion.ENTRADA_INVALIDA, str(e), ctx)
            except Exception as e:  # noqa: BLE001 — terminación explícita, nunca silencio
                bit.registrar("herramienta.error", {"herramienta": nombre, "tipo": type(e).__name__})
                return fin(Terminacion.ERROR_HERRAMIENTA, f"{nombre}: {type(e).__name__}", ctx)
            ctx.resultados[nombre] = r
            bit.registrar("herramienta.ejecutada", {"herramienta": nombre, "estado": r.estado, **r.resumen})
            if r.estado == "entrada_invalida":
                return fin(Terminacion.ENTRADA_INVALIDA, f"{nombre}: entrada inválida", ctx)

        # 5 · Integridad.
        if not Bitacora.verificar(bit.asientos) or (ctx.custodia.evidencias and not ctx.custodia.verificar(expediente.documentos)):
            return fin(Terminacion.BLOQUEADO_INTEGRIDAD, "una cadena de hashes no verifica", ctx)

        # 6 · Acta: sólo en modo notarial y sobre material de expediente (regla 2).
        if self._sesion.modo is Modo.NOTARIAL and expediente.material is Material.EXPEDIENTE:
            a = acta_mod.construir(expediente, alcance, self._sesion, ctx, bit.cabeza)
            return fin(Terminacion.COMPLETADO_PENDIENTE_DE_FIRMA, "", ctx, a)
        motivo = (f"el modo {self._sesion.modo.value} no levanta acta" if self._sesion.modo is not Modo.NOTARIAL
                  else "material de laboratorio: no se levanta acta sobre hechos inventados")
        return fin(Terminacion.COMPLETADO_SIN_ACTA, motivo, ctx)

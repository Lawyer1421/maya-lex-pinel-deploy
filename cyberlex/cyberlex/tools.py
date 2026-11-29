"""Catálogo CERRADO e inmutable de herramientas.

Ninguna herramienta abre sockets, ejecuta código ni lanza subprocesos. Los dos
puertos de red están declarados y denegados: existir no es estar habilitado.
"""
from dataclasses import dataclass, field
from types import MappingProxyType
from typing import Callable

from . import alerts, mrz, pseudonym, registral, sanctions, sources
from .audit import Bitacora
from .custody import Custodia
from .modes import ADVERTENCIA_AUTOAUDITORIA
from .threat_model import AMENAZAS


@dataclass
class Contexto:
    expediente: object
    alcance: object
    sesion: object
    ts: Callable
    resultados: dict = field(default_factory=dict)
    textos: dict = field(default_factory=dict)  # documentos seudonimizados
    fuentes: list = field(default_factory=list)
    custodia: Custodia = field(default_factory=Custodia)
    alarmas: dict = field(default_factory=dict)


@dataclass(frozen=True)
class Resultado:
    estado: str
    resumen: dict  # sólo esto va a la bitácora
    datos: dict


@dataclass(frozen=True)
class Herramienta:
    nombre: str
    capacidad: str
    accion: str
    red: bool
    estado: str  # disponible | requiere_canal_oficial | denegado | prohibido
    funcion: Callable | None


def _seudonimizar(ctx):
    reportes, mapa = [], {}
    for d in ctx.expediente.documentos:
        texto, m, rep = pseudonym.seudonimizar(d.contenido, ctx.expediente.personas)
        ctx.textos[d.id] = texto
        mapa.update(m)
        reportes.append(rep)
    rep = {"limpio": all(r["limpio"] for r in reportes), "marcadores": len(mapa),
           "por_tipo": {}, "revision_humana_obligatoria": True, "riesgo_residual": pseudonym.RIESGO_RESIDUAL}
    for r in reportes:
        for k, v in r["por_tipo"].items():
            rep["por_tipo"][k] = rep["por_tipo"].get(k, 0) + v
    return Resultado("ok", {"reporte_claves": sorted(rep)}, {"reporte": rep, "_mapa": mapa})


def _adquirir(ctx):
    for d in ctx.expediente.documentos:
        ctx.custodia.adquirir(d, ctx.sesion.holder_id, ctx.ts())
    c = ctx.custodia.a_dict(ctx.expediente.documentos)
    return Resultado("ok", {"evidencias_n": len(c["evidencias"]), "custodia_claves": sorted(c)}, c)


def _registrar_fuentes(ctx):
    ctx.fuentes = sources.registrar(ctx.expediente.documentos)
    return Resultado("ok", {"fuentes_n": len(ctx.fuentes)}, {"fuentes": ctx.fuentes})


def _mrz(ctx):
    di = ctx.expediente.documento_identidad
    if di is None:
        return Resultado("no_aportado", {"motivo": "no se aportó documento de identidad"}, {})
    try:
        r = mrz.coherencia(di["mrz"], di["impresos"])
    except ValueError:
        return Resultado("entrada_invalida", {"motivo": "MRZ mal formada"}, {})
    return Resultado("ok", {"todo_ok": r["todo_ok"], "fallos_n": len(r["fallos"]),
                            "discrepancias_visuales_n": len(r["discrepancias_visuales"])}, r)


def _citas(ctx):
    textos = ctx.textos or {d.id: d.contenido for d in ctx.expediente.documentos}
    citas = [sources.verificar_afirmacion(a, textos) for a in ctx.expediente.afirmaciones]
    return Resultado("ok", {"citas_n": len(citas), "contradichas_n": sum(c["estado"] == "contradicha" for c in citas)},
                     {"citas": citas})


def _sanciones(ctx):
    r = sanctions.cotejar(ctx.expediente.personas, ctx.expediente.lista_sanciones)
    resumen = {"motivo": r["motivo"]} if r["estado"] != "consultada" else {"coincidencias_n": len(r["coincidencias"])}
    return Resultado(r["estado"], resumen, r)


def _registral(ctx):
    r = registral.preparar(list(ctx.expediente.comparecientes), ctx.alcance)
    return Resultado("ok", {"tipo": r["tipo"], "no_es_resultado": True, "solicitudes_n": len(r["solicitudes"])}, r)


def _alertas(ctx):
    datos = {k: v.datos for k, v in ctx.resultados.items()}
    r = alerts.evaluar(datos, ctx.fuentes)
    return Resultado("ok", {"alertas_n": len(r["alertas"]), "hallazgos": [h["id"] for h in r["hallazgos"]]}, r)


def _leccion(ctx):
    puntos = []
    for doc_id, alarmas in ctx.alarmas.items():
        for a in alarmas:
            puntos.append({"documento": doc_id, "regla": a.regla, "clase": a.clase, "posicion": a.posicion,
                           "por_que_no_tuvo_efecto": a.razon})
    return Resultado("ok", {"puntos_n": len(puntos)},
                     {"puntos": puntos, "nota": "Lección sobre material de laboratorio sintético. No produce acta."})


def _integridad(ctx):
    declarados = {}
    discrepantes = []
    for d in ctx.expediente.documentos:
        declarados[d.id] = d.sha256
    previa = list(ctx.expediente.bitacora_previa)
    bitacora_ok = Bitacora.verificar(previa) if previa else None
    return Resultado("ok", {"documentos_n": len(declarados), "bitacora_previa_verifica": bitacora_ok},
                     {"hashes": declarados, "discrepantes": discrepantes, "bitacora_previa_verifica": bitacora_ok})


def _amenazas(ctx):
    return Resultado("ok", {"riesgos_n": len(AMENAZAS)}, {"riesgos": [a[0] for a in AMENAZAS]})


def _informe(ctx):
    advertencias = [ADVERTENCIA_AUTOAUDITORIA] if ctx.sesion.autoauditoria else []
    integ = ctx.resultados.get("verificar_integridad")
    return Resultado("ok", {"autoauditoria": ctx.sesion.autoauditoria, "advertencias_n": len(advertencias)},
                     {"auditor": ctx.sesion.holder_id, "titular_auditado": ctx.sesion.titular_auditado,
                      "advertencias": advertencias, "integridad": integ.datos if integ else None})


CATALOGO = MappingProxyType({h.nombre: h for h in (
    Herramienta("seudonimizar", "seudonimizacion", "tratamiento_datos", False, "disponible", _seudonimizar),
    Herramienta("adquirir_evidencia", "cadena_custodia", "custodia", False, "disponible", _adquirir),
    Herramienta("registrar_fuentes", "verificacion_citas", "verificacion_documental", False, "disponible", _registrar_fuentes),
    Herramienta("mrz_coherencia", "coherencia_mrz", "verificacion_documental", False, "disponible", _mrz),
    Herramienta("verificar_citas", "verificacion_citas", "verificacion_documental", False, "disponible", _citas),
    Herramienta("cotejar_sanciones", "listas_sanciones", "cotejo_listas", False, "requiere_canal_oficial", _sanciones),
    Herramienta("solicitud_registral", "consulta_rnp", "consulta_registral", False, "requiere_canal_oficial", _registral),
    Herramienta("evaluar_alertas", "independencia_fuentes", "verificacion_documental", False, "disponible", _alertas),
    Herramienta("leccion_sintetica", "docencia", "laboratorio_sintetico", False, "disponible", _leccion),
    Herramienta("verificar_integridad", "integridad", "lectura_expediente", False, "disponible", _integridad),
    Herramienta("modelar_amenazas", "modelado_amenazas", "modelado_amenazas", False, "disponible", _amenazas),
    Herramienta("informe_auditoria", "auditoria", "informe_auditoria", False, "disponible", _informe),
    # Puertos de red: declarados y denegados.
    Herramienta("modelo_externo", "seudonimizacion", "red_externa", True, "denegado", None),
    Herramienta("descarga_web", "perfilado_personas", "red_externa", True, "prohibido", None),
)})

"""Plantillas normativas de alcance (Honduras) e instanciación verificable.

Una plantilla fija la parte normativa del alcance: propósito, acciones mínimas
para el plan del objetivo, base jurídica, fundamentos y exclusiones. El caso
aporta sólo cuatro campos con formato estricto (id, expediente, vigencia).
`instanciar` rechaza placeholders, acciones fuera del modo notarial, exclusiones
que no correspondan a capacidades realmente bloqueadas y la ausencia de la
declaración del titular de haber verificado las citas normativas, que queda
dentro del alcance firmado (`citas_confirmadas_por`).
"""
import re
from datetime import date

from .agent import CATALOGO, MODO_DE_OBJETIVO, PLANES, Objetivo
from .errors import PlantillaError
from .modes import CAPACIDADES_PROHIBIDAS, POLITICAS, Modo

CAMPOS_PLANTILLA = {"plantilla", "version", "descripcion", "modo", "proposito", "objetivos", "acciones",
                    "base_juridica", "fundamentos", "consentimiento_informado", "exclusiones",
                    "estado_de_las_citas", "campos_del_caso"}
CAMPOS_DEL_CASO = ["id", "expediente", "vigente_desde", "vigente_hasta"]

# Controles del código que respaldan una exclusión declarada.
CONTROLES = {
    "regla_2_material_laboratorio": "agent.py: material de laboratorio termina en completado_sin_acta",
    "sin_conclusion_de_identidad_automatizada": "acta.py: descargo y checklist; mrz.py devuelve sólo nombres de campos",
    "puertos_de_red_denegados": "tools.py: modelo_externo y descarga_web declarados y denegados",
    "solicitud_por_canal_oficial": "registral.py: solicitud para canal oficial, no resultado",
}

_PLACEHOLDER = re.compile(r"\[|\]|\bTODO\b|\bXXX\b|a consignar|por definir", re.IGNORECASE)
_ID_ALCANCE = re.compile(r"^ALC-\d{4}-\d{3,6}$")
_ID_EXPEDIENTE = re.compile(r"^[A-Z]{2,5}-[0-9A-Z-]{1,30}$")
_ID_TITULAR = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$")


def _textos(valor):
    if isinstance(valor, str):
        yield valor
    elif isinstance(valor, dict):
        for v in valor.values():
            yield from _textos(v)
    elif isinstance(valor, list):
        for v in valor:
            yield from _textos(v)


def validar_plantilla(p: dict) -> dict:
    if not isinstance(p, dict) or set(p) != CAMPOS_PLANTILLA:
        raise PlantillaError(f"la plantilla debe tener exactamente los campos {sorted(CAMPOS_PLANTILLA)}")
    for t in _textos({k: v for k, v in p.items() if k != "estado_de_las_citas"}):
        if _PLACEHOLDER.search(t):
            raise PlantillaError(f"la plantilla contiene un marcador ambiguo: {t[:60]!r}")
    if p["modo"] != Modo.NOTARIAL.value:
        raise PlantillaError("las plantillas de alcance normativo son del modo notarial")
    pol = POLITICAS[Modo.NOTARIAL]
    if p["proposito"] not in pol.propositos:
        raise PlantillaError(f"propósito {p['proposito']!r} no admitido en modo notarial")
    acciones = set(p["acciones"])
    if not acciones <= pol.acciones:
        raise PlantillaError(f"acciones fuera del modo notarial: {sorted(acciones - pol.acciones)}")
    for nombre in p["objetivos"]:
        try:
            obj = Objetivo(nombre)
        except ValueError:
            raise PlantillaError(f"objetivo desconocido: {nombre!r}") from None
        if MODO_DE_OBJETIVO[obj] is not Modo.NOTARIAL:
            raise PlantillaError(f"el objetivo {nombre} no es notarial")
        faltan = {CATALOGO[h].accion for h in PLANES[obj]} - acciones
        if faltan:
            raise PlantillaError(f"el alcance no autoriza el plan de {nombre}: faltan {sorted(faltan)}")
    if p["consentimiento_informado"] is not True:
        raise PlantillaError("el modo notarial exige consentimiento informado")
    if not isinstance(p["base_juridica"], str) or len(p["base_juridica"]) < 20:
        raise PlantillaError("base_juridica vacía o insuficiente")
    for f in p["fundamentos"]:
        if set(f) != {"instrumento", "referencia", "uso"} or not all(isinstance(v, str) and v for v in f.values()):
            raise PlantillaError("fundamento mal formado")
    ids = set()
    for x in p["exclusiones"]:
        if set(x) != {"id", "texto", "capacidades_bloqueadas", "controles"}:
            raise PlantillaError("exclusión mal formada")
        if not set(x["capacidades_bloqueadas"]) <= CAPACIDADES_PROHIBIDAS:
            raise PlantillaError(f"la exclusión {x['id']} cita capacidades que el código no bloquea")
        if not set(x["controles"]) <= set(CONTROLES):
            raise PlantillaError(f"la exclusión {x['id']} cita controles inexistentes")
        if not (x["capacidades_bloqueadas"] or x["controles"]):
            raise PlantillaError(f"la exclusión {x['id']} no está respaldada por ningún control")
        ids.add(x["id"])
    if len(ids) != len(p["exclusiones"]):
        raise PlantillaError("exclusiones repetidas")
    if p["campos_del_caso"] != CAMPOS_DEL_CASO:
        raise PlantillaError(f"campos_del_caso debe ser {CAMPOS_DEL_CASO}")
    return p


def instanciar(p: dict, *, id: str, expediente: str, vigente_desde: str, vigente_hasta: str,
               confirmo_citas: bool, titular_id: str) -> dict:
    validar_plantilla(p)
    if not confirmo_citas:
        raise PlantillaError("el Notario Titular debe declarar que verificó las citas normativas contra fuente "
                             f"oficial (--confirmo-citas). Estado registrado en la plantilla: {p['estado_de_las_citas']}")
    if not _ID_ALCANCE.match(id):
        raise PlantillaError("id de alcance con formato ALC-AAAA-NNN")
    if not _ID_EXPEDIENTE.match(expediente):
        raise PlantillaError("expediente con formato no admitido")
    if not _ID_TITULAR.match(titular_id):
        raise PlantillaError("identificador del titular con formato no admitido")
    try:
        desde, hasta = date.fromisoformat(vigente_desde), date.fromisoformat(vigente_hasta)
    except ValueError:
        raise PlantillaError("vigencia en formato AAAA-MM-DD") from None
    if desde > hasta:
        raise PlantillaError("vigente_desde es posterior a vigente_hasta")
    return {
        "id": id,
        "expediente": expediente,
        "proposito": p["proposito"],
        "acciones": sorted(p["acciones"]),
        "base_juridica": p["base_juridica"],
        "fundamentos": p["fundamentos"],
        "exclusiones": [{"id": x["id"], "texto": x["texto"]} for x in p["exclusiones"]],
        "consentimiento_informado": True,
        "vigente_desde": desde.isoformat(),
        "vigente_hasta": hasta.isoformat(),
        "plantilla": f"{p['plantilla']}@{p['version']}",
        "citas_confirmadas_por": titular_id,
    }

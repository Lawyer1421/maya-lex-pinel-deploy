"""Expediente de entrada aportado por el operador. Se valida antes de usarse."""
import json
import re
from dataclasses import dataclass
from pathlib import Path

from .errors import InvalidInput
from .modes import Material
from .untrusted import DocumentoNoConfiable

_ID = re.compile(r"^[A-Z]{2,5}-[0-9A-Z-]{1,30}$")
_REF = re.compile(r"^PERSONA_\d{1,3}$")
ORIGENES = ("despacho", "externo_no_confiable")


@dataclass(frozen=True)
class Expediente:
    id: str
    material: Material
    lugar: str
    fecha: str
    objeto: str
    comparecientes: tuple
    documento_identidad: dict | None
    documentos: tuple
    afirmaciones: tuple
    lista_sanciones: str | None
    bitacora_previa: tuple
    origen: str = "despacho"
    procedencia: dict | None = None

    @property
    def personas(self) -> dict:
        return {c["ref"]: c["nombre"] for c in self.comparecientes}


def _leer_relativo(base: Path, ruta: str) -> str:
    """Lee un archivo referido por el expediente sin salir de su carpeta."""
    destino = (base / ruta).resolve()
    if not destino.is_relative_to(base.resolve()):
        raise InvalidInput("una ruta del expediente apunta fuera de su carpeta")
    return destino.read_text(encoding="utf-8")


def _req(d, k, tipo):
    if k not in d or not isinstance(d[k], tipo):
        raise InvalidInput(f"campo obligatorio ausente o de tipo incorrecto: {k}")
    return d[k]


def desde_dict(d: dict, base: Path | None = None) -> Expediente:
    if not isinstance(d, dict):
        raise InvalidInput("el expediente debe ser un objeto JSON")
    id_ = _req(d, "id", str)
    if not _ID.match(id_):
        raise InvalidInput("identificador de expediente con formato no admitido")
    try:
        material = Material(_req(d, "material", str))
    except ValueError:
        raise InvalidInput("material debe ser 'expediente' o 'laboratorio'") from None
    comps = _req(d, "comparecientes", list)
    for c in comps:
        if not isinstance(c, dict) or not _REF.match(str(c.get("ref", ""))) or not isinstance(c.get("nombre"), str):
            raise InvalidInput("compareciente mal formado")
    docs = []
    for x in _req(d, "documentos", list):
        if not isinstance(x, dict) or not all(isinstance(x.get(k), str) for k in ("id", "origen")):
            raise InvalidInput("documento mal formado")
        if "contenido" in x:
            contenido = x["contenido"]
        elif "ruta" in x and base is not None:
            contenido = _leer_relativo(base, x["ruta"])
        else:
            raise InvalidInput(f"documento {x['id']} sin contenido")
        doc = DocumentoNoConfiable(x["id"], x["origen"], contenido)
        if "sha256" in x and x["sha256"] != doc.sha256:
            # No se rechaza aquí: la discrepancia la reporta la auditoría.
            pass
        docs.append(doc)
    ids = [doc.id for doc in docs]
    if len(set(ids)) != len(ids):
        raise InvalidInput("identificadores de documento repetidos")
    afs = _req(d, "afirmaciones", list) if "afirmaciones" in d else []
    for a in afs:
        if not all(isinstance(a.get(k), str) for k in ("id", "ancla", "valor")) or not isinstance(a.get("fuentes"), list):
            raise InvalidInput("afirmación mal formada")
    di = d.get("documento_identidad")
    if di is not None and (not isinstance(di.get("mrz"), list) or not isinstance(di.get("impresos"), dict)):
        raise InvalidInput("documento de identidad mal formado")
    lista = d.get("lista_sanciones")
    if isinstance(lista, dict) and "ruta" in lista and base is not None:
        lista = _leer_relativo(base, lista["ruta"])
    origen = d.get("origen", "despacho")
    if origen not in ORIGENES:
        raise InvalidInput(f"origen debe ser uno de {ORIGENES}")
    procedencia = d.get("procedencia")
    if procedencia is not None and not isinstance(procedencia, dict):
        raise InvalidInput("procedencia mal formada")
    if origen == "externo_no_confiable" and (lista is not None or d.get("bitacora_previa")):
        raise InvalidInput("un expediente externo no puede aportar listas oficiales ni bitácoras")
    return Expediente(id_, material, str(d.get("lugar", "")), str(d.get("fecha", "")), str(d.get("objeto", "")),
                      tuple(comps), di, tuple(docs), tuple(afs), lista if isinstance(lista, str) else None,
                      tuple(d.get("bitacora_previa", [])), origen, procedencia)


def desde_archivo(ruta) -> Expediente:
    ruta = Path(ruta)
    try:
        d = json.loads(ruta.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        raise InvalidInput(f"JSON inválido: {e}") from None
    return desde_dict(d, ruta.parent)

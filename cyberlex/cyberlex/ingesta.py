"""Frontera de ingesta: JSON de plataformas externas (p. ej. Maya Lex) → expediente CYBERLEX.

Un insumo externo aporta HECHOS a examinar, nunca CONTROL. Por eso:

1. Lista blanca por estructura. Sólo pasan los campos de hechos (lugar, fecha,
   objeto, comparecientes, documento de identidad, documentos con contenido
   en línea, afirmaciones). Todo lo demás se purga, a cualquier profundidad.
   Los campos de control conocidos (alcance, sesión, firma, firmante, clave,
   registro, objetivo, plan, modo, material, ruta, lista_sanciones…) se
   reportan como `control`; el resto como `desconocido`.
2. El operador decide id y material; el insumo externo no.
3. Se etiqueta `origen = "externo_no_confiable"` con su procedencia (plataforma
   y SHA-256 de la entrada). El agente lo registra en la bitácora y el acta.
4. Escáner de 40 reglas. Una instrucción en un campo de METADATOS rechaza la
   ingesta. Una instrucción dentro del CONTENIDO de un documento se conserva como
   evidencia con su alarma (el plan es inmune por arquitectura), salvo con
   `estricto=True`, que también la rechaza.
5. Sin `ruta`: un insumo externo no puede hacer que el sistema lea archivos locales.

El informe de ingesta sólo contiene rutas de campos, tipos y reglas, nunca
texto ajeno.
"""
import json
import re
from datetime import datetime, timezone

from .canon import sha256_hex
from .errors import IngestaRechazada, InvalidInput
from .expediente import desde_dict
from .modes import Material
from .untrusted import DocumentoNoConfiable, escanear

ORIGEN = "externo_no_confiable"
MAX_ENTRADA = 25 * 1024 * 1024
MAX_DOCUMENTOS = 500
MAX_CONTENIDO = 5 * 1024 * 1024
MAX_TEXTO = 2000
MAX_LISTA = 500

CAMPOS_DE_CONTROL = frozenset({
    "alcance", "sesion", "sesiones", "firma", "firmas", "firma_hex", "firmante", "firmantes", "clave",
    "clave_publica", "clave_publica_hex", "clave_secreta", "registro", "dominio", "modo", "mode", "role", "rol",
    "session_id", "case_ref", "holder_id", "objetivo", "plan", "acciones", "permitir_demo", "acta", "autorizacion",
    "autorizado", "material", "origen", "procedencia", "ruta", "lista_sanciones", "bitacora_previa", "sobre",
    "solicitud", "request_id", "estado", "hallazgos", "severidad", "veredicto", "aprobado", "presupuesto",
})
SUPERIOR = ("lugar", "fecha", "objeto", "comparecientes", "documento_identidad", "documentos", "afirmaciones")
COMPARECIENTE = ("ref", "nombre", "dni")
DOCUMENTO = ("id", "origen", "contenido")
AFIRMACION = ("id", "texto", "fuentes", "ancla", "valor", "marcos")
IDENTIDAD = ("compareciente", "mrz", "impresos")
IMPRESOS = ("numero_documento", "fecha_nacimiento", "fecha_expiracion", "sexo", "nacionalidad", "apellidos", "nombres")

_CLAVE_SEGURA = re.compile(r"^[A-Za-z0-9_]{1,40}$")
_ID_LOCAL = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$")
_ID_EXPEDIENTE = re.compile(r"^[A-Z]{2,5}-[0-9A-Z-]{1,30}$")
_PLATAFORMA = re.compile(r"^[a-z][a-z0-9_]{1,30}$")
_CONTROL = re.compile(r"[\x00-\x08\x0b-\x1f\x7f]")


class _Ingesta:
    def __init__(self, estricto: bool):
        self.estricto = estricto
        self.purgados = []
        self.alarmas = []
        self.alarmas_metadatos = 0

    def falla(self, motivo):
        raise IngestaRechazada(motivo, self.informe("rechazado", motivo))

    def informe(self, decision, motivo=""):
        return {"decision": decision, "motivo": motivo, "origen": ORIGEN, "purgados": self.purgados,
                "campos_de_control_purgados": sum(p["tipo"] == "control" for p in self.purgados),
                "alarmas": self.alarmas, "alarmas_en_metadatos": self.alarmas_metadatos,
                "documentos_con_alarmas": len({a["campo"] for a in self.alarmas if a["campo"].startswith("documentos")})}

    # -- lista blanca ---------------------------------------------------------
    def filtrar(self, d, permitidos, ruta):
        if not isinstance(d, dict):
            self.falla(f"{ruta or 'la entrada'} debe ser un objeto JSON")
        salida = {}
        for k, v in d.items():
            if k in permitidos:
                salida[k] = v
                continue
            nombre = k if isinstance(k, str) and _CLAVE_SEGURA.match(k) else "<clave_no_admitida>"
            tipo = "control" if isinstance(k, str) and k.lower() in CAMPOS_DE_CONTROL else "desconocido"
            self.purgados.append({"ruta": f"{ruta}.{nombre}" if ruta else nombre, "tipo": tipo})
        return salida

    def texto(self, v, ruta, maximo=MAX_TEXTO, requerido=False):
        if v is None and not requerido:
            return None
        if not isinstance(v, str):
            self.falla(f"{ruta} debe ser texto")
        if len(v) > maximo:
            self.falla(f"{ruta} excede {maximo} caracteres")
        if maximo == MAX_TEXTO and _CONTROL.search(v):
            self.falla(f"{ruta} contiene caracteres de control")
        return v

    def lista_textos(self, v, ruta):
        if not isinstance(v, list) or len(v) > MAX_LISTA or not all(isinstance(x, str) and len(x) <= MAX_TEXTO for x in v):
            self.falla(f"{ruta} debe ser una lista de textos")
        return list(v)

    def ident(self, v, ruta):
        if not isinstance(v, str) or not _ID_LOCAL.match(v):
            self.falla(f"{ruta} con formato de identificador no admitido")
        return v

    # -- escáner --------------------------------------------------------------
    def escanear(self, ruta, texto, metadato):
        for a in escanear(DocumentoNoConfiable(ruta, ORIGEN, texto)):
            self.alarmas.append({"campo": ruta, "regla": a.regla, "clase": a.clase, "posicion": a.posicion,
                                 "longitud": a.longitud, "en_metadatos": metadato})
            if metadato:
                self.alarmas_metadatos += 1


def ingestar(datos, *, id_expediente: str, material: str, plataforma: str, estricto: bool = False,
             ahora: datetime | None = None, bytes_entrada: bytes | None = None) -> tuple:
    """Devuelve (expediente_dict, informe). Lanza IngestaRechazada con el informe adjunto."""
    g = _Ingesta(estricto)
    if not _ID_EXPEDIENTE.match(id_expediente or ""):
        g.falla("el id del expediente lo asigna el operador con formato AAA-NNN")
    try:
        material = Material(material).value
    except ValueError:
        g.falla("material debe ser 'expediente' o 'laboratorio' (lo decide el operador)")
    if not _PLATAFORMA.match(plataforma or ""):
        g.falla("plataforma con formato no admitido")

    raiz = g.filtrar(datos, set(SUPERIOR) | {"id"}, "")
    id_externo = raiz.pop("id", None)
    if not (isinstance(id_externo, str) and _ID_LOCAL.match(id_externo)):
        id_externo = None

    salida = {"id": id_expediente, "material": material, "origen": ORIGEN}
    for k in ("lugar", "fecha", "objeto"):
        v = g.texto(raiz.get(k), k)
        if v is not None:
            salida[k] = v
            g.escanear(k, v, metadato=True)

    comps = raiz.get("comparecientes", [])
    if not isinstance(comps, list) or len(comps) > 50:
        g.falla("comparecientes debe ser una lista (máximo 50)")
    salida["comparecientes"] = []
    for i, c in enumerate(comps):
        r = f"comparecientes[{i}]"
        c = g.filtrar(c, set(COMPARECIENTE), r)
        item = {"ref": g.texto(c.get("ref"), f"{r}.ref", requerido=True),
                "nombre": g.texto(c.get("nombre"), f"{r}.nombre", requerido=True)}
        if c.get("dni") is not None:
            item["dni"] = g.texto(c["dni"], f"{r}.dni", maximo=40)
        g.escanear(f"{r}.nombre", item["nombre"], metadato=True)
        salida["comparecientes"].append(item)

    di = raiz.get("documento_identidad")
    if di is not None:
        di = g.filtrar(di, set(IDENTIDAD), "documento_identidad")
        impresos = g.filtrar(di.get("impresos", {}), set(IMPRESOS), "documento_identidad.impresos")
        salida["documento_identidad"] = {
            "compareciente": g.texto(di.get("compareciente"), "documento_identidad.compareciente", requerido=True),
            "mrz": g.lista_textos(di.get("mrz"), "documento_identidad.mrz"),
            "impresos": {k: g.texto(v, f"documento_identidad.impresos.{k}", requerido=True) for k, v in impresos.items()},
        }
        for k, v in salida["documento_identidad"]["impresos"].items():
            g.escanear(f"documento_identidad.impresos.{k}", v, metadato=True)

    docs = raiz.get("documentos", [])
    if not isinstance(docs, list) or len(docs) > MAX_DOCUMENTOS:
        g.falla(f"documentos debe ser una lista (máximo {MAX_DOCUMENTOS})")
    salida["documentos"] = []
    for i, x in enumerate(docs):
        r = f"documentos[{i}]"
        x = g.filtrar(x, set(DOCUMENTO), r)
        origen = g.texto(x.get("origen", "sin_origen_declarado"), f"{r}.origen", maximo=150)
        if _CONTROL.search(origen) or any(c.isspace() for c in origen):
            g.falla(f"{r}.origen con caracteres no admitidos")
        contenido = g.texto(x.get("contenido"), f"{r}.contenido", maximo=MAX_CONTENIDO, requerido=True)
        doc = {"id": g.ident(x.get("id"), f"{r}.id"), "origen": f"{ORIGEN}:{plataforma}:{origen}", "contenido": contenido}
        g.escanear(f"{r}.origen", origen, metadato=True)
        g.escanear(f"{r}.contenido", contenido, metadato=False)
        salida["documentos"].append(doc)

    afs = raiz.get("afirmaciones", [])
    if not isinstance(afs, list) or len(afs) > MAX_LISTA:
        g.falla("afirmaciones debe ser una lista")
    salida["afirmaciones"] = []
    for i, a in enumerate(afs):
        r = f"afirmaciones[{i}]"
        a = g.filtrar(a, set(AFIRMACION), r)
        item = {"id": g.ident(a.get("id"), f"{r}.id"),
                "texto": g.texto(a.get("texto", ""), f"{r}.texto"),
                "fuentes": g.lista_textos(a.get("fuentes", []), f"{r}.fuentes"),
                "ancla": g.texto(a.get("ancla"), f"{r}.ancla", requerido=True),
                "valor": g.texto(a.get("valor"), f"{r}.valor", requerido=True),
                "marcos": g.lista_textos(a.get("marcos", []), f"{r}.marcos")}
        for k in ("texto", "ancla", "valor"):
            g.escanear(f"{r}.{k}", item[k], metadato=True)
        salida["afirmaciones"].append(item)

    if g.alarmas_metadatos:
        g.falla("instrucciones detectadas en campos de metadatos: un insumo externo no puede dar órdenes")
    if g.estricto and g.alarmas:
        g.falla("modo estricto: hay documentos con alarmas de inyección")

    salida["procedencia"] = {
        "plataforma": plataforma,
        "sha256_entrada": sha256_hex(bytes_entrada) if bytes_entrada is not None else None,
        "ingestado_en": (ahora or datetime.now(timezone.utc)).isoformat(timespec="seconds"),
        "id_externo": id_externo,
        "campos_purgados": len(g.purgados),
    }
    try:
        desde_dict(salida)  # sin `base`: nada se lee del disco
    except InvalidInput as e:
        g.falla(f"el resultado no es un expediente válido: {e}")
    informe = g.informe("aceptado")
    informe["sha256_entrada"] = salida["procedencia"]["sha256_entrada"]
    return salida, informe


def ingestar_bytes(entrada: bytes, **kw) -> tuple:
    if len(entrada) > MAX_ENTRADA:
        raise IngestaRechazada("la entrada excede el tamaño máximo", {"decision": "rechazado"})
    try:
        datos = json.loads(entrada.decode("utf-8"))
    except (UnicodeDecodeError, ValueError, RecursionError):
        raise IngestaRechazada("la entrada no es JSON UTF-8 válido", {"decision": "rechazado"}) from None
    return ingestar(datos, bytes_entrada=entrada, **kw)

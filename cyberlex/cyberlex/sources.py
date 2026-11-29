"""Fuentes, marcos citados y verificación de afirmaciones contra su fuente."""
from types import MappingProxyType

from .untrusted import normalizar

# Registro de marcos técnicos verificados. Sin proyectos de ley ni versiones
# superadas. La base jurídica de cada caso la declara el titular en el alcance.
MARCOS_VERIFICADOS = MappingProxyType({
    "ICAO-9303": "Algoritmo de dígito verificador ICAO 9303 (pesos 7-3-1), Doc 9303, 8.ª ed. (2021)",
    "RFC-3227": "RFC 3227 — Guidelines for Evidence Collection and Archiving (2002)",
    "ISO-27037": "ISO/IEC 27037:2012 — Identificación, recolección, adquisición y preservación de evidencia digital",
})

VENTANA = 60


def dominio(origen: str) -> str:
    return origen.split("://", 1)[-1].split("/", 1)[0].lower()


def registrar(documentos) -> list:
    return [{"id": d.id, "origen": d.origen, "dominio": dominio(d.origen), "sha256": d.sha256}
            for d in documentos]


def verificar_afirmacion(af: dict, textos: dict) -> dict:
    """Busca el ancla en cada fuente y comprueba si el valor la sigue.

    respaldada: el valor aparece tras el ancla · contradicha: el ancla aparece
    seguida de otro valor · sin_respaldo: la fuente no contiene el ancla.
    """
    ancla, valor = normalizar(af["ancla"]), normalizar(af["valor"])
    por_fuente = {}
    for fid in af["fuentes"]:
        if fid not in textos:
            por_fuente[fid] = "fuente_inexistente"
            continue
        t = normalizar(textos[fid])
        i = t.find(ancla)
        if i < 0:
            por_fuente[fid] = "sin_respaldo"
            continue
        ventana = t[i + len(ancla): i + len(ancla) + VENTANA]
        por_fuente[fid] = "respaldada" if valor in ventana else "contradicha"
    estados = set(por_fuente.values())
    if "contradicha" in estados:
        estado = "contradicha"
    elif "respaldada" in estados:
        estado = "respaldada"
    else:
        estado = "sin_respaldo"
    marcos_no_verificados = [m for m in af.get("marcos", []) if m not in MARCOS_VERIFICADOS]
    return {"id": af["id"], "estado": estado, "por_fuente": por_fuente,
            "marcos_no_verificados": marcos_no_verificados}

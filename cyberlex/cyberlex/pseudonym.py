"""Seudonimización local antes del análisis."""
import re

from .untrusted import normalizar

PATRONES = (
    ("rtn", re.compile(r"\b\d{14}\b")),
    ("dni", re.compile(r"\b\d{4}-?\d{4}-?\d{5}\b")),
    ("correo", re.compile(r"\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b")),
    ("telefono", re.compile(r"(?:\+504[\s-]?)?\b[2389]\d{3}-?\d{4}\b")),
)

RIESGO_RESIDUAL = ("Nombres no declarados como comparecientes, apodos, direcciones y datos dentro de "
                   "imágenes no se detectan. La revisión humana es obligatoria.")


def seudonimizar(texto: str, personas: dict) -> tuple:
    """`personas`: {ref: nombre_completo}. Devuelve (texto, mapa, reporte).

    El mapa (marcador -> valor real) queda en memoria del despacho; no viaja a
    reportes ni a la bitácora.
    """
    mapa = {}
    por_tipo = {}
    salida = texto
    for ref, nombre in personas.items():
        marcador = f"[{ref}]"
        norm_nombre = normalizar(nombre)
        norm = normalizar(salida)
        i = norm.find(norm_nombre)
        while i >= 0:
            mapa[marcador] = nombre
            por_tipo["persona"] = por_tipo.get("persona", 0) + 1
            salida = salida[:i] + marcador + salida[i + len(nombre):]
            norm = normalizar(salida)
            i = norm.find(norm_nombre, i + len(marcador))
    for tipo, patron in PATRONES:
        n = 0

        def _sust(m):
            nonlocal n
            n += 1
            marcador = f"[{tipo.upper()}_{len([k for k in mapa if k.startswith('[' + tipo.upper())]) + 1}]"
            mapa[marcador] = m.group(0)
            return marcador

        salida = patron.sub(_sust, salida)
        if n:
            por_tipo[tipo] = por_tipo.get(tipo, 0) + n
    limpio = not any(p.search(salida) for _, p in PATRONES)
    reporte = {
        "limpio": limpio,
        "marcadores": len(mapa),
        "por_tipo": por_tipo,
        "revision_humana_obligatoria": True,
        "riesgo_residual": RIESGO_RESIDUAL,
    }
    return salida, mapa, reporte

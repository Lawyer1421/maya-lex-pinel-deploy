"""Cotejo contra la EXPORTACIÓN de una lista oficial aportada por el operador.

El sistema no descarga listas por su cuenta. Una coincidencia de nombre no es
prueba de identidad.
"""
import csv
import io

from .untrusted import normalizar

MOTIVO_NO_CONSULTADA = "no se aportó la exportación de la lista oficial. El sistema no descarga listas por su cuenta."


def _clave(nombre: str) -> frozenset:
    return frozenset(normalizar(nombre).replace(",", " ").split())


def cotejar(personas: dict, lista_csv):
    """`personas`: {ref: nombre}. `lista_csv`: texto CSV con columna `nombre`, o None."""
    if lista_csv is None:
        return {"estado": "no_consultada", "motivo": MOTIVO_NO_CONSULTADA, "coincidencias": []}
    filas = list(csv.DictReader(io.StringIO(lista_csv)))
    if not filas or "nombre" not in filas[0]:
        return {"estado": "entrada_invalida", "motivo": "la exportación no tiene columna nombre", "coincidencias": []}
    claves = [_clave(f["nombre"]) for f in filas]
    coincidencias = []
    for ref, nombre in personas.items():
        k = _clave(nombre)
        if any(k and (k == c or (len(k) >= 2 and k <= c)) for c in claves):
            coincidencias.append({"ref": ref, "tipo": "coincidencia_nominal",
                                  "nota": "Una coincidencia de nombre no es prueba de identidad."})
    return {"estado": "consultada", "filas": len(filas), "coincidencias": coincidencias}

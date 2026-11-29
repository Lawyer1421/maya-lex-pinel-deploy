"""Solicitud para el canal oficial del Registro Nacional de las Personas.

El agente NO consulta el RNP. Prepara la solicitud que el despacho tramita por
el canal oficial. El resultado de esa gestión entra después como evidencia.
"""


def preparar(comparecientes: list, alcance) -> dict:
    solicitudes = [{
        "para": "Registro Nacional de las Personas (RNP) — canal oficial",
        "referencia": c["ref"],
        "solicita": "Certificación de los datos de identidad del compareciente",
        "alcance": alcance.id,
        "proposito": alcance.proposito,
    } for c in comparecientes]
    return {"tipo": "solicitud_para_canal_oficial", "no_es_resultado": True, "solicitudes": solicitudes}

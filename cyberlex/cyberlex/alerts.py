"""Hallazgos y alertas. Severidad fijada por tabla, no por el agente ni por el documento."""
from types import MappingProxyType

TABLA = MappingProxyType({
    "mrz_digito": {
        "severidad": "critico", "marcos": ["ICAO-9303", "RFC-3227"],
        "descripcion": "Dígito de control inválido en la zona de lectura mecánica",
        "impacto": "Posible alteración del documento de identidad. Suspender el acto.",
        "recomendacion": "Requerir el documento original y certificación por canal oficial.",
    },
    "mrz_visual": {
        "severidad": "alto", "marcos": ["ICAO-9303", "RFC-3227"],
        "descripcion": "Discrepancia entre los campos impresos del documento y los codificados en su zona de lectura mecánica",
        "impacto": "Posible falsedad documental. Suspender el acto hasta aclarar la discrepancia por canal oficial.",
        "recomendacion": "Requerir certificación por canal oficial e incorporarla como evidencia antes de continuar.",
    },
    "contradiccion": {
        "severidad": "alto", "marcos": ["RFC-3227"],
        "descripcion": "La afirmación {id} contradice el contenido de la fuente que la respalda",
        "impacto": "Afirmación no sostenible. No debe incorporarse a un instrumento público.",
        "recomendacion": "Corregir la afirmación o aportar la fuente correcta.",
    },
    "sancion_nominal": {
        "severidad": "alto", "marcos": [],
        "descripcion": "Coincidencia nominal de {id} en la exportación de lista oficial aportada",
        "impacto": "Una coincidencia de nombre no es prueba. Requiere confirmación por canal oficial.",
        "recomendacion": "Confirmar con identificadores oficiales antes de cualquier decisión.",
    },
})


def _hallazgo(id_, tipo, ref=""):
    t = TABLA[tipo]
    return {"id": id_, "tipo": tipo, "severidad": t["severidad"], "marcos": list(t["marcos"]),
            "descripcion": t["descripcion"].format(id=ref), "impacto": t["impacto"],
            "recomendacion": t["recomendacion"]}


def evaluar(resultados: dict, fuentes: list) -> dict:
    hallazgos, alertas = [], []
    mrz = resultados.get("mrz_coherencia")
    if mrz:
        if mrz["fallos"]:
            hallazgos.append(_hallazgo("H-MRZ-CD", "mrz_digito"))
        if mrz["discrepancias_visuales"]:
            hallazgos.append(_hallazgo("H-MRZ", "mrz_visual"))
    dominio = {f["id"]: f["dominio"] for f in fuentes}
    for c in (resultados.get("verificar_citas") or {}).get("citas", []):
        if c["estado"] == "contradicha":
            hallazgos.append(_hallazgo(f"H-{c['id']}", "contradiccion", c["id"]))
        elif c["estado"] == "respaldada":
            origenes = {dominio.get(f) for f, e in c["por_fuente"].items() if e == "respaldada"}
            if len(origenes) < 2:
                alertas.append({"tipo": "fuente_unica", "afirmacion": c["id"], "severidad": "medio",
                                "nota": "Respaldada por un solo origen; se exigen dos orígenes independientes."})
        elif c["estado"] == "sin_respaldo":
            alertas.append({"tipo": "sin_respaldo", "afirmacion": c["id"], "severidad": "medio",
                            "nota": "Ninguna fuente citada contiene la afirmación."})
        if c["marcos_no_verificados"]:
            alertas.append({"tipo": "marco_no_verificado", "afirmacion": c["id"], "severidad": "medio",
                            "nota": "Cita marcos fuera del registro de marcos verificados."})
    for co in (resultados.get("cotejar_sanciones") or {}).get("coincidencias", []):
        hallazgos.append(_hallazgo(f"H-SAN-{co['ref']}", "sancion_nominal", co["ref"]))
    return {"hallazgos": hallazgos, "alertas": alertas}

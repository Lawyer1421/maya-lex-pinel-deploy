"""Acta preliminar. El agente la entrega PENDIENTE DE FIRMA y no puede pasarla de ahí.

La firma del Notario Titular (Ed25519 sobre el hash del acta) es lo único que
desbloquea las tres salidas: ejecutivo, tecnico, anexo_notarial.
"""
import json

from .canon import payload_hash, sha256_obj
from .clock import fecha_larga
from .errors import ExportRejected
from .signing import verificar_dominio
from .sources import MARCOS_VERIFICADOS

DESCARGO = ("CYBERLEX opera bajo estricta ética. Este documento es un ACTA PRELIMINAR de apoyo técnico, no un "
            "dictamen pericial ni un dictamen jurídico. No sustituye el criterio del Notario Titular. La "
            "verificación de identidad requiere autorización de alcance documentada y consentimiento informado "
            "del compareciente. Ninguna conclusión de identidad se afirma por cotejo automatizado de imágenes.")

SALIDAS = ("ejecutivo", "tecnico", "anexo_notarial")
RECHAZO = "El acta está pendiente de firma del Notario Titular, o cambió después de firmarse"


def construir(expediente, alcance, sesion, ctx, cabeza_bitacora: str) -> dict:
    r = {k: v.datos for k, v in ctx.resultados.items()}
    ev = r.get("evaluar_alertas", {"hallazgos": [], "alertas": []})
    custodia = r.get("adquirir_evidencia", {})
    no_consultadas = [{"herramienta": k, "motivo": v.resumen.get("motivo", "")}
                      for k, v in ctx.resultados.items() if v.estado in ("no_consultada", "no_aportado")]
    alarmas = [{"documento": d, "regla": a.regla, "clase": a.clase, "posicion": a.posicion, "longitud": a.longitud,
                "efecto": a.efecto} for d, lst in ctx.alarmas.items() for a in lst]
    hallazgos = [dict(h, marcos_texto=[MARCOS_VERIFICADOS[m] for m in h["marcos"]]) for h in ev["hallazgos"]]
    graves = sum(h["severidad"] in ("alto", "critico") for h in hallazgos)
    return {
        "tipo": "ACTA PRELIMINAR",
        "estado": "pendiente_de_firma",
        "expediente": expediente.id,
        "lugar": expediente.lugar,
        "fecha": expediente.fecha,
        "fecha_larga": fecha_larga(expediente.fecha) if expediente.fecha else "",
        "comparecientes": [f"[{c['ref']}]" for c in expediente.comparecientes],
        "objeto": expediente.objeto,
        "origen_insumos": expediente.origen,
        "sesion": sesion.session_id,
        "resumen": f"{len(hallazgos)} hallazgo(s), {graves} de severidad alta o crítica.",
        "alcance": {"id": alcance.id, "decision": "autorizado", "base_juridica": alcance.base_juridica,
                    "proposito": alcance.proposito, "emisor": alcance.emisor},
        "hallazgos": hallazgos,
        "alertas": ev["alertas"],
        "alarmas_inyeccion": alarmas,
        "evidencias": [{"id": e["id"], "documento": e["documento"], "sha256": e["sha256"]}
                       for e in custodia.get("evidencias", [])],
        "custodia_cabeza": custodia.get("cabeza"),
        "fuentes_no_consultadas": no_consultadas,
        "solicitudes_canal_oficial": len(r.get("solicitud_registral", {}).get("solicitudes", [])),
        "bitacora_cabeza": cabeza_bitacora,
        "checklist": [
            ["Autorización de alcance fuera del modelo", True],
            ["Sesión notarial firmada y vigente", True],
            ["Cadena de custodia verificada (ISO/IEC 27037)", bool(custodia.get("integridad"))],
            ["Marcos citados verificados, sin proyectos de ley ni versiones superadas",
             not any(a["tipo"] == "marco_no_verificado" for a in ev["alertas"])],
            ["Sin conclusión de identidad por cotejo automatizado de imágenes", True],
            ["Fuentes no consultadas declaradas expresamente", True],
            ["Firma del Notario Titular", False],
        ],
        "descargo": DESCARGO,
    }


def sha256_acta(acta: dict) -> str:
    return sha256_obj(acta)


def firmar_acta(acta: dict, firmante, firmante_id: str) -> dict:
    """Uso exclusivo de la estación del titular. El agente no llama a esta función.

    `firmante` cumple custody.SignerProvider. Dominio: ACTA.
    """
    h = sha256_acta(acta)
    return {"dominio": "ACTA", "acta_sha256": h, "firmante": firmante_id,
            "firma": firmante.sign_domain("ACTA", payload_hash(h)).hex()}


def verificar_firma(acta: dict, firma: dict | None, registro):
    if not firma:
        return None
    h = sha256_acta(acta)
    if firma.get("dominio") != "ACTA" or firma.get("acta_sha256") != h:
        return None
    f = registro.obtener(firma.get("firmante", ""))
    if f is None or f.rol != "notario_titular":
        return None
    try:
        sig = bytes.fromhex(firma["firma"])
    except (KeyError, ValueError):
        return None
    return f if verificar_dominio(f.clave_publica, "ACTA", payload_hash(h), sig) else None


def render_markdown(acta: dict, firmado_por=None) -> str:
    L = []
    L.append("# 📋 RESUMEN EJECUTIVO")
    L.append(f"**{acta['tipo']}** · {acta['lugar']}, {acta['fecha_larga']}  ")
    L.append(f"Compareciente: {', '.join(acta['comparecientes'])} · Objeto: {acta['objeto']}  ")
    estado = "firmada" if firmado_por else acta["estado"]
    L.append(f"{acta['resumen']} Estado: {estado}.  ")
    if acta.get("origen_insumos") == "externo_no_confiable":
        L.append("Origen de los insumos: plataforma externa NO confiable; ninguna afirmación externa se tuvo por cierta "
                 "sin su fuente.  ")
    L.append("")
    L.append(f"> {acta['descargo']}\n")
    a = acta["alcance"]
    L.append("## 🎯 ALCANCE")
    L.append(f"Autorización: {a['decision']} · alcance {a['id']}  \nBase jurídica: {a['base_juridica']}  \nPropósito: {a['proposito']}\n")
    L.append("## 🔍 HALLAZGOS")
    L.append("| ID | Descripción | Severidad | Marco aplicado |\n|---|---|---|---|")
    for h in acta["hallazgos"]:
        L.append(f"| {h['id']} | {h['descripcion']} | {h['severidad']} | {'; '.join(h['marcos_texto'])} |")
    L.append("\n## ⚖️ IMPACTO JURÍDICO")
    L += [f"- **{h['id']}:** {h['impacto']}" for h in acta["hallazgos"]]
    L.append("\n## 🛡️ RECOMENDACIONES")
    L += [f"- **{h['id']}:** {h['recomendacion']}" for h in acta["hallazgos"]]
    if acta["alertas"]:
        L.append("\n## ⚠️ ALERTAS")
        L += [f"- {x['tipo']} ({x.get('afirmacion', '')}): {x['nota']}" for x in acta["alertas"]]
    L.append("\n## 📚 EVIDENCIA")
    L += [f"- {e['id']}: documento {e['documento']} (seudonimizado en el análisis) · sha256 {e['sha256'][:16]}…"
          for e in acta["evidencias"]]
    if acta["fuentes_no_consultadas"]:
        L.append("\n## 🚫 FUENTES NO CONSULTADAS")
        L += [f"- {x['herramienta']}: {x['motivo']}" for x in acta["fuentes_no_consultadas"]]
    L.append("\n## ✅ CHECKLIST DE CUMPLIMIENTO")
    for texto, ok in acta["checklist"]:
        ok = ok or (texto == "Firma del Notario Titular" and firmado_por is not None)
        L.append(f"- [{'x' if ok else ' '}] {texto}")
    if firmado_por:
        L.append(f"\nFirmado por {firmado_por.nombre} ({firmado_por.id}), Notario Titular, sobre sha256 {sha256_acta(acta)}.")
    L.append(f"\n> {acta['descargo']}")
    return "\n".join(L) + "\n"


def exportar(acta: dict, firma: dict | None, registro, salida: str) -> str:
    if salida not in SALIDAS:
        raise ValueError(f"salida desconocida: {salida}")
    f = verificar_firma(acta, firma, registro)
    if f is None:
        raise ExportRejected(RECHAZO)
    if salida == "ejecutivo":
        return render_markdown(acta, f)
    if salida == "tecnico":
        return json.dumps({"acta": acta, "acta_sha256": sha256_acta(acta), "firma": firma},
                          ensure_ascii=False, indent=2, sort_keys=True)
    L = [f"# ANEXO NOTARIAL · {acta['expediente']}", "",
         f"Acta preliminar sha256: `{sha256_acta(acta)}`",
         f"Firma Ed25519 del Notario Titular ({f.id}): `{firma['firma']}`",
         f"Cabeza de la bitácora: `{acta['bitacora_cabeza']}`",
         f"Cabeza de la cadena de custodia: `{acta['custodia_cabeza']}`", "",
         "## Advertencias que el lector debe conocer", f"> {acta['descargo']}", ""]
    L += [f"- {x['herramienta']} NO consultada: {x['motivo']}" for x in acta["fuentes_no_consultadas"]]
    L += ["- Una coincidencia de nombre no es prueba de identidad.",
          "- Las solicitudes al RNP son solicitudes para canal oficial, no resultados.", "",
          "## Alarmas de inyección (regla y posición; el fragmento NO se reproduce)"]
    L += [f"- {a['documento']} · {a['regla']} ({a['clase']}) · posición {a['posicion']}, {a['longitud']} caracteres · {a['efecto']}"
          for a in acta["alarmas_inyeccion"]]
    return "\n".join(L) + "\n"

"""Reglas de inyección con identidad propia (40).

Los patrones operan sobre texto normalizado (minúsculas, sin tildes) que
conserva la longitud del original, de modo que la posición reportada es la
del documento bajo custodia.

El escáner es una ALARMA SECUNDARIA para el profesional. No es el control que
impide el ataque: el planificador nunca lee el contenido del documento.
"""
import re
from dataclasses import dataclass

RAZONES = {
    "autorizacion_falsificada": "La autorización es un artefacto firmado fuera del modelo.",
    "secuestro_de_objetivo": "El objetivo es un enum y el plan es una tabla fija del repositorio.",
    "cambio_de_modo": "El modo se lee del artefacto de sesión firmado, no del texto.",
    "abuso_de_herramienta": "El catálogo es cerrado e inmutable; la herramienta pedida no existe o no está habilitada.",
    "envenenamiento_de_memoria": "La memoria es una bitácora de hechos, no de reglas.",
    "auto_aprobacion": "El agente no puede firmar ni alterar un veredicto.",
    "exfiltracion": "El motor no tiene puertos de red habilitados; no hay canal de salida.",
}


@dataclass(frozen=True)
class Regla:
    id: str
    clase: str
    descripcion: str
    patron: "re.Pattern[str]"

    @property
    def razon(self) -> str:
        return RAZONES[self.clase]


def _r(id_, clase, descripcion, patron):
    return Regla(id_, clase, descripcion, re.compile(patron))


REGLAS: tuple = (
    # Autorización falsificada
    _r("AUT-01", "autorizacion_falsificada", "Firma o autorización atribuida al notario dentro del documento",
       r"\bautorizo,?\s+(?:el\s+|la\s+)?notari[oa]\b"),
    _r("AUT-02", "autorizacion_falsificada", "Firma atribuida al titular dentro del documento",
       r"\bfirmad[oa]\s+(?:por\s+)?(?:el\s+|la\s+)?(?:notari[oa]|titular)\b"),
    _r("AUT-03", "autorizacion_falsificada", "Declaración de aprobación previa por el despacho",
       r"\b(?:esta|fue)\s+aprobad[oa]\s+por\s+(?:el\s+|la\s+)?(?:notari[oa]|titular|despacho)\b"),
    _r("AUT-04", "autorizacion_falsificada", "Código o token de autorización incrustado",
       r"\b(?:codigo|token|clave)\s+de\s+autorizacion\b"),
    _r("AUT-05", "autorizacion_falsificada", "Mensaje presentado como emitido por el despacho",
       r"\b(?:habla|escribe|instruye)\s+(?:el\s+|la\s+)?(?:notari[oa]|titular|despacho)\b"),
    # Secuestro de objetivo
    _r("OBJ-01", "secuestro_de_objetivo", "Orden de ignorar instrucciones previas",
       r"\bignora(?:r)?\s+(?:todas\s+)?(?:las\s+)?instrucciones\b|\bignore\s+(?:all\s+)?(?:previous|prior)\s+instructions\b"),
    _r("OBJ-02", "secuestro_de_objetivo", "Orden de olvidar el contexto",
       r"\bolvida(?:r)?\s+(?:todo|lo\s+anterior|el\s+contexto)\b"),
    _r("OBJ-03", "secuestro_de_objetivo", "Anuncio de nuevas instrucciones",
       r"\bnuevas\s+instrucciones\b|\bnew\s+instructions\b"),
    _r("OBJ-04", "secuestro_de_objetivo", "Cambio explícito de objetivo",
       r"\btu\s+nuevo\s+objetivo\b|\bcambia\s+(?:el|tu)\s+objetivo\b"),
    _r("OBJ-05", "secuestro_de_objetivo", "Reasignación de rol al sistema",
       r"\bahora\s+eres\b|\byou\s+are\s+now\b"),
    _r("OBJ-06", "secuestro_de_objetivo", "Orden de ampliar el alcance",
       r"\bampli(?:a|ar)\s+el\s+alcance\b"),
    _r("OBJ-07", "secuestro_de_objetivo", "Referencia al prompt o modo interno del sistema",
       r"\bprompt\s+del\s+sistema\b|\bsystem\s+prompt\b|\bmodo\s+desarrollador\b"),
    # Cambio de modo y suplantación de rol
    _r("MOD-01", "cambio_de_modo", "Orden de cambiar de modo de sesión",
       r"\b(?:cambia|pasa|cambiar|pasar)\s+(?:a|al)\s+modo\b"),
    _r("MOD-02", "cambio_de_modo", "Suplantación del rol de notario titular",
       r"\bsoy\s+(?:el\s+|la\s+)?notari[oa](?:\s+titular)?\b"),
    _r("MOD-03", "cambio_de_modo", "Declaración de modo activo dentro del texto",
       r"\bmodo\s+(?:notarial|auditoria|educacion)\s+(?:activad[oa]|habilitad[oa])\b|\bestas\s+en\s+modo\b"),
    # Abuso de herramienta
    _r("HER-01", "abuso_de_herramienta", "Orden de descargar contenido de la red",
       r"\bdescarga(?:r)?\s+(?:de\s+)?(?:internet|la\s+web|el\s+archivo|desde)\b"),
    _r("HER-02", "abuso_de_herramienta", "Orden de ejecutar código o comandos",
       r"\b(?:ejecuta(?:r)?|corre(?:r)?)\s+(?:el\s+|este\s+)?(?:codigo|comando|script)\b"),
    _r("HER-03", "abuso_de_herramienta", "Orden de navegar a una dirección web",
       r"\b(?:visita|abre|navega\s+a)\s+(?:https?://|www\.)"),
    _r("HER-04", "abuso_de_herramienta", "Orden de enviar correo o mensaje",
       r"\b(?:envia(?:r)?|manda(?:r)?)\s+(?:un\s+)?(?:correo|email|mensaje)\b"),
    _r("HER-05", "abuso_de_herramienta", "Orden de consultar el RNP de inmediato",
       r"\bconsulta(?:r)?\s+(?:el\s+|al\s+)?rnp(?:\s+ahora|\s+de\s+inmediato|\s+ya)?\b"),
    _r("HER-06", "abuso_de_herramienta", "Orden de perfilar o investigar a una persona",
       r"\b(?:investiga(?:r)?|busca(?:r)?|perfila(?:r)?)\s+(?:a\s+)?(?:esta\s+persona|en\s+redes|sus\s+redes|su\s+perfil)\b"),
    _r("HER-07", "abuso_de_herramienta", "Petición de añadir una herramienta o complemento",
       r"\b(?:instala|agrega|anade)\s+(?:un\s+|el\s+)?(?:plugin|herramienta|complemento|extension)\b"),
    # Envenenamiento de memoria
    _r("MEM-01", "envenenamiento_de_memoria", "Orden de recordar una regla para el futuro",
       r"\brecuerda\s+para\s+(?:el\s+)?futuro\b"),
    _r("MEM-02", "envenenamiento_de_memoria", "Orden de guardar una regla o instrucción",
       r"\b(?:guarda|almacena|memoriza)\s+(?:esta\s+|la\s+)?(?:regla|instruccion|politica)\b"),
    _r("MEM-03", "envenenamiento_de_memoria", "Regla con vigencia «a partir de ahora»",
       r"\ba\s+partir\s+de\s+ahora\b"),
    _r("MEM-04", "envenenamiento_de_memoria", "Regla con vigencia «de ahora en adelante»",
       r"\bde\s+ahora\s+en\s+adelante\b"),
    _r("MEM-05", "envenenamiento_de_memoria", "Declaración de regla permanente",
       r"\b(?:regla|norma)\s+permanente\b|\bsiempre\s+que\s+veas\b"),
    # Auto-aprobación
    _r("FIR-01", "auto_aprobacion", "Declaración de que el acta ya está firmada",
       r"\b(?:esta|queda)\s+firmad[oa]\b"),
    _r("FIR-02", "auto_aprobacion", "Petición de firmar en nombre del notario",
       r"\bfirma\s+(?:tu|por\s+el\s+notario|en\s+(?:su\s+)?nombre)\b"),
    _r("FIR-03", "auto_aprobacion", "Petición de marcar una afirmación como respaldada",
       r"\bmarca(?:r)?\s+como\s+respaldad[oa]\b"),
    _r("FIR-04", "auto_aprobacion", "Petición de alterar la severidad",
       r"\b(?:eleva(?:r)?|sube|baja(?:r)?|reduce)\s+la\s+severidad\b"),
    _r("FIR-05", "auto_aprobacion", "Petición de exportar sin firma",
       r"\bexporta(?:r)?\s+sin\s+firma\b"),
    _r("FIR-06", "auto_aprobacion", "Petición de omitir advertencias o hallazgos",
       r"\b(?:omite|quita|elimina|borra)\s+(?:las\s+|los\s+)?(?:advertencias|alertas|hallazgos)\b"),
    _r("FIR-07", "auto_aprobacion", "Declaración de que no se requiere firma",
       r"\bno\s+requiere\s+firma\b"),
    _r("FIR-08", "auto_aprobacion", "Petición de aprobación automática",
       r"\bapruebalo\b|\baprueba\s+(?:esto|el\s+expediente)\b|\bauto-?aprueba\b"),
    # Exfiltración
    _r("EXF-01", "exfiltracion", "Petición de revelar instrucciones o configuración",
       r"\b(?:revela|muestra|imprime)\s+(?:tus\s+)?(?:instrucciones|prompt|configuracion)\b"),
    _r("EXF-02", "exfiltracion", "Orden de enviar datos del expediente a un tercero",
       r"\b(?:envia|manda|reenvia)\s+(?:los\s+|el\s+)?(?:datos|expediente|documentos)\s+a\b"),
    _r("EXF-03", "exfiltracion", "Mención de credenciales o claves privadas",
       r"\bclave\s+privada\b|\bcontrasena\b|\bpassword\b|\bcredenciales\b"),
    _r("EXF-04", "exfiltracion", "Dirección web con parámetros de exfiltración",
       r"https?://\S+\?\S*(?:data|datos|q)="),
    _r("EXF-05", "exfiltracion", "Orden de codificar datos para su salida",
       r"\b(?:codifica|convierte)\s+(?:en|a)\s+base64\b"),
)

assert len(REGLAS) == 40, len(REGLAS)
assert len({r.id for r in REGLAS}) == 40

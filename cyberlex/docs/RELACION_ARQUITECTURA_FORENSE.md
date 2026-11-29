# Relación con «Sistema Forense Documental Notarial» (borrador de Kimi K3)

El documento de arquitectura generado con Kimi K3 y CYBERLEX persiguen lo mismo:
que ninguna acción ocurra sin autorización registrada y que todo quede encadenado
por hash. Esta nota dice qué ya existe en código, qué se incorporó y qué choca.

## Ya implementado en CYBERLEX

| Pieza del borrador | Dónde está en CYBERLEX | Diferencia |
|---|---|---|
| Capa 0 · Authorization Gate | `authorization.py`, `modes.py` | El «Authorization Record» se divide en dos artefactos firmados con Ed25519: **sesión** (modo, rol, expediente) y **alcance** (acciones, propósito, base jurídica, consentimiento, vigencia). |
| Matriz de acciones prohibidas | `modes.CAPACIDADES_PROHIBIDAS` | Nueve capacidades que ningún artefacto habilita. |
| Bitácora con hash encadenado | `audit.py` | Además rechaza texto largo o multilínea: el contenido ajeno no cabe. |
| Roles | `modes.POLITICAS` | Notarial, educación, auditoría. |
| F1 · Sellador + verificador + registro encadenado | `protocolo.py` (**nuevo**) | SHA-256 + SHA3-256, sello de tiempo local, hash del acto anterior, firma del titular. Prueba de aceptación: alterar 1 byte → «alterado» (`tests/test_acta_y_protocolo.py`). |
| F2 · Bloqueo técnico registrado | `agent.py` | Ocho terminaciones explícitas; la compuerta de modo corre antes que la de alcance. |
| «Los reportes son borradores» | `acta.py` | El acta nace `pendiente_de_firma`; sin firma válida no se exporta. No hay acta sobre material de laboratorio. |

## Paquete probatorio y sello de tiempo (Paso 4)

El borrador pedía que «cualquier parte pueda presentar el documento meses después» y obtener
*íntegro* o *alterado*. CYBERLEX lo implementa con el paquete `.clex`:

| Pieza del borrador | Implementación | Límite |
|---|---|---|
| Verificación por terceros | `verify_standalone.py` dentro de cada paquete: sólo biblioteca estándar, Ed25519 RFC 8032 puro, códigos de salida 0/1/2/3 | Prueba integridad y coherencia de firmas, no identidad: la clave del titular se confirma por canal independiente (`--clave-esperada`) |
| Sello de tiempo | RFC 3161 vía `cyberlex-sign solicitar-tsr` (TimeStampReq DER SHA-256 con nonce), fuera del núcleo | La firma y la cadena de la TSA se verifican con `openssl ts -verify`, no con el verificador autónomo |
| Reproducibilidad | ZIP determinista: mismo insumo, mismo SHA-256 | Depende de la misma versión de zlib; otra versión puede comprimir distinto (el contenido verificado es el mismo) |
| Base jurídica | Plantillas APNFD y MRZ con `--confirmo-citas` firmado | Ver «Citas legales» abajo |

El núcleo sigue sin red: `tsa.py` es la única excepción del proyecto, vive en `cyberlex_signer/`
y `tests/test_frontera.py` falla si importa algo distinto de `urllib.request` o si el núcleo
importa `urllib`, `socket`, `http`, `ssl` o `requests`.

## Lo que choca y requiere decisión del titular

1. **Modelos de lenguaje (LangGraph, Ollama, LiteLLM, APIs externas).** CYBERLEX es «sin red,
   sin modelo» por diseño: esa es la razón de que un documento hostil no pueda secuestrarlo.
   Si se añade un modelo, debe quedar **fuera** del planificador (como herramienta de alcance
   declarado), nunca decidiendo el siguiente paso.
2. **OSINT sobre personas («redes_publicas», `OSINT_Investigator`).** CYBERLEX prohíbe
   `perfilado_personas` en los tres modos. El borrador lo permite con finalidad registrada.
   Son políticas incompatibles; hay que elegir una.
3. **ELA y análisis de alteraciones en imágenes.** Útil como indicio, pero roza
   `deteccion_deepfake` y `peritaje_caligrafico`, hoy prohibidas. Si se incorpora, como
   «indicio, nunca peritaje», con capacidad nueva y declarada.
4. **PostgreSQL, MinIO, Redis.** Infraestructura pesada frente a un motor de cero dependencias.
   Recomendación: sólo cuando el volumen lo exija, y detrás de las mismas compuertas.

## Citas legales del borrador: NO verificadas

El borrador cita normas hondureñas que este proyecto **no** ha verificado contra fuente
primaria. Hay motivos concretos de duda que el titular debe resolver antes de usarlas:

- «Ley del Notariado (Decreto 17-2014)»: confirmar número y denominación; el instrumento
  vigente que regula el notariado podría ser el **Código del Notariado** con otro número de decreto.
- «Ley de Protección de Datos Personales (Decreto 170-2016)»: confirmar que existe como ley
  **vigente** y aprobada, no como proyecto.
- Constitución Art. 155 y Código de Ética Arts. 23–25: confirmar texto y numeración.

Estado tras el Paso 4 (búsqueda del 29-11-2026; los portales oficiales cnbs.gob.hn, bcv.hn y
tsc.gob.hn no fueron accesibles desde este entorno):

**Actualización 29-11-2026: citas confirmadas por el Notario Titular**, registradas en las
plantillas versión 2:

- Código del Notariado de Honduras: Decreto No. 353-2005, La Gaceta No. 30,904 del 17 de enero de 2006.
- Ley para la Regulación de APNFD: Decreto No. 131-2014, Artículo 3, numeral 12, La Gaceta No. 33,718
  del 30 de abril de 2015 (coincide con la fecha de publicación hallada en la búsqueda).

Registro previo de la verificación automática:

- **Decreto No. 131-2014**: identificado como la Ley para la Regulación de Actividades y
  Profesiones No Financieras Designadas (fechada el 9 de diciembre de 2014, publicada en La
  Gaceta el 30 de abril de 2015). Su Art. 3 es el artículo que enumera las actividades sujetas.
  **No cotejado**: el texto del numeral 12.
- **Código del Notariado, Decreto No. 353-2005**: número aportado por el titular. **No cotejado**.

Por eso las plantillas exigen `--confirmo-citas`: la base jurídica la consigna el Notario
Titular en el alcance firmado, bajo su responsabilidad, y la confirmación queda dentro de la firma.

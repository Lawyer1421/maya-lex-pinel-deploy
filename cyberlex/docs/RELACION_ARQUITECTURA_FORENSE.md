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

Por eso CYBERLEX no escribe normas en el código: la base jurídica la consigna el Notario
Titular en el alcance firmado, bajo su responsabilidad.

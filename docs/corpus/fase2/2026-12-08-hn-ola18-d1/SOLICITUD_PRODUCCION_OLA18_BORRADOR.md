# Solicitud de paso a producción · OLA 18 · Ley de la Jurisdicción de lo Contencioso Administrativo (D.189-87) · FIRMADA POR EL CLO (2026-12-09), SIN AUTORIZAR EJECUCIÓN

**ESTADO: SOLICITUD FIRMADA POR EL CLO EL 2026-12-09. NO AUTORIZA EJECUCIÓN EN PRODUCCIÓN (ver §8).** Producción (`thgrhueckkjdutjvcufp`) y paso 99: **sin autorizar**. A 2026-12-09 **C1 a C7 están cumplidas**; **C8 y C9 siguen pendientes** (C8: PR de código R4 sin hacer; mientras tanto las filas operan como CONTEXT, ver §3) y falta la auditoría DevOps de C3/C4 y la orden expresa posterior del CLO.

## 1. Objeto

Solicitar la autorización expresa del CLO para cargar en producción, como V5, el lote `OLA18_JCA_1987_01` definido en el [pliego D5–D8 (firmado el 2026-12-09)](PLIEGO_D5_D8_JCA_OLA18_BORRADOR.md): **145 filas** del instrumento `HN:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO`, `materia 10_LEYES_REGLAMENTOS`, `revision_pendiente = false`.

## 2. Desglose exacto (145 = 133 PRIMARY vigentes + 12 CONTEXT no vigentes)

| Grupo | Filas | `es_norma_vigente` | Rol |
|---|---:|:-:|---|
| Artículos sin reforma conocida (123) | 123 | true | PRIMARY (`TRUE_PRESUNTA`, `vigente_desde = 1988-07-01`) |
| Art. 4(a): texto original de 1987 con constancia `REFORMA_PENDIENTE_D161_2000` (R1-JCA) | 1 | true | PRIMARY |
| Reformados con texto vigente: arts. 1, 34, 45, 47, 76, 82, 100, 124 (D.266-2013) y 66 (Cód. Tributario art. 211) | 9 | true | PRIMARY (constancia `REFORMA_TEXTO_VIGENTE`) |
| **Subtotal PRIMARY** | **133** | | |
| Históricas `…-TEXTO-1987` de esos 9 artículos (sin `num_articulo_norm`; constancia `SUSTITUCION_POR_REFORMA`) | 9 | false | CONTEXT |
| Arts. 39 y 50: superados, texto vigente completo no disponible (constancia `SUPERADO_TEXTO_VIGENTE_NO_DISPONIBLE`, R6-JCA) | 2 | false | CONTEXT |
| Art. 94: derogado por el art. 123 de la Ley sobre Justicia Constitucional (constancia `DEROGACION_EXPRESA_LJC`) | 1 | false | CONTEXT |
| **Subtotal CONTEXT** | **12** | | |

136 números de artículo distintos (1–136); 9 filas sin número (las históricas). El art. 4(a) es el **único** PRIMARY con una redacción conocida como reformada pendiente: se carga la de 1987 con su constancia.

## 3. Condiciones previas

| # | Condición | Estado a 2026-12-09 |
|---|---|---|
| C1 | Fuente y D1–D4 firmadas (cotejo 33/33 páginas, dictamen de constancias) | **Cumplida** (2026-12-08) |
| C2 | D5–D8 firmadas (línea **Estado** «D1–D8 FIRMADAS») | **Cumplida** (2026-12-09) |
| C3 | Paquete V5 con huellas completas | **Cumplida** (`scripts/olas/ola18-ljca.ts`; manifiesto `958d01232b62b2cb75b1a5203b5475443381f2295251a09df1684fbfac65a379`; huellas idénticas en árbol de trabajo y exportación LF; regenerado de nuevo el 2026-12-09 con el mismo manifiesto) |
| C4 | Ensayo PGlite superado | **Superado: 38 comprobaciones** |
| C5 | Carga en staging (pasos 1–4) por el operador | **Cumplida** (2026-12-09: `OK: pasos completados`, paso 99 excluido) |
| C6 | Auditoría de solo lectura de staging | **Cumplida** (2026-12-09 ~22:13 UTC): 1,449 filas (145 + 100 + 1,204 ajenas con huella `50bb426151885f366c3a0ea492b8ed71`), lote en `V4`, `sha_ok` y embedding 145/145; salida cruda con marca de tiempo, `md5(prosrc)` de v2/v3 y línea base de `feature_flags` en [INFORME_AUDITORIA_C6_STAGING_OLA18.md](INFORME_AUDITORIA_C6_STAGING_OLA18.md); SQL exacto en [C6_AUDITORIA_STAGING_SOLO_LECTURA.sql](C6_AUDITORIA_STAGING_SOLO_LECTURA.sql) |
| C7 | Reservas R1-JCA, R2-JCA, R3-JCA, R5-JCA y R6-JCA con su alcance acotado | **Cumplida** en el pliego (R1/R2/R3/R5/R6 abiertas y documentadas en la metadata) |
| C8 | PR de código R4 (registro del instrumento) | **Pendiente (CLO 2026-12-09: ambos instrumentos (`LEY_INQUILINATO` y `LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO`) quedan **pendientes de registro** en `lib/legal-retrieval/` (PR R4); mientras tanto operan en modo fail-closed (`SIN_INSTRUMENT_ID`) como `CONTEXT`, y el impacto de desplazamiento en la búsqueda semántica se medirá en la batería en vivo posterior al despliegue.).** Inspección de solo lectura (2026-12-09): `LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO` **no está registrada** en `lib/legal-retrieval/`; hace falta un PR de código posterior (R4) y su alta en `verificar-firmadas.ts`. **Mientras ese registro no se complete, `clasificarFragmentoClo` falla cerrado (`SIN_INSTRUMENT_ID`): las 145 filas ingresadas operan solo como `CONTEXT`, no pueden ser fundamento (PRIMARY) y no alteran la clasificación de los demás instrumentos.** No se midió aquí el posible desplazamiento de candidatos de otros instrumentos en la búsqueda semántica; se confirma con la batería en vivo tras el despliegue (precedente OLA 15–16). Detalle en el informe C6, §8 |
| C9 | Respaldo en producción antes del paso 1 (paso 0 del paquete) | **Pendiente** (parte del paquete) |

## 4. Huellas SHA-256 del paquete (las que el ejecutor exige citar)

| Destino | Paso | Archivo | SHA-256 | Firma |
|---|---:|---|---|---|
| — | — | `manifiesto_paquete.json` | `958d01232b62b2cb75b1a5203b5475443381f2295251a09df1684fbfac65a379` | — |
| staging | 1 | `01_insert_staging.sql` | `b0219e206ce81f1ec099d6cdbcc7222b4dae832874ce9a22f1c12bef01052345` | no |
| staging | 2 | `02_embeddings_staging.sql` | `9dd92c7029560ed9739929f49a4180f560f5ff0eeb33919fb3a93c807687413d` | no |
| staging | 3 | `03_verificacion_staging.sql` | `3b4d6ab086bfb5d03f7e02fec89f3f41f43a454faa82be592194f4e7133bbb5d` | no |
| staging | 4 | `04_visibilidad_v4_staging.sql` | `edeba3c090dfe3a5f8f3c8998c85decdc7107a3c6d10f0cfe9562d63417b493b` | sí |
| prod | 0 | `00_precheck_y_respaldo_prod.sql` | `30369dabb4853233162ca96fb48aa5a25aedc990aef8404713c647d319cceedd` | sí |
| prod | 1 | `01_datos_prod.sql` | `e6b4975d90c000e412d96a5c4cf194ab400bf978a36f521ecad375eb3c8fd9c0` | sí |
| prod | 2 | `02_embeddings_prod.sql` | `4da3699563b9a90c821b239f1954dedf990509d3026d690d8ce7788016c92ef9` | sí |
| prod | 3 | `03_activacion_v5_prod.sql` | `3465690402f590b12d23a2fd94ee65cc05f47d1932b9a867307c80339f83d51a` | sí |
| prod | 99 | `99_reversion_prod.sql` (**sin autorizar**) | `06fa69e0fcef8c158128733b9fa6cf00df1f19201823c00d564a2c482990fd28` | sí |
| — | — | `rows.jsonl` | `c5e2ee9ef0009244dda53cb56117b92ced5c2cc4cd50db1d89074ca62581189a` | — |
| — | — | `ejecutar_prod.ps1` | `a051fd6e3568aa045aed7488634c4cb604a0f2f9e60d768894522271e868db11` | — |
| — | — | `manifiesto_articulos_V5.json` | `00ad58548440808bc61de4588b7678bfcda56723d7d532cce44490fc2184491b` | — |

## 5. Qué se escribiría (solo cuando se autorice; descripción, sin SQL)

1. **Paso 0:** verificación previa (el lote no existe en producción) y respaldo `biblioteca_vectores_ola18_jca_1987_01_backup`.
2. **Paso 1:** 145 filas del lote, con el esquema de metadata de las OLA 13 a 17.
3. **Paso 2:** sus embeddings (384 dimensiones).
4. **Paso 3:** activación V5 y postcondiciones (145 visibles; 133 PRIMARY vigentes; 12 CONTEXT no vigentes; 0 derogados PRIMARY; 9 históricas sin número). Cualquier otra cifra aborta.
5. Sin cambios en otros instrumentos ni en filas existentes. Producción hoy (2026-12-09 ~22:13 UTC): 92,413 filas, 0 de este lote.

## 6. Verificación posterior (solo lectura)

Conteos y huellas fila a fila contra el manifiesto; embeddings; las 9 históricas y los arts. 39, 50 y 94 no salen por número ni por la búsqueda de vigentes; tras el PR R4, los 133 vigentes se recuperan por la ruta exacta y la semántica; las demás OLA no cambian (`verificar-firmadas.ts` pasa a 18/18 con el alta del lote, junto con la OLA 17 si ya está cargada).

## 7. Reversión y límites

**Paso 99** (borrar solo las filas del lote): **sin autorizar**, solo por orden expresa del CLO.

**Qué no hace esta solicitud.**

No escribe en ninguna base de datos; no usa `/api/chat` ni `/api/rag`; no toca `feature_flags`; no declara vigente oficialmente ningún artículo; no conoce `DATABASE_URL`; no incluye merge alguno (los PRs los ejecuta el Auditor DevOps).

## 8. Decisión del CLO

Manifiesto `958d01232b62b2cb75b1a5203b5475443381f2295251a09df1684fbfac65a379` · 145 filas V5 (133 PRIMARY vigentes —incluido el art. 4(a) con texto de 1987 y constancia `REFORMA_PENDIENTE_D161_2000`— y 12 CONTEXT no vigentes) · pasos 0–3 solamente; paso 99 y cualquier escritura en `feature_flags` excluidos.

**Resolución formal del CLO (2026-12-09) sobre el hallazgo `md5(prosrc)` de `buscar_biblioteca_v2`:**
- Producción (`thgrhueckkjdutjvcufp`) conserva intacto el hash histórico de `buscar_biblioteca_v2` (`ad99a36b16681b09dc5a4a9f054422d6`) y el hash vigente de `buscar_biblioteca_v3` tras C.3.1 (`014170b079719e734134dee986f7b28b`).
- El hash `d03fce83812c848e030f54525e938e59` de `buscar_biblioteca_v2` en staging (`aicakncgtuiiuomflkqj`) no fue provocado por OLA 17 ni por OLA 18 (cuyos SQL no alteran funciones en `pg_proc`): corresponde a la variante previa de la migración M-HNSW aplicada en staging sobre `v2` y `v3`. Queda **fijado como línea base documentada de staging**, con la salvedad de inferencia documental por ausencia de una lectura anterior a las olas.

**SOLICITUD FIRMADA POR CLO (2026-12-09, Abg. y Not. Fredy Omar Pinel Flores, CLO).**

Esta firma **no autoriza ejecución inmediata en producción**. La ejecución exige, además: (i) el dictamen favorable del Auditor DevOps sobre los 6 entregables de evidencia; (ii) el respaldo previo C9 (paso 0 del paquete); y (iii) una **orden literal separada por ola** del CLO, limitada a los pasos 0–3 y con exclusión expresa del paso 99. Hasta entonces: producción sin escrituras y `feature_flags` sin cambios.

*Preparada por Claude Code el 2026-12-09; firmada por el CLO el mismo día.*

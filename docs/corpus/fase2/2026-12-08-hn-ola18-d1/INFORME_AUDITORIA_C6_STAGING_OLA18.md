# Informe de auditoría C6 · STAGING · OLA 18 · Ley de la Jurisdicción de lo Contencioso Administrativo (`OLA18_JCA_1987_01`)

**Fecha:** 2026-12-09 · **Naturaleza:** solo lectura (`SELECT`); Claude Code no escribió en ninguna base ni tocó `feature_flags` · **Destinatario:** Auditor DevOps (C3/C4 de OLA 18)
**Ejecución auditada:** pasos 1–4 de staging corridos por el operador (`OK: pasos completados`); paso 99 excluido. Manifiesto `958d01232b62b2cb75b1a5203b5475443381f2295251a09df1684fbfac65a379` (regenerado desde la rama y coincidente carácter por carácter; `--simular` verde antes de la ejecución).

## 1. Staging (`aicakncgtuiiuomflkqj`)

| Verificación | Esperado | Observado | |
|---|---:|---:|:-:|
| Total de filas | 1,449 | 1,449 | ✔ |
| Lote `OLA18_JCA_1987_01` | 145 | 145 | ✔ |
| Lote `OLA17_LI_1966_01` | 100 | 100 | ✔ |
| Borrador OLA 17 residual | 0 | 0 | ✔ |
| Filas ajenas a ambos lotes | 1,204 | 1,204 | ✔ |
| Huella de las ajenas | `50bb426151885f366c3a0ea492b8ed71` | `50bb426151885f366c3a0ea492b8ed71` | ✔ |
| PRIMARY vigentes (`es_norma_vigente = true`, sin `rol`) | 133 | 133 | ✔ |
| CONTEXT con `es_norma_vigente = false` | 12 | 12 | ✔ |
| `revision_pendiente` false / true | 145 / 0 | 145 / 0 | ✔ |
| `estado_v = V4` | 145 | 145 | ✔ |
| Con embedding / `sha256(contenido) = hash_contenido` | 145 / 145 | 145 / 145 | ✔ |
| Históricas `…-TEXTO-1987` (sin `num_articulo_norm`) | 9 | 9 | ✔ |
| `num_articulo_norm` distintos / nulos | 136 / 9 | 136 / 9 | ✔ |
| `materia` | `10_LEYES_REGLAMENTOS` (única) | `10_LEYES_REGLAMENTOS` (1 valor) | ✔ |
| Filas con instrumento ≠ `LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO`, jurisdicción ≠ `HN` o `fuente_tipo` ≠ `codigo` | 0 | 0 | ✔ |

## 2. Los 13 artículos superados (R3-JCA)

| Art. | Fila de número | `es_norma_vigente` | Tratamiento verificado |
|---|---|:-:|---|
| 1, 34, 45, 47, 76, 82, 100, 124 | PRIMARY | true | Redacción reformada (D.266-2013) + histórica `…-TEXTO-1987` (CONTEXT, `false`) |
| 66 | PRIMARY | true | Redacción literal del art. 211 del Código Tributario + histórica `…-TEXTO-1987` (`false`) |
| 4 | PRIMARY | true | **Texto original de 1987** con constancia `REFORMA_PENDIENTE_D161_2000` (R1-JCA), `TRUE_PRESUNTA` |
| 39, 50 | CONTEXT | **false** | Constancia `SUPERADO_TEXTO_VIGENTE_NO_DISPONIBLE` (R6-JCA); metadata `DEROGADO` |
| 94 | CONTEXT | **false** | Constancia `DEROGACION_EXPRESA_LJC` (art. 123 de la LJC, D.244-2003) |

**Precisión sobre «ninguno de los 13 como vigente»:** ningún texto superado figura como vigente **salvo el art. 4**, que por la decisión aprobada (R1-JCA) entra PRIMARY con la redacción de 1987 y su constancia de reforma pendiente. Los arts. 39, 50 y 94 son CONTEXT no vigentes; los otros nueve son vigentes con la redacción **reformada**, y su texto de 1987 queda como histórica no vigente.

## 3. Producción (`thgrhueckkjdutjvcufp`) y `feature_flags`

| Verificación | Resultado |
|---|---|
| Filas de `biblioteca_vectores` | **92,413** (intacta) |
| Filas de lotes `OLA17%` / `OLA18%` o de los instrumentos `LEY_INQUILINATO` / `LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO` | 0 |
| `feature_flags` | 9 filas; última modificación 2026-11-01 (sin cambios) |
| Paso 99 | No ejecutado |

## 4. Alcance y controles

- Verificados conteos, clasificación, hashes, materia, metadata de constancias y no regresión de OLA 17 y de las filas ajenas. **No** se repitió la recuperación por RPC (exacta y semántica) en staging: la cubrió el ensayo PGlite de 38 comprobaciones.
- Los hashes de los SQL ejecutados son los del manifiesto (el ejecutor los verifica antes de correr); Claude Code no vio la salida del terminal del operador, solo su resumen.
- Las filas salen CONTEXT en la aplicación mientras R4 (registro en código) siga abierta.
- 0 credenciales y 0 correos en este informe. Sin merge ni cierre de #200.

**Conclusión:** C6 de OLA 18 cumplida sin hallazgos; staging coincide con lo firmado, OLA 17 y las ajenas siguen intactas, y producción y `feature_flags` no cambiaron.


## 5. Salida cruda del C6 (staging `aicakncgtuiiuomflkqj`) · corrida del 2026-12-09 ~22:13 UTC

SQL exacto archivado: [C6_AUDITORIA_STAGING_SOLO_LECTURA.sql](C6_AUDITORIA_STAGING_SOLO_LECTURA.sql) (Q1, Q2, Q3); se ejecutó el texto tal cual, cada consulta por separado.

**Q1 · totales por lote y huella de las filas ajenas** (la fórmula excluye de forma explícita los tres lotes `OLA17_LI_1966_01`, `OLA17_INQUILINATO_2026_12_02` —el borrador retirado— y `OLA18_JCA_1987_01`; 1,204 filas; MD5 = `50bb426151885f366c3a0ea492b8ed71` ✔). Se añade la misma huella en SHA-256 como línea base nueva: `27330b4e2ad0d1e5c417237babf40b25167fc6d3d415eae882c5b0ce388204d6`.
```json
[{"ts_servidor":"2026-12-09 22:13:10.568086+00","base":"postgres","total":1449,"lote_ola17":100,"borrador_ola17_retirado":0,"lote_ola18":145,"ajenas":1204,"huella_ajenas_md5":"50bb426151885f366c3a0ea492b8ed71","huella_ajenas_sha256":"27330b4e2ad0d1e5c417237babf40b25167fc6d3d415eae882c5b0ce388204d6"}]
```

**Q2 · lote `OLA18_JCA_1987_01` por `estado_v`** (una sola fila, `estado_v = V4`):
```json
[{"ts_servidor":"2026-12-09 22:13:11.450461+00","estado_v":"V4","filas":145,"primary_vigentes":133,"context_total":12,"context_arts_39_50_94":3,"historicas_1987":9,"es_vigente_true":133,"es_vigente_false":12,"revision_pendiente_false":145,"revision_pendiente_true":0,"con_embedding":145,"sha_ok":145,"num_articulo_distintos":136,"sin_num_articulo":9,"materia_min":"10_LEYES_REGLAMENTOS","materia_max":"10_LEYES_REGLAMENTOS"}]
```

**Q3 · los 13 artículos superados y sus históricas** (22 filas):
```json
[{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"1","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:1","es_norma_vigente":true,"revision_pendiente":false,"rol":null,"constancia":"REFORMA_TEXTO_VIGENTE","largo":450},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"1","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:1-TEXTO-1987","es_norma_vigente":false,"revision_pendiente":false,"rol":"CONTEXT","constancia":"SUSTITUCION_POR_REFORMA","largo":256},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"4","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:4","es_norma_vigente":true,"revision_pendiente":false,"rol":null,"constancia":"REFORMA_PENDIENTE_D161_2000","largo":645},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"34","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:34","es_norma_vigente":true,"revision_pendiente":false,"rol":null,"constancia":"REFORMA_TEXTO_VIGENTE","largo":384},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"34","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:34-TEXTO-1987","es_norma_vigente":false,"revision_pendiente":false,"rol":"CONTEXT","constancia":"SUSTITUCION_POR_REFORMA","largo":367},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"39","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:39","es_norma_vigente":false,"revision_pendiente":false,"rol":"CONTEXT","constancia":"SUPERADO_TEXTO_VIGENTE_NO_DISPONIBLE","largo":621},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"45","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:45","es_norma_vigente":true,"revision_pendiente":false,"rol":null,"constancia":"REFORMA_TEXTO_VIGENTE","largo":629},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"45","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:45-TEXTO-1987","es_norma_vigente":false,"revision_pendiente":false,"rol":"CONTEXT","constancia":"SUSTITUCION_POR_REFORMA","largo":688},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"47","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:47","es_norma_vigente":true,"revision_pendiente":false,"rol":null,"constancia":"REFORMA_TEXTO_VIGENTE","largo":1420},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"47","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:47-TEXTO-1987","es_norma_vigente":false,"revision_pendiente":false,"rol":"CONTEXT","constancia":"SUSTITUCION_POR_REFORMA","largo":1124},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"50","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:50","es_norma_vigente":false,"revision_pendiente":false,"rol":"CONTEXT","constancia":"SUPERADO_TEXTO_VIGENTE_NO_DISPONIBLE","largo":357},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"66","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:66","es_norma_vigente":true,"revision_pendiente":false,"rol":null,"constancia":"REFORMA_TEXTO_VIGENTE","largo":223},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"66","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:66-TEXTO-1987","es_norma_vigente":false,"revision_pendiente":false,"rol":"CONTEXT","constancia":"SUSTITUCION_POR_REFORMA","largo":71},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"76","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:76","es_norma_vigente":true,"revision_pendiente":false,"rol":null,"constancia":"REFORMA_TEXTO_VIGENTE","largo":250},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"76","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:76-TEXTO-1987","es_norma_vigente":false,"revision_pendiente":false,"rol":"CONTEXT","constancia":"SUSTITUCION_POR_REFORMA","largo":233},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"82","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:82","es_norma_vigente":true,"revision_pendiente":false,"rol":null,"constancia":"REFORMA_TEXTO_VIGENTE","largo":649},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"82","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:82-TEXTO-1987","es_norma_vigente":false,"revision_pendiente":false,"rol":"CONTEXT","constancia":"SUSTITUCION_POR_REFORMA","largo":652},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"94","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:94","es_norma_vigente":false,"revision_pendiente":false,"rol":"CONTEXT","constancia":"DEROGACION_EXPRESA_LJC","largo":398},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"100","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:100","es_norma_vigente":true,"revision_pendiente":false,"rol":null,"constancia":"REFORMA_TEXTO_VIGENTE","largo":303},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"100","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:100-TEXTO-1987","es_norma_vigente":false,"revision_pendiente":false,"rol":"CONTEXT","constancia":"SUSTITUCION_POR_REFORMA","largo":254},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"124","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:124","es_norma_vigente":true,"revision_pendiente":false,"rol":null,"constancia":"REFORMA_TEXTO_VIGENTE","largo":690},{"ts_servidor":"2026-12-09 22:13:11.844387+00","art":"124","id":"OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:124-TEXTO-1987","es_norma_vigente":false,"revision_pendiente":false,"rol":"CONTEXT","constancia":"SUSTITUCION_POR_REFORMA","largo":680}]
```

## 6. Evidencia común cruda (staging y producción) · capturada el 2026-12-09 ~22:13 UTC

Consultas: [C6_COMUN_FUNCIONES_FLAGS_PROD.sql](C6_COMUN_FUNCIONES_FLAGS_PROD.sql) (Q4–Q7) y Q1 del C6 de cada ola. Salida tal como la devolvió el servidor (JSON de una fila por registro, sin parafrasear; `ts_servidor` = `now()` del servidor). En `feature_flags` no se imprimen correos ni `updated_by`: solo cardinalidad de `allowed_emails` y `md5(updated_by)`.

### Q4 · `md5(prosrc)` de `buscar_biblioteca_v2` / `v3`

STAGING (`aicakncgtuiiuomflkqj`):
```json
[{"ts_servidor":"2026-12-09 22:13:12.224167+00","base":"postgres","proname":"buscar_biblioteca_v2","md5_prosrc":"d03fce83812c848e030f54525e938e59"},{"ts_servidor":"2026-12-09 22:13:12.224167+00","base":"postgres","proname":"buscar_biblioteca_v3","md5_prosrc":"014170b079719e734134dee986f7b28b"}]
```
PRODUCCIÓN (`thgrhueckkjdutjvcufp`):
```json
[{"ts_servidor":"2026-12-09 22:13:13.401603+00","base":"postgres","proname":"buscar_biblioteca_v2","md5_prosrc":"ad99a36b16681b09dc5a4a9f054422d6"},{"ts_servidor":"2026-12-09 22:13:13.401603+00","base":"postgres","proname":"buscar_biblioteca_v3","md5_prosrc":"014170b079719e734134dee986f7b28b"}]
```

| Función | Producción | Staging | Referencia del repo (`docs/retrieval/DICTAMEN_TECNICO_M_HNSW_2026-12-02.md`, bitácora C.3.1 `11f1e83`) | Veredicto |
|---|---|---|---|---|
| `buscar_biblioteca_v2` | `ad99a36b…` | `d03fce83812c848e030f54525e938e59` | `ad99a36b…` = v2 histórica; `d03fce83…` = v2 «tras la migración M-HNSW» | **Producción conserva la histórica (✔). Staging NO: lleva la variante con M-HNSW** (la misma que registra `docs/retrieval/aplicacion-2026-12-08/` en `main`). Es coherente con que M-HNSW se aplicó completa en staging y solo v3 (C.3.1) en producción; no la causó ninguna de estas olas (sus SQL no tocan funciones). |
| `buscar_biblioteca_v3` | `014170b0…` | `014170b0…` | `014170b079719e734134dee986f7b28b` = v3 tras C.3.1 (bitácora `11f1e83`) | ✔ idéntica en ambos y igual a la referencia. Difiere de `4392a97a…` (v3 anterior, citada en los expedientes de OLA 13–14) porque C.3.1 la reemplazó el 2026-12-08. |

No hay una lectura previa de staging anterior a las olas en este repositorio: la afirmación sobre el origen de `d03fce83…` en staging se apoya en los documentos citados, no en una comparación antes/después.

### Q5 · Línea base de `feature_flags` (detalle)

STAGING:
```json
[{"ts_servidor":"2026-12-09 22:13:12.585868+00","base":"postgres","flag_name":"flag_corpus_p0","enabled":false,"n_allowed_emails":0,"updated_at":"2026-09-27 17:55:36.032381+00","md5_updated_by":"d41d8cd98f00b204e9800998ecf8427e"},{"ts_servidor":"2026-12-09 22:13:12.585868+00","base":"postgres","flag_name":"flag_corpus_profesional","enabled":false,"n_allowed_emails":0,"updated_at":"2026-09-27 17:55:36.032381+00","md5_updated_by":"d41d8cd98f00b204e9800998ecf8427e"},{"ts_servidor":"2026-12-09 22:13:12.585868+00","base":"postgres","flag_name":"flag_expediente","enabled":false,"n_allowed_emails":0,"updated_at":"2026-09-27 17:55:36.032381+00","md5_updated_by":"d41d8cd98f00b204e9800998ecf8427e"},{"ts_servidor":"2026-12-09 22:13:12.585868+00","base":"postgres","flag_name":"flag_official_source_fallback","enabled":true,"n_allowed_emails":1,"updated_at":"2026-09-28 02:53:38.052652+00","md5_updated_by":"90ae903492b40fc8b55d15e11acad745"},{"ts_servidor":"2026-12-09 22:13:12.585868+00","base":"postgres","flag_name":"flag_osint","enabled":false,"n_allowed_emails":0,"updated_at":"2026-09-27 17:55:36.032381+00","md5_updated_by":"d41d8cd98f00b204e9800998ecf8427e"},{"ts_servidor":"2026-12-09 22:13:12.585868+00","base":"postgres","flag_name":"flag_paywall","enabled":false,"n_allowed_emails":0,"updated_at":"2026-09-27 17:55:36.032381+00","md5_updated_by":"d41d8cd98f00b204e9800998ecf8427e"},{"ts_servidor":"2026-12-09 22:13:12.585868+00","base":"postgres","flag_name":"flag_voz","enabled":false,"n_allowed_emails":0,"updated_at":"2026-09-27 17:55:36.032381+00","md5_updated_by":"d41d8cd98f00b204e9800998ecf8427e"}]
```
PRODUCCIÓN:
```json
[{"ts_servidor":"2026-12-09 22:13:13.861755+00","base":"postgres","flag_name":"flag_corpus_p0","enabled":false,"n_allowed_emails":0,"updated_at":"2026-08-28 03:04:47.729128+00","md5_updated_by":"d41d8cd98f00b204e9800998ecf8427e"},{"ts_servidor":"2026-12-09 22:13:13.861755+00","base":"postgres","flag_name":"flag_corpus_profesional","enabled":false,"n_allowed_emails":0,"updated_at":"2026-08-28 03:04:47.729128+00","md5_updated_by":"d41d8cd98f00b204e9800998ecf8427e"},{"ts_servidor":"2026-12-09 22:13:13.861755+00","base":"postgres","flag_name":"flag_expediente","enabled":false,"n_allowed_emails":0,"updated_at":"2026-08-28 03:04:47.729128+00","md5_updated_by":"d41d8cd98f00b204e9800998ecf8427e"},{"ts_servidor":"2026-12-09 22:13:13.861755+00","base":"postgres","flag_name":"flag_exq_enabled","enabled":true,"n_allowed_emails":1,"updated_at":"2026-09-20 14:22:48.461144+00","md5_updated_by":"c9c90a8b6ba9af97c3a50a114a60e237"},{"ts_servidor":"2026-12-09 22:13:13.861755+00","base":"postgres","flag_name":"flag_luna_responses","enabled":true,"n_allowed_emails":1,"updated_at":"2026-11-01 01:21:37.685796+00","md5_updated_by":"3f79e91dedf4e7a57323ad09daacfa3b"},{"ts_servidor":"2026-12-09 22:13:13.861755+00","base":"postgres","flag_name":"flag_osint","enabled":false,"n_allowed_emails":0,"updated_at":"2026-08-28 03:04:47.729128+00","md5_updated_by":"d41d8cd98f00b204e9800998ecf8427e"},{"ts_servidor":"2026-12-09 22:13:13.861755+00","base":"postgres","flag_name":"flag_paywall","enabled":false,"n_allowed_emails":0,"updated_at":"2026-08-28 03:04:47.729128+00","md5_updated_by":"d41d8cd98f00b204e9800998ecf8427e"},{"ts_servidor":"2026-12-09 22:13:13.861755+00","base":"postgres","flag_name":"flag_rerank","enabled":true,"n_allowed_emails":1,"updated_at":"2026-09-08 02:20:52.070603+00","md5_updated_by":"ef9eb062c6dc1e788a23e547a6add426"},{"ts_servidor":"2026-12-09 22:13:13.861755+00","base":"postgres","flag_name":"flag_voz","enabled":false,"n_allowed_emails":0,"updated_at":"2026-08-28 03:04:47.729128+00","md5_updated_by":"d41d8cd98f00b204e9800998ecf8427e"}]
```

### Q6 · Línea base de `feature_flags` (agregado)

STAGING:
```json
[{"ts_servidor":"2026-12-09 22:13:12.978586+00","base":"postgres","filas":7,"activos":1,"ultima_modificacion":"2026-09-28 02:53:38.052652+00","huella_feature_flags_md5":"0321d314a18674f1b06a901c07d3fd40"}]
```
PRODUCCIÓN:
```json
[{"ts_servidor":"2026-12-09 22:13:14.371493+00","base":"postgres","filas":9,"activos":3,"ultima_modificacion":"2026-11-01 01:21:37.685796+00","huella_feature_flags_md5":"d3ac8ca216813840e9ef9ed7f440a806"}]
```
**Línea base formal de `feature_flags` (2026-12-09 ~22:13 UTC):** staging 7 filas / huella `0321d314a18674f1b06a901c07d3fd40`; producción 9 filas / huella `d3ac8ca216813840e9ef9ed7f440a806`. Cualquier lectura futura con otra huella indica un cambio. Todas las `updated_at` son anteriores al inicio de estas olas.

### Q7 · Producción: filas totales y ausencia de las olas

```json
[{"ts_servidor":"2026-12-09 22:13:14.78646+00","base":"postgres","total":92413,"filas_de_los_tres_lotes":0,"filas_de_los_dos_instrumentos":0}]
```
El paso 99 de ambas olas no se ejecutó: en producción no existe ninguna fila de los lotes, y en staging ambos lotes están completos (100 y 145 filas).

## 7. Registro de las ejecuciones locales del operador en staging

Declarado por el CLO el 2026-12-09 (el resumen de salida del `.ps1`; Claude Code no tiene el terminal del operador). Se contrasta abajo con la lectura directa del servidor. El registro no contiene ninguna URI de conexión ni credencial.

| Ola | Pasos | Resultado declarado | Contraste con la lectura del servidor |
|---|---|---|---|
| OLA 17 (`OLA17_LI_1966_01`) | 0–4, paso 99 excluido | `OK: pasos completados`; 100 filas, `con_embedding = 100`, `sha_ok = 100`, `estado_v = V4`, 82 `primary_vigentes`, 18 `context`/derogado | Q2 de OLA 17: 100 / 100 / 100 / V4 / 82 / 18 ✔ |
| OLA 18 (`OLA18_JCA_1987_01`) | 1–4, paso 99 excluido | `OK: pasos completados`; 145 filas, `con_embedding = 145`, `sha_ok = 145`, `estado_v = V4`, 133 `primary_vigentes`, 12 `context`/derogado | Q2 de OLA 18: 145 / 145 / 145 / V4 / 133 / 12 ✔ |

## 8. Condición C8 · registro del instrumento en el código (lectura, sin cambios)

Inspección de solo lectura de `lib/` y `scripts/olas/`:
- `LEY_INQUILINATO` y `LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO` **no están registrados** en `lib/legal-retrieval/` (`clo-guards.ts`, `instrument-identity.ts`, `instrument-gate.ts`, `exact-resolver.ts`, `complemento-lexico.ts`): solo aparecen en `scripts/olas/` (generadores y `verificar-firmadas.ts`). **Requieren un PR de código posterior (R4)**, como el D8 de la OLA 15/16, y su alta en `verificar-firmadas.ts` (17 y 18).
- Mientras ese registro falta, `clasificarFragmentoClo` (`lib/legal-retrieval/clo-guards.ts`) no identifica el instrumento (`SIN_INSTRUMENT_ID`) y **falla cerrado: la fila sale `CONTEXT`**, nunca PRIMARY; las normas ya registradas no cambian. El ensayo PGlite de cada ola lo comprueba («guardián CLO → CONTEXT mientras R4 siga abierta»).
- **Alcance de la afirmación «sin degradar el retrieval»:** está demostrado que las filas nuevas no pueden ascender a fundamento (PRIMARY) y que no alteran la clasificación de las demás. **No** se midió en esta evidencia si, en una consulta semántica, las filas nuevas desplazan candidatos de otros instrumentos dentro del tope de resultados; para ello se apoya en el precedente de las OLA 15–16 (verificación en vivo tras el cierre, §11 de la OLA 15) y debe confirmarse con la batería en vivo tras el despliegue en producción.

## 9. Resolución del CLO sobre el hallazgo `md5(prosrc)`

**Resolución formal del CLO (2026-12-09) sobre el hallazgo `md5(prosrc)` de `buscar_biblioteca_v2`:**
- Producción (`thgrhueckkjdutjvcufp`) conserva intacto el hash histórico de `buscar_biblioteca_v2` (`ad99a36b16681b09dc5a4a9f054422d6`) y el hash vigente de `buscar_biblioteca_v3` tras C.3.1 (`014170b079719e734134dee986f7b28b`).
- El hash `d03fce83812c848e030f54525e938e59` de `buscar_biblioteca_v2` en staging (`aicakncgtuiiuomflkqj`) no fue provocado por OLA 17 ni por OLA 18 (cuyos SQL no alteran funciones en `pg_proc`): corresponde a la variante previa de la migración M-HNSW aplicada en staging sobre `v2` y `v3`. Queda **fijado como línea base documentada de staging**, con la salvedad de inferencia documental por ausencia de una lectura anterior a las olas.

**Precisión posterior (2026-12-09):** `docs/retrieval/aplicacion-2026-12-08/` documenta una aplicación de M-HNSW **en producción** (v2 y v3) revertida ese día; no es evidencia de cómo llegó la variante `d03fce83…` a staging. De staging solo consta que su v2 tiene ese mismo hash; el origen es la inferencia documental fijada por el CLO.

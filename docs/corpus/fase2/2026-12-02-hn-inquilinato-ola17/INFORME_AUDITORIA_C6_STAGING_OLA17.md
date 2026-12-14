# Informe de auditoría C6 · STAGING · OLA 17 · Ley de Inquilinato (`OLA17_LI_1966_01`)

**Fecha:** 2026-12-09 · **Naturaleza:** solo lectura (`SELECT`); Claude Code no escribió en ninguna base ni tocó `feature_flags` · **Destinatario:** Auditor DevOps (junto con la revisión C3/C4 de la OLA 18)
**Ejecución auditada:** pasos 0–4 de staging, corridos por el operador con el ejecutor (`OK: pasos completados`); paso 99 excluido. Manifiesto `d6cd6dd651cca65106684bc7706466ea344f966b451346edb88750cf7b533daf` (regenerado por Claude Code el 2026-12-09 desde la rama y coincidente; `--simular` verde antes de la ejecución).
**Consulta:** [C6_AUDITORIA_STAGING_SOLO_LECTURA.sql](C6_AUDITORIA_STAGING_SOLO_LECTURA.sql) (ejecutada por partes: el MCP devuelve solo el último resultado de un lote).

## 1. Resultados en staging (`aicakncgtuiiuomflkqj`)

| Verificación | Esperado | Observado | |
|---|---:|---:|:-:|
| Total de filas de `biblioteca_vectores` | 1,304 | 1,304 | ✔ |
| Filas del lote `OLA17_LI_1966_01` | 100 | 100 | ✔ |
| Residuales del borrador `OLA17_INQUILINATO_2026_12_02` | 0 | 0 (el paso 0 retiró las 91) | ✔ |
| Filas ajenas al lote | 1,204 | 1,204 | ✔ |
| Huella de las ajenas (md5 de `id‖hash_contenido` ordenado) | `50bb426151885f366c3a0ea492b8ed71` | `50bb426151885f366c3a0ea492b8ed71` (línea base del 2026-12-09, anterior a la ejecución) | ✔ |
| PRIMARY vigentes (`es_norma_vigente = true`, sin `rol`) | 82 | 82 | ✔ |
| Derogadas por CPC 921(5) (CONTEXT, sin `-TEXTO-1966`) | 9 | 9 | ✔ |
| Históricas `…-TEXTO-1966` | 9 | 9 | ✔ |
| `es_norma_vigente` true / false | 82 / 18 | 82 / 18 | ✔ |
| `revision_pendiente` false / true | 100 / 0 (V4, visibles) | 100 / 0 | ✔ |
| `estado_v = V4` | 100 | 100 | ✔ |
| Con embedding | 100 | 100 | ✔ |
| `sha256(contenido) = hash_contenido` | 100 | 100 | ✔ |
| `num_articulo_norm` distintos / nulos | 91 / 9 | 91 / 9 (las 9 históricas) | ✔ |

## 2. Producción (`thgrhueckkjdutjvcufp`) y `feature_flags`

| Verificación | Resultado |
|---|---|
| Filas de `biblioteca_vectores` | **92,413** (intacta) |
| Filas de lotes `OLA17%` / `OLA18%` / instrumento `LEY_INQUILINATO` | 0 / 0 / 0 |
| `feature_flags` producción | 9 filas, última modificación 2026-11-01 (anterior a este trabajo): sin filas nuevas ni cambios |
| `feature_flags` staging | 7 filas, última modificación 2026-09-28: sin cambios |
| Paso 99 | **No ejecutado**: el lote existe (100 filas) y la ejecución de staging lo excluyó |

Las consultas a producción fueron `SELECT` de conteo; no hay línea base previa de `feature_flags`, por lo que «sin cambios» se infiere de que `updated_at` es anterior al 2026-12-09.

## 3. Alcance y límites

- Se verifican conteos, clasificación, hashes e integridad; **no** se repitió el ensayo de recuperación por RPC (`resolver_articulo_exacto`, búsqueda semántica) sobre staging: eso lo cubrió el ensayo PGlite (43 comprobaciones). Puede añadirse en solo lectura si el Auditor lo pide.
- Los hashes de los SQL ejecutados son los del manifiesto (el ejecutor los verifica byte a byte antes de correr); Claude Code no tiene la salida del terminal del operador, solo su resumen.
- Las filas del lote siguen saliendo CONTEXT en la aplicación mientras R4 (registro en código) esté abierta.

## 4. Controles

0 credenciales y 0 correos en este informe y en los archivos del commit (escaneo del diff). Sin merge de #199 ni #200.

**Conclusión:** C6 cumplida sin hallazgos: staging coincide con lo firmado y producción y `feature_flags` siguen intactos.

## 5. Reverificación posterior y nota sobre `revision_pendiente`

- **Segunda lectura (2026-12-09, solo lectura):** staging 1,304 filas, borrador 0, lote 100, ajenas con huella `50bb426151885f366c3a0ea492b8ed71`, 0 filas OLA18; producción 92,413 filas, 0 filas de OLA17/OLA18, `feature_flags` 9 filas con última modificación 2026-11-01.
- **`revision_pendiente`:** las 100 filas del lote tienen `revision_pendiente = false` (0 en `true`), no `true`. Es lo correcto en V4: el paso 4 (`04_visibilidad_v4_staging.sql`) las hace visibles, y el pliego (D5(d)) exige `false` en las 100. Con `true` ninguna función de búsqueda las devolvería.
- **OLA 18 (preparación de staging 1–4, sin ejecutar):** el paquete regenerado en la rama da el manifiesto `958d01232b62b2cb75b1a5203b5475443381f2295251a09df1684fbfac65a379` (coincide carácter por carácter) y `--simular` de staging 1–4 pasa (firma verificada en el paso 4). Script: `out/ola18-ljca/paquete/ejecutar_staging.ps1` (frase: `PROMOVER OLA18_JCA_1987_01 A STAGING`).


## 6. Salida cruda del C6 (staging `aicakncgtuiiuomflkqj`) · corrida del 2026-12-09 ~22:13 UTC

SQL exacto archivado: [C6_AUDITORIA_STAGING_SOLO_LECTURA.sql](C6_AUDITORIA_STAGING_SOLO_LECTURA.sql) (Q1, Q2); se ejecutó el texto tal cual, cada consulta por separado.

**Q1 · totales por lote y huella de las filas ajenas** (la fórmula excluye de forma explícita los tres lotes `OLA17_LI_1966_01`, `OLA17_INQUILINATO_2026_12_02` —el borrador retirado— y `OLA18_JCA_1987_01`; 1,204 filas; MD5 = `50bb426151885f366c3a0ea492b8ed71` ✔). Se añade la misma huella en SHA-256 como línea base nueva: `27330b4e2ad0d1e5c417237babf40b25167fc6d3d415eae882c5b0ce388204d6`.
```json
[{"ts_servidor":"2026-12-09 22:13:10.568086+00","base":"postgres","total":1449,"lote_ola17":100,"borrador_ola17_retirado":0,"lote_ola18":145,"ajenas":1204,"huella_ajenas_md5":"50bb426151885f366c3a0ea492b8ed71","huella_ajenas_sha256":"27330b4e2ad0d1e5c417237babf40b25167fc6d3d415eae882c5b0ce388204d6"}]
```

**Q2 · lote `OLA17_LI_1966_01` por `estado_v`** (una sola fila, `estado_v = V4`):
```json
[{"ts_servidor":"2026-12-09 22:13:10.976926+00","estado_v":"V4","filas":100,"primary_vigentes":82,"context_total":18,"derogadas_cpc_921_5":9,"historicas_1966":9,"es_vigente_true":82,"es_vigente_false":18,"revision_pendiente_false":100,"revision_pendiente_true":0,"con_embedding":100,"sha_ok":100,"num_articulo_distintos":91,"sin_num_articulo":9}]
```

## 7. Evidencia común cruda (staging y producción) · capturada el 2026-12-09 ~22:13 UTC

Consultas: [C6_COMUN_FUNCIONES_FLAGS_PROD.sql](../2026-12-08-hn-ola18-d1/C6_COMUN_FUNCIONES_FLAGS_PROD.sql) (Q4–Q7) y Q1 del C6 de cada ola. Salida tal como la devolvió el servidor (JSON de una fila por registro, sin parafrasear; `ts_servidor` = `now()` del servidor). En `feature_flags` no se imprimen correos ni `updated_by`: solo cardinalidad de `allowed_emails` y `md5(updated_by)`.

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

## 8. Registro de las ejecuciones locales del operador en staging

Declarado por el CLO el 2026-12-09 (el resumen de salida del `.ps1`; Claude Code no tiene el terminal del operador). Se contrasta abajo con la lectura directa del servidor. El registro no contiene ninguna URI de conexión ni credencial.

| Ola | Pasos | Resultado declarado | Contraste con la lectura del servidor |
|---|---|---|---|
| OLA 17 (`OLA17_LI_1966_01`) | 0–4, paso 99 excluido | `OK: pasos completados`; 100 filas, `con_embedding = 100`, `sha_ok = 100`, `estado_v = V4`, 82 `primary_vigentes`, 18 `context`/derogado | Q2 de OLA 17: 100 / 100 / 100 / V4 / 82 / 18 ✔ |
| OLA 18 (`OLA18_JCA_1987_01`) | 1–4, paso 99 excluido | `OK: pasos completados`; 145 filas, `con_embedding = 145`, `sha_ok = 145`, `estado_v = V4`, 133 `primary_vigentes`, 12 `context`/derogado | Q2 de OLA 18: 145 / 145 / 145 / V4 / 133 / 12 ✔ |

## 9. Condición C8 · registro del instrumento en el código (lectura, sin cambios)

Inspección de solo lectura de `lib/` y `scripts/olas/`:
- `LEY_INQUILINATO` y `LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO` **no están registrados** en `lib/legal-retrieval/` (`clo-guards.ts`, `instrument-identity.ts`, `instrument-gate.ts`, `exact-resolver.ts`, `complemento-lexico.ts`): solo aparecen en `scripts/olas/` (generadores y `verificar-firmadas.ts`). **Requieren un PR de código posterior (R4)**, como el D8 de la OLA 15/16, y su alta en `verificar-firmadas.ts` (17 y 18).
- Mientras ese registro falta, `clasificarFragmentoClo` (`lib/legal-retrieval/clo-guards.ts`) no identifica el instrumento (`SIN_INSTRUMENT_ID`) y **falla cerrado: la fila sale `CONTEXT`**, nunca PRIMARY; las normas ya registradas no cambian. El ensayo PGlite de cada ola lo comprueba («guardián CLO → CONTEXT mientras R4 siga abierta»).
- **Alcance de la afirmación «sin degradar el retrieval»:** está demostrado que las filas nuevas no pueden ascender a fundamento (PRIMARY) y que no alteran la clasificación de las demás. **No** se midió en esta evidencia si, en una consulta semántica, las filas nuevas desplazan candidatos de otros instrumentos dentro del tope de resultados; para ello se apoya en el precedente de las OLA 15–16 (verificación en vivo tras el cierre, §11 de la OLA 15) y debe confirmarse con la batería en vivo tras el despliegue en producción.

## 10. Resolución del CLO sobre el hallazgo `md5(prosrc)`

**Resolución formal del CLO (2026-12-09) sobre el hallazgo `md5(prosrc)` de `buscar_biblioteca_v2`:**
- Producción (`thgrhueckkjdutjvcufp`) conserva intacto el hash histórico de `buscar_biblioteca_v2` (`ad99a36b16681b09dc5a4a9f054422d6`) y el hash vigente de `buscar_biblioteca_v3` tras C.3.1 (`014170b079719e734134dee986f7b28b`).
- El hash `d03fce83812c848e030f54525e938e59` de `buscar_biblioteca_v2` en staging (`aicakncgtuiiuomflkqj`) no fue provocado por OLA 17 ni por OLA 18 (cuyos SQL no alteran funciones en `pg_proc`): corresponde a la variante previa de la migración M-HNSW aplicada en staging sobre `v2` y `v3`. Queda **fijado como línea base documentada de staging**, con la salvedad de inferencia documental por ausencia de una lectura anterior a las olas.

**Precisión posterior (2026-12-09):** `docs/retrieval/aplicacion-2026-12-08/` documenta una aplicación de M-HNSW **en producción** (v2 y v3) revertida ese día; no es evidencia de cómo llegó la variante `d03fce83…` a staging. De staging solo consta que su v2 tiene ese mismo hash; el origen es la inferencia documental fijada por el CLO.

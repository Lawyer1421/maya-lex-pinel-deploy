# Post-auditoría de solo lectura en producción · OLA 17 (`OLA17_LI_1966_01`) · 2026-12-09

**Proyecto:** `maya-lex-ia-pinel-hn` (ref `thgrhueckkjdutjvcufp`). **Naturaleza:** un único `SELECT`; cero escrituras, `feature_flags` intacto. Ejecutada tras los pasos 0–3 que corrió el CLO ([LOG_EJECUCION_PROD_OLA17.md](LOG_EJECUCION_PROD_OLA17.md)).
**SQL exacto:** [POST_AUDITORIA_PROD_OLA17.sql](POST_AUDITORIA_PROD_OLA17.sql) · SHA-256 (LF, 0 CR, solo ASCII): `4dcb688f25b8d0eabc21206d09dd9fe4407b21777eb8c91cc2418acbf9de48ed`. La consulta se envió con el texto íntegro del archivo.
**`now()` del servidor:** `2026-12-09 23:36:32.0248+00`. El ref no se puede leer desde SQL: es el proyecto al que se dirigió la llamada; la identidad se corrobora por el contenido (92,513 filas y los hashes propios de producción).

## Salida cruda

```json
[{"ts_servidor":"2026-12-09 23:36:32.0248+00","base":"postgres","total_filas":92513,"filas_ola17":100,"filas_ley_inquilinato":100,"ola17_visibles_v5":100,"ola17_primary_vigentes":82,"ola17_context_derogados":18,"ola17_derogadas_cpc_921_5":9,"ola17_historicas_texto_1966":9,"ola17_con_embedding":100,"ola17_sha_ok":100,"filas_ola18":0,"tabla_respaldo_existente":"biblioteca_vectores_ola17_li_1966_01_backup","filas_respaldo":0,"md5_v2":"ad99a36b16681b09dc5a4a9f054422d6","md5_v3":"014170b079719e734134dee986f7b28b","feature_flags_filas":9,"huella_feature_flags_md5":"d3ac8ca216813840e9ef9ed7f440a806"}]
```

## Contraste con lo exigido

| Verificación | Esperado | Observado | |
|---|---:|---:|:-:|
| Total de filas en producción | 92,513 (92,413 + 100) | 92,513 | ✔ |
| Filas del lote `OLA17_LI_1966_01` / del instrumento `LEY_INQUILINATO` | 100 / 100 | 100 / 100 | ✔ |
| Visibles (`revision_pendiente = false`) en `estado_v = V5` | 100 | 100 | ✔ |
| PRIMARY vigentes (`es_norma_vigente = true`, sin `rol`, `revision_pendiente = false`) | 82 | 82 | ✔ |
| CONTEXT derogadas (`rol = CONTEXT`, `es_norma_vigente = false`) | 18 | 18 | ✔ |
| De ellas, derogadas por CPC art. 921(5) | 9 | 9 | ✔ |
| De ellas, históricas `-TEXTO-1966` | 9 | 9 | ✔ |
| Con embedding / `sha_ok` (SHA-256 del contenido = `hash_contenido`) | 100 / 100 | 100 / 100 | ✔ |
| Filas de `OLA18_JCA_1987_01` | 0 | 0 | ✔ |
| Tabla de respaldo C9 `biblioteca_vectores_ola17_li_1966_01_backup` | existe, 0 filas | existe, 0 filas | ✔ |
| Paso 99 (reversión) no ejecutado | lote presente | lote presente (100 filas; el paso 99 lo elimina) | ✔ (inferido) |
| `md5(prosrc)` de `buscar_biblioteca_v2` | `ad99a36b16681b09dc5a4a9f054422d6` | `ad99a36b16681b09dc5a4a9f054422d6` | ✔ |
| `md5(prosrc)` de `buscar_biblioteca_v3` | `014170b079719e734134dee986f7b28b` | `014170b079719e734134dee986f7b28b` | ✔ |
| `feature_flags`: filas / huella | 9 / `d3ac8ca216813840e9ef9ed7f440a806` | 9 / `d3ac8ca216813840e9ef9ed7f440a806` | ✔ |

Notas: (i) las 9 «derogadas por CPC art. 921(5)» y las 9 «históricas `-TEXTO-1966`» son conjuntos distintos y suman las 18 CONTEXT; (ii) «paso 99 no ejecutado» es una inferencia (el log no lo incluye y el lote sigue presente), no una lectura directa de un registro de ejecución; (iii) la consulta de la batería «DESPUÉS» y su comparación contra la línea base están en [BATERIA_30_DESPUES_PROD_OLA17.md](BATERIA_30_DESPUES_PROD_OLA17.md): **el criterio (c) no se cumple de forma estricta** (véase allí).

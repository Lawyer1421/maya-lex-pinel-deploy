# VERIFICACIÓN POST-CARGA DE INTEGRIDAD — OLA 18 (`OLA18_JCA_1987_01`)

Producción (`thgrhueckkjdutjvcufp`), cuatro sesiones independientes `BEGIN READ ONLY` (`transaction_read_only` = `on` en todas). Script `VERIFICACION_POSTCARGA_INTEGRIDAD_OLA18.sql`; salidas crudas sin editar en `VERIFICACION_POSTCARGA_INTEGRIDAD_OLA18_CRUDA.txt`. Conforme a §3 de `NOTA_ACLARATORIA_PRECARGA_OLA18.md`, la comparación de huellas de las 92,513 filas preexistentes **excluye las 145 filas de `OLA18_JCA_1987_01`** (sesión B: `WHERE ingest_batch IS DISTINCT FROM 'OLA18_JCA_1987_01'`).

| Sesión | `now()` inicio | `now()` cierre | read only |
|---|---|---|---|
| A1 | `2026-12-11T03:54:21.521253+00:00` | `2026-12-11T03:54:21.693229+00:00` | `on` |
| A2 | `2026-12-11T03:54:31.24426+00:00` | `2026-12-11T03:54:36.365768+00:00` | `on` |
| B | `2026-12-11T03:54:42.670109+00:00` | `2026-12-11T03:55:25.506526+00:00` | `on` |
| C | `2026-12-11T03:55:31.461284+00:00` | `2026-12-11T03:56:07.74438+00:00` | `on` |

| Verificación | Esperado | Observado | Resultado |
|---|---|---|---|
| Total de filas en `biblioteca_vectores` | 92,658 | 92,658 | OK |
| IDs distintos | 92,658 | 92,658 | OK |
| Filas de `OLA18_JCA_1987_01` | 145 | 145 | OK |
|   vigentes indexables (`es_norma_vigente = true`, `revision_pendiente = false`) | 133 | 133 | OK |
|   derogadas (`es_norma_vigente = false`) | 12 | 12 | OK |
|   `estado_v = V5` / `rol = CONTEXT` / PRIMARY | 145 / 12 / 133 | 145 / 12 / 133 | OK |
|   `sha_ok` (SHA-256 de `contenido` = `hash_contenido`) | 145 | 145 | OK |
|   embedding no nulo y distinto del vector cero, 384 dimensiones | 145 / 145 | 145 / 145 | OK |
|   `revision_pendiente = true` / `es_norma_vigente` nulo | 0 / 0 | 0 / 0 | OK |
|   colección `mayalex_normativos`, jurisdicción `HN`, `norm_id` correcto | 145 / 145 / 145 | 145 / 145 / 145 | OK |
| OLA 17 (`OLA17_LI_1966_01`) | 100 | 100 | OK |
| Filas de la ley JCA por `instrumento_id` o `norm_id` | 145 (solo las del lote) | 145 | OK |
| Preexistentes (producción sin OLA 18): filas / ids distintos | 92,513 / 92,513 | 92,513 / 92,513 | OK |
| md5 de IDs de los preexistentes | `b36de82bf774d50520c1ca0578ac64bb` | `b36de82bf774d50520c1ca0578ac64bb` | OK |
| md5 de IDs del respaldo C9 (92,513 filas) | `b36de82bf774d50520c1ca0578ac64bb` | `b36de82bf774d50520c1ca0578ac64bb` (92,513 filas, 92,513 ids) | OK |
| Filas por colección, preexistentes (normativos / instrumentos / procedimental) | 49,171 / 42,378 / 964 | 49,171 / 42,378 / 964 | OK |
| Producción total por colección (con OLA 18) | normativos 49,316 (= 49,171 + 145) | normativos 49,316 / instrumentos 42,378 / procedimental 964 | OK |
| Huellas md5 de filas completas por colección: producción sin OLA 18 vs respaldo C9 | idénticas (normativos `325cd76f…`, instrumentos `e089a065…`, procedimental `1ec6b03d…`) | idénticas | OK |
| Huella global SHA-256 (producción sin OLA 18) | `1d5a6d078ff8588e1b6d6b765a091c54bbba6c108c29dfaed187dab8f1435fbf` | `1d5a6d078ff8588e1b6d6b765a091c54bbba6c108c29dfaed187dab8f1435fbf` | OK |
| Huella global SHA-256 (respaldo C9) | igual a la anterior | `1d5a6d078ff8588e1b6d6b765a091c54bbba6c108c29dfaed187dab8f1435fbf` | OK |
| `buscar_biblioteca_v2` md5(prosrc) | `ad99a36b16681b09dc5a4a9f054422d6` | `ad99a36b16681b09dc5a4a9f054422d6` | OK |
| `buscar_biblioteca_v3` md5(prosrc) | `014170b079719e734134dee986f7b28b` | `014170b079719e734134dee986f7b28b` | OK |
| `feature_flags`: filas / huella md5 | 9 / `d3ac8ca216813840e9ef9ed7f440a806` | 9 / `d3ac8ca216813840e9ef9ed7f440a806` | OK |
| Tabla inocua del paso 0 `biblioteca_vectores_ola18_jca_1987_01_backup` | existe, 0 filas | existe=True, filas=0 | OK |
| `auditor_devops_ro` sin SELECT sobre el respaldo C9 | false | false | OK |

**Resultado: todas las verificaciones de integridad se cumplen.** Las 92,513 filas preexistentes son idénticas bit a bit (huellas de fila completa, incluidos embeddings) a la copia C9; las 145 filas nuevas son exactamente el lote.

## Incidencia de ejecución

El primer intento de verificación (una sola sesión «A» con 15 subconsultas que recorren la tabla) agotó el tiempo del cliente (`The operation timed out.`). La consulta siguió en el servidor (solo lectura, lectura de disco en frío tras la carga) y terminó sola en ~2 minutos; no hubo reintento a ciegas (se vigiló con `pg_stat_activity`) y no se usó su resultado. Se dividió en las sesiones A1 y A2 (una pasada por la tabla cada una). Consta en el `.sql` (comentado) y en el `.txt`.

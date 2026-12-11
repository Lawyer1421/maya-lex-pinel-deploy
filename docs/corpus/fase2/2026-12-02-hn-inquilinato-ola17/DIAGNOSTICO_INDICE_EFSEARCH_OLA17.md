# Diagnóstico de índice HNSW y `hnsw.ef_search` · OLA 17 · producción (solo lectura)

Escrito para: el Auditor DevOps y el CLO (objeción con condiciones al cierre de OLA 17).

**Proyecto:** `maya-lex-ia-pinel-hn` (`thgrhueckkjdutjvcufp`). **SQL ejecutado:** [DIAGNOSTICO_INDICE_EFSEARCH_OLA17.sql](DIAGNOSTICO_INDICE_EFSEARCH_OLA17.sql) (cuatro llamadas independientes). Cada una abrió `BEGIN READ ONLY;`, usó solo `SET LOCAL` y un `SELECT`, y cerró con `COMMIT;`. Cero bloques `DO`, cero escrituras, `feature_flags` intacto, paso 99 no ejecutado, OLA 18 sin acciones, PR #200 sin merge ni cierre. En las cuatro, `transaction_read_only = on`.

Los bloques no pudieron unirse en una sola llamada porque el cliente devuelve únicamente el resultado de la última sentencia. Las etiquetas `bloque` de los bloques D3 y D4 se ejecutaron con su propio nombre (`D3_EFSEARCH_100`, `D4_EFSEARCH_200`); el archivo SQL las deja anotadas en comentarios.

## 1. Confirmaciones en la misma transacción (las cuatro llamadas)

| Bloque | `now()` (UTC) | Filas totales | md5 v2 | md5 v3 | `feature_flags` |
|---|---|---|---|---|---|
| D1 | 2026-12-10 02:08:42.537016 | 92,513 (lote OLA17: 100) | `ad99a36b16681b09dc5a4a9f054422d6` | `014170b079719e734134dee986f7b28b` | 9 filas, `d3ac8ca216813840e9ef9ed7f440a806` |
| D2 | 2026-12-10 02:09:00.226453 | 92,513 | igual | igual | 9, igual |
| D3 | 2026-12-10 02:09:00.965902 | 92,513 | igual | igual | 9, igual |
| D4 | 2026-12-10 02:09:01.952798 | 92,513 | igual | igual | 9, igual |

## 2. Estadísticas de la tabla `public.biblioteca_vectores` y de sus índices (D1)

| Campo | Valor |
|---|---|
| `last_vacuum` | nulo (`vacuum_count` 0) |
| `last_autovacuum` | 2026-11-25 13:04:29.187801+00 (`autovacuum_count` 14) |
| `last_analyze` | 2026-07-30 23:45:31.03227+00 (`analyze_count` 2) |
| `last_autoanalyze` | 2026-11-26 21:08:05.076564+00 (`autoanalyze_count` 19) |
| `n_tup_ins` / `n_tup_upd` / `n_tup_del` | 93,303 / 188,705 / 759 (acumulados históricos) |
| `n_live_tup` / `n_dead_tup` | 92,513 / 7,345 |

Índice vectorial: `idx_biblio_hnsw` · `USING hnsw (embedding vector_cosine_ops) WITH (m='16', ef_construction='64')` · 130,154,496 bytes · `idx_scan` 7,941 · `idx_tup_read` 2,219,380 · `idx_tup_fetch` 2,099,545. Otros índices: `biblioteca_vectores_pkey` (`idx_scan` 370,723), `idx_biblio_coleccion` (4,453), `idx_biblio_ingest_batch` (4,681), `idx_biblio_instrumento_articulo` (316), `idx_biblio_jurisdiccion` (4,323), `idx_biblio_materia` (88,502), `idx_biblio_norma_vigente` (90,137).

**Ventana 2026-12-09 23:13 UTC a 23:58 UTC (17:13–17:58 UTC-6):** `last_vacuum`, `last_autovacuum`, `last_analyze` y `last_autoanalyze` quedan **fuera** de la ventana (los cuatro indicadores devueltos son `null`/`false`). No se registró `VACUUM` ni `ANALYZE` de la tabla en esa ventana. Los últimos son del 25 y 26 de noviembre de 2026 (autovacuum y autoanalyze) y del 30 de julio de 2026 (analyze manual).

Límite de la medición: los contadores de `pg_stat_*` (`n_tup_ins`, `idx_scan`, etc.) son acumulados desde el último reinicio de estadísticas y no se tomó una lectura anterior a la ventana, por lo que **no se puede aislar cuánto de ellos ocurrió dentro de la ventana**. Tampoco se midió el estado del grafo HNSW previo a la carga.

## 3. `buscar_biblioteca_v2`, consulta `CC:1879`, variando `hnsw.ef_search` (D2–D4)

Llamada: `buscar_biblioteca_v2(embedding de CC:1879, 'mayalex_normativos', NULL, 20, true)`; el rango es el `ord` real de `WITH ORDINALITY` con el alias de 9 columnas.

| `ef_search` | Filas devueltas | `CC:1421` |
|---|---|---|
| 40 (valor por defecto de la sesión) | 9 | **no aparece** |
| 100 (`SET LOCAL`) | 20 | **rango 10, similitud 0.87819** |
| 200 (`SET LOCAL`) | 20 | **rango 10, similitud 0.87819** |

Con 40 la lista es `CC:1879, 864, 1831, 1865, 786, 2097, 1786, 1882, 1884`, igual a la medida en la Opción 3 (escenarios A y B). Al ampliar la exploración a 100 o 200, `CC:1421` vuelve en el rango 10, que es su rango exacto sin índice. Las listas de 100 y 200 coinciden en los rangos 1–17 y difieren en los rangos 18–20 (con 100: `CODIGO_FAMILIA:93` 0.87336, `CC:1464` 0.87261, `CC:1460` 0.87210; con 200: `CC:1676` 0.87359, `CODIGO_FAMILIA:93` 0.87336, `CC:1464` 0.87261), de modo que 100 todavía no reproduce exactamente la lista de 200.

Lectura factual: la ausencia de `CC:1421` en `v2 CC:1879` depende de la profundidad de exploración del grafo (con `ef_search` 40 el pool vigente devuelve 9 filas) y desaparece con `ef_search` 100 o 200. Esta prueba no indica por sí sola cuál es la causa de la diferencia frente a la línea base ANTES (que sí devolvía `CC:1421`): no hay una lectura de `ef_search` ni del grafo al momento de la línea base, y el índice contiene hoy los nodos de las 100 filas del lote.

## 4. Salidas crudas

D1 (`2026-12-10T02:08:42.537016+00:00`):

```json
{"now": "2026-12-10T02:08:42.537016+00:00", "tabla": {"relname": "biblioteca_vectores", "n_tup_del": 759, "n_tup_ins": 93303, "n_tup_upd": 188705, "n_dead_tup": 7345, "n_live_tup": 92513, "last_vacuum": null, "last_analyze": "2026-07-30T23:45:31.03227+00:00", "vacuum_count": 0, "analyze_count": 2, "last_autovacuum": "2026-11-25T13:04:29.187801+00:00", "autovacuum_count": 14, "last_autoanalyze": "2026-11-26T21:08:05.076564+00:00", "autoanalyze_count": 19}, "bloque": "D1_ESTADISTICAS", "md5_v2": "ad99a36b16681b09dc5a4a9f054422d6", "md5_v3": "014170b079719e734134dee986f7b28b", "indices": [{"def": "CREATE UNIQUE INDEX biblioteca_vectores_pkey ON public.biblioteca_vectores USING btree (id)", "bytes": 11116544, "idx_scan": 370723, "idx_tup_read": 3919958, "indexrelname": "biblioteca_vectores_pkey", "idx_tup_fetch": 834843}, {"def": "CREATE INDEX idx_biblio_coleccion ON public.biblioteca_vectores USING btree (coleccion)", "bytes": 1925120, "idx_scan": 4453, "idx_tup_read": 245234487, "indexrelname": "idx_biblio_coleccion", "idx_tup_fetch": 5598751}, {"def": "CREATE INDEX idx_biblio_hnsw ON public.biblioteca_vectores USING hnsw (embedding vector_cosine_ops) WITH (m='16', ef_construction='64')", "bytes": 130154496, "idx_scan": 7941, "idx_tup_read": 2219380, "indexrelname": "idx_biblio_hnsw", "idx_tup_fetch": 2099545}, {"def": "CREATE INDEX idx_biblio_ingest_batch ON public.biblioteca_vectores USING btree (ingest_batch) WHERE (ingest_batch IS NOT NULL)", "bytes": 278528, "idx_scan": 4681, "idx_tup_read": 3652885, "indexrelname": "idx_biblio_ingest_batch", "idx_tup_fetch": 2294292}, {"def": "CREATE INDEX idx_biblio_instrumento_articulo ON public.biblioteca_vectores USING btree (instrumento_id, num_articulo_norm) WHERE (instrumento_id IS NOT NULL)", "bytes": 737280, "idx_scan": 316, "idx_tup_read": 21427, "indexrelname": "idx_biblio_instrumento_articulo", "idx_tup_fetch": 295}, {"def": "CREATE INDEX idx_biblio_jurisdiccion ON public.biblioteca_vectores USING btree (jurisdiccion)", "bytes": 1564672, "idx_scan": 4323, "idx_tup_read": 117390352, "indexrelname": "idx_biblio_jurisdiccion", "idx_tup_fetch": 509162}, {"def": "CREATE INDEX idx_biblio_materia ON public.biblioteca_vectores USING btree (materia)", "bytes": 1933312, "idx_scan": 88502, "idx_tup_read": 587072698, "indexrelname": "idx_biblio_materia", "idx_tup_fetch": 499927}, {"def": "CREATE INDEX idx_biblio_norma_vigente ON public.biblioteca_vectores USING btree (es_norma_vigente) WHERE (es_norma_vigente = true)", "bytes": 319488, "idx_scan": 90137, "idx_tup_read": 768276321, "indexrelname": "idx_biblio_norma_vigente", "idx_tup_fetch": 15723}], "filas_ola17": 100, "total_filas": 92513, "ventana_utc": ["2026-12-09 23:13:00+00", "2026-12-09 23:58:00+00"], "feature_flags_filas": 9, "feature_flags_huella": "d3ac8ca216813840e9ef9ed7f440a806", "hnsw_ef_search_sesion": "40", "transaction_read_only": "on", "reloptions_indices_hnsw": [{"idx": "idx_biblio_hnsw", "reloptions": ["m=16", "ef_construction=64"]}], "ultimo_por_tipo_en_ventana": {"last_vacuum": null, "last_analyze": false, "last_autovacuum": false, "last_autoanalyze": false}}
```

D2 (`ef_search` 40):

```json
{"now": "2026-12-10T02:09:00.226453+00:00", "bloque": "D2_EFSEARCH_DEFECTO", "md5_v2": "ad99a36b16681b09dc5a4a9f054422d6", "md5_v3": "014170b079719e734134dee986f7b28b", "v2_CC1879": [[1, "CODIGO_CIVIL:1879", 1.00000], [2, "CODIGO_CIVIL:864", 0.88958], [3, "CODIGO_CIVIL:1831", 0.88670], [4, "CODIGO_CIVIL:1865", 0.88480], [5, "CODIGO_CIVIL:786", 0.88437], [6, "CODIGO_CIVIL:2097", 0.87964], [7, "CODIGO_CIVIL:1786", 0.87893], [8, "CODIGO_CIVIL:1882", 0.87871], [9, "CODIGO_CIVIL:1884", 0.87823]], "total_filas": 92513, "hnsw_ef_search": "40", "feature_flags_filas": 9, "feature_flags_huella": "d3ac8ca216813840e9ef9ed7f440a806", "transaction_read_only": "on"}
```

D3 (`ef_search` 100):

```json
{"now": "2026-12-10T02:09:00.965902+00:00", "bloque": "D3_EFSEARCH_100", "md5_v2": "ad99a36b16681b09dc5a4a9f054422d6", "md5_v3": "014170b079719e734134dee986f7b28b", "v2_CC1879": [[1, "CODIGO_CIVIL:1879", 1.00000], [2, "CODIGO_CIVIL:864", 0.88958], [3, "CODIGO_CIVIL:1831", 0.88670], [4, "CODIGO_CIVIL:1865", 0.88480], [5, "CODIGO_CIVIL:786", 0.88437], [6, "CODIGO_CIVIL:2097", 0.87964], [7, "CODIGO_CIVIL:1786", 0.87893], [8, "CODIGO_CIVIL:1882", 0.87871], [9, "CODIGO_CIVIL:1884", 0.87823], [10, "CODIGO_CIVIL:1421", 0.87819], [11, "CODIGO_CIVIL:1803", 0.87733], [12, "CODIGO_CIVIL:90", 0.87710], [13, "CODIGO_CIVIL:1853", 0.87593], [14, "CODIGO_CIVIL:1200", 0.87577], [15, "CODIGO_CIVIL:2234", 0.87551], [16, "CODIGO_CIVIL:787", 0.87405], [17, "CODIGO_CIVIL:1796", 0.87399], [18, "CODIGO_FAMILIA:93", 0.87336], [19, "CODIGO_CIVIL:1464", 0.87261], [20, "CODIGO_CIVIL:1460", 0.87210]], "total_filas": 92513, "hnsw_ef_search": "100", "feature_flags_filas": 9, "feature_flags_huella": "d3ac8ca216813840e9ef9ed7f440a806", "transaction_read_only": "on"}
```

D4 (`ef_search` 200):

```json
{"now": "2026-12-10T02:09:01.952798+00:00", "bloque": "D4_EFSEARCH_200", "md5_v2": "ad99a36b16681b09dc5a4a9f054422d6", "md5_v3": "014170b079719e734134dee986f7b28b", "v2_CC1879": [[1, "CODIGO_CIVIL:1879", 1.00000], [2, "CODIGO_CIVIL:864", 0.88958], [3, "CODIGO_CIVIL:1831", 0.88670], [4, "CODIGO_CIVIL:1865", 0.88480], [5, "CODIGO_CIVIL:786", 0.88437], [6, "CODIGO_CIVIL:2097", 0.87964], [7, "CODIGO_CIVIL:1786", 0.87893], [8, "CODIGO_CIVIL:1882", 0.87871], [9, "CODIGO_CIVIL:1884", 0.87823], [10, "CODIGO_CIVIL:1421", 0.87819], [11, "CODIGO_CIVIL:1803", 0.87733], [12, "CODIGO_CIVIL:90", 0.87710], [13, "CODIGO_CIVIL:1853", 0.87593], [14, "CODIGO_CIVIL:1200", 0.87577], [15, "CODIGO_CIVIL:2234", 0.87551], [16, "CODIGO_CIVIL:787", 0.87405], [17, "CODIGO_CIVIL:1796", 0.87399], [18, "CODIGO_CIVIL:1676", 0.87359], [19, "CODIGO_FAMILIA:93", 0.87336], [20, "CODIGO_CIVIL:1464", 0.87261]], "total_filas": 92513, "hnsw_ef_search": "200", "feature_flags_filas": 9, "feature_flags_huella": "d3ac8ca216813840e9ef9ed7f440a806", "transaction_read_only": "on"}
```

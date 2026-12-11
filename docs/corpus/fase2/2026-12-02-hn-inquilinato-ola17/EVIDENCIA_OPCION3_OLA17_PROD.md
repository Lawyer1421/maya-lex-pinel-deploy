# Evidencia Opción 3 (Auditor DevOps) — OLA 17 en producción, top-20 con rango y similitud reales (solo lectura)

Escrito para: el CLO y el Auditor DevOps (decisión entre enmienda escrita —Opción 1— y paso 99 —Opción 2—). Este documento **no adopta posición** sobre esa decisión.

**Proyecto:** `maya-lex-ia-pinel-hn` (`thgrhueckkjdutjvcufp`). **Operación:** solo lectura (un bloque DO que termina en error deliberado). Cero escrituras, `feature_flags` intacto, `ejecutar_prod.ps1` no ejecutado, paso 99 no ejecutado, OLA 18 sin acciones, PR #200 sin merge ni cierre.

## 1. Estado de producción durante la medición

| Verificación | Valor leído (`ts_servidor` 2026-12-09T23:58:35.570101+00:00) |
|---|---|
| Filas `biblioteca_vectores` | 92,513 |
| Filas `OLA17_LI_1966_01` / `OLA18_JCA_1987_01` | 100 / 0 |
| md5(prosrc) `buscar_biblioteca_v2` | `ad99a36b16681b09dc5a4a9f054422d6` |
| md5(prosrc) `buscar_biblioteca_v3` | `014170b079719e734134dee986f7b28b` |
| `feature_flags` | 9 filas, huella `d3ac8ca216813840e9ef9ed7f440a806` |
| GUC de sesión HNSW | `iterative_scan=off`, `max_scan_tuples=20000` |

Coinciden con lo esperado (92,513; v2 `ad99a36b…`; v3 `014170b0…`; flags `d3ac8ca2…`).

## 2. Scripts ejecutados y SHA-256

| Archivo | SHA-256 | `ts_servidor` |
|---|---|---|
| `BATERIA_30_OPCION3_TOP20_SIMILITUD.sql` | `be57b84008c9fcfc14702a8deffddab1dfd5c91f242b90204342409050a8b2b0` | 2026-12-09T23:58:35.570101+00:00 |
| `BATERIA_30_OPCION3_CASO_1_CON14.sql` | `f1d7b442e74db7c1636f263bca404ba9467e03a8eb28be4ca7b9aa68d96ca2bf` | 2026-12-10T00:00:50.90584+00:00 |
| `BATERIA_30_OPCION3_CASO_2_CC1879.sql` | `199295a08dcc13f195842b83de3f4e3b438dd2ad0d9037babcce30699d94227e` | 2026-12-10T00:01:34.302729+00:00 |
| `BATERIA_30_OPCION3_CASO_3_CT780.sql` | `fa37e4ee11c6f7f6f00fa37cd34be63dfef5dc13541be46d0458e84b72075018` | 2026-12-10T00:21:00.264659+00:00 |
| `BATERIA_30_OPCION3_CASO_4_LOAT38.sql` | `0c4e4d82b17503bcf1cbb171acb151806608da28074da86e24755507815a7d43` | 2026-12-10T00:23:27.089255+00:00 |

El archivo principal contiene además modos no ejecutados (DETALLE/EXACTO/ATRIBUTOS); solo se ejecutó `modo := 'RESUMEN'`. Los cuatro archivos CASO tienen cuerpo idéntico y solo cambia `det_q`.

## 3. Escenarios y sus límites

- **A (estado actual):** llamadas reales `buscar_biblioteca_v2(emb,'mayalex_normativos',NULL,20,true)` y `buscar_biblioteca_v3(emb,'mayalex_normativos',NULL,20,true,'HN')`, 5 pasadas por consulta. Rango = `ord` real de `WITH ORDINALITY AS r(id, contenido, num_articulo, fuente, fuente_tipo, jurisdiccion, es_norma_vigente, similarity, ord)`.
- **B (contrafactual sin el lote):** réplica inline de la consulta de cada función (mismo filtro, mismo `ORDER BY … LIMIT 20`, **mismo índice HNSW**) con `AND b.ingest_batch IS DISTINCT FROM 'OLA17_LI_1966_01'`. Es **post-filtro sobre un índice que sí contiene los nodos del lote**; no reproduce bit a bit el grafo previo a la carga. v3 fija `hnsw.iterative_scan=relaxed_order` y `hnsw.max_scan_tuples=10000` con `set_config(…, true)` y los restaura. 5 pasadas.
- **C (fidelidad de la réplica):** la misma réplica sin exclusión, 1 pasada; debe igualar a A.
- **E (verdad exacta, sin índice):** `ORDER BY (b.embedding <=> $1) + 0, b.id` secuencial, filas vigentes con `revision_pendiente=false` (sin filtro de jurisdicción: para estas consultas coincide con v3), top-25, con y sin el lote.

## 4. Estabilidad y fidelidad (30 consultas × v2/v3)

- Filas medidas: 60. Estables en las 5 pasadas (A y B): 60/60. Réplica C igual a A: 60/60.
- Filas del lote presentes en A: consulta n.º 3 v2=2, consulta n.º 18 v2=1, consulta n.º 18 v3=1, consulta n.º 26 v2=1, consulta n.º 26 v3=1; resto 0.
- Combinaciones donde A ≠ B (únicas 5 de 60): CONSTITUCION_REPUBLICA:14 v2; CODIGO_TRABAJO:780 v2; CODIGO_TRABAJO:780 v3; LEY_ORGANIZACION_TRIBUNALES:38 v2; LEY_ORGANIZACION_TRIBUNALES:38 v3.
- Lectura: A y B son deterministas en la sesión; la diferencia A↔B no es ruido de ejecución.

## 5. Tabla de los 6 casos afectados

Formato `rango / similitud`. «Sin lote» = escenario B (post-filtro) y E (exacto). Los 8 IDs de la tabla de pérdidas del criterio (c) estricto: CON:204, CC:76, CC:1421, CPC:821, CPC:882, LOAT:78.

| Caso | Fn | nA / nB | ID perdido | B (sin lote) | A (con lote) | Exacto sin lote | Exacto con lote |
|---|---|---|---|---|---|---|---|
| CON:14 | v2 | 20 / 19 | CON:204 | ausente | ausente | 24 / 0.87274 | ausente |
| CON:14 | v2 | 20 / 19 | CC:76 | 19 / 0.87307 | ausente | 23 / 0.87307 | 25 / 0.87307 |
| CC:1879 | v2 | 9 / 9 | CC:1421 | ausente | ausente | 10 / 0.87819 | 10 / 0.87819 |
| CT:780 | v2 | 19 / 18 | CPC:821 | ausente | ausente | 20 / 0.89242 | 21 / 0.89242 |
| CT:780 | v2 | 19 / 18 | CPC:882 | ausente | ausente | 21 / 0.89241 | 22 / 0.89241 |
| CT:780 | v3 | 20 / 20 | CPC:821 | 20 / 0.89242 | ausente | 20 / 0.89242 | 21 / 0.89242 |
| LOAT:38 | v2 | 20 / 20 | LOAT:78 | 20 / 0.88843 | ausente | 20 / 0.88843 | 21 / 0.88843 |
| LOAT:38 | v3 | 20 / 20 | LOAT:78 | 20 / 0.88843 | ausente | 20 / 0.88843 | 21 / 0.88843 |

«ausente» en B/A = no está en esa lista de 20 (o de 9–19 filas en v2); en «Exacto» solo se consulta el top-25 (todos aparecen).

### 5.1 Filas LEY_INQUILINATO que entran

| Caso | Fn | En A (rango / sim) | En exacto con lote (rango / sim) |
|---|---|---|---|
| CON:14 | v2 | LI:52 19 / 0.87393, LI:5 20 / 0.87309 | LI:52 22 / 0.87393, LI:5 24 / 0.87309 |
| CC:1879 | v2 | — | — |
| CT:780 | v2 | LI:80 19 / 0.89291 | LI:80 20 / 0.89291 |
| CT:780 | v3 | LI:80 20 / 0.89291 | LI:80 20 / 0.89291 |
| LOAT:38 | v2 | LI:58 20 / 0.88845 | LI:58 20 / 0.88845, LI:84 23 / 0.88763 |
| LOAT:38 | v3 | LI:58 20 / 0.88845 | LI:58 20 / 0.88845, LI:84 23 / 0.88763 |

## 6. Citas PRIMARY efectivas en tiempo de ejecución (`clasificarFragmentoClo`, fail-closed)

Se ejecutó la función real (`lib/legal-retrieval/clo-guards.ts`) con `tsx` sobre los atributos que devuelve la RPC (`fuente`, `fuente_tipo`, `jurisdiccion`, `es_norma_vigente`, `num_articulo`), contexto por defecto (objetivo HN). Condición C8: `LEY_INQUILINATO` no está registrada en `INSTRUMENT_IDS`/`FUENTES_CANONICAS`/`NORM_IDS`, por lo que **toda fila del lote resulta CONTEXT con bloqueo `SIN_INSTRUMENT_ID`** (sin PRIMARY efectivo).

| Caso | Fn | PRIMARY efectivas sin lote (B) | con lote (A) | Filas LI con rol PRIMARY | PRIMARY que salen | PRIMARY que entran |
|---|---|---|---|---|---|---|
| CON:14 | v2 | 19 | 18 | 0 | CC:76 | — |
| CC:1879 | v2 | 9 | 9 | 0 | — | — |
| CT:780 | v2 | 18 | 18 | 0 | — | — |
| CT:780 | v3 | 20 | 19 | 0 | CPC:821 | — |
| LOAT:38 | v2 | 20 | 19 | 0 | LOAT:78 | — |
| LOAT:38 | v3 | 20 | 19 | 0 | LOAT:78 | — |

Las filas del lote que entran (LI:5, :52, :80, :58) operan hoy como **CONTEXT**. Qué parte de los rangos 19–20 llega al usuario depende de la fusión, del rerank y del `k` final de la ruta de la aplicación; ese paso no se midió aquí. Con `metadata.norm_id` presente el clasificador marcó las filas de la Constitución como `IDENTIDAD_PAIS_INCONSISTENTE` (el id `HN:CONSTITUCION_REPUBLICA` no figura en el registro); esa variante se conserva en el JSON (`rol_con_metadata`) pero no se usa para los conteos porque la RPC no devuelve `metadata`.

## 7. Hallazgos factuales

1. **LOAT:78 (v2 y v3, consulta LOAT:38):** exacto sin lote rango 20 (0.88843); LI:58 entra en el rango 20 con 0.88845 (margen 0.00002) y LOAT:78 queda en el rango exacto 21. Desplazamiento real por ranking.
2. **CPC:821 (v3, CT:780):** exacto sin lote rango 20 (0.89242); LI:80 entra en el rango 20 con 0.89291 y CPC:821 pasa al 21. Desplazamiento real por ranking.
3. **CC:76 (v2, CON:14):** en B ocupa el rango 19 (0.87307); su rango exacto sin lote es 23. Con el lote A tiene 20 filas y entran LI:52 (0.87393) y LI:5 (0.87309). En v3, A = B y CC:76 no aparece.
4. **CON:204 (v2, CON:14):** su rango exacto sin lote es 24; B no lo devuelve y la línea base ANTES sí lo traía. B no reproduce ANTES en este id (ver límites); en el top-20 exacto nunca estuvo.
5. **CC:1421 (v2, CC:1879):** A = B (9 filas cada una) y no hay filas LI en el top-25 exacto con ni sin lote; el rango exacto es 10 (0.87819). La pérdida v2 no se explica por las filas del lote en los resultados; v3 sí lo devuelve (rango 10).
6. **CPC:821 y CPC:882 (v2, CT:780):** B tiene 18 filas y A 19 (entra LI:80, 0.89291); ni A ni B devuelven CPC:821/882 (rangos exactos sin lote 20 y 21; con lote 21 y 22). El pool v2 ya era menor de 20 sin lote.
7. En las 6 combinaciones, ninguna fila LI llega como PRIMARY efectiva; la PRIMARY efectiva se reduce en 1 en v2 CON:14, v3 CT:780, v2 LOAT:38 y v3 LOAT:38 (CC:76, CPC:821, LOAT:78, LOAT:78), y no cambia en v2 CC:1879 ni v2 CT:780.

## 8. Errata de las baterías ANTES/DESPUÉS

Los scripts `…_Q2_v2.sql` y `…_Q2_v3.sql` usaban `WITH ORDINALITY AS r(id, similarity, ord)` sobre una función de 8 columnas: `ord` era `num_articulo`. Las listas y los `md5_primary` de `BATERIA_30_ANTES_PROD_OLA17.*` y `BATERIA_30_DESPUES_PROD_OLA17.*` están ordenados por artículo (texto) y no por rango de retorno; la explicación de «orden de retorno» en esos documentos era inexacta (incluida mi corrección anterior). Los conjuntos, `nV/nG/nP` y el resultado del criterio (c) por conjuntos no cambian. Se agregó una nota de errata a ambos `.md`; los `.json` no se modificaron.

## 9. Límites y salvedades

- B es post-filtro sobre un índice que contiene el lote: no es el estado previo a la carga. La diferencia con ANTES en CON:204 (v2 CON:14) lo ilustra. Una réplica bit a bit exigiría reconstruir el índice sin el lote (escritura), no autorizada.
- En v3 el filtro del escenario E no incluye `jurisdiccion='HN'`; para estas consultas el top-25 exacto coincide con la lista v3.
- La salida CASO 4 se truncó en el canal de error (E con lote rango 25; E sin lote rangos 24–25). Los rangos 18–23 sin lote se confirmaron con una consulta de solo lectura posterior (sin `ts_servidor` propio): 18 LJC:11, 19 LOAT:46, 20 LOAT:78 (0.88843), 21 LOAT:222, 22 LOAT:228, 23 LOAT:169. Las listas A y B del CASO 4 se transcribieron de la salida visible.
- Los datos crudos de los CASO 1–3 y del RESUMEN se recuperaron del registro de la sesión y se guardan en el `.json` adjunto.
- Conteos de PRIMARY efectivas: se calcularon fuera de la base con el clasificador del repositorio sobre los atributos leídos; no se midió la ruta completa de la aplicación (fusión, rerank, `k`).
- Primera ejecución y reintentos: intentos anteriores se truncaron en el canal de error (≈14 000 caracteres) y se reemplazaron por la salida compacta; no escribieron nada.

## 10. Decisión

La elección entre la Opción 1 (enmienda escrita al criterio (c)) y la Opción 2 (paso 99) queda en manos del CLO.

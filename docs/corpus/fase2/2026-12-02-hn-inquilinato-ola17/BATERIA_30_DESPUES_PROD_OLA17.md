# Batería «DESPUÉS» de 30 consultas en producción — OLA 17 (solo lectura)

**Proyecto:** `maya-lex-ia-pinel-hn` (ref `thgrhueckkjdutjvcufp`). Solo `SELECT` y un bloque DO que no escribe. Cero escrituras, `feature_flags` intacto, `ejecutar_prod.ps1` no ejecutado por esta sesión.

> **ERRATA (2026-12-10):** igual que en la línea base, el alias `r(id, similarity, ord)` quedó desfasado: las listas y los `md5` de este documento están ordenados por `num_articulo` (texto) y no por rango de retorno; los símbolos «=» / «≈» (misma huella / mismo conjunto en distinto orden) no describen el orden real de retorno. Los conjuntos y el resultado por conjuntos del criterio (c) no se afectan. Medición corregida con rango y similitud reales: [EVIDENCIA_OPCION3_OLA17_PROD.md](EVIDENCIA_OPCION3_OLA17_PROD.md).

**Se ejecutaron exactamente los mismos scripts** de la línea base ([BATERIA_30_ANTES_PROD_OLA17.md](BATERIA_30_ANTES_PROD_OLA17.md)): `BATERIA_30_ANTES_PROD_Q2_v2.sql`, `…_Q2_v3.sql`, `…_Q3_latencia.sql` (SHA-256 sin cambios, ids fijados). Comparación consulta por consulta contra `BATERIA_30_ANTES_PROD_OLA17.json`.

## 1. Sellos

| Elemento | Valor |
|---|---|
| `now()` post-auditoría | `2026-12-09 23:36:32.0248+00` |
| `now()` Q2-v2 | `2026-12-09 23:36:57.517093+00` |
| `now()` Q2-v3 | `2026-12-09 23:37:27.394756+00` |
| `now()` Q3 latencia | `2026-12-09T23:38:14.645987+00:00` |
| SHA-256 de `BATERIA_30_DESPUES_PROD_OLA17.json` | `9dfa70eaafc5f78101429a16360d9c1d4dfe4a56799dea08f651776fc97e611b` |
| SHA-256 de la batería (30 ids, igual que ANTES) | `7b722cb7c9fda8b9cb4ef5759e8ac903dde2b589337c7457086681b018ac2f48` |

## 2. Veredicto del criterio (c)

**NO CUMPLE de forma estricta.** Aplicando literalmente «ninguna consulta testigo pierde una norma PRIMARY que devolvía en su top-20», 6 de las 60 combinaciones consulta×función (4 consultas distintas: v2 en 4 de ellas, v3 en 2) pierden al menos un id PRIMARY, 8 ids en total:

| Función | Consulta testigo | Id PRIMARY perdido | Id nuevo que entra | n_vigente antes → después |
|---|---|---|---|---|
| v2 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:14` | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:204`, `OLA4_CC_2014_01:CODIGO_CIVIL:76` | `OLA17_LI_1966_01:LEY_INQUILINATO:5`, `OLA17_LI_1966_01:LEY_INQUILINATO:52` | 20 → 20 |
| v2 | `OLA4_CC_2014_01:CODIGO_CIVIL:1879` | `OLA4_CC_2014_01:CODIGO_CIVIL:1421` | — (ninguno) | 10 → 9 |
| v2 | `OLA7_CT_2023_01:CODIGO_TRABAJO:780` | `OLA6_CPC_2024_01:CODIGO_PROCESAL_CIVIL:821`, `OLA6_CPC_2024_01:CODIGO_PROCESAL_CIVIL:882` | `OLA17_LI_1966_01:LEY_INQUILINATO:80` | 20 → 19 |
| v3 | `OLA7_CT_2023_01:CODIGO_TRABAJO:780` | `OLA6_CPC_2024_01:CODIGO_PROCESAL_CIVIL:821` | `OLA17_LI_1966_01:LEY_INQUILINATO:80` | 20 → 20 |
| v2 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38` | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78` | `OLA17_LI_1966_01:LEY_INQUILINATO:58` | 20 → 20 |
| v3 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38` | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78` | `OLA17_LI_1966_01:LEY_INQUILINATO:58` | 20 → 20 |

Resumen por función: v2 — 25/30 consultas idénticas (mismo orden e ids), 1 con mismo conjunto en otro orden, 4 consultas con pérdida (6 ids); v3 — 27/30 idénticas, 1 con mismo conjunto en otro orden, 2 consultas con pérdida (2 ids). En el resto ningún id PRIMARY salió.

### Lectura de las pérdidas (para el dictamen del Auditor DevOps; no es una excepción otorgada)

- **Entra al menos una fila nueva de OLA 17 y sale una PRIMARY** (5 de las 6 combinaciones: v3 `LOAT:38` y `CT:780`; v2 `LOAT:38`, `CON:14` y `CT:780`): entran filas `LEY_INQUILINATO` (arts. 58, 80, 5 y 52) y salen `LOAT:78`, `CPC:821`, `CON:204`, `CC:76` y `CPC:882`. Con tope de 20 resultados la entrada de normas nuevas puede desplazar a otras; el criterio literal no admite ni siquiera eso. (En v2 `CT:780` el pool baja además de 20 a 19: entra 1 y salen 2.)
- **Sin fila nueva (v2 `CC:1879`):** el pool vigente de v2 baja de 10 a 9 y sale `CC:1421` sin que entre ninguna fila OLA 17. Es inestabilidad del índice HNSW con filtro posterior (hallazgo M-HNSW ya documentado: v2 filtra después de `ef_search`), no desplazamiento. v3 no se ve afectada en esa consulta (20/20, mismo md5).
- **v3 conserva 20/20 en las 30 consultas**; no hay ninguna consulta en 0.
- Un id PRIMARY de OLA 17 aparece en el top-20 de 3 consultas de v2 y 2 de v3.
- Si el Auditor/CLO prefieren un criterio tolerante (p. ej. «pierde solo por desplazamiento de una fila nueva del lote, nunca por pérdida del pool»), la única violación fuera de ese criterio es v2 `CC:1879`. Esa decisión corresponde al Auditor DevOps y al CLO; este documento no la adopta.

## 3. Resultados por consulta

`nV/nG/nP` ANTES → DESPUÉS; «=» indica misma huella md5 de la lista PRIMARY ordenada; «≈» mismo conjunto en distinto orden; «Δ» conjunto distinto.

| # | Consulta (id) | v2 ANTES | v2 DESPUÉS | v2 | v3 ANTES | v3 DESPUÉS | v3 |
|---|---|---|---|---|---|---|---|
| 1 | `OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:15` | 14/18/14 | 14/18/14 | = | 20/20/19 | 20/20/19 | = |
| 2 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:101` | 20/20/20 | 20/20/20 | ≈ | 20/20/20 | 20/20/20 | = |
| 3 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:14` | 20/20/20 | 20/20/20 | Δ (pierde 2) | 20/20/20 | 20/20/20 | = |
| 4 | `mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a` | 0/20/0 | 0/20/0 | = | 20/20/20 | 20/20/20 | = |
| 5 | `mayalex_normativos:01_PENAL_7a02f00a_0174_doc_a290f50e` | 1/20/1 | 1/20/1 | = | 20/20/20 | 20/20/20 | = |
| 6 | `mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2` | 0/20/0 | 0/20/0 | = | 20/20/20 | 20/20/20 | = |
| 7 | `mayalex_normativos:cpc_comentado_art0196_comentario_c3` | 1/20/1 | 1/20/1 | = | 20/20/20 | 20/20/20 | = |
| 8 | `mayalex_normativos:cpc_comentado_art0256_comentario_c0` | 1/20/1 | 1/20/1 | = | 20/20/20 | 20/20/20 | = |
| 9 | `OLA4_CC_2014_01:CODIGO_CIVIL:1879` | 10/10/10 | 9/9/9 | Δ (pierde 1) | 20/20/20 | 20/20/20 | = |
| 10 | `OLA5_CF_2023_01:CODIGO_FAMILIA:120-A` | 0/20/0 | 0/20/0 | = | 20/20/20 | 20/20/20 | = |
| 11 | `OLA5_CF_2023_01:CODIGO_FAMILIA:175` | 0/20/0 | 0/20/0 | = | 20/20/20 | 20/20/20 | = |
| 12 | `OLA5_CF_2023_01:CODIGO_FAMILIA:196` | 20/20/20 | 20/20/20 | = | 20/20/20 | 20/20/20 | = |
| 13 | `mayalex_normativos:reglamento_notariado_2012_a17` | 14/14/14 | 14/14/14 | = | 20/20/20 | 20/20/20 | = |
| 14 | `OLA10_NOT_2006_01:LEY_NOTARIADO:28` | 16/20/15 | 16/20/15 | = | 20/20/19 | 20/20/19 | = |
| 15 | `OLA10_NOT_2006_01:LEY_NOTARIADO:45` | 20/20/20 | 20/20/20 | = | 20/20/20 | 20/20/20 | = |
| 16 | `OLA7_CT_2023_01:CODIGO_TRABAJO:218` | 20/20/20 | 20/20/20 | = | 20/20/20 | 20/20/20 | = |
| 17 | `OLA7_CT_2023_01:CODIGO_TRABAJO:654` | 20/20/19 | 20/20/19 | = | 20/20/19 | 20/20/19 | = |
| 18 | `OLA7_CT_2023_01:CODIGO_TRABAJO:780` | 20/20/20 | 19/20/19 | Δ (pierde 2) | 20/20/20 | 20/20/20 | Δ (pierde 1) |
| 19 | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:14` | 19/19/19 | 19/19/19 | = | 20/20/20 | 20/20/20 | = |
| 20 | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:55` | 9/18/9 | 9/18/9 | = | 20/20/19 | 20/20/19 | ≈ |
| 21 | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:62` | 14/15/14 | 14/15/14 | = | 20/20/19 | 20/20/19 | = |
| 22 | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:116` | 20/20/20 | 20/20/20 | = | 20/20/20 | 20/20/20 | = |
| 23 | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:155` | 6/20/6 | 6/20/6 | = | 20/20/20 | 20/20/20 | = |
| 24 | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:66` | 8/9/8 | 8/9/8 | = | 20/20/20 | 20/20/20 | = |
| 25 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202` | 0/20/0 | 0/20/0 | = | 20/20/20 | 20/20/20 | = |
| 26 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38` | 20/20/19 | 20/20/19 | Δ (pierde 1) | 20/20/19 | 20/20/19 | Δ (pierde 1) |
| 27 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78` | 15/15/14 | 15/15/14 | = | 20/20/19 | 20/20/19 | = |
| 28 | `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37` | 20/20/16 | 20/20/16 | = | 20/20/16 | 20/20/16 | = |
| 29 | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:193` | 20/20/19 | 20/20/19 | = | 20/20/19 | 20/20/19 | = |
| 30 | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:21` | 20/20/20 | 20/20/20 | = | 20/20/20 | 20/20/20 | = |

Las 60 listas PRIMARY completas (con `ids_perdidas`, `ids_nuevas` y `criterio_c` por consulta y función) están en el JSON. Transcripción verificada: las 8 listas que cambiaron se transcribieron y su `md5(ids unidos con coma)` coincide con el del servidor; las 52 restantes son idénticas al ANTES por igualdad de md5 entregado por el servidor.

## 4. Latencia (mismo método que ANTES)

| Función | p50 ANTES | p50 DESPUÉS | p95 ANTES | p95 DESPUÉS | máx ANTES | máx DESPUÉS | Umbral p95 | Resultado |
|---|---|---|---|---|---|---|---|---|
| `buscar_biblioteca_v2` | 1.5 ms | 1.5 ms | 1.8 ms | 1.8 ms | 1.9 ms | 2.1 ms | ≤ 50 ms | **CUMPLE** |
| `buscar_biblioteca_v3` | 96.6 ms | 96.9 ms | 100.3 ms | 98.3 ms | 156.6 ms | 159.3 ms | ≤ 150 ms | **CUMPLE** |

150 muestras por función. El máximo de v3 (159.3 ms) supera 150 ms en una sola muestra de `LEY_JUSTICIA_CONSTITUCIONAL:15` (mismo outlier que ANTES, 156.6 ms); el umbral acordado es sobre p95. Método: reloj del servidor, incluye planificación; no comparable con `EXPLAIN ANALYZE`. Detalle por consulta (p50/máx) en el JSON (`latencia_ms`). Consultas v3 con p50 ≈ 61–65 ms (como antes): `LJC:15`, `PENAL_7a02`, `LOAT:202`.

## 5. Notas

- El orden devuelto por las funciones no es estable entre corridas aun con el mismo conjunto (v2 `CON:101`, v3 `ADOP:55`); por eso la comparación es por conjunto y se informa aparte el orden distinto.
- Definición de PRIMARY y limitaciones: las del documento ANTES (criterio por metadata, no `clasificarFragmentoClo`). Las filas OLA 17 cuentan como PRIMARY en esta batería aunque la aplicación las trate como CONTEXT hasta el PR R4 (C8).
- Nada se modificó en la base. OLA 18 no se ejecuta hasta que el Auditor DevOps y el CLO se pronuncien sobre este resultado.


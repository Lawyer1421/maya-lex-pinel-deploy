# Decisión del tope hnsw.max_scan_tuples · 2026-12-04

**Destino:** prod (`thgrhueckkjdutjvcufp`) · **Autorización:** CLO 4-dic-2026: decision del tope 10000 vs 7500, recall y latencia, solo lectura, sin aplicar la migracion
**SHA medido (cabeza del repositorio al ejecutar):** `f7fe0e8978f227b761507d238c3f93e1b6f39891 (+ cambios sin confirmar en archivos rastreados)`

## Criterio declarado antes de medir (CLO y Auditor DevOps, 4-dic-2026)

- recall@20 del pool vigente `(…, 20, true)` en las 30 consultas, contra la búsqueda exacta: **promedio ≥ 0.95** y **ninguna consulta < 0.8**.
- Latencia (`Execution Time` del plan, servidor): **mediana ≤ 150 ms** y **p95 ≤ 500 ms**, globales sobre las muestras válidas de cada configuración (p95 por rango más cercano). Se muestran además mediana, p95 y máximo por consulta.
- Regla: si 10000 cumple todo, se queda 10000; si no y 7500 cumple todo, se propone 7500; si ninguno, solo se reporta.

## Método

Una sola corrida de scripts/retrieval/remedir-m-hnsw.ts `--decision`, cada paso en `BEGIN TRANSACTION READ ONLY … ROLLBACK` con `statement_timeout = 60s`. No se escribió nada en la base.
- **Recall:** búsqueda exacta con `SET LOCAL enable_indexscan = off` (además `enable_indexonlyscan` y `enable_bitmapscan`), mismos filtros y desempate por id; el plan se comprobó con EXPLAIN sin mencionar el índice HNSW.
- **Latencia:** 8 consultas × 2 configuraciones × (2 de calentamiento + 20 válidas) = 352 ejecuciones de EXPLAIN (ANALYZE), todas mezcladas en orden aleatorio (semilla `1144537622`). En cada consulta y configuración las primeras 2 ejecuciones en ese orden son de calentamiento y se descartan (32 descartadas; 320 válidas).
- **Consultas de latencia:** las 5 peores del «antes» (menor pool vigente, desempate por id), más las tres pedidas por el CLO; como estas se solapan con las peores, la unión se completó hasta 8 con las siguientes peores del «antes».

## Estado de la base

| Campo | Valor |
|---|---|
| pgvector | 0.8.0 |
| postgres | 17.6 |
| ef_search | 40 |
| v2_md5 | ad99a36b16681b09dc5a4a9f054422d6 |
| v2_config | — |
| v3_md5 | 4392a97aebc5ae90860a8ed2caa8124e |
| v3_config | {"search_path=public, pg_temp"} |
| filas_general | 13149 |
| filas_vigente | 7724 |
| filas_tabla | 92413 |
| indices_hnsw | idx_biblio_hnsw CREATE INDEX idx_biblio_hnsw ON public.biblioteca_vectores USING hnsw (embedding vector_cosine_ops) WITH (m='16', ef_construction='64') |

## Veredicto

| Tope | recall promedio | recall mínimo | mediana | p95 | máximo | Resultado |
|---|---:|---:|---:|---:|---:|---|
| 10000 | 0.97 ✔ | 0.8 ✔ | 12.6 ms ✔ | 32.3 ms ✔ | 155.7 ms | **CUMPLE** |
| 7500 | 0.96 ✔ | 0.75 ✘ | 8.4 ms ✔ | 25.1 ms ✔ | 110.8 ms | **NO CUMPLE** |

**Decisión según la regla: 10000 cumple todo el criterio; el tope se queda en 10000.**

Ninguna consulta, por separado, tiene p95 > 500 ms.

## Latencia global por configuración

| Configuración | Muestras válidas | Mediana | p95 | Máximo |
|---|---:|---:|---:|---:|
| despues_10000 | 160 | 12.6 ms | 32.3 ms | 155.7 ms |
| despues_7500 | 160 | 8.4 ms | 25.1 ms | 110.8 ms |

## Latencia por consulta

| Consulta | Materia | Configuración | Muestras | Mediana | p95 | Máximo |
|---|---|---|---:|---:|---:|---:|
| `mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a` | 01_PENAL | despues_10000 | 20 | 31.7 ms | 41.5 ms | 44.6 ms |
| `mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2` | 01_PENAL | despues_10000 | 20 | 24.5 ms | 26.2 ms | 155.7 ms |
| `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202` | 09_JUDICIAL | despues_10000 | 20 | 3.5 ms | 3.7 ms | 4 ms |
| `OLA5_CF_2023_01:CODIGO_FAMILIA:120-A` | 03_FAMILIA | despues_10000 | 20 | 4 ms | 4.8 ms | 7 ms |
| `OLA5_CF_2023_01:CODIGO_FAMILIA:175` | 03_FAMILIA | despues_10000 | 20 | 4 ms | 4.3 ms | 13 ms |
| `OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:15` | 00_CONSTITUCIONAL | despues_10000 | 20 | 2 ms | 2 ms | 30.5 ms |
| `mayalex_normativos:01_PENAL_7a02f00a_0174_doc_a290f50e` | 01_PENAL | despues_10000 | 20 | 12.9 ms | 15.6 ms | 36.4 ms |
| `mayalex_normativos:cpc_comentado_art0196_comentario_c3` | 02_CIVIL | despues_10000 | 20 | 14.5 ms | 16.5 ms | 17 ms |
| `mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a` | 01_PENAL | despues_7500 | 20 | 25.1 ms | 25.8 ms | 74.7 ms |
| `mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2` | 01_PENAL | despues_7500 | 20 | 19.3 ms | 20.9 ms | 24.7 ms |
| `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202` | 09_JUDICIAL | despues_7500 | 20 | 3.5 ms | 3.5 ms | 3.6 ms |
| `OLA5_CF_2023_01:CODIGO_FAMILIA:120-A` | 03_FAMILIA | despues_7500 | 20 | 4 ms | 4.1 ms | 4.2 ms |
| `OLA5_CF_2023_01:CODIGO_FAMILIA:175` | 03_FAMILIA | despues_7500 | 20 | 4 ms | 4.1 ms | 4.2 ms |
| `OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:15` | 00_CONSTITUCIONAL | despues_7500 | 20 | 2 ms | 2.2 ms | 4.1 ms |
| `mayalex_normativos:01_PENAL_7a02f00a_0174_doc_a290f50e` | 01_PENAL | despues_7500 | 20 | 12.8 ms | 13.1 ms | 13.4 ms |
| `mayalex_normativos:cpc_comentado_art0196_comentario_c3` | 02_CIVIL | despues_7500 | 20 | 13.9 ms | 16.1 ms | 110.8 ms |

## Recall@20 por consulta (pool vigente)

| Materia | id | exactos | despues_10000 | despues_7500 |
|---|---|---:|---:|---:|
| 00_CONSTITUCIONAL | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:14` | 20 | 0.85 | 0.85 |
| 00_CONSTITUCIONAL | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:101` | 20 | 1 | 1 |
| 00_CONSTITUCIONAL | `OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:15` | 20 | 0.8 | 0.8 |
| 01_PENAL | `mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a` | 20 | 0.85 | 0.8 |
| 01_PENAL | `mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2` | 20 | 1 | 0.75 |
| 01_PENAL | `mayalex_normativos:01_PENAL_7a02f00a_0174_doc_a290f50e` | 20 | 1 | 1 |
| 02_CIVIL | `OLA4_CC_2014_01:CODIGO_CIVIL:1879` | 20 | 0.95 | 0.95 |
| 02_CIVIL | `mayalex_normativos:cpc_comentado_art0196_comentario_c3` | 20 | 0.95 | 0.95 |
| 02_CIVIL | `mayalex_normativos:cpc_comentado_art0256_comentario_c0` | 20 | 1 | 1 |
| 03_FAMILIA | `OLA5_CF_2023_01:CODIGO_FAMILIA:175` | 20 | 0.95 | 0.95 |
| 03_FAMILIA | `OLA5_CF_2023_01:CODIGO_FAMILIA:196` | 20 | 0.95 | 0.95 |
| 03_FAMILIA | `OLA5_CF_2023_01:CODIGO_FAMILIA:120-A` | 20 | 0.95 | 0.95 |
| 03_NOTARIAL | `OLA10_NOT_2006_01:LEY_NOTARIADO:45` | 20 | 1 | 1 |
| 03_NOTARIAL | `mayalex_normativos:reglamento_notariado_2012_a17` | 20 | 1 | 1 |
| 03_NOTARIAL | `OLA10_NOT_2006_01:LEY_NOTARIADO:28` | 20 | 1 | 1 |
| 05_LABORAL | `OLA7_CT_2023_01:CODIGO_TRABAJO:218` | 20 | 1 | 1 |
| 05_LABORAL | `OLA7_CT_2023_01:CODIGO_TRABAJO:654` | 20 | 1 | 1 |
| 05_LABORAL | `OLA7_CT_2023_01:CODIGO_TRABAJO:780` | 20 | 0.95 | 0.95 |
| 06_FAMILIA | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:55` | 20 | 0.95 | 0.95 |
| 06_FAMILIA | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:14` | 20 | 1 | 1 |
| 06_FAMILIA | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:62` | 20 | 1 | 1 |
| 08_TRIBUTARIO | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:155` | 20 | 1 | 1 |
| 08_TRIBUTARIO | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:116` | 20 | 1 | 1 |
| 08_TRIBUTARIO | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:66` | 20 | 1 | 1 |
| 09_JUDICIAL | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202` | 20 | 1 | 1 |
| 09_JUDICIAL | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78` | 20 | 0.95 | 0.95 |
| 09_JUDICIAL | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38` | 20 | 1 | 1 |
| 10_LEYES_REGLAMENTOS | `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37` | 20 | 1 | 1 |
| 10_LEYES_REGLAMENTOS | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:193` | 20 | 1 | 1 |
| 10_LEYES_REGLAMENTOS | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:21` | 20 | 1 | 1 |

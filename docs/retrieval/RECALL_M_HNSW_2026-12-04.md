# Recall@20 M-HNSW · 2026-12-04

**Destino:** prod (`thgrhueckkjdutjvcufp`) · **Autorización:** CLO 4-dic-2026: recall@20 de 5000 y 10000 vs busqueda exacta, solo lectura, sin aplicar la migracion
**SHA medido (cabeza del repositorio al ejecutar):** `f7fe0e8978f227b761507d238c3f93e1b6f39891 (+ cambios sin confirmar en archivos rastreados)`
**Método:** scripts/retrieval/remedir-m-hnsw.ts `--recall`. 30 consultas (misma batería: 3 por materia visible, semilla `md5(id || 'mhnsw')`), pool vigente (…, 20, true). recall@20 = |ids devueltos ∩ ids exactos| / |ids exactos|, con la búsqueda EXACTA como referencia: mismos filtros (`coleccion`, `es_norma_vigente = true`, `revision_pendiente = false`), `ORDER BY distancia, id`, ejecutada con `SET LOCAL enable_indexscan = off` (además `enable_indexonlyscan` y `enable_bitmapscan` apagados) y comprobado con EXPLAIN que el plan no menciona el índice HNSW. Cada paso en `BEGIN TRANSACTION READ ONLY … ROLLBACK` con `statement_timeout = 60s`. No se escribió nada en la base.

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

## Veredicto frente al umbral del Auditor

Umbral: recall@20 **promedio ≥ 0.95** y **ninguna consulta < 0.8**. «antes» es solo referencia (no tiene umbral aplicable).

| Configuración | Promedio | Mínimo | Consultas < 0.80 | Peor consulta | Resultado |
|---|---:|---:|---:|---|---|
| antes | 0.605 ✘ | 0 ✘ | 16 | `mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a` | referencia |
| despues_10000 | 0.97 ✔ | 0.8 ✔ | 0 | `OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:15` | **CUMPLE** |
| despues_5000 | 0.955 ✔ | 0.6 ✘ | 1 | `mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2` | **NO CUMPLE** |

**Con `hnsw.max_scan_tuples = 5000`: NO SE CUMPLE el umbral de recall del Auditor.**

## Recall@20 por consulta

| Materia | id | exactos | antes | despues_10000 | despues_5000 |
|---|---|---:|---:|---:|---:|
| 00_CONSTITUCIONAL | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:14` | 20 | 0.85 | 0.85 | 0.85 |
| 00_CONSTITUCIONAL | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:101` | 20 | 1 | 1 | 1 |
| 00_CONSTITUCIONAL | `OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:15` | 20 | 0.7 | 0.8 | 0.8 |
| 01_PENAL | `mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a` | 20 | 0 | 0.85 | 0.8 |
| 01_PENAL | `mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2` | 20 | 0 | 1 | 0.6 |
| 01_PENAL | `mayalex_normativos:01_PENAL_7a02f00a_0174_doc_a290f50e` | 20 | 0.05 | 1 | 1 |
| 02_CIVIL | `OLA4_CC_2014_01:CODIGO_CIVIL:1879` | 20 | 0.5 | 0.95 | 0.95 |
| 02_CIVIL | `mayalex_normativos:cpc_comentado_art0196_comentario_c3` | 20 | 0.05 | 0.95 | 0.95 |
| 02_CIVIL | `mayalex_normativos:cpc_comentado_art0256_comentario_c0` | 20 | 0.05 | 1 | 1 |
| 03_FAMILIA | `OLA5_CF_2023_01:CODIGO_FAMILIA:175` | 20 | 0 | 0.95 | 0.95 |
| 03_FAMILIA | `OLA5_CF_2023_01:CODIGO_FAMILIA:196` | 20 | 0.95 | 0.95 | 0.95 |
| 03_FAMILIA | `OLA5_CF_2023_01:CODIGO_FAMILIA:120-A` | 20 | 0 | 0.95 | 0.95 |
| 03_NOTARIAL | `OLA10_NOT_2006_01:LEY_NOTARIADO:45` | 20 | 1 | 1 | 1 |
| 03_NOTARIAL | `mayalex_normativos:reglamento_notariado_2012_a17` | 20 | 0.7 | 1 | 1 |
| 03_NOTARIAL | `OLA10_NOT_2006_01:LEY_NOTARIADO:28` | 20 | 0.8 | 1 | 1 |
| 05_LABORAL | `OLA7_CT_2023_01:CODIGO_TRABAJO:218` | 20 | 1 | 1 | 1 |
| 05_LABORAL | `OLA7_CT_2023_01:CODIGO_TRABAJO:654` | 20 | 1 | 1 | 1 |
| 05_LABORAL | `OLA7_CT_2023_01:CODIGO_TRABAJO:780` | 20 | 0.95 | 0.95 | 0.95 |
| 06_FAMILIA | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:55` | 20 | 0.45 | 0.95 | 0.95 |
| 06_FAMILIA | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:14` | 20 | 0.95 | 1 | 1 |
| 06_FAMILIA | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:62` | 20 | 0.7 | 1 | 1 |
| 08_TRIBUTARIO | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:155` | 20 | 0.3 | 1 | 1 |
| 08_TRIBUTARIO | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:116` | 20 | 1 | 1 | 1 |
| 08_TRIBUTARIO | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:66` | 20 | 0.4 | 1 | 1 |
| 09_JUDICIAL | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202` | 20 | 0 | 1 | 1 |
| 09_JUDICIAL | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78` | 20 | 0.75 | 0.95 | 0.95 |
| 09_JUDICIAL | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38` | 20 | 1 | 1 | 1 |
| 10_LEYES_REGLAMENTOS | `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37` | 20 | 1 | 1 | 1 |
| 10_LEYES_REGLAMENTOS | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:193` | 20 | 1 | 1 | 1 |
| 10_LEYES_REGLAMENTOS | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:21` | 20 | 1 | 1 | 1 |

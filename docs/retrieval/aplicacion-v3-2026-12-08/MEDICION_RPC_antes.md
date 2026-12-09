# Medición de las funciones desplegadas (antes) · 2026-12-08

**Destino:** prod (`thgrhueckkjdutjvcufp`) · **Autorización:** Autorizo ejecutar una sola vez en producción (thgrhueckkjdutjvcufp) la migración 20261202000000_m_hnsw_iterative_scan.sql del commit 3c7609c, acotada a buscar_biblioteca_v3 (sha256 58caa04a…), con aplicar-m-hnsw-prod.ps1 v3 (sha256 bb87d47d…), y el rollback solo de v3 por las tres causas objetivas. No incluye merge ni el flag.
**SHA del script (cabeza del repositorio al ejecutar):** `413b17e569fa9d1b9d6fcde61febe1504ae703a7`
**Método:** `--rpc`. Llama `buscar_biblioteca_v2` y `buscar_biblioteca_v3` (jurisdicción HN) tal como están desplegadas, sin `SET LOCAL` de prueba, en las 30 consultas de la batería (misma selección de siempre), pools general (…, 25, false) y vigente (…, 20, true). Latencia: `Execution Time` de EXPLAIN (ANALYZE) del pool vigente, 2 ejecuciones de calentamiento descartadas y 5 válidas por función y consulta, en orden aleatorio (semilla `1473753474`). Todo en `BEGIN TRANSACTION READ ONLY … ROLLBACK`. No se escribió nada en la base.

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
| anon_v3 | false |

## Resumen de resultados devueltos

| Función | Pool | Promedio | Consultas con 20 | Con menos de 20 | Con 0 |
|---|---|---:|---:|---:|---:|
| v2 | general (límite 25) | 18.6 | 22/30 | 8 | 0 |
| v2 | vigente (límite 20) | 12.3 | 12/30 | 18 | 5 |
| v3 | general (límite 25) | 18.6 | 22/30 | 8 | 0 |
| v3 | vigente (límite 20) | 20 | 30/30 | 0 | 0 |

## Latencia global (Execution Time, pool vigente)

| Función | Muestras | Mediana | p95 | Máximo |
|---|---:|---:|---:|---:|
| v2 | 150 | 1.5 ms | 1.9 ms | 4.6 ms |
| v3 | 150 | 158.5 ms | 161.7 ms | 234.5 ms |

## Por consulta (resultados general/vigente; latencia: mediana / p95 / máximo)

| Materia | id | v2 | v3 | v2 ms | v3 ms |
|---|---|---:|---:|---|---|
| 00_CONSTITUCIONAL | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:14` | 20/20 | 20/20 | 1.8 / 2.8 / 2.8 | 157 / 157.8 / 157.8 |
| 00_CONSTITUCIONAL | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:101` | 20/20 | 20/20 | 1.4 / 1.5 / 1.5 | 157.2 / 158.9 / 158.9 |
| 00_CONSTITUCIONAL | `OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:15` | 18/14 | 18/20 | 1.5 / 1.6 / 1.6 | 157.6 / 158.7 / 158.7 |
| 01_PENAL | `mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a` | 20/0 | 20/20 | 1.3 / 1.4 / 1.4 | 91.3 / 159.8 / 159.8 |
| 01_PENAL | `mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2` | 20/0 | 20/20 | 1.1 / 1.1 / 1.1 | 159.5 / 160.8 / 160.8 |
| 01_PENAL | `mayalex_normativos:01_PENAL_7a02f00a_0174_doc_a290f50e` | 20/1 | 20/20 | 1.3 / 1.5 / 1.5 | 94.8 / 95.9 / 95.9 |
| 02_CIVIL | `OLA4_CC_2014_01:CODIGO_CIVIL:1879` | 10/10 | 10/20 | 1.3 / 1.4 / 1.4 | 168.5 / 204.1 / 204.1 |
| 02_CIVIL | `mayalex_normativos:cpc_comentado_art0196_comentario_c3` | 20/1 | 20/20 | 1.5 / 1.7 / 1.7 | 159.3 / 160.9 / 160.9 |
| 02_CIVIL | `mayalex_normativos:cpc_comentado_art0256_comentario_c0` | 20/1 | 20/20 | 1.1 / 1.1 / 1.1 | 161.5 / 161.8 / 161.8 |
| 03_FAMILIA | `OLA5_CF_2023_01:CODIGO_FAMILIA:175` | 20/0 | 20/20 | 0.8 / 0.8 / 0.8 | 158.1 / 161.1 / 161.1 |
| 03_FAMILIA | `OLA5_CF_2023_01:CODIGO_FAMILIA:196` | 20/20 | 20/20 | 1.8 / 1.8 / 1.8 | 157.6 / 158.6 / 158.6 |
| 03_FAMILIA | `OLA5_CF_2023_01:CODIGO_FAMILIA:120-A` | 20/0 | 20/20 | 0.8 / 0.9 / 0.9 | 160.1 / 160.8 / 160.8 |
| 03_NOTARIAL | `OLA10_NOT_2006_01:LEY_NOTARIADO:45` | 20/20 | 20/20 | 1.6 / 4.6 / 4.6 | 160.4 / 160.9 / 160.9 |
| 03_NOTARIAL | `mayalex_normativos:reglamento_notariado_2012_a17` | 14/14 | 14/20 | 1.6 / 1.7 / 1.7 | 158 / 158.7 / 158.7 |
| 03_NOTARIAL | `OLA10_NOT_2006_01:LEY_NOTARIADO:28` | 20/16 | 20/20 | 1.5 / 1.6 / 1.6 | 159.6 / 161.9 / 161.9 |
| 05_LABORAL | `OLA7_CT_2023_01:CODIGO_TRABAJO:218` | 20/20 | 20/20 | 1.6 / 2.1 / 2.1 | 158.7 / 234.5 / 234.5 |
| 05_LABORAL | `OLA7_CT_2023_01:CODIGO_TRABAJO:654` | 20/20 | 20/20 | 1.6 / 1.8 / 1.8 | 158.1 / 159.3 / 159.3 |
| 05_LABORAL | `OLA7_CT_2023_01:CODIGO_TRABAJO:780` | 20/20 | 20/20 | 1.6 / 1.7 / 1.7 | 159.4 / 160.5 / 160.5 |
| 06_FAMILIA | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:55` | 18/9 | 18/20 | 1.7 / 1.7 / 1.7 | 160.4 / 170.5 / 170.5 |
| 06_FAMILIA | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:14` | 19/19 | 19/20 | 1.5 / 1.7 / 1.7 | 159.2 / 160.4 / 160.4 |
| 06_FAMILIA | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:62` | 15/14 | 15/20 | 1.4 / 4.4 / 4.4 | 157.7 / 159.7 / 159.7 |
| 08_TRIBUTARIO | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:155` | 20/6 | 20/20 | 1.5 / 1.5 / 1.5 | 158.7 / 160.8 / 160.8 |
| 08_TRIBUTARIO | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:116` | 20/20 | 20/20 | 1.4 / 1.5 / 1.5 | 159.7 / 160.4 / 160.4 |
| 08_TRIBUTARIO | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:66` | 9/8 | 9/20 | 1.4 / 1.4 / 1.4 | 159 / 160.3 / 160.3 |
| 09_JUDICIAL | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202` | 20/0 | 20/20 | 0.8 / 0.9 / 0.9 | 94.6 / 95.7 / 95.7 |
| 09_JUDICIAL | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78` | 15/15 | 15/20 | 1.7 / 2.2 / 2.2 | 158 / 159.1 / 159.1 |
| 09_JUDICIAL | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38` | 20/20 | 20/20 | 1.7 / 1.8 / 1.8 | 157.7 / 158.5 / 158.5 |
| 10_LEYES_REGLAMENTOS | `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37` | 20/20 | 20/20 | 1.6 / 1.7 / 1.7 | 159 / 160.1 / 160.1 |
| 10_LEYES_REGLAMENTOS | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:193` | 20/20 | 20/20 | 1.7 / 1.9 / 1.9 | 159 / 159.2 / 159.2 |
| 10_LEYES_REGLAMENTOS | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:21` | 20/20 | 20/20 | 1.7 / 1.7 / 1.7 | 155.6 / 158.5 / 158.5 |

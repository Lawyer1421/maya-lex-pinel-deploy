# Medición de las funciones desplegadas (despues) · 2026-12-08

**Destino:** prod (`thgrhueckkjdutjvcufp`) · **Autorización:** Autorizo ejecutar nuevamente una sola vez en producción (thgrhueckkjdutjvcufp) la migración 20261202000000_m_hnsw_iterative_scan.sql del commit 3c7609c, acotada a buscar_biblioteca_v3 (sha256 58caa04a…), con aplicar-m-hnsw-prod.ps1 v3 (sha256 bb87d47d…), y el rollback solo de v3 por las tres causas objetivas. No incluye merge ni el flag.
**SHA del script (cabeza del repositorio al ejecutar):** `e6ff79cca95aebc1bf7c3b155c58ed37de2c2156`
**Método:** `--rpc`. Llama `buscar_biblioteca_v2` y `buscar_biblioteca_v3` (jurisdicción HN) tal como están desplegadas, sin `SET LOCAL` de prueba, en las 30 consultas de la batería (misma selección de siempre), pools general (…, 25, false) y vigente (…, 20, true). Latencia: `Execution Time` de EXPLAIN (ANALYZE) del pool vigente, 2 ejecuciones de calentamiento descartadas y 5 válidas por función y consulta, en orden aleatorio (semilla `1487727964`). Todo en `BEGIN TRANSACTION READ ONLY … ROLLBACK`. No se escribió nada en la base.

## Estado de la base

| Campo | Valor |
|---|---|
| pgvector | 0.8.0 |
| postgres | 17.6 |
| ef_search | 40 |
| v2_md5 | ad99a36b16681b09dc5a4a9f054422d6 |
| v2_config | — |
| v3_md5 | 014170b079719e734134dee986f7b28b |
| v3_config | {"search_path=public, pg_temp",hnsw.iterative_scan=relaxed_order,hnsw.max_scan_tuples=10000} |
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
| v3 | general (límite 25) | 20 | 30/30 | 0 | 0 |
| v3 | vigente (límite 20) | 20 | 30/30 | 0 | 0 |

## Latencia global (Execution Time, pool vigente)

| Función | Muestras | Mediana | p95 | Máximo |
|---|---:|---:|---:|---:|
| v2 | 150 | 1.6 ms | 14.6 ms | 78 ms |
| v3 | 150 | 95.4 ms | 99.7 ms | 180.5 ms |

## Criterio de rollback (CLO, 4-dic-2026)

Rollback solo si: (a) las funciones dan error, (b) alguna consulta devuelve menos resultados que antes, o (c) el p95 supera 500 ms.
**Ninguna condición de rollback se cumple** (sin error, sin regresión de resultados y p95 ≤ 500 ms).

## Por consulta (resultados general/vigente; latencia: mediana / p95 / máximo)

| Materia | id | v2 | v3 | v2 ms | v3 ms |
|---|---|---:|---:|---|---|
| 00_CONSTITUCIONAL | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:14` | 20/20 | 20/20 | 1.9 / 7.1 / 7.1 | 94.4 / 94.7 / 94.7 |
| 00_CONSTITUCIONAL | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:101` | 20/20 | 20/20 | 2.6 / 8.8 / 8.8 | 94.2 / 95.5 / 95.5 |
| 00_CONSTITUCIONAL | `OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:15` | 18/14 | 20/20 | 4.5 / 51.8 / 51.8 | 95.3 / 107.1 / 107.1 |
| 01_PENAL | `mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a` | 20/0 | 20/20 | 1.3 / 20.3 / 20.3 | 95.4 / 96.3 / 96.3 |
| 01_PENAL | `mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2` | 20/0 | 20/20 | 1.1 / 7.3 / 7.3 | 96.9 / 104.1 / 104.1 |
| 01_PENAL | `mayalex_normativos:01_PENAL_7a02f00a_0174_doc_a290f50e` | 20/1 | 20/20 | 1.4 / 4.7 / 4.7 | 63 / 63.9 / 63.9 |
| 02_CIVIL | `OLA4_CC_2014_01:CODIGO_CIVIL:1879` | 10/10 | 20/20 | 1.4 / 1.4 / 1.4 | 93.9 / 96.4 / 96.4 |
| 02_CIVIL | `mayalex_normativos:cpc_comentado_art0196_comentario_c3` | 20/1 | 20/20 | 1.9 / 78 / 78 | 96.5 / 96.7 / 96.7 |
| 02_CIVIL | `mayalex_normativos:cpc_comentado_art0256_comentario_c0` | 20/1 | 20/20 | 1.2 / 7.9 / 7.9 | 60.4 / 96.6 / 96.6 |
| 03_FAMILIA | `OLA5_CF_2023_01:CODIGO_FAMILIA:175` | 20/0 | 20/20 | 0.8 / 0.9 / 0.9 | 94.9 / 100.4 / 100.4 |
| 03_FAMILIA | `OLA5_CF_2023_01:CODIGO_FAMILIA:196` | 20/20 | 20/20 | 2.1 / 4 / 4 | 96.3 / 180.5 / 180.5 |
| 03_FAMILIA | `OLA5_CF_2023_01:CODIGO_FAMILIA:120-A` | 20/0 | 20/20 | 0.8 / 0.9 / 0.9 | 95.3 / 103.1 / 103.1 |
| 03_NOTARIAL | `OLA10_NOT_2006_01:LEY_NOTARIADO:45` | 20/20 | 20/20 | 1.8 / 2.6 / 2.6 | 96.4 / 96.8 / 96.8 |
| 03_NOTARIAL | `mayalex_normativos:reglamento_notariado_2012_a17` | 14/14 | 20/20 | 1.7 / 1.8 / 1.8 | 95.4 / 96.1 / 96.1 |
| 03_NOTARIAL | `OLA10_NOT_2006_01:LEY_NOTARIADO:28` | 20/16 | 20/20 | 1.4 / 25 / 25 | 96.5 / 96.7 / 96.7 |
| 05_LABORAL | `OLA7_CT_2023_01:CODIGO_TRABAJO:218` | 20/20 | 20/20 | 1.5 / 3.6 / 3.6 | 59.1 / 96.4 / 96.4 |
| 05_LABORAL | `OLA7_CT_2023_01:CODIGO_TRABAJO:654` | 20/20 | 20/20 | 1.8 / 9.7 / 9.7 | 95.6 / 111.7 / 111.7 |
| 05_LABORAL | `OLA7_CT_2023_01:CODIGO_TRABAJO:780` | 20/20 | 20/20 | 1.7 / 3.8 / 3.8 | 95.8 / 96.9 / 96.9 |
| 06_FAMILIA | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:55` | 18/9 | 20/20 | 1.7 / 10.1 / 10.1 | 96.4 / 96.5 / 96.5 |
| 06_FAMILIA | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:14` | 19/19 | 20/20 | 1.4 / 1.5 / 1.5 | 96.1 / 98.4 / 98.4 |
| 06_FAMILIA | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:62` | 15/14 | 20/20 | 1.5 / 2.2 / 2.2 | 95.2 / 95.6 / 95.6 |
| 08_TRIBUTARIO | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:155` | 20/6 | 20/20 | 1.5 / 2.9 / 2.9 | 95.4 / 97.1 / 97.1 |
| 08_TRIBUTARIO | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:116` | 20/20 | 20/20 | 1.4 / 3.5 / 3.5 | 95.9 / 99.7 / 99.7 |
| 08_TRIBUTARIO | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:66` | 9/8 | 20/20 | 1.4 / 14.6 / 14.6 | 95.3 / 96.3 / 96.3 |
| 09_JUDICIAL | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202` | 20/0 | 20/20 | 0.8 / 7.7 / 7.7 | 62.9 / 63.4 / 63.4 |
| 09_JUDICIAL | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78` | 15/15 | 20/20 | 1.9 / 32.5 / 32.5 | 95.4 / 95.7 / 95.7 |
| 09_JUDICIAL | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38` | 20/20 | 20/20 | 1.7 / 55 / 55 | 95.4 / 95.7 / 95.7 |
| 10_LEYES_REGLAMENTOS | `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37` | 20/20 | 20/20 | 1.8 / 18.4 / 18.4 | 95.4 / 95.9 / 95.9 |
| 10_LEYES_REGLAMENTOS | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:193` | 20/20 | 20/20 | 1.8 / 2.4 / 2.4 | 95.8 / 96.5 / 96.5 |
| 10_LEYES_REGLAMENTOS | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:21` | 20/20 | 20/20 | 1.7 / 4.3 / 4.3 | 94.5 / 95.6 / 95.6 |

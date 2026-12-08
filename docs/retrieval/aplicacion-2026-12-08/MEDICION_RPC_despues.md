# Medición de las funciones desplegadas (despues) · 2026-12-08

**Destino:** prod (`thgrhueckkjdutjvcufp`) · **Autorización:** Autorizo ejecutar una sola vez en producción (thgrhueckkjdutjvcufp) la migración 20261202000000_m_hnsw_iterative_scan.sql del commit b08a2a2 (sha256 c71354d3…), con aplicar-m-hnsw-prod.ps1 v2 (sha256 b11a3787…), y el rollback solo por las tres causas objetivas. No incluye merge.
**SHA del script (cabeza del repositorio al ejecutar):** `415a92070c70e4d82a325663141e1cb00bbf90bf`
**Método:** `--rpc`. Llama `buscar_biblioteca_v2` y `buscar_biblioteca_v3` (jurisdicción HN) tal como están desplegadas, sin `SET LOCAL` de prueba, en las 30 consultas de la batería (misma selección de siempre), pools general (…, 25, false) y vigente (…, 20, true). Latencia: `Execution Time` de EXPLAIN (ANALYZE) del pool vigente, 2 ejecuciones de calentamiento descartadas y 5 válidas por función y consulta, en orden aleatorio (semilla `1463026602`). Todo en `BEGIN TRANSACTION READ ONLY … ROLLBACK`. No se escribió nada en la base.

## Estado de la base

| Campo | Valor |
|---|---|
| pgvector | 0.8.0 |
| postgres | 17.6 |
| ef_search | 40 |
| v2_md5 | d03fce83812c848e030f54525e938e59 |
| v2_config | {hnsw.iterative_scan=relaxed_order,hnsw.max_scan_tuples=10000} |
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
| v2 | general (límite 25) | 20 | 30/30 | 0 | 0 |
| v2 | vigente (límite 20) | 20 | 30/30 | 0 | 0 |
| v3 | general (límite 25) | 20 | 30/30 | 0 | 0 |
| v3 | vigente (límite 20) | 20 | 30/30 | 0 | 0 |

## Latencia global (Execution Time, pool vigente)

| Función | Muestras | Mediana | p95 | Máximo |
|---|---:|---:|---:|---:|
| v2 | 150 | 20.8 ms | 752.6 ms | 2119.8 ms |
| v3 | 150 | 95.5 ms | 109.6 ms | 315.3 ms |

## Criterio de rollback (CLO, 4-dic-2026)

Rollback solo si: (a) las funciones dan error, (b) alguna consulta devuelve menos resultados que antes, o (c) el p95 supera 500 ms.
**SE CUMPLE al menos una condición de rollback:** (c) p95 de v2 = 752.6 ms > 500 ms.

## Por consulta (resultados general/vigente; latencia: mediana / p95 / máximo)

| Materia | id | v2 | v3 | v2 ms | v3 ms |
|---|---|---:|---:|---|---|
| 00_CONSTITUCIONAL | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:14` | 20/20 | 20/20 | 8.1 / 80.6 / 80.6 | 96 / 128.1 / 128.1 |
| 00_CONSTITUCIONAL | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:101` | 20/20 | 20/20 | 5 / 62.6 / 62.6 | 94.3 / 96.1 / 96.1 |
| 00_CONSTITUCIONAL | `OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:15` | 20/20 | 20/20 | 46 / 179.3 / 179.3 | 94.9 / 101.2 / 101.2 |
| 01_PENAL | `mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a` | 20/20 | 20/20 | 753.9 / 1837.2 / 1837.2 | 95.9 / 100.6 / 100.6 |
| 01_PENAL | `mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2` | 20/20 | 20/20 | 54 / 2119.8 / 2119.8 | 95.9 / 97.3 / 97.3 |
| 01_PENAL | `mayalex_normativos:01_PENAL_7a02f00a_0174_doc_a290f50e` | 20/20 | 20/20 | 18.9 / 430.2 / 430.2 | 62.5 / 64.3 / 64.3 |
| 02_CIVIL | `OLA4_CC_2014_01:CODIGO_CIVIL:1879` | 20/20 | 20/20 | 95.8 / 233.9 / 233.9 | 96 / 97 / 97 |
| 02_CIVIL | `mayalex_normativos:cpc_comentado_art0196_comentario_c3` | 20/20 | 20/20 | 61.3 / 1255 / 1255 | 96 / 99.7 / 99.7 |
| 02_CIVIL | `mayalex_normativos:cpc_comentado_art0256_comentario_c0` | 20/20 | 20/20 | 10.1 / 57 / 57 | 96.7 / 108.1 / 108.1 |
| 03_FAMILIA | `OLA5_CF_2023_01:CODIGO_FAMILIA:175` | 20/20 | 20/20 | 20 / 254.2 / 254.2 | 95.5 / 97.5 / 97.5 |
| 03_FAMILIA | `OLA5_CF_2023_01:CODIGO_FAMILIA:196` | 20/20 | 20/20 | 26.6 / 230.7 / 230.7 | 95.2 / 188.5 / 188.5 |
| 03_FAMILIA | `OLA5_CF_2023_01:CODIGO_FAMILIA:120-A` | 20/20 | 20/20 | 10.8 / 220.1 / 220.1 | 96.3 / 96.9 / 96.9 |
| 03_NOTARIAL | `OLA10_NOT_2006_01:LEY_NOTARIADO:45` | 20/20 | 20/20 | 43.5 / 48.8 / 48.8 | 96.2 / 101.2 / 101.2 |
| 03_NOTARIAL | `mayalex_normativos:reglamento_notariado_2012_a17` | 20/20 | 20/20 | 180.6 / 587.3 / 587.3 | 95.4 / 104.6 / 104.6 |
| 03_NOTARIAL | `OLA10_NOT_2006_01:LEY_NOTARIADO:28` | 20/20 | 20/20 | 5.9 / 92.2 / 92.2 | 95.9 / 97.1 / 97.1 |
| 05_LABORAL | `OLA7_CT_2023_01:CODIGO_TRABAJO:218` | 20/20 | 20/20 | 5 / 55.7 / 55.7 | 95.1 / 95.8 / 95.8 |
| 05_LABORAL | `OLA7_CT_2023_01:CODIGO_TRABAJO:654` | 20/20 | 20/20 | 21.1 / 115.3 / 115.3 | 95.2 / 169.3 / 169.3 |
| 05_LABORAL | `OLA7_CT_2023_01:CODIGO_TRABAJO:780` | 20/20 | 20/20 | 2.2 / 16.6 / 16.6 | 129.9 / 315.3 / 315.3 |
| 06_FAMILIA | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:55` | 20/20 | 20/20 | 124.5 / 502.3 / 502.3 | 95.6 / 96.1 / 96.1 |
| 06_FAMILIA | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:14` | 20/20 | 20/20 | 5.8 / 222.9 / 222.9 | 95.8 / 96.3 / 96.3 |
| 06_FAMILIA | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:62` | 20/20 | 20/20 | 11 / 153.5 / 153.5 | 95.4 / 98.9 / 98.9 |
| 08_TRIBUTARIO | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:155` | 20/20 | 20/20 | 47.4 / 204.9 / 204.9 | 96.1 / 106.4 / 106.4 |
| 08_TRIBUTARIO | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:116` | 20/20 | 20/20 | 8.9 / 39.4 / 39.4 | 96 / 98.4 / 98.4 |
| 08_TRIBUTARIO | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:66` | 20/20 | 20/20 | 301.3 / 495.3 / 495.3 | 94 / 96.6 / 96.6 |
| 09_JUDICIAL | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202` | 20/20 | 20/20 | 6.8 / 29.1 / 29.1 | 63 / 64.6 / 64.6 |
| 09_JUDICIAL | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78` | 20/20 | 20/20 | 12.3 / 752.6 / 752.6 | 94.9 / 96.1 / 96.1 |
| 09_JUDICIAL | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38` | 20/20 | 20/20 | 19.8 / 59.2 / 59.2 | 95 / 130.7 / 130.7 |
| 10_LEYES_REGLAMENTOS | `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37` | 20/20 | 20/20 | 37.7 / 795.9 / 795.9 | 102.9 / 105.8 / 105.8 |
| 10_LEYES_REGLAMENTOS | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:193` | 20/20 | 20/20 | 2.9 / 128.8 / 128.8 | 95 / 97.9 / 97.9 |
| 10_LEYES_REGLAMENTOS | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:21` | 20/20 | 20/20 | 20.5 / 88.1 / 88.1 | 95.3 / 97.9 / 97.9 |

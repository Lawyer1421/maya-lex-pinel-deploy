# Re-medición M-HNSW · 2026-12-04

**Destino:** prod (`thgrhueckkjdutjvcufp`) · **Autorización:** CLO t960u 2-dic-2026: solo lectura, sin aplicar migración
**Método:** scripts/retrieval/remedir-m-hnsw.ts, mismo que docs/retrieval/MEDICION_M_HNSW_2026-11-29.md: 30 consultas, 3 por materia visible, semilla `md5(id || 'mhnsw')`, pools general (…, 25, false) y vigente (…, 20, true), cada medición en `BEGIN TRANSACTION READ ONLY … ROLLBACK` con `statement_timeout = 60s`. No se escribió nada en la base.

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

## Llenado de los pools

| Configuración | General: promedio | < 20 | Vigente: promedio | < 20 | < 5 | Vacías | Mínimo |
|---|---:|---:|---:|---:|---:|---:|---:|
| Función desplegada (buscar_biblioteca_v2 tal como está en la base) | 18.6 | 8/30 | 12.3 | 18/30 | 8/30 | 5 | 0 |
| Cuerpo de main, hnsw.iterative_scan = off | 18.6 | 8/30 | 12.3 | 18/30 | 8/30 | 5 | 0 |
| Cuerpo de 20261202000000, relaxed_order, max_scan_tuples = 20000 | 20 | 0/30 | 20 | 0/30 | 0/30 | 0 | 20 |
| Cuerpo de 20261202000000, relaxed_order, max_scan_tuples = 10000 | 20 | 0/30 | 20 | 0/30 | 0/30 | 0 | 20 |
| Cuerpo de 20261202000000, relaxed_order, max_scan_tuples = 5000 | 20 | 0/30 | 20 | 0/30 | 0/30 | 0 | 20 |

## Latencia (una muestra, EXPLAIN ANALYZE, pool vigente del peor caso del «antes»: `mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a`, 01_PENAL)

| Configuración | Tiempo | Filas | Nodo superior del plan |
|---|---:|---:|---|
| rpc | 12 ms | 0 | Function Scan |
| antes | 1 ms | 0 | Limit |
| despues_20000 | 1793 ms | 20 | Sort |
| despues_10000 | 50 ms | 20 | Sort |
| despues_5000 | 18 ms | 20 | Sort |

En las configuraciones «después» el nodo superior debe ser `Sort`: es el ORDER BY final por distancia sobre el CTE materializado.
El umbral de latencia aceptable lo fija el Auditor; este informe no lo declara.

## Detalle por consulta (general / vigente)

| Materia | id | rpc | antes | despues_20000 | despues_10000 | despues_5000 |
|---|---|---:|---:|---:|---:|---:|
| 00_CONSTITUCIONAL | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:14` | 20/20 | 20/20 | 20/20 | 20/20 | 20/20 |
| 00_CONSTITUCIONAL | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:101` | 20/20 | 20/20 | 20/20 | 20/20 | 20/20 |
| 00_CONSTITUCIONAL | `OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:15` | 18/14 | 18/14 | 20/20 | 20/20 | 20/20 |
| 01_PENAL | `mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a` | 20/0 | 20/0 | 20/20 | 20/20 | 20/20 |
| 01_PENAL | `mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2` | 20/0 | 20/0 | 20/20 | 20/20 | 20/20 |
| 01_PENAL | `mayalex_normativos:01_PENAL_7a02f00a_0174_doc_a290f50e` | 20/1 | 20/1 | 20/20 | 20/20 | 20/20 |
| 02_CIVIL | `OLA4_CC_2014_01:CODIGO_CIVIL:1879` | 10/10 | 10/10 | 20/20 | 20/20 | 20/20 |
| 02_CIVIL | `mayalex_normativos:cpc_comentado_art0196_comentario_c3` | 20/1 | 20/1 | 20/20 | 20/20 | 20/20 |
| 02_CIVIL | `mayalex_normativos:cpc_comentado_art0256_comentario_c0` | 20/1 | 20/1 | 20/20 | 20/20 | 20/20 |
| 03_FAMILIA | `OLA5_CF_2023_01:CODIGO_FAMILIA:175` | 20/0 | 20/0 | 20/20 | 20/20 | 20/20 |
| 03_FAMILIA | `OLA5_CF_2023_01:CODIGO_FAMILIA:196` | 20/20 | 20/20 | 20/20 | 20/20 | 20/20 |
| 03_FAMILIA | `OLA5_CF_2023_01:CODIGO_FAMILIA:120-A` | 20/0 | 20/0 | 20/20 | 20/20 | 20/20 |
| 03_NOTARIAL | `OLA10_NOT_2006_01:LEY_NOTARIADO:45` | 20/20 | 20/20 | 20/20 | 20/20 | 20/20 |
| 03_NOTARIAL | `mayalex_normativos:reglamento_notariado_2012_a17` | 14/14 | 14/14 | 20/20 | 20/20 | 20/20 |
| 03_NOTARIAL | `OLA10_NOT_2006_01:LEY_NOTARIADO:28` | 20/16 | 20/16 | 20/20 | 20/20 | 20/20 |
| 05_LABORAL | `OLA7_CT_2023_01:CODIGO_TRABAJO:218` | 20/20 | 20/20 | 20/20 | 20/20 | 20/20 |
| 05_LABORAL | `OLA7_CT_2023_01:CODIGO_TRABAJO:654` | 20/20 | 20/20 | 20/20 | 20/20 | 20/20 |
| 05_LABORAL | `OLA7_CT_2023_01:CODIGO_TRABAJO:780` | 20/20 | 20/20 | 20/20 | 20/20 | 20/20 |
| 06_FAMILIA | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:55` | 18/9 | 18/9 | 20/20 | 20/20 | 20/20 |
| 06_FAMILIA | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:14` | 19/19 | 19/19 | 20/20 | 20/20 | 20/20 |
| 06_FAMILIA | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:62` | 15/14 | 15/14 | 20/20 | 20/20 | 20/20 |
| 08_TRIBUTARIO | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:155` | 20/6 | 20/6 | 20/20 | 20/20 | 20/20 |
| 08_TRIBUTARIO | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:116` | 20/20 | 20/20 | 20/20 | 20/20 | 20/20 |
| 08_TRIBUTARIO | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:66` | 9/8 | 9/8 | 20/20 | 20/20 | 20/20 |
| 09_JUDICIAL | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202` | 20/0 | 20/0 | 20/20 | 20/20 | 20/20 |
| 09_JUDICIAL | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78` | 15/15 | 15/15 | 20/20 | 20/20 | 20/20 |
| 09_JUDICIAL | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38` | 20/20 | 20/20 | 20/20 | 20/20 | 20/20 |
| 10_LEYES_REGLAMENTOS | `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37` | 20/20 | 20/20 | 20/20 | 20/20 | 20/20 |
| 10_LEYES_REGLAMENTOS | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:193` | 20/20 | 20/20 | 20/20 | 20/20 | 20/20 |
| 10_LEYES_REGLAMENTOS | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:21` | 20/20 | 20/20 | 20/20 | 20/20 | 20/20 |

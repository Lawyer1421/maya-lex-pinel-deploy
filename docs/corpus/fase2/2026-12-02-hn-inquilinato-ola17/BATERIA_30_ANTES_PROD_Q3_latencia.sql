-- Q3 · LATENCIA de buscar_biblioteca_v2 y v3 (pool vigente, límite 20) en las 30 consultas FIJADAS. SOLO LECTURA.
-- Método: reloj del servidor (clock_timestamp) alrededor de cada llamada; por consulta y función, 2 ejecuciones de calentamiento descartadas y 5 válidas, alternando v2/v3 en cada repetición (orden fijo, sin aleatorizar).
-- No es EXPLAIN (ANALYZE) «Execution Time» ni excluye el tiempo de planificación: no es comparable al milisegundo con scripts/retrieval/remedir-m-hnsw.ts --rpc. El resultado sale en el mensaje de un error deliberado (nada se escribe).
DO $do$
DECLARE
  qs text[] := ARRAY[
    'OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:15',
    'OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:101',
    'OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:14',
    'mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a',
    'mayalex_normativos:01_PENAL_7a02f00a_0174_doc_a290f50e',
    'mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2',
    'mayalex_normativos:cpc_comentado_art0196_comentario_c3',
    'mayalex_normativos:cpc_comentado_art0256_comentario_c0',
    'OLA4_CC_2014_01:CODIGO_CIVIL:1879',
    'OLA5_CF_2023_01:CODIGO_FAMILIA:120-A',
    'OLA5_CF_2023_01:CODIGO_FAMILIA:175',
    'OLA5_CF_2023_01:CODIGO_FAMILIA:196',
    'mayalex_normativos:reglamento_notariado_2012_a17',
    'OLA10_NOT_2006_01:LEY_NOTARIADO:28',
    'OLA10_NOT_2006_01:LEY_NOTARIADO:45',
    'OLA7_CT_2023_01:CODIGO_TRABAJO:218',
    'OLA7_CT_2023_01:CODIGO_TRABAJO:654',
    'OLA7_CT_2023_01:CODIGO_TRABAJO:780',
    'OLA11_ADOP_2019_01:LEY_ADOPCIONES:14',
    'OLA11_ADOP_2019_01:LEY_ADOPCIONES:55',
    'OLA11_ADOP_2019_01:LEY_ADOPCIONES:62',
    'OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:116',
    'OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:155',
    'OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:66',
    'OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202',
    'OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38',
    'OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78',
    'A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37',
    'OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:193',
    'OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:21'
  ];
  q text; k int; t0 timestamptz; d2 float8; d3 float8;
  a2 float8[] := '{}'; a3 float8[] := '{}'; q2 float8[]; q3 float8[]; por_consulta jsonb := '[]'::jsonb; r jsonb;
BEGIN
  SET LOCAL statement_timeout = '60s';
  FOREACH q IN ARRAY qs LOOP
    q2 := '{}'; q3 := '{}';
    FOR k IN 1..7 LOOP
      t0 := clock_timestamp();
      PERFORM count(*) FROM public.buscar_biblioteca_v2((SELECT embedding FROM public.biblioteca_vectores WHERE id = q), 'mayalex_normativos', NULL, 20, true);
      d2 := extract(epoch FROM clock_timestamp() - t0) * 1000;
      t0 := clock_timestamp();
      PERFORM count(*) FROM public.buscar_biblioteca_v3((SELECT embedding FROM public.biblioteca_vectores WHERE id = q), 'mayalex_normativos', NULL, 20, true, 'HN');
      d3 := extract(epoch FROM clock_timestamp() - t0) * 1000;
      IF k > 2 THEN q2 := q2 || d2; q3 := q3 || d3; a2 := a2 || d2; a3 := a3 || d3; END IF;
    END LOOP;
    por_consulta := por_consulta || jsonb_build_object('q', q,
      'v2_p50', round((SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY x) FROM unnest(q2) x)::numeric, 1), 'v2_max', round((SELECT max(x) FROM unnest(q2) x)::numeric, 1),
      'v3_p50', round((SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY x) FROM unnest(q3) x)::numeric, 1), 'v3_max', round((SELECT max(x) FROM unnest(q3) x)::numeric, 1));
  END LOOP;
  r := jsonb_build_object('ts_servidor', now(), 'muestras_por_funcion', cardinality(a2),
    'v2', jsonb_build_object('p50', round((SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY x) FROM unnest(a2) x)::numeric, 1), 'p95', round((SELECT percentile_cont(0.95) WITHIN GROUP (ORDER BY x) FROM unnest(a2) x)::numeric, 1), 'max', round((SELECT max(x) FROM unnest(a2) x)::numeric, 1)),
    'v3', jsonb_build_object('p50', round((SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY x) FROM unnest(a3) x)::numeric, 1), 'p95', round((SELECT percentile_cont(0.95) WITHIN GROUP (ORDER BY x) FROM unnest(a3) x)::numeric, 1), 'max', round((SELECT max(x) FROM unnest(a3) x)::numeric, 1)),
    'por_consulta', por_consulta);
  RAISE EXCEPTION 'LATENCIA_JSON %', r::text;
END $do$;

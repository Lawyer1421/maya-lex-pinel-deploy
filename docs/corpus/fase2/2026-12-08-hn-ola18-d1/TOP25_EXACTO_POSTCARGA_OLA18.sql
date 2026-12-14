-- TOP-25 EXACTO POST-CARGA SIN INDICE - OLA 18 (OLA18_JCA_1987_01) - PRODUCCION (thgrhueckkjdutjvcufp) - SOLO LECTURA
-- Misma consulta que TOP25_EXACTO_PRECARGA_OLA18.sql, ejecutada despues de la carga (ahora el pool vigente incluye las 133 filas vigentes de OLA 18). Una llamada:
-- BEGIN READ ONLY; SHOW transaction_read_only; SET LOCAL enable_indexscan = off; SET LOCAL enable_bitmapscan = off; <un SELECT>; COMMIT;
-- Top-25 exacto por distancia coseno (<=>) sobre coleccion='mayalex_normativos' AND es_norma_vigente=true AND revision_pendiente=false; orden (distancia)+0, id.

BEGIN READ ONLY; SHOW transaction_read_only; SET LOCAL enable_indexscan = off; SET LOCAL enable_bitmapscan = off; <un SELECT>; COMMIT;
-- Cero inserciones, cero bloques DO. La confirmacion de transaction_read_only = on, enable_indexscan = off y enable_bitmapscan = off va DENTRO del SELECT.
-- Para cada una de las 30 consultas testigo (embedding de la fila fijada por id en la propia biblioteca) devuelve el top-25 EXACTO por distancia coseno (<=>)
-- sobre el pool vigente de produccion: coleccion = 'mayalex_normativos' AND es_norma_vigente = true AND revision_pendiente = false (el mismo filtro de
-- buscar_biblioteca_v2(..., solo_norma_vigente = true)); orden (distancia) + 0, id. Se devuelve rango, id completo y similitud = 1 - distancia (float8 completo).
-- Ademas devuelve la matriz de similitudes coseno entre las 30 consultas, calculada por pgvector, para validar la aritmetica de la fusion local con el lote.
--
-- LA FUSION «CON LOTE» NO SE EJECUTA EN LA BASE: los 133 vectores de 384 dimensiones del paquete V5 (+12 derogadas, que no entran al pool vigente) suman unos
-- 460 KB de literales y no caben en una llamada manejable por este canal. Se calcula FUERA de la base, sin escribir en ella, con
-- TOP25_EXACTO_PRECARGA_OLA18_FUSION_LOCAL.py (ver ese archivo y el .md).

BEGIN READ ONLY;
SHOW transaction_read_only;
SET LOCAL enable_indexscan = off;
SET LOCAL enable_bitmapscan = off;
WITH qe AS (
  SELECT q.n, q.id, bv.embedding AS e
  FROM unnest(ARRAY[
    'OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:15','OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:101','OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:14',
    'mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a','mayalex_normativos:01_PENAL_7a02f00a_0174_doc_a290f50e','mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2',
    'mayalex_normativos:cpc_comentado_art0196_comentario_c3','mayalex_normativos:cpc_comentado_art0256_comentario_c0','OLA4_CC_2014_01:CODIGO_CIVIL:1879',
    'OLA5_CF_2023_01:CODIGO_FAMILIA:120-A','OLA5_CF_2023_01:CODIGO_FAMILIA:175','OLA5_CF_2023_01:CODIGO_FAMILIA:196',
    'mayalex_normativos:reglamento_notariado_2012_a17','OLA10_NOT_2006_01:LEY_NOTARIADO:28','OLA10_NOT_2006_01:LEY_NOTARIADO:45',
    'OLA7_CT_2023_01:CODIGO_TRABAJO:218','OLA7_CT_2023_01:CODIGO_TRABAJO:654','OLA7_CT_2023_01:CODIGO_TRABAJO:780',
    'OLA11_ADOP_2019_01:LEY_ADOPCIONES:14','OLA11_ADOP_2019_01:LEY_ADOPCIONES:55','OLA11_ADOP_2019_01:LEY_ADOPCIONES:62',
    'OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:116','OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:155','OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:66',
    'OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202','OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38','OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78',
    'A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37','OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:193','OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:21'
  ]) WITH ORDINALITY AS q(id, n)
  JOIN public.biblioteca_vectores bv ON bv.id = q.id
)
SELECT jsonb_build_object(
 'bloque','TOP25_POSTCARGA','now', now(), 'transaction_read_only', current_setting('transaction_read_only'),
 'enable_indexscan', current_setting('enable_indexscan'), 'enable_bitmapscan', current_setting('enable_bitmapscan'),
 'estado', jsonb_build_object(
   'total_filas', (SELECT count(*) FROM public.biblioteca_vectores),
   'filas_ola17', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA17_LI_1966_01'),
   'filas_ola18', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01'),
   'pool_vigente', (SELECT count(*) FROM public.biblioteca_vectores WHERE coleccion='mayalex_normativos' AND es_norma_vigente = true AND revision_pendiente = false),
   'md5_v2', (SELECT md5(prosrc) FROM pg_proc WHERE proname='buscar_biblioteca_v2'),
   'md5_v3', (SELECT md5(prosrc) FROM pg_proc WHERE proname='buscar_biblioteca_v3'),
   'feature_flags_filas', (SELECT count(*) FROM public.feature_flags),
   'feature_flags_huella', (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags)),
 'consultas_resueltas', (SELECT count(*) FROM qe),
 'top25', (SELECT jsonb_agg(jsonb_build_object('n', q.n, 'q', q.id, 'r',
     (SELECT jsonb_agg(jsonb_build_array(x.rk, x.id, x.sim) ORDER BY x.rk)
        FROM (SELECT row_number() OVER (ORDER BY s.d, s.id) AS rk, s.id, (1 - s.d)::float8 AS sim
                FROM (SELECT b.id, (b.embedding <=> q.e) + 0 AS d
                        FROM public.biblioteca_vectores b
                       WHERE b.coleccion = 'mayalex_normativos' AND b.es_norma_vigente = true AND b.revision_pendiente = false
                       ORDER BY (b.embedding <=> q.e) + 0, b.id LIMIT 25) s) x)) ORDER BY q.n)
     FROM qe q),
 'pares_sim', (SELECT jsonb_agg(jsonb_build_array(a.n, b.n, (1 - (a.e <=> b.e))::float8) ORDER BY a.n, b.n) FROM qe a JOIN qe b ON a.n < b.n)
)::text AS salida;
COMMIT;

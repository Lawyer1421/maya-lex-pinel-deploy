-- BATERIA «DESPUES» DE 30 CONSULTAS TESTIGO - OLA 18 (OLA18_JCA_1987_01) - PRODUCCION (thgrhueckkjdutjvcufp) - SOLO LECTURA
-- Posterior a la ejecucion local por el CLO de ejecutar_prod.ps1 -DesdePaso 0 -HastaPaso 3 (sin paso 99). Misma consulta que PRECHEQUEO_Y_BATERIA_30_ANTES_PROD_OLA18.sql
-- (consultas testigo = embedding almacenado de la fila fijada por id, byte a byte igual a VECTORES_30_CONSULTAS_OLA18.json, verificado 30/30), salvo la etiqueta 'bloque'.
-- Cada pasada es una llamada INDEPENDIENTE: BEGIN READ ONLY; SHOW transaction_read_only; <un SELECT>; COMMIT; se ejecuto 3 veces (DESPUES_PASADA_1, _2, _3).
-- limite = 25 en ambas funciones; v2 y v3 acotan internamente a least(limite, 20). Se registran todas las filas devueltas (1..20) con id y similitud completos.

BEGIN READ ONLY; SHOW transaction_read_only; <un SELECT>; COMMIT;
-- Solo SELECT (cero bloques DO, cero SET LOCAL en esta bateria, cero escrituras). La confirmacion de transaction_read_only = on va DENTRO del SELECT
-- (current_setting) porque el cliente devuelve unicamente el resultado de la ultima sentencia; el SHOW se emite igualmente en la misma transaccion.
-- Se ejecuto 3 veces; entre pasadas solo cambia la etiqueta 'bloque' (DESPUES_PASADA_1, _2, _3).
-- limite = 25 en ambas funciones, tal como se pidio. buscar_biblioteca_v2 y buscar_biblioteca_v3 acotan internamente a least(limite, 20): con 25 NUNCA
-- devuelven mas de 20 filas; el archivo registra todas las filas devueltas (1..20) con id completo y similitud completa.

BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT jsonb_build_object(
 'bloque','DESPUES_PASADA_1','now', now(), 'transaction_read_only', current_setting('transaction_read_only'),
 'estado', jsonb_build_object(
   'total_filas', (SELECT count(*) FROM public.biblioteca_vectores),
   'filas_ola17', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA17_LI_1966_01'),
   'filas_ola18', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01'),
   'filas_legacy_ljca', (SELECT count(*) FROM public.biblioteca_vectores WHERE instrumento_id='LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO' OR metadata->>'norm_id'='HN:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO'),
   'tabla_respaldo_existe', (to_regclass('public.biblioteca_vectores_ola18_jca_1987_01_backup') IS NOT NULL),
   'md5_v2', (SELECT md5(prosrc) FROM pg_proc WHERE proname='buscar_biblioteca_v2'),
   'md5_v3', (SELECT md5(prosrc) FROM pg_proc WHERE proname='buscar_biblioteca_v3'),
   'feature_flags_filas', (SELECT count(*) FROM public.feature_flags),
   'feature_flags_huella', (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags),
   'hnsw_ef_search', current_setting('hnsw.ef_search', true)),
 'listas', (SELECT jsonb_agg(jsonb_build_object('n', q.n, 'q', q.id, 'fn', f.fn, 'r',
     CASE f.fn
       WHEN 'v2' THEN (SELECT jsonb_agg(jsonb_build_array(r.ord, r.id, r.similarity) ORDER BY r.ord) FROM public.buscar_biblioteca_v2((SELECT embedding FROM public.biblioteca_vectores WHERE id = q.id), 'mayalex_normativos', NULL, 25, true) WITH ORDINALITY AS r(id, contenido, num_articulo, fuente, fuente_tipo, jurisdiccion, es_norma_vigente, similarity, ord))
       ELSE (SELECT jsonb_agg(jsonb_build_array(r.ord, r.id, r.similarity) ORDER BY r.ord) FROM public.buscar_biblioteca_v3((SELECT embedding FROM public.biblioteca_vectores WHERE id = q.id), 'mayalex_normativos', NULL, 25, true, 'HN') WITH ORDINALITY AS r(id, contenido, num_articulo, fuente, fuente_tipo, jurisdiccion, es_norma_vigente, similarity, ord))
     END) ORDER BY q.n, f.fn)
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
   ]) WITH ORDINALITY AS q(id, n) CROSS JOIN (VALUES ('v2'), ('v3')) AS f(fn))
)::text AS salida;
COMMIT;

-- ===== EXTENSION (Adenda §3): v2 con hnsw.ef_search ampliado, solo las 7 consultas con movimiento (10,11,12,25,26,28,30) =====
-- Dos llamadas independientes (ef_search = 100 y 200), SET LOCAL dentro de BEGIN READ ONLY. Un primer intento con sintaxis erronea (q.n inexistente) fallo sin ejecutar nada y se corrigio.
-- --- ef_search = 100 ---
BEGIN READ ONLY;
SHOW transaction_read_only;
SET LOCAL hnsw.ef_search = 100;
SELECT jsonb_build_object('bloque','V2_EF100_POSTCARGA','now', now(), 'transaction_read_only', current_setting('transaction_read_only'), 'hnsw_ef_search', current_setting('hnsw.ef_search'),
 'listas', (SELECT jsonb_agg(jsonb_build_object('n', q.n, 'q', q.id, 'fn', 'v2', 'r',
     (SELECT jsonb_agg(jsonb_build_array(r.ord, r.id, r.similarity) ORDER BY r.ord) FROM public.buscar_biblioteca_v2((SELECT embedding FROM public.biblioteca_vectores WHERE id = q.id), 'mayalex_normativos', NULL, 25, true) WITH ORDINALITY AS r(id, contenido, num_articulo, fuente, fuente_tipo, jurisdiccion, es_norma_vigente, similarity, ord))) ORDER BY q.n)
   FROM (VALUES (10,'OLA5_CF_2023_01:CODIGO_FAMILIA:120-A'),(11,'OLA5_CF_2023_01:CODIGO_FAMILIA:175'),(12,'OLA5_CF_2023_01:CODIGO_FAMILIA:196'),(25,'OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202'),(26,'OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38'),(28,'A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37'),(30,'OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:21')) AS q(n, id)),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;
-- --- ef_search = 200 ---
BEGIN READ ONLY;
SHOW transaction_read_only;
SET LOCAL hnsw.ef_search = 200;
SELECT jsonb_build_object('bloque','V2_EF200_POSTCARGA','now', now(), 'transaction_read_only', current_setting('transaction_read_only'), 'hnsw_ef_search', current_setting('hnsw.ef_search'),
 'listas', (SELECT jsonb_agg(jsonb_build_object('n', q.n, 'q', q.id, 'fn', 'v2', 'r',
     (SELECT jsonb_agg(jsonb_build_array(r.ord, r.id, r.similarity) ORDER BY r.ord) FROM public.buscar_biblioteca_v2((SELECT embedding FROM public.biblioteca_vectores WHERE id = q.id), 'mayalex_normativos', NULL, 25, true) WITH ORDINALITY AS r(id, contenido, num_articulo, fuente, fuente_tipo, jurisdiccion, es_norma_vigente, similarity, ord))) ORDER BY q.n)
   FROM (VALUES (10,'OLA5_CF_2023_01:CODIGO_FAMILIA:120-A'),(11,'OLA5_CF_2023_01:CODIGO_FAMILIA:175'),(12,'OLA5_CF_2023_01:CODIGO_FAMILIA:196'),(25,'OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202'),(26,'OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38'),(28,'A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37'),(30,'OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:21')) AS q(n, id)),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;

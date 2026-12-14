-- VERIFICACION POST-CARGA DE INTEGRIDAD - OLA 18 (OLA18_JCA_1987_01) - PRODUCCION (thgrhueckkjdutjvcufp) - SOLO LECTURA
-- Posterior a la ejecucion local por el CLO de ejecutar_prod.ps1 -DesdePaso 0 -HastaPaso 3 (sin paso 99). Cuatro sesiones independientes, cada una exactamente
-- BEGIN READ ONLY; SHOW transaction_read_only; SELECT now(); <un SELECT>; COMMIT; Texto identico al ejecutado (verificado contra la transcripcion).
-- Un primer intento (sesion «A» unica, con 15 subconsultas que recorren la tabla) agoto el tiempo del cliente y se descarto: figura al final, comentado, y su salida en el .txt.
-- Las sesiones B y C excluyen/no excluyen OLA 18 segun §3 de NOTA_ACLARATORIA_PRECARGA_OLA18.md: B = produccion SIN las filas de ingest_batch OLA18_JCA_1987_01; C = tabla de respaldo C9.

-- ===== SESION A1: OLA 18 (desglose), funciones, feature_flags, tabla del paso 0, permiso del Auditor =====
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT now() AS now_sesion_A1;
WITH o AS MATERIALIZED (SELECT id, coleccion, jurisdiccion, es_norma_vigente, revision_pendiente, metadata, contenido, hash_contenido, embedding FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA18_JCA_1987_01')
SELECT jsonb_build_object('sesion', 'A1', 'transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'desglose_ola18', (SELECT jsonb_build_object(
   'filas', count(*), 'ids_distintos', count(DISTINCT id),
   'vigentes_indexables', count(*) FILTER (WHERE es_norma_vigente = true AND revision_pendiente = false),
   'derogadas', count(*) FILTER (WHERE es_norma_vigente = false),
   'revision_pendiente_true', count(*) FILTER (WHERE revision_pendiente = true),
   'es_norma_vigente_null', count(*) FILTER (WHERE es_norma_vigente IS NULL),
   'primary_sin_rol_y_vigentes', count(*) FILTER (WHERE es_norma_vigente = true AND NOT (metadata ? 'rol')),
   'context', count(*) FILTER (WHERE metadata->>'rol' = 'CONTEXT'),
   'estado_v_V5', count(*) FILTER (WHERE metadata->>'estado_v' = 'V5'),
   'norm_id_ok', count(*) FILTER (WHERE metadata->>'norm_id' = 'HN:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO'),
   'sha_ok', count(*) FILTER (WHERE encode(sha256(convert_to(contenido, 'UTF8')), 'hex') = hash_contenido),
   'con_embedding_no_cero', count(*) FILTER (WHERE embedding IS NOT NULL AND embedding <> array_fill(0::real, ARRAY[384])::vector),
   'dims_384', count(*) FILTER (WHERE vector_dims(embedding) = 384),
   'jurisdiccion_HN', count(*) FILTER (WHERE jurisdiccion = 'HN'),
   'coleccion_normativos', count(*) FILTER (WHERE coleccion = 'mayalex_normativos'),
   'md5_ids', md5(string_agg(id, '|' ORDER BY id))) FROM o),
 'funciones', (SELECT jsonb_agg(jsonb_build_object('proname', p.proname, 'md5_prosrc', md5(p.prosrc), 'md5_pg_get_functiondef', md5(pg_get_functiondef(p.oid))) ORDER BY p.proname, p.oid)
   FROM pg_proc p WHERE p.proname IN ('buscar_biblioteca_v2', 'buscar_biblioteca_v3') AND p.pronamespace = 'public'::regnamespace),
 'feature_flags', jsonb_build_object('filas', (SELECT count(*) FROM public.feature_flags),
   'huella_md5', (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags)),
 'tabla_paso0_legacy', jsonb_build_object('existe', to_regclass('public.biblioteca_vectores_ola18_jca_1987_01_backup') IS NOT NULL, 'filas', (SELECT count(*) FROM public.biblioteca_vectores_ola18_jca_1987_01_backup)),
 'auditor_select_respaldo', has_table_privilege('auditor_devops_ro', 'public.biblioteca_vectores_backup_ola18_20261210', 'SELECT'),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;

-- ===== SESION A2: conteos, ids y huellas de ids (produccion, preexistentes, respaldo) =====
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT now() AS now_sesion_A2;
WITH p AS MATERIALIZED (SELECT id, coleccion, ingest_batch, instrumento_id, metadata->>'norm_id' AS norm_id FROM public.biblioteca_vectores)
SELECT jsonb_build_object('sesion', 'A2', 'transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'prod_filas', (SELECT count(*) FROM p), 'prod_ids_distintos', (SELECT count(DISTINCT id) FROM p),
 'prod_por_coleccion', (SELECT jsonb_object_agg(coalesce(c,'(null)'), n) FROM (SELECT coleccion c, count(*) n FROM p GROUP BY 1) x),
 'prod_ola17', (SELECT count(*) FROM p WHERE ingest_batch = 'OLA17_LI_1966_01'),
 'prod_ola18', (SELECT count(*) FROM p WHERE ingest_batch = 'OLA18_JCA_1987_01'),
 'prod_ley_jca_por_instrumento_o_norm_id', (SELECT count(*) FROM p WHERE instrumento_id = 'LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO' OR norm_id = 'HN:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO'),
 'preexistentes_prod_sin_ola18', (SELECT count(*) FROM p WHERE ingest_batch IS DISTINCT FROM 'OLA18_JCA_1987_01'),
 'preexistentes_ids_distintos', (SELECT count(DISTINCT id) FROM p WHERE ingest_batch IS DISTINCT FROM 'OLA18_JCA_1987_01'),
 'md5_ids_prod_sin_ola18', (SELECT md5(string_agg(id, '|' ORDER BY id)) FROM p WHERE ingest_batch IS DISTINCT FROM 'OLA18_JCA_1987_01'),
 'md5_ids_prod_total', (SELECT md5(string_agg(id, '|' ORDER BY id)) FROM p),
 'respaldo_filas', (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210),
 'respaldo_ids_distintos', (SELECT count(DISTINCT id) FROM public.biblioteca_vectores_backup_ola18_20261210),
 'md5_ids_respaldo', (SELECT md5(string_agg(id, '|' ORDER BY id)) FROM public.biblioteca_vectores_backup_ola18_20261210),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;

-- ===== SESION B: huellas de filas completas por coleccion - PRODUCCION EXCLUYENDO OLA 18 =====
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT now() AS now_sesion_B;
WITH h AS MATERIALIZED (SELECT coleccion c, count(*) n, md5(string_agg(md5(t::text), '' ORDER BY t.id)) h FROM public.biblioteca_vectores t WHERE t.ingest_batch IS DISTINCT FROM 'OLA18_JCA_1987_01' GROUP BY coleccion)
SELECT jsonb_build_object('sesion', 'B', 'tabla', 'biblioteca_vectores EXCLUYENDO ingest_batch OLA18_JCA_1987_01', 'transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'filas_por_coleccion', (SELECT jsonb_object_agg(c, n) FROM h),
 'md5_filas_completas_por_coleccion', (SELECT jsonb_object_agg(c, h) FROM h),
 'huella_global_sha256', (SELECT encode(sha256(convert_to(string_agg(c || '=' || h || E'\n', '' ORDER BY c), 'UTF8')), 'hex') FROM h),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;

-- ===== SESION C: huellas de filas completas por coleccion - RESPALDO C9 =====
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT now() AS now_sesion_C;
WITH h AS MATERIALIZED (SELECT coleccion c, count(*) n, md5(string_agg(md5(t::text), '' ORDER BY t.id)) h FROM public.biblioteca_vectores_backup_ola18_20261210 t GROUP BY coleccion)
SELECT jsonb_build_object('sesion', 'C', 'tabla', 'biblioteca_vectores_backup_ola18_20261210', 'transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'filas_por_coleccion', (SELECT jsonb_object_agg(c, n) FROM h),
 'md5_filas_completas_por_coleccion', (SELECT jsonb_object_agg(c, h) FROM h),
 'huella_global_sha256', (SELECT encode(sha256(convert_to(string_agg(c || '=' || h || E'\n', '' ORDER BY c), 'UTF8')), 'hex') FROM h),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;

-- ===== INTENTO DESCARTADO (tiempo agotado en el cliente; no se uso su resultado) =====
-- BEGIN READ ONLY;
-- SHOW transaction_read_only;
-- SELECT now() AS now_sesion_A;
-- SELECT jsonb_build_object('sesion', 'A', 'transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
--  'conteo', jsonb_build_object(
--    'prod_filas', (SELECT count(*) FROM public.biblioteca_vectores),
--    'prod_ids_distintos', (SELECT count(DISTINCT id) FROM public.biblioteca_vectores),
--    'respaldo_c9_filas', (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210),
--    'prod_por_coleccion', (SELECT jsonb_object_agg(coalesce(coleccion,'(null)'), n) FROM (SELECT coleccion, count(*) n FROM public.biblioteca_vectores GROUP BY 1) x),
--    'prod_ola17', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA17_LI_1966_01'),
--    'prod_ola18', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01'),
--    'prod_ola18_por_instrumento_o_norm_id', (SELECT count(*) FROM public.biblioteca_vectores WHERE instrumento_id='LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO' OR metadata->>'norm_id'='HN:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO'),
--    'preexistentes_prod_no_ola18', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch IS DISTINCT FROM 'OLA18_JCA_1987_01'),
--    'ids_prod_no_ola18_ausentes_en_respaldo', (SELECT count(*) FROM public.biblioteca_vectores p WHERE p.ingest_batch IS DISTINCT FROM 'OLA18_JCA_1987_01' AND NOT EXISTS (SELECT 1 FROM public.biblioteca_vectores_backup_ola18_20261210 b WHERE b.id = p.id)),
--    'ids_respaldo_ausentes_en_prod', (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210 b WHERE NOT EXISTS (SELECT 1 FROM public.biblioteca_vectores p WHERE p.id = b.id)),
--    'ids_ola18_presentes_en_respaldo', (SELECT count(*) FROM public.biblioteca_vectores p WHERE p.ingest_batch = 'OLA18_JCA_1987_01' AND EXISTS (SELECT 1 FROM public.biblioteca_vectores_backup_ola18_20261210 b WHERE b.id = p.id)),
--    'md5_ids_prod_sin_ola18', (SELECT md5(string_agg(id, '|' ORDER BY id)) FROM public.biblioteca_vectores WHERE ingest_batch IS DISTINCT FROM 'OLA18_JCA_1987_01'),
--    'md5_ids_respaldo', (SELECT md5(string_agg(id, '|' ORDER BY id)) FROM public.biblioteca_vectores_backup_ola18_20261210),
--    'md5_ids_prod_total', (SELECT md5(string_agg(id, '|' ORDER BY id)) FROM public.biblioteca_vectores)),
--  'desglose_ola18', jsonb_build_object(
--    'filas', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01'),
--    'vigentes_indexables', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01' AND es_norma_vigente = true AND revision_pendiente = false),
--    'derogadas', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01' AND es_norma_vigente = false),
--    'revision_pendiente_true', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01' AND revision_pendiente = true),
--    'es_norma_vigente_null', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01' AND es_norma_vigente IS NULL),
--    'primary_sin_rol', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01' AND NOT (metadata ? 'rol')),
--    'context', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01' AND metadata->>'rol'='CONTEXT'),
--    'estado_v_V5', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01' AND metadata->>'estado_v'='V5'),
--    'por_coleccion', (SELECT jsonb_object_agg(coalesce(coleccion,'(null)'), n) FROM (SELECT coleccion, count(*) n FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01' GROUP BY 1) x),
--    'sha_ok', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01' AND encode(sha256(convert_to(contenido, 'UTF8')), 'hex') = hash_contenido),
--    'con_embedding_no_cero', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01' AND embedding IS NOT NULL AND embedding <> array_fill(0::real, ARRAY[384])::vector),
--    'dims_384', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01' AND vector_dims(embedding) = 384),
--    'ids_distintos', (SELECT count(DISTINCT id) FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01'),
--    'jurisdiccion_HN', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01' AND jurisdiccion='HN'),
--    'md5_ids', (SELECT md5(string_agg(id, '|' ORDER BY id)) FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01')),
--  'tabla_paso0_legacy', jsonb_build_object('existe', to_regclass('public.biblioteca_vectores_ola18_jca_1987_01_backup') IS NOT NULL,
--    'filas', (SELECT count(*) FROM public.biblioteca_vectores_ola18_jca_1987_01_backup)),
--  'funciones', (SELECT jsonb_agg(jsonb_build_object('proname', p.proname, 'md5_prosrc', md5(p.prosrc), 'md5_pg_get_functiondef', md5(pg_get_functiondef(p.oid))) ORDER BY p.proname, p.oid)
--    FROM pg_proc p WHERE p.proname IN ('buscar_biblioteca_v2', 'buscar_biblioteca_v3') AND p.pronamespace = 'public'::regnamespace),
--  'feature_flags', jsonb_build_object('filas', (SELECT count(*) FROM public.feature_flags),
--    'huella_md5', (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags)),
--  'auditor_select_respaldo', has_table_privilege('auditor_devops_ro', 'public.biblioteca_vectores_backup_ola18_20261210', 'SELECT'),
--  'now_cierre', clock_timestamp())::text AS salida;
-- COMMIT;

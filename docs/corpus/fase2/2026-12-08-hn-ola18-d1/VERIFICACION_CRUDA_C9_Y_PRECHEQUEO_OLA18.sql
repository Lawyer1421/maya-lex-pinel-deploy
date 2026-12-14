-- VERIFICACION CRUDA DEL RESPALDO C9 Y PRE-CHEQUEO INMEDIATO - OLA 18 - PRODUCCION (thgrhueckkjdutjvcufp) - SOLO LECTURA
-- Tres sesiones independientes (las sesiones B y C calculan las huellas una sola vez con un CTE MATERIALIZED; un primer intento que las calculaba dos veces agoto el tiempo del cliente y se descarto), cada una exactamente como sigue (BEGIN READ ONLY; SHOW transaction_read_only; <un SELECT>; COMMIT;). Se dividio en tres porque
-- las huellas de filas completas de ambas tablas en una sola llamada agotaron el tiempo del cliente (ver RESPALDO_C9_OLA18.md). Cero escrituras, cero tablas nuevas.
-- El cliente devuelve solo el resultado del ultimo SELECT: transaction_read_only, el inicio (now() = inicio de la transaccion) y el cierre (clock_timestamp() evaluado
-- al final de la lista) van dentro del propio SELECT. La salida cruda de cada sesion se archiva sin editar en el .txt correspondiente.

-- ===== SESION A: estado, tamanos, RLS, privilegios, politicas, estadisticas, actividad, funciones, flags =====
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT jsonb_build_object(
 'sesion', 'A', 'transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'filas', jsonb_build_object(
   'respaldo', (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210),
   'respaldo_ids_distintos', (SELECT count(DISTINCT id) FROM public.biblioteca_vectores_backup_ola18_20261210),
   'prod', (SELECT count(*) FROM public.biblioteca_vectores),
   'prod_ids_distintos', (SELECT count(DISTINCT id) FROM public.biblioteca_vectores),
   'prod_por_coleccion', (SELECT jsonb_object_agg(coalesce(coleccion,'(null)'), n) FROM (SELECT coleccion, count(*) n FROM public.biblioteca_vectores GROUP BY 1) x),
   'respaldo_por_coleccion', (SELECT jsonb_object_agg(coalesce(coleccion,'(null)'), n) FROM (SELECT coleccion, count(*) n FROM public.biblioteca_vectores_backup_ola18_20261210 GROUP BY 1) x),
   'prod_por_ingest_batch_ola', (SELECT jsonb_object_agg(coalesce(ingest_batch,'(null)'), n) FROM (SELECT ingest_batch, count(*) n FROM public.biblioteca_vectores WHERE ingest_batch IN ('OLA17_LI_1966_01','OLA18_JCA_1987_01') GROUP BY 1) x),
   'prod_ola17', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA17_LI_1966_01'),
   'prod_ola18', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01'),
   'respaldo_ola17', (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210 WHERE ingest_batch='OLA17_LI_1966_01'),
   'respaldo_ola18', (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210 WHERE ingest_batch='OLA18_JCA_1987_01'),
   'md5_ids_respaldo', (SELECT md5(string_agg(id, '|' ORDER BY id)) FROM public.biblioteca_vectores_backup_ola18_20261210),
   'md5_ids_prod', (SELECT md5(string_agg(id, '|' ORDER BY id)) FROM public.biblioteca_vectores)),
 'tamanos', (SELECT jsonb_agg(jsonb_build_object('tabla', c.relname,
     'total_bytes', pg_total_relation_size(c.oid), 'total_pretty', pg_size_pretty(pg_total_relation_size(c.oid)),
     'heap_bytes', pg_relation_size(c.oid), 'heap_pretty', pg_size_pretty(pg_relation_size(c.oid)),
     'indices_bytes', pg_indexes_size(c.oid), 'indices_pretty', pg_size_pretty(pg_indexes_size(c.oid))) ORDER BY c.relname)
   FROM pg_class c WHERE c.oid IN ('public.biblioteca_vectores'::regclass, 'public.biblioteca_vectores_backup_ola18_20261210'::regclass)),
 'rls', (SELECT jsonb_agg(jsonb_build_object('tabla', c.relname, 'relrowsecurity', c.relrowsecurity, 'relforcerowsecurity', c.relforcerowsecurity, 'relowner', pg_get_userbyid(c.relowner), 'relacl', c.relacl::text) ORDER BY c.relname)
   FROM pg_class c WHERE c.oid IN ('public.biblioteca_vectores'::regclass, 'public.biblioteca_vectores_backup_ola18_20261210'::regclass)),
 'privilegios_aclexplode', (SELECT jsonb_agg(jsonb_build_object('tabla', c.relname, 'grantee', CASE a.grantee WHEN 0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END, 'grantor', pg_get_userbyid(a.grantor), 'privilegio', a.privilege_type, 'grantable', a.is_grantable) ORDER BY c.relname, a.grantee, a.privilege_type)
   FROM pg_class c CROSS JOIN LATERAL aclexplode(c.relacl) a WHERE c.oid IN ('public.biblioteca_vectores'::regclass, 'public.biblioteca_vectores_backup_ola18_20261210'::regclass)),
 'privilegios_role_table_grants', (SELECT jsonb_agg(jsonb_build_object('tabla', table_name, 'grantee', grantee, 'privilegio', privilege_type, 'grantable', is_grantable) ORDER BY table_name, grantee, privilege_type)
   FROM information_schema.role_table_grants WHERE table_schema = 'public' AND table_name IN ('biblioteca_vectores', 'biblioteca_vectores_backup_ola18_20261210')),
 'politicas_rls', (SELECT jsonb_agg(jsonb_build_object('schemaname', schemaname, 'tablename', tablename, 'policyname', policyname, 'permissive', permissive, 'roles', roles::text, 'cmd', cmd, 'qual', qual, 'with_check', with_check) ORDER BY tablename, policyname)
   FROM pg_policies WHERE tablename IN ('biblioteca_vectores', 'biblioteca_vectores_backup_ola18_20261210')),
 'pg_stat_all_tables', (SELECT jsonb_agg(jsonb_build_object('relname', relname, 'n_live_tup', n_live_tup, 'n_dead_tup', n_dead_tup, 'n_tup_ins', n_tup_ins, 'n_tup_upd', n_tup_upd, 'n_tup_del', n_tup_del, 'seq_scan', seq_scan, 'idx_scan', idx_scan, 'last_vacuum', last_vacuum, 'last_autovacuum', last_autovacuum, 'last_analyze', last_analyze, 'last_autoanalyze', last_autoanalyze) ORDER BY relname)
   FROM pg_stat_all_tables WHERE schemaname = 'public' AND relname IN ('biblioteca_vectores', 'biblioteca_vectores_backup_ola18_20261210')),
 'pg_stat_activity', (SELECT jsonb_agg(jsonb_build_object('estado', coalesce(state, '(null)'), 'tipo', backend_type, 'usuario', usename, 'aplicacion', application_name, 'sesiones', n, 'mas_antigua_query_start', mq) ORDER BY backend_type, usename, application_name, state)
   FROM (SELECT state, backend_type, usename, application_name, count(*) n, min(query_start) mq FROM pg_stat_activity WHERE datname = current_database() GROUP BY 1, 2, 3, 4) x),
 'funciones', (SELECT jsonb_agg(jsonb_build_object('proname', p.proname, 'oid', p.oid::text, 'argumentos', pg_get_function_arguments(p.oid), 'md5_prosrc', md5(p.prosrc), 'md5_pg_get_functiondef', md5(pg_get_functiondef(p.oid))) ORDER BY p.proname, p.oid)
   FROM pg_proc p WHERE p.proname IN ('buscar_biblioteca_v2', 'buscar_biblioteca_v3') AND p.pronamespace = 'public'::regnamespace),
 'feature_flags', jsonb_build_object('filas', (SELECT count(*) FROM public.feature_flags),
   'huella_md5', (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags)),
 'tabla_paso0_existe', to_regclass('public.biblioteca_vectores_ola18_jca_1987_01_backup') IS NOT NULL,
 'now_cierre', clock_timestamp()
)::text AS salida;
COMMIT;

-- ===== SESION B: huellas deterministas de filas completas por coleccion - RESPALDO =====
BEGIN READ ONLY;
SHOW transaction_read_only;
WITH h AS MATERIALIZED (SELECT coleccion c, md5(string_agg(md5(t::text), '' ORDER BY t.id)) h FROM public.biblioteca_vectores_backup_ola18_20261210 t GROUP BY coleccion)
SELECT jsonb_build_object('sesion', 'B', 'tabla', 'biblioteca_vectores_backup_ola18_20261210', 'transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'md5_filas_completas_por_coleccion', (SELECT jsonb_object_agg(c, h) FROM h),
 'huella_global_sha256', (SELECT encode(sha256(convert_to(string_agg(c || '=' || h || E'\n', '' ORDER BY c), 'UTF8')), 'hex') FROM h),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;

-- ===== SESION C: huellas deterministas de filas completas por coleccion - PRODUCCION =====
BEGIN READ ONLY;
SHOW transaction_read_only;
WITH h AS MATERIALIZED (SELECT coleccion c, md5(string_agg(md5(t::text), '' ORDER BY t.id)) h FROM public.biblioteca_vectores t GROUP BY coleccion)
SELECT jsonb_build_object('sesion', 'C', 'tabla', 'biblioteca_vectores', 'transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'md5_filas_completas_por_coleccion', (SELECT jsonb_object_agg(c, h) FROM h),
 'huella_global_sha256', (SELECT encode(sha256(convert_to(string_agg(c || '=' || h || E'\n', '' ORDER BY c), 'UTF8')), 'hex') FROM h),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;

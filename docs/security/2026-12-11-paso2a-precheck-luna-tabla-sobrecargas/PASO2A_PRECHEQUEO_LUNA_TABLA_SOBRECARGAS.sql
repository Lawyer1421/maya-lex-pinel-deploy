-- PASO 2A - PRECHEQUEO SOLO LECTURA - PRODUCCION (thgrhueckkjdutjvcufp)
-- Cada bloque: BEGIN READ ONLY; SHOW transaction_read_only; SELECT ...; ROLLBACK;  Cero escrituras, cero DDL, cero DCL.

-- BLOQUE 1 y 5: integridad ANTES / DESPUES (misma consulta)
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc,
 (SELECT count(*) FROM public.biblioteca_vectores) AS bv,
 (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210) AS c9,
 (SELECT count(*) FROM public.biblioteca_vectores_ola18_jca_1987_01_backup) AS paso0,
 (SELECT count(*) FROM public.feature_flags) AS ff,
 (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags) AS ff_huella,
 (SELECT jsonb_object_agg(proname, md5(prosrc)) FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname IN ('luna_liquidar_costo','luna_reservar_costo','buscar_biblioteca_v2','buscar_biblioteca_v3')) AS md5_prosrc;
ROLLBACK;

-- BLOQUE 2: B-3 public.luna_costos_diarios
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc,
 c.relowner::regrole::text AS owner, c.relrowsecurity, c.relforcerowsecurity, c.relacl::text AS relacl,
 (SELECT jsonb_agg(jsonb_build_object('grantee',grantee,'privilegio',privilege_type,'grantable',is_grantable) ORDER BY grantee, privilege_type) FROM information_schema.role_table_grants WHERE table_schema='public' AND table_name='luna_costos_diarios') AS role_table_grants,
 (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='luna_costos_diarios') AS n_policies,
 (SELECT coalesce(jsonb_agg(to_jsonb(p) ORDER BY p.policyname),'[]'::jsonb) FROM pg_policies p WHERE schemaname='public' AND tablename='luna_costos_diarios') AS policies
FROM pg_class c WHERE c.oid='public.luna_costos_diarios'::regclass;
ROLLBACK;

-- BLOQUE 3: B-4 roles y duenio de BD
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc,
 (SELECT jsonb_agg(jsonb_build_object('rolname',rolname,'rolsuper',rolsuper,'rolcreaterole',rolcreaterole,'rolcreatedb',rolcreatedb,'rolbypassrls',rolbypassrls) ORDER BY rolname) FROM pg_roles WHERE rolname IN ('supabase_admin','postgres')) AS roles,
 (SELECT jsonb_agg(jsonb_build_object('datname',datname,'datdba',datdba::regrole::text)) FROM pg_database WHERE datname=current_database()) AS db;
ROLLBACK;

-- BLOQUE 4: B-5 buscar_conocimiento_comunidad en pg_stat_statements (service_role)
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc,
 (SELECT stats_reset FROM pg_stat_statements_info) AS stats_reset,
 (SELECT count(*) FROM pg_stat_statements WHERE pg_get_userbyid(userid)='service_role' AND query ILIKE '%buscar_conocimiento_comunidad%') AS n_registros,
 (SELECT coalesce(jsonb_agg(jsonb_build_object('queryid',queryid::text,'calls',calls,'rows',rows,'query',query) ORDER BY calls DESC),'[]'::jsonb) FROM pg_stat_statements WHERE pg_get_userbyid(userid)='service_role' AND query ILIKE '%buscar_conocimiento_comunidad%') AS registros;
ROLLBACK;

-- BLOQUE 4b: sobrecargas y firmas exactas
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc,
 p.oid::int AS oid, p.proname, pg_get_function_identity_arguments(p.oid) AS identity_args, p.prosecdef, p.proconfig::text AS proconfig, p.proacl::text AS proacl
FROM pg_proc p WHERE p.pronamespace='public'::regnamespace AND p.proname IN ('buscar_biblioteca','buscar_biblioteca_v2','buscar_conocimiento_comunidad','buscar_plantilla')
ORDER BY p.proname, p.oid;
ROLLBACK;

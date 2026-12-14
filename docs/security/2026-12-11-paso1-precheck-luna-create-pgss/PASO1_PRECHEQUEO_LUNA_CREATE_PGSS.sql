-- PASO 1 · PRECHEQUEO DE SOLO LECTURA (2026-12-11): cuerpo de luna_*, privilegio CREATE en public y pg_stat_statements de service_role.
-- Cada bloque se ejecuto en una llamada aparte: BEGIN READ ONLY; SHOW transaction_read_only; SELECT ...; ROLLBACK;
-- Los textos CREATE/TEMPORARY que aparecen abajo son NOMBRES DE PRIVILEGIO usados como argumento de has_*_privilege, no sentencias DDL.

-- BLOQUE 1 · Integridad ANTES · PRODUCCION  [proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T17:16:30.961Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc, 'ANTES' AS momento,
 (SELECT count(*) FROM public.biblioteca_vectores) AS biblioteca_vectores,
 (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210) AS respaldo_c9,
 (SELECT count(*) FROM public.biblioteca_vectores_ola18_jca_1987_01_backup) AS respaldo_paso0,
 (SELECT count(*) FROM public.feature_flags) AS feature_flags,
 (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags) AS feature_flags_huella,
 (SELECT md5(prosrc) FROM pg_proc WHERE oid = 'public.buscar_biblioteca_v2(vector,text,text,integer,boolean)'::regprocedure) AS md5_prosrc_v2,
 (SELECT md5(prosrc) FROM pg_proc WHERE oid = 'public.buscar_biblioteca_v3(vector,text,text,integer,boolean,text)'::regprocedure) AS md5_prosrc_v3,
 (SELECT md5(pg_get_functiondef(oid)) FROM pg_proc WHERE oid = 'public.buscar_biblioteca_v2(vector,text,text,integer,boolean)'::regprocedure) AS md5_functiondef_v2,
 (SELECT md5(pg_get_functiondef(oid)) FROM pg_proc WHERE oid = 'public.buscar_biblioteca_v3(vector,text,text,integer,boolean,text)'::regprocedure) AS md5_functiondef_v3;
ROLLBACK;

-- BLOQUE 2 · Cuerpo completo de luna_liquidar_costo y luna_reservar_costo · PRODUCCION  [proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T17:16:32.987Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc, p.proname, pg_get_function_identity_arguments(p.oid) AS firma, md5(p.prosrc) AS md5_prosrc, p.prosecdef, p.proconfig, p.proacl::text AS proacl, p.proowner::regrole::text AS propietario, pg_get_functiondef(p.oid) AS definicion_completa
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public' AND p.proname IN ('luna_liquidar_costo', 'luna_reservar_costo') ORDER BY p.proname;
ROLLBACK;

-- BLOQUE 3a · Privilegio CREATE y USAGE en el esquema public · PRODUCCION  [proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T17:16:36.723Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc, 'esquema' AS tipo, n.nspname::text AS nombre, n.nspowner::regrole::text AS propietario, n.nspacl::text AS acl, NULL::boolean AS puede_create, NULL::boolean AS puede_usage, NULL::boolean AS rolcanlogin FROM pg_namespace n WHERE n.nspname = 'public'
UNION ALL
SELECT current_setting('transaction_read_only'), now(), 'rol_objetivo', r.rol, NULL, NULL, has_schema_privilege(r.rol, 'public', 'CREATE'), has_schema_privilege(r.rol, 'public', 'USAGE'), (SELECT rolcanlogin FROM pg_roles WHERE rolname = r.rol)
FROM (VALUES ('public'), ('anon'), ('authenticated'), ('service_role'), ('authenticator'), ('supabase_admin'), ('postgres'), ('auditor_devops_ro')) AS r(rol)
UNION ALL
SELECT current_setting('transaction_read_only'), now(), 'otro_rol_con_CREATE', ro.rolname::text, NULL, NULL, true, has_schema_privilege(ro.oid, 'public', 'USAGE'), ro.rolcanlogin
FROM pg_roles ro WHERE has_schema_privilege(ro.oid, 'public', 'CREATE') AND ro.rolname NOT IN ('anon','authenticated','service_role','authenticator','supabase_admin','postgres','auditor_devops_ro')
ORDER BY 3, 4;
ROLLBACK;

-- BLOQUE 3b · Privilegio TEMPORARY y CREATE en la base · PRODUCCION  [proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T17:16:52.251Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc, r.rol, has_database_privilege(r.rol, current_database(), 'TEMPORARY') AS puede_temporary, has_database_privilege(r.rol, current_database(), 'CREATE') AS puede_create_en_bd
FROM (VALUES ('public'), ('anon'), ('authenticated'), ('service_role'), ('authenticator'), ('postgres'), ('auditor_devops_ro')) AS r(rol);
ROLLBACK;

-- BLOQUE 4a · pg_stat_statements_info y conteos de service_role · PRODUCCION  [proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T17:16:38.650Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc, (SELECT stats_reset FROM pg_stat_statements_info) AS stats_reset, (SELECT dealloc FROM pg_stat_statements_info) AS dealloc,
 (SELECT count(*) FROM pg_stat_statements WHERE pg_get_userbyid(userid) = 'service_role') AS entradas_service_role,
 (SELECT count(*) FROM pg_stat_statements WHERE pg_get_userbyid(userid) = 'service_role' AND (query ~* 'buscar_biblioteca' OR query ~* 'buscar_plantilla')) AS entradas_service_role_que_mencionan;
ROLLBACK;

-- BLOQUE 4b · Detalle de pg_stat_statements de service_role (queryid, calls, rows, texto normalizado) · PRODUCCION  [proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T17:17:32.690Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc, s.queryid, pg_get_userbyid(s.userid) AS rol, s.calls, s.rows, s.query,
 (position(chr(64) in s.query) > 0 OR position('ey' || 'J' in s.query) > 0 OR position('postgres' || 'ql:' in s.query) > 0) AS contiene_patron_sensible
FROM pg_stat_statements s
WHERE pg_get_userbyid(s.userid) = 'service_role' AND (s.query ~* 'buscar_biblioteca_v2' OR s.query ~* 'buscar_biblioteca' OR s.query ~* 'buscar_plantilla')
ORDER BY s.calls DESC, s.queryid;
ROLLBACK;

-- BLOQUE 5 · Integridad DESPUES · PRODUCCION  [proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T17:17:23.363Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc, 'DESPUES' AS momento,
 (SELECT count(*) FROM public.biblioteca_vectores) AS biblioteca_vectores,
 (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210) AS respaldo_c9,
 (SELECT count(*) FROM public.biblioteca_vectores_ola18_jca_1987_01_backup) AS respaldo_paso0,
 (SELECT count(*) FROM public.feature_flags) AS feature_flags,
 (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags) AS feature_flags_huella,
 (SELECT md5(prosrc) FROM pg_proc WHERE oid = 'public.buscar_biblioteca_v2(vector,text,text,integer,boolean)'::regprocedure) AS md5_prosrc_v2,
 (SELECT md5(prosrc) FROM pg_proc WHERE oid = 'public.buscar_biblioteca_v3(vector,text,text,integer,boolean,text)'::regprocedure) AS md5_prosrc_v3,
 (SELECT md5(pg_get_functiondef(oid)) FROM pg_proc WHERE oid = 'public.buscar_biblioteca_v2(vector,text,text,integer,boolean)'::regprocedure) AS md5_functiondef_v2,
 (SELECT md5(pg_get_functiondef(oid)) FROM pg_proc WHERE oid = 'public.buscar_biblioteca_v3(vector,text,text,integer,boolean,text)'::regprocedure) AS md5_functiondef_v3;
ROLLBACK;

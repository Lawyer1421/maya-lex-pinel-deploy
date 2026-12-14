-- INSPECCION DE pg_roles Y REVOCACION DEL PERMISO DEL AUDITOR SOBRE EL RESPALDO C9 DE OLA 18 - PRODUCCION (thgrhueckkjdutjvcufp)
-- Autorizado expresamente por el CLO. Unica escritura: un REVOKE de metadatos sobre la tabla de respaldo. Cero DML sobre biblioteca_vectores,
-- cero feature_flags, sin paso 99, OLA 18 sin cargar.

-- PARTE 1 (solo lectura): inspeccion de pg_roles (llamada aparte)
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT jsonb_build_object('transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'pg_roles', (SELECT jsonb_agg(jsonb_build_object('rolname', rolname, 'rolsuper', rolsuper, 'rolinherit', rolinherit, 'rolcreaterole', rolcreaterole, 'rolcreatedb', rolcreatedb, 'rolcanlogin', rolcanlogin, 'rolreplication', rolreplication, 'rolbypassrls', rolbypassrls)) FROM pg_roles WHERE rolname = 'auditor_devops_ro'),
 'has_select_antes', has_table_privilege('auditor_devops_ro', 'public.biblioteca_vectores_backup_ola18_20261210', 'SELECT'),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;

-- PARTE 2 (escritura autorizada, una sola sentencia, llamada aparte):
REVOKE SELECT ON TABLE public.biblioteca_vectores_backup_ola18_20261210 FROM auditor_devops_ro;

-- PARTE 3 (verificacion, llamada aparte):
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT jsonb_build_object('transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'has_table_privilege_auditor_devops_ro_select', has_table_privilege('auditor_devops_ro', 'public.biblioteca_vectores_backup_ola18_20261210', 'SELECT'),
 'role_table_grants_auditor', (SELECT count(*) FROM information_schema.role_table_grants WHERE table_schema = 'public' AND table_name = 'biblioteca_vectores_backup_ola18_20261210' AND grantee = 'auditor_devops_ro'),
 'role_table_grants', (SELECT jsonb_agg(jsonb_build_object('grantee', grantee, 'privilegio', privilege_type) ORDER BY grantee, privilege_type) FROM information_schema.role_table_grants WHERE table_schema = 'public' AND table_name = 'biblioteca_vectores_backup_ola18_20261210'),
 'relacl', (SELECT relacl::text FROM pg_class WHERE oid = 'public.biblioteca_vectores_backup_ola18_20261210'::regclass),
 'filas_respaldo', (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210),
 'filas_prod', (SELECT count(*) FROM public.biblioteca_vectores),
 'filas_ola18_prod', (SELECT count(*) FROM public.biblioteca_vectores WHERE id LIKE 'OLA18_JCA_1987_01%'),
 'feature_flags_filas', (SELECT count(*) FROM public.feature_flags),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;

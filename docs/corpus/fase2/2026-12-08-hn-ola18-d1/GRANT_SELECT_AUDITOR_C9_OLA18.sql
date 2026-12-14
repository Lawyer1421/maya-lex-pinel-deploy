-- PERMISO DE SOLO LECTURA PARA EL AUDITOR SOBRE LA TABLA DE RESPALDO C9 DE OLA 18 - PRODUCCION (thgrhueckkjdutjvcufp)
-- Autorizado expresamente por el CLO. Es la UNICA escritura de esta tarea: un GRANT de metadatos sobre la tabla de respaldo. Cero DML sobre biblioteca_vectores,
-- cero feature_flags, sin paso 99, OLA 18 sin cargar.

-- PARTE 1 (escritura autorizada, una sola sentencia):
GRANT SELECT ON TABLE public.biblioteca_vectores_backup_ola18_20261210 TO auditor_devops_ro;

-- PARTE 2 (verificacion, una llamada aparte): BEGIN READ ONLY; SHOW transaction_read_only; <SELECT>; COMMIT;
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT jsonb_build_object('transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'has_table_privilege_auditor_devops_ro_select', has_table_privilege('auditor_devops_ro', 'public.biblioteca_vectores_backup_ola18_20261210', 'SELECT'),
 'role_table_grants', (SELECT jsonb_agg(jsonb_build_object('tabla', table_name, 'grantee', grantee, 'privilegio', privilege_type, 'grantable', is_grantable) ORDER BY grantee, privilege_type)
   FROM information_schema.role_table_grants WHERE table_schema = 'public' AND table_name = 'biblioteca_vectores_backup_ola18_20261210'),
 'relacl', (SELECT relacl::text FROM pg_class WHERE oid = 'public.biblioteca_vectores_backup_ola18_20261210'::regclass),
 'filas_respaldo', (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210),
 'filas_prod', (SELECT count(*) FROM public.biblioteca_vectores),
 'feature_flags_filas', (SELECT count(*) FROM public.feature_flags),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;

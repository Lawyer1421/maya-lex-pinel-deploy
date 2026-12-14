-- AUDITORIA DIAGNOSTICA DE PERMISOS DEL ESQUEMA public Y DEL ROL auditor_devops_ro - SOLO LECTURA
-- Autorizada por el CLO (11-dic-2026). Seis llamadas independientes, cada una BEGIN READ ONLY; SHOW transaction_read_only; SELECT now(); <un SELECT>; COMMIT;
-- Cero escrituras. Texto identico al ejecutado (extraido de la transcripcion). Cuatro llamadas en produccion (puntos 1 a 4) y dos en staging (version resumida: tablas; y puntos 2 a 4 en una).

-- ===== PRODUCCION thgrhueckkjdutjvcufp · P1 tablas/RLS/politicas =====
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT now() AS now_exacto;
SELECT jsonb_build_object('punto', 1, 'proyecto', 'thgrhueckkjdutjvcufp', 'transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'tablas', (SELECT jsonb_agg(jsonb_build_object('t', c.relname, 'k', c.relkind, 'rls', c.relrowsecurity, 'force_rls', c.relforcerowsecurity, 'owner', pg_get_userbyid(c.relowner), 'relacl', c.relacl::text,
     'privilegios_roles_clave', (SELECT jsonb_object_agg(g, p) FROM (SELECT CASE a.grantee WHEN 0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END AS g, string_agg(a.privilege_type, ',' ORDER BY a.privilege_type) AS p FROM aclexplode(c.relacl) a GROUP BY 1) x WHERE x.g IN ('anon', 'authenticated', 'PUBLIC', 'auditor_devops_ro', 'service_role')),
     'n_politicas', (SELECT count(*) FROM pg_policies pp WHERE pp.schemaname = 'public' AND pp.tablename = c.relname)) ORDER BY c.relname)
   FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r', 'p', 'v', 'm', 'f', 'S')),
 'role_table_grants_anon_authenticated_public_auditor', (SELECT jsonb_agg(jsonb_build_object('t', table_name, 'grantee', grantee, 'privilegios', privs) ORDER BY table_name, grantee)
   FROM (SELECT table_name, grantee, string_agg(privilege_type, ',' ORDER BY privilege_type) AS privs FROM information_schema.role_table_grants WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated', 'PUBLIC', 'auditor_devops_ro') GROUP BY 1, 2) g),
 'politicas_rls', (SELECT jsonb_agg(jsonb_build_object('t', tablename, 'politica', policyname, 'permissive', permissive, 'roles', roles::text, 'cmd', cmd, 'qual', qual, 'with_check', with_check) ORDER BY tablename, policyname) FROM pg_policies WHERE schemaname = 'public'),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;

-- ===== PRODUCCION thgrhueckkjdutjvcufp · P2 default ACL y funciones =====
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT now() AS now_exacto;
SELECT jsonb_build_object('punto', 2, 'proyecto', 'thgrhueckkjdutjvcufp', 'transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'pg_default_acl', (SELECT jsonb_agg(jsonb_build_object('rol_creador', pg_get_userbyid(d.defaclrole), 'esquema', CASE d.defaclnamespace WHEN 0 THEN '(global)' ELSE d.defaclnamespace::regnamespace::text END, 'tipo', CASE d.defaclobjtype WHEN 'r' THEN 'tablas' WHEN 'S' THEN 'secuencias' WHEN 'f' THEN 'funciones' WHEN 'T' THEN 'tipos' WHEN 'n' THEN 'esquemas' ELSE d.defaclobjtype::text END, 'acl', d.defaclacl::text) ORDER BY 1, 2, 3) FROM pg_default_acl d),
 'secuencias_public_con_privilegios_anon_authenticated', (SELECT jsonb_agg(jsonb_build_object('s', c.relname, 'relacl', c.relacl::text) ORDER BY c.relname) FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'S' AND c.relacl::text ~ '(anon|authenticated|=)'),
 'funciones_public', (SELECT jsonb_build_object('total', count(*), 'security_definer', count(*) FILTER (WHERE p.prosecdef),
     'execute_anon', count(*) FILTER (WHERE has_function_privilege('anon', p.oid, 'EXECUTE')), 'execute_authenticated', count(*) FILTER (WHERE has_function_privilege('authenticated', p.oid, 'EXECUTE')),
     'execute_PUBLIC_efectivo_proacl_nulo_o_con_PUBLIC', count(*) FILTER (WHERE p.proacl IS NULL OR p.proacl::text ~ '(^\{|,)=X'))
   FROM pg_proc p WHERE p.pronamespace = 'public'::regnamespace AND p.prokind IN ('f', 'p')),
 'funciones_public_security_definer_ejecutables_por_anon_o_authenticated', (SELECT jsonb_agg(jsonb_build_object('f', p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')', 'anon', has_function_privilege('anon', p.oid, 'EXECUTE'), 'authenticated', has_function_privilege('authenticated', p.oid, 'EXECUTE'), 'proacl', p.proacl::text, 'search_path', p.proconfig::text) ORDER BY p.proname)
   FROM pg_proc p WHERE p.pronamespace = 'public'::regnamespace AND p.prokind IN ('f', 'p') AND p.prosecdef AND (has_function_privilege('anon', p.oid, 'EXECUTE') OR has_function_privilege('authenticated', p.oid, 'EXECUTE'))),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;

-- ===== PRODUCCION thgrhueckkjdutjvcufp · P3 privilegios por columna =====
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT now() AS now_exacto;
SELECT jsonb_build_object('punto', 3, 'proyecto', 'thgrhueckkjdutjvcufp', 'transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'column_privileges_resumen_por_tabla_grantee_privilegio', (SELECT jsonb_agg(jsonb_build_object('t', table_name, 'grantee', grantee, 'privilegio', privilege_type, 'columnas', n) ORDER BY table_name, grantee, privilege_type)
   FROM (SELECT table_name, grantee, privilege_type, count(*) AS n FROM information_schema.column_privileges WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated', 'PUBLIC', 'auditor_devops_ro') GROUP BY 1, 2, 3) x),
 'column_privileges_filas_totales', (SELECT count(*) FROM information_schema.column_privileges WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated', 'PUBLIC', 'auditor_devops_ro')),
 'acl_a_nivel_de_columna_attacl_no_nulo', (SELECT jsonb_agg(jsonb_build_object('t', c.relname, 'col', a.attname, 'attacl', a.attacl::text) ORDER BY c.relname, a.attnum)
   FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid WHERE c.relnamespace = 'public'::regnamespace AND a.attnum > 0 AND NOT a.attisdropped AND a.attacl IS NOT NULL),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;

-- ===== PRODUCCION thgrhueckkjdutjvcufp · P4 rol auditor_devops_ro + conteos =====
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT now() AS now_exacto;
SELECT jsonb_build_object('punto', 4, 'proyecto', 'thgrhueckkjdutjvcufp', 'transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'rol', (SELECT jsonb_build_object('rolname', rolname, 'rolsuper', rolsuper, 'rolinherit', rolinherit, 'rolcreaterole', rolcreaterole, 'rolcreatedb', rolcreatedb, 'rolcanlogin', rolcanlogin, 'rolreplication', rolreplication, 'rolbypassrls', rolbypassrls, 'rolconnlimit', rolconnlimit, 'rolvaliduntil', rolvaliduntil, 'rolconfig', rolconfig) FROM pg_roles WHERE rolname = 'auditor_devops_ro'),
 'membresias_como_miembro', (SELECT jsonb_agg(jsonb_build_object('grupo', m.roleid::regrole::text, 'grantor', pg_get_userbyid(m.grantor), 'admin_option', m.admin_option, 'inherit_option', m.inherit_option, 'set_option', m.set_option)) FROM pg_auth_members m WHERE m.member = 'auditor_devops_ro'::regrole),
 'miembros_del_rol', (SELECT jsonb_agg(m.member::regrole::text) FROM pg_auth_members m WHERE m.roleid = 'auditor_devops_ro'::regrole),
 'configuracion_por_rol_o_bd', (SELECT jsonb_agg(jsonb_build_object('bd', setdatabase, 'config', setconfig)) FROM pg_db_role_setting WHERE setrole = 'auditor_devops_ro'::regrole),
 'bd_privilegios', jsonb_build_object('CONNECT', has_database_privilege('auditor_devops_ro', current_database(), 'CONNECT'), 'CREATE', has_database_privilege('auditor_devops_ro', current_database(), 'CREATE'), 'TEMP', has_database_privilege('auditor_devops_ro', current_database(), 'TEMP')),
 'esquemas_con_privilegio', (SELECT jsonb_agg(jsonb_build_object('esquema', n.nspname, 'USAGE', has_schema_privilege('auditor_devops_ro', n.oid, 'USAGE'), 'CREATE', has_schema_privilege('auditor_devops_ro', n.oid, 'CREATE')) ORDER BY n.nspname) FROM pg_namespace n WHERE n.nspname NOT LIKE 'pg\_%' AND (has_schema_privilege('auditor_devops_ro', n.oid, 'USAGE') OR has_schema_privilege('auditor_devops_ro', n.oid, 'CREATE'))),
 'relaciones_con_algun_privilegio_efectivo_fuera_de_catalogos', (SELECT jsonb_agg(jsonb_build_object('esquema', n.nspname, 'rel', c.relname, 'k', c.relkind, 'privilegios', (SELECT string_agg(p, ',') FROM unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']) p WHERE has_table_privilege('auditor_devops_ro', c.oid, p))) ORDER BY n.nspname, c.relname)
   FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relkind IN ('r', 'p', 'v', 'm', 'f') AND n.nspname NOT IN ('pg_catalog', 'information_schema') AND n.nspname NOT LIKE 'pg\_toast%' AND (has_table_privilege('auditor_devops_ro', c.oid, 'SELECT') OR has_table_privilege('auditor_devops_ro', c.oid, 'INSERT') OR has_table_privilege('auditor_devops_ro', c.oid, 'UPDATE') OR has_table_privilege('auditor_devops_ro', c.oid, 'DELETE') OR has_table_privilege('auditor_devops_ro', c.oid, 'TRUNCATE') OR has_table_privilege('auditor_devops_ro', c.oid, 'REFERENCES') OR has_table_privilege('auditor_devops_ro', c.oid, 'TRIGGER') OR has_table_privilege('auditor_devops_ro', c.oid, 'MAINTAIN'))),
 'acl_explicitas_a_nombre_del_rol_en_relaciones', (SELECT jsonb_agg(jsonb_build_object('esquema', n.nspname, 'rel', c.relname, 'priv', a.privilege_type) ORDER BY n.nspname, c.relname, a.privilege_type) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace CROSS JOIN LATERAL aclexplode(c.relacl) a WHERE a.grantee = 'auditor_devops_ro'::regrole),
 'acl_explicitas_en_funciones_esquemas_bd_secuencias_tipos', jsonb_build_object(
   'funciones', (SELECT jsonb_agg(p.oid::regprocedure::text) FROM pg_proc p CROSS JOIN LATERAL aclexplode(p.proacl) a WHERE a.grantee = 'auditor_devops_ro'::regrole),
   'esquemas', (SELECT jsonb_agg(n.nspname) FROM pg_namespace n CROSS JOIN LATERAL aclexplode(n.nspacl) a WHERE a.grantee = 'auditor_devops_ro'::regrole),
   'base_de_datos', (SELECT jsonb_agg(a.privilege_type) FROM pg_database d CROSS JOIN LATERAL aclexplode(d.datacl) a WHERE a.grantee = 'auditor_devops_ro'::regrole)),
 'objetos_propios', jsonb_build_object('relaciones', (SELECT count(*) FROM pg_class WHERE relowner = 'auditor_devops_ro'::regrole), 'funciones', (SELECT count(*) FROM pg_proc WHERE proowner = 'auditor_devops_ro'::regrole), 'esquemas', (SELECT count(*) FROM pg_namespace WHERE nspowner = 'auditor_devops_ro'::regrole)),
 'default_acl_que_mencionan_al_rol', (SELECT count(*) FROM pg_default_acl WHERE defaclrole = 'auditor_devops_ro'::regrole OR defaclacl::text LIKE '%auditor_devops_ro%'),
 'conteos_intactos', jsonb_build_object('biblioteca_vectores', (SELECT count(*) FROM public.biblioteca_vectores), 'respaldo_c9', (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210), 'respaldo_paso0', (SELECT count(*) FROM public.biblioteca_vectores_ola18_jca_1987_01_backup), 'feature_flags', (SELECT count(*) FROM public.feature_flags),
   'feature_flags_huella', (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags),
   'md5_v2', (SELECT md5(prosrc) FROM pg_proc WHERE proname = 'buscar_biblioteca_v2'), 'md5_v3', (SELECT md5(prosrc) FROM pg_proc WHERE proname = 'buscar_biblioteca_v3')),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;

-- ===== STAGING aicakncgtuiiuomflkqj · P1 resumen =====
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT now() AS now_exacto;
SELECT jsonb_build_object('punto', 1, 'proyecto', 'aicakncgtuiiuomflkqj', 'transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'tablas_resumen', (SELECT jsonb_agg(jsonb_build_object('t', c.relname, 'k', c.relkind, 'rls', c.relrowsecurity, 'force_rls', c.relforcerowsecurity,
     'privilegios_roles_clave', (SELECT jsonb_object_agg(g, p) FROM (SELECT CASE a.grantee WHEN 0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END AS g, string_agg(a.privilege_type, ',' ORDER BY a.privilege_type) AS p FROM aclexplode(c.relacl) a GROUP BY 1) x WHERE x.g IN ('anon', 'authenticated', 'PUBLIC', 'auditor_devops_ro')),
     'n_politicas', (SELECT count(*) FROM pg_policies pp WHERE pp.schemaname = 'public' AND pp.tablename = c.relname)) ORDER BY c.relname)
   FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r', 'p', 'v', 'm', 'f', 'S')),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;

-- ===== STAGING aicakncgtuiiuomflkqj · P2-P4 resumido =====
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT now() AS now_exacto;
SELECT jsonb_build_object('punto', '2-4', 'proyecto', 'aicakncgtuiiuomflkqj', 'transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'pg_default_acl_public', (SELECT jsonb_agg(jsonb_build_object('rol_creador', pg_get_userbyid(d.defaclrole), 'tipo', d.defaclobjtype, 'acl', d.defaclacl::text) ORDER BY 1, 2) FROM pg_default_acl d WHERE d.defaclnamespace = 'public'::regnamespace),
 'funciones_public', (SELECT jsonb_build_object('total', count(*), 'security_definer', count(*) FILTER (WHERE p.prosecdef), 'execute_anon', count(*) FILTER (WHERE has_function_privilege('anon', p.oid, 'EXECUTE'))) FROM pg_proc p WHERE p.pronamespace = 'public'::regnamespace AND p.prokind IN ('f', 'p')),
 'column_privileges_filas_anon_authenticated_public_auditor', (SELECT count(*) FROM information_schema.column_privileges WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated', 'PUBLIC', 'auditor_devops_ro')),
 'attacl_columnas', (SELECT count(*) FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid WHERE c.relnamespace = 'public'::regnamespace AND a.attnum > 0 AND NOT a.attisdropped AND a.attacl IS NOT NULL),
 'politicas_rls_total', (SELECT count(*) FROM pg_policies WHERE schemaname = 'public'),
 'rol_auditor_devops_ro', (SELECT jsonb_build_object('existe', true, 'rolcanlogin', rolcanlogin, 'rolbypassrls', rolbypassrls, 'rolsuper', rolsuper, 'rolvaliduntil', rolvaliduntil, 'rolconfig', rolconfig) FROM pg_roles WHERE rolname = 'auditor_devops_ro'),
 'auditor_acl_en_relaciones', (SELECT jsonb_agg(jsonb_build_object('esquema', n.nspname, 'rel', c.relname, 'priv', a.privilege_type)) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace CROSS JOIN LATERAL aclexplode(c.relacl) a WHERE a.grantee IN (SELECT oid FROM pg_roles WHERE rolname = 'auditor_devops_ro')),
 'conteos', jsonb_build_object('biblioteca_vectores', (SELECT count(*) FROM public.biblioteca_vectores), 'feature_flags', (SELECT count(*) FROM public.feature_flags)),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;


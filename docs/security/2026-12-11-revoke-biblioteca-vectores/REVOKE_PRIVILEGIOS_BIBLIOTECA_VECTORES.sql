-- REMEDIACION DE PRIVILEGIOS SOBRE public.biblioteca_vectores - PRODUCCION (thgrhueckkjdutjvcufp)
-- Autorizado expresamente por el CLO (11-dic-2026). Unicas escrituras: dos REVOKE de metadatos. Cero DML, cero RLS, cero feature_flags, cero v2/v3. Texto identico al ejecutado.

-- ===== PRECHEQUEO_ANTES (BEGIN READ ONLY) =====
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT now() AS now_exacto;
SELECT jsonb_build_object('fase', 'ANTES', 'transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'rol_y_membresias', (SELECT jsonb_agg(jsonb_build_object('rolname', x.rolname, 'rolsuper', x.rolsuper, 'rolinherit', x.rolinherit, 'rolcreaterole', x.rolcreaterole, 'rolcreatedb', x.rolcreatedb, 'rolcanlogin', x.rolcanlogin, 'rolreplication', x.rolreplication, 'rolbypassrls', x.rolbypassrls, 'grupo_miembro', x.grupo_miembro, 'admin_option', x.admin_option))
   FROM (SELECT r.rolname, r.rolsuper, r.rolinherit, r.rolcreaterole, r.rolcreatedb, r.rolcanlogin, r.rolreplication, r.rolbypassrls, m.roleid::regrole::text AS grupo_miembro, m.admin_option FROM pg_roles r LEFT JOIN pg_auth_members m ON r.oid = m.member WHERE r.rolname = 'auditor_devops_ro') x),
 'role_table_grants', (SELECT jsonb_agg(jsonb_build_object('grantee', grantee, 'privilegio', privilege_type, 'grantable', is_grantable) ORDER BY grantee, privilege_type) FROM information_schema.role_table_grants WHERE table_schema = 'public' AND table_name = 'biblioteca_vectores'),
 'aclexplode', (SELECT jsonb_agg(jsonb_build_object('grantee', CASE a.grantee WHEN 0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END, 'grantor', pg_get_userbyid(a.grantor), 'privilegio', a.privilege_type, 'grantable', a.is_grantable) ORDER BY 1, 3)
   FROM pg_class c CROSS JOIN LATERAL aclexplode(c.relacl) a WHERE c.oid = 'public.biblioteca_vectores'::regclass),
 'relacl', (SELECT relacl::text FROM pg_class WHERE oid = 'public.biblioteca_vectores'::regclass),
 'rls', (SELECT jsonb_build_object('relrowsecurity', relrowsecurity, 'relforcerowsecurity', relforcerowsecurity) FROM pg_class WHERE oid = 'public.biblioteca_vectores'::regclass),
 'politicas_rls', (SELECT jsonb_agg(jsonb_build_object('policyname', policyname, 'cmd', cmd, 'roles', roles::text, 'qual', qual) ORDER BY policyname) FROM pg_policies WHERE tablename = 'biblioteca_vectores'),
 'has_privilege_antes', (SELECT jsonb_object_agg(r || ':' || p, has_table_privilege(r, 'public.biblioteca_vectores', p)) FROM unnest(ARRAY['auditor_devops_ro','anon','authenticated','service_role']) r CROSS JOIN unnest(ARRAY['SELECT','TRUNCATE','TRIGGER','REFERENCES','MAINTAIN','INSERT','UPDATE','DELETE']) p),
 'conteos', jsonb_build_object('biblioteca_vectores', (SELECT count(*) FROM public.biblioteca_vectores), 'respaldo_c9', (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210),
   'respaldo_paso0', (SELECT count(*) FROM public.biblioteca_vectores_ola18_jca_1987_01_backup), 'feature_flags', (SELECT count(*) FROM public.feature_flags),
   'feature_flags_huella', (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags),
   'md5_v2', (SELECT md5(prosrc) FROM pg_proc WHERE proname='buscar_biblioteca_v2'), 'md5_v3', (SELECT md5(prosrc) FROM pg_proc WHERE proname='buscar_biblioteca_v3')),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;

-- ===== REVOKE 1 (escritura autorizada) =====
REVOKE SELECT ON TABLE public.biblioteca_vectores FROM auditor_devops_ro;

-- ===== REVOKE 2 (escritura autorizada) =====
REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.biblioteca_vectores FROM anon, authenticated;

-- ===== VERIFICACION_DESPUES (BEGIN READ ONLY) =====
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT now() AS now_exacto;
SELECT jsonb_build_object('fase', 'DESPUES', 'transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'relacl', (SELECT relacl::text FROM pg_class WHERE oid = 'public.biblioteca_vectores'::regclass),
 'aclexplode', (SELECT jsonb_agg(jsonb_build_object('grantee', CASE a.grantee WHEN 0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END, 'privilegio', a.privilege_type) ORDER BY 1, 2)
   FROM pg_class c CROSS JOIN LATERAL aclexplode(c.relacl) a WHERE c.oid = 'public.biblioteca_vectores'::regclass),
 'role_table_grants_auditor_anon_authenticated', (SELECT jsonb_agg(jsonb_build_object('grantee', grantee, 'privilegio', privilege_type) ORDER BY grantee, privilege_type) FROM information_schema.role_table_grants WHERE table_schema = 'public' AND table_name = 'biblioteca_vectores' AND grantee IN ('auditor_devops_ro', 'anon', 'authenticated', 'PUBLIC')),
 'has_privilege_despues', (SELECT jsonb_object_agg(r || ':' || p, has_table_privilege(r, 'public.biblioteca_vectores', p)) FROM unnest(ARRAY['auditor_devops_ro','anon','authenticated','service_role']) r CROSS JOIN unnest(ARRAY['SELECT','TRUNCATE','TRIGGER','REFERENCES','MAINTAIN','INSERT','UPDATE','DELETE']) p),
 'rls', (SELECT jsonb_build_object('relrowsecurity', relrowsecurity, 'relforcerowsecurity', relforcerowsecurity) FROM pg_class WHERE oid = 'public.biblioteca_vectores'::regclass),
 'politicas_rls', (SELECT jsonb_agg(jsonb_build_object('policyname', policyname, 'cmd', cmd, 'roles', roles::text, 'qual', qual) ORDER BY policyname) FROM pg_policies WHERE tablename = 'biblioteca_vectores'),
 'conteos', jsonb_build_object('biblioteca_vectores', (SELECT count(*) FROM public.biblioteca_vectores), 'respaldo_c9', (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210),
   'respaldo_paso0', (SELECT count(*) FROM public.biblioteca_vectores_ola18_jca_1987_01_backup), 'feature_flags', (SELECT count(*) FROM public.feature_flags),
   'feature_flags_huella', (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags),
   'md5_v2', (SELECT md5(prosrc) FROM pg_proc WHERE proname='buscar_biblioteca_v2'), 'md5_v3', (SELECT md5(prosrc) FROM pg_proc WHERE proname='buscar_biblioteca_v3')),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;


-- PRECHEQUEO DE SOLO LECTURA: vista v_biblio_posible_anon_erronea y funciones public (2026-12-11). Cero escrituras.
-- Cada bloque se ejecuto en una llamada aparte con BEGIN READ ONLY; ... COMMIT;

-- PARTE 1 · Vista en PRODUCCION (thgrhueckkjdutjvcufp)  [proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T15:38:50.015Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc, c.relkind, c.relowner::regrole::text AS owner, c.reloptions, c.relacl::text AS relacl, pg_get_viewdef(c.oid, true) AS viewdef,
 (c.reloptions::text ~ 'security_invoker=(true|on)') AS security_invoker_activo, (c.reloptions::text ~ 'security_barrier=(true|on)') AS security_barrier_activo,
 has_table_privilege('anon', c.oid, 'SELECT') AS anon_select, has_table_privilege('authenticated', c.oid, 'SELECT') AS authenticated_select
FROM pg_class c WHERE c.oid = 'public.v_biblio_posible_anon_erronea'::regclass;
COMMIT;

-- PARTE 2 · Vista en STAGING (aicakncgtuiiuomflkqj)  [proyecto aicakncgtuiiuomflkqj, enviado 2026-12-11T15:38:51.915Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc, to_regclass('public.v_biblio_posible_anon_erronea')::text AS vista_existe, c.relkind, c.relowner::regrole::text AS owner, c.reloptions, c.relacl::text AS relacl, pg_get_viewdef(c.oid, true) AS viewdef,
 (c.reloptions::text ~ 'security_invoker=(true|on)') AS security_invoker_activo, (c.reloptions::text ~ 'security_barrier=(true|on)') AS security_barrier_activo
FROM (SELECT 1) x LEFT JOIN pg_class c ON c.oid = to_regclass('public.v_biblio_posible_anon_erronea');
COMMIT;

-- PARTE 3 · Inventario de funciones public en PRODUCCION  [proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T15:39:05.360Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc, p.proname, pg_get_function_identity_arguments(p.oid) AS firma, p.prorettype::regtype::text AS retorno, coalesce(e.extname, 'propia') AS origen, p.prokind, p.prosecdef AS security_definer, p.proacl::text AS proacl, p.proowner::regrole::text AS owner,
 has_function_privilege('public', p.oid, 'EXECUTE') AS x_public, has_function_privilege('anon', p.oid, 'EXECUTE') AS x_anon, has_function_privilege('authenticated', p.oid, 'EXECUTE') AS x_authenticated, has_function_privilege('service_role', p.oid, 'EXECUTE') AS x_service_role
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace LEFT JOIN pg_depend d ON d.classid = 'pg_proc'::regclass AND d.objid = p.oid AND d.deptype = 'e' LEFT JOIN pg_extension e ON e.oid = d.refobjid
WHERE n.nspname = 'public' AND p.prokind IN ('f', 'p') ORDER BY (e.extname IS NOT NULL), e.extname, p.proname, firma;
COMMIT;

-- PARTE 4 · Chequeo de integridad en PRODUCCION  [proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T15:39:11.533Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc,
 (SELECT count(*) FROM public.biblioteca_vectores) AS biblioteca_vectores,
 (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210) AS respaldo_c9,
 (SELECT count(*) FROM public.biblioteca_vectores_ola18_jca_1987_01_backup) AS respaldo_paso0,
 (SELECT count(*) FROM public.feature_flags) AS feature_flags,
 (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags) AS feature_flags_huella,
 (SELECT md5(prosrc) FROM pg_proc WHERE proname = 'buscar_biblioteca_v2') AS md5_v2, (SELECT md5(prosrc) FROM pg_proc WHERE proname = 'buscar_biblioteca_v3') AS md5_v3;
COMMIT;

-- PARTE 5 · Triggers y existencia de funciones citadas por el codigo en PRODUCCION  [proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T15:42Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc,
 (SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND NOT t.tgisinternal) AS triggers_public_no_internos,
 (SELECT coalesce(jsonb_agg(DISTINCT t.tgfoid::regprocedure::text), '[]'::jsonb) FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND NOT t.tgisinternal) AS funciones_de_trigger,
 to_regprocedure('public.stripe_apply_event(text,text,text,text,text,text,boolean,text)') IS NOT NULL AS stripe_apply_event_existe,
 (SELECT count(*) FROM pg_proc p WHERE p.proname = 'stripe_apply_event') AS stripe_apply_event_por_nombre,
 (SELECT count(*) FROM pg_proc p WHERE p.proname = 'handle_updated_at') AS handle_updated_at_por_nombre;
COMMIT;

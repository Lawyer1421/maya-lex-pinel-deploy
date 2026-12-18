-- PASO 4b — Verificaciones en SOLO LECTURA antes (Fase A) y después (Fase D) — para la orden literal del CLO sobre
-- supabase/migrations/20261211120200_paso4b_harden_tables_view_defaults.sql (orden 3 del manifiesto MANIFIESTO_PASO2C_SEGURIDAD.json,
-- sha256 ca8373c77730affc3a197ebe62363456647888cc01ae6b22f2f01945acf7101f; rollback supabase/rollbacks/20261211120200_paso4b_harden_tables_view_defaults_rollback.sql,
-- sha256 bb2912aaea8eaa9579e1b1b990b5336d6e237ad645767f6f659d4631ae1ac750, orden inverso 2, solo por --rollback con orden literal separada).
-- Entregado por Auditor DevOps. Producción: thgrhueckkjdutjvcufp. El Auditor no se conecta; lo ejecuta el operador.
-- DATABASE_URL solo desde el entorno (input oculto); nunca en chat ni en logs. Este archivo NO escribe nada: cada bloque abre BEGIN READ ONLY y cierra con ROLLBACK.
-- Se ejecuta el MISMO archivo, completo, en Fase A (antes) y Fase D (después). Pegar la salida CRUDA y COMPLETA (los 5 bloques) en el PR de evidencia.
--
-- QUÉ HACE EL PASO 4b (lectura del archivo de migración, no suposición):
--   1. REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN a anon y authenticated en 10 tablas de public: billing_duplicate_attempts,
--      billing_state_transitions, billing_verification_attempts, consultas, feature_flags, paypal_events, plantillas_juridicas, queries_log,
--      subscriptions, vectores_conocimiento; y en la vista public.v_biblio_posible_anon_erronea.
--   2. ALTER VIEW public.v_biblio_posible_anon_erronea SET (security_invoker = true)  (reloptions NULL -> {security_invoker=true}).
--   3. REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN a service_role en public.luna_costos_diarios (service_role queda sin entrada en su ACL).
--   4. ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE esos 4 privilegios ON TABLES FROM anon, authenticated.
--   NO toca SELECT/INSERT/UPDATE/DELETE de ningún rol, ni políticas, ni filas, ni funciones, ni biblioteca_vectores, ni secuencias, ni el rol auditor_devops_ro.
--   LÍMITE conocido (residuo 1): los permisos por defecto de tablas creadas por supabase_admin no se alteran desde postgres (se muestran en el Bloque C como testigo).
--
-- LÍNEA BASE NUEVA: las 7 funciones del Bloque B YA llevan el estado POSTERIOR al Paso 4a (la Fase A de 4b debe mostrar los 4 buscar_* sin EXECUTE para
-- PUBLIC/anon/authenticated). El Paso 4b NO debe cambiar ninguna de las 7 filas.
-- Los ACL se muestran ordenados con COLLATE "C" (determinista, independiente de la colación de la base).

-- ============================================================================
-- BLOQUE A — Integridad y huella de producción (idéntico antes y después)
-- ============================================================================
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT
  current_setting('transaction_read_only')                         AS transaction_read_only,   -- on
  (now() AT TIME ZONE 'UTC')                                        AS ts_utc,
  current_database()                                                AS db,                      -- postgres
  (SELECT count(*)::int FROM public.biblioteca_vectores
     WHERE ingest_batch IN ('A03_CODIGO_NINEZ_01','A04_D35_2013_01','PILOTO_D284_2013_01')
       AND metadata->>'estado_v' = 'V5')                            AS huella_v5,               -- 360
  (SELECT count(*) FROM public.biblioteca_vectores)                 AS bv,                      -- 92658
  (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210) AS backup_ola18,      -- 92513
  (SELECT count(*) FROM public.biblioteca_vectores_ola18_jca_1987_01_backup) AS backup_jca,     -- 0
  (SELECT count(*) FROM public.feature_flags)                       AS ff,                      -- 9
  (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '')
            || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name))
     FROM public.feature_flags)                                     AS ff_huella,               -- d3ac8ca216813840e9ef9ed7f440a806
  (SELECT count(*)::int FROM pg_proc p
     WHERE p.pronamespace = 'public'::regnamespace
       AND p.proname IN ('buscar_biblioteca','buscar_biblioteca_v2','buscar_biblioteca_v3','buscar_conocimiento_comunidad','buscar_plantilla')) AS n_buscar,   -- 5 (una firma por nombre)
  (SELECT count(*)::int FROM pg_proc p
     WHERE p.pronamespace = 'public'::regnamespace
       AND p.proname IN ('luna_liquidar_costo','luna_reservar_costo')) AS n_luna;                        -- 2
ROLLBACK;

-- ============================================================================
-- BLOQUE B — Las 5 funciones buscar_* y las 2 luna_*, una fila por función real (pg_proc). LÍNEA BASE = estado posterior al Paso 4a.
--   Las 7 filas deben ser IDÉNTICAS en la Fase A y en la Fase D de 4b (salvo ts_utc) y con estos valores:
--     buscar_biblioteca(vector,text,text,integer)                     md5 ef294dd346afbc6d28f9557385c05045 secdef false proconfig NULL  proacl postgres=X/postgres,service_role=X/postgres  public/anon/authenticated_exec false, service_role_exec true
--     buscar_biblioteca_v2(vector,text,text,integer,boolean)          md5 ad99a36b16681b09dc5a4a9f054422d6 secdef false proconfig NULL  proacl postgres=X/postgres,service_role=X/postgres  (igual)
--     buscar_biblioteca_v3(vector,text,text,integer,boolean,text)     md5 014170b079719e734134dee986f7b28b secdef false proconfig {"search_path=public, pg_temp",hnsw.iterative_scan=relaxed_order,hnsw.max_scan_tuples=10000}  proacl postgres=X/postgres,service_role=X/postgres
--     buscar_conocimiento_comunidad(vector,text,text,integer)         md5 ea4914173f890a68135438493325ed09 secdef false proconfig NULL  proacl postgres=X/postgres,service_role=X/postgres
--     buscar_plantilla(vector,text,integer)                           md5 8a5aa42c3b16939bd1fb4943f941f368 secdef false proconfig NULL  proacl postgres=X/postgres,service_role=X/postgres
--     luna_liquidar_costo(date,text,bigint)                           md5 259ac59b9598c2ba2fd1d4aa36064288 secdef true  proconfig {"search_path=pg_catalog, pg_temp"}  proacl postgres=X/postgres,service_role=X/postgres
--     luna_reservar_costo(date,text,bigint,bigint)                    md5 415f29ee765333cef7ae16cd7bbc4399 secdef true  proconfig {"search_path=pg_catalog, pg_temp"}  proacl postgres=X/postgres,service_role=X/postgres
--   Owner postgres en las 7. Cualquier diferencia entre A y D = DETENERSE (4b no toca funciones).
-- ============================================================================
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT
  current_setting('transaction_read_only')                                   AS transaction_read_only,
  (now() AT TIME ZONE 'UTC')                                                  AS ts_utc,
  p.oid::regprocedure::text                                                   AS funcion,
  md5(p.prosrc)                                                               AS md5_prosrc,
  p.prosecdef                                                                 AS secdef,
  coalesce(p.proconfig::text, 'NULL')                                         AS proconfig,
  CASE WHEN p.proacl IS NULL THEN 'NULL' ELSE array_to_string(ARRAY(SELECT x::text FROM unnest(p.proacl) x ORDER BY x::text COLLATE "C"), ',') END AS proacl_ordenado,
  p.proowner::regrole::text                                                   AS owner,
  EXISTS (SELECT 1 FROM aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a WHERE a.grantee = 0 AND a.privilege_type = 'EXECUTE') AS public_exec,
  has_function_privilege('anon', p.oid, 'EXECUTE')                            AS anon_exec,
  has_function_privilege('authenticated', p.oid, 'EXECUTE')                   AS authenticated_exec,
  has_function_privilege('service_role', p.oid, 'EXECUTE')                    AS service_role_exec
FROM pg_proc p
WHERE p.pronamespace = 'public'::regnamespace
  AND p.proname IN ('buscar_biblioteca','buscar_biblioteca_v2','buscar_biblioteca_v3','buscar_conocimiento_comunidad','buscar_plantilla','luna_liquidar_costo','luna_reservar_costo')
ORDER BY 3;
ROLLBACK;

-- ============================================================================
-- BLOQUE C — OBJETIVOS DEL PASO 4b: 10 tablas + 1 vista + luna_costos_diarios (una fila por objeto, 12 filas, orden por nombre)
--   Columnas: relkind, owner, RLS, FORCE RLS, n_politicas (no deben cambiar), relacl_ordenado (COLLATE "C"), reloptions, y los privilegios EFECTIVOS
--   (has_table_privilege) de anon, authenticated y service_role entre SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN, en ese orden.
--   Las tablas con RLS tienen n_politicas = 1 (luna_costos_diarios: RLS true y 0 políticas; la vista: RLS false).
--
--   PRE (Fase A) — relacl_ordenado · anon_privs / authenticated_privs / service_role_privs
--     billing_duplicate_attempts, billing_state_transitions, billing_verification_attempts, consultas, paypal_events, plantillas_juridicas, queries_log, subscriptions, vectores_conocimiento:
--         anon=Dxtm/postgres,authenticated=Dxtm/postgres,postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres
--         anon_privs = authenticated_privs = TRUNCATE,REFERENCES,TRIGGER,MAINTAIN ; service_role_privs = SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN
--     feature_flags (RLS true, FORCE RLS true):
--         anon=Dxtm/postgres,auditor_devops_ro=r/postgres,authenticated=Dxtm/postgres,postgres=arwdDxtm/postgres,service_role=rDxtm/postgres
--         anon_privs = authenticated_privs = TRUNCATE,REFERENCES,TRIGGER,MAINTAIN ; service_role_privs = SELECT,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN
--     v_biblio_posible_anon_erronea (vista; reloptions NULL):
--         anon=Dxtm/postgres,authenticated=Dxtm/postgres,postgres=arwdDxtm/postgres,service_role=Dxtm/postgres
--         anon_privs = authenticated_privs = service_role_privs = TRUNCATE,REFERENCES,TRIGGER,MAINTAIN
--     luna_costos_diarios (RLS true, 0 políticas):
--         postgres=arwdDxtm/postgres,service_role=Dxtm/postgres ; anon_privs = authenticated_privs = (vacío) ; service_role_privs = TRUNCATE,REFERENCES,TRIGGER,MAINTAIN
--
--   POST (Fase D) — SOLO cambian estas columnas:
--     las 9 tablas "estándar":  relacl_ordenado = postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres ; anon_privs = authenticated_privs = (vacío) ;
--                               service_role_privs = SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN (sin cambio)
--     feature_flags:            relacl_ordenado = auditor_devops_ro=r/postgres,postgres=arwdDxtm/postgres,service_role=rDxtm/postgres ; anon_privs = authenticated_privs = (vacío) ;
--                               service_role_privs = SELECT,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN (sin cambio). La entrada de auditor_devops_ro es del Paso 4c: DEBE seguir presente.
--     v_biblio_posible_anon_erronea: reloptions = {security_invoker=true} ; relacl_ordenado = postgres=arwdDxtm/postgres,service_role=Dxtm/postgres ;
--                               anon_privs = authenticated_privs = (vacío) ; service_role_privs = TRUNCATE,REFERENCES,TRIGGER,MAINTAIN (sin cambio, el REVOKE de la migración es solo para anon y authenticated)
--     luna_costos_diarios:      relacl_ordenado = postgres=arwdDxtm/postgres ; anon_privs = authenticated_privs = service_role_privs = (vacío)
--   RLS, FORCE RLS, n_politicas, owner, md5 de la definición de la vista y n_filas: IGUALES antes y después en las 12 filas.
-- ============================================================================
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT
  current_setting('transaction_read_only') AS transaction_read_only,
  (now() AT TIME ZONE 'UTC')               AS ts_utc,
  t.nombre                                 AS objeto,
  CASE c.relkind WHEN 'r' THEN 'tabla' WHEN 'v' THEN 'vista' ELSE coalesce(c.relkind::text, 'NO EXISTE') END AS tipo,
  c.relowner::regrole::text                AS owner,
  c.relrowsecurity                         AS rls,
  c.relforcerowsecurity                    AS force_rls,
  (SELECT count(*)::int FROM pg_policy pol WHERE pol.polrelid = c.oid) AS n_politicas,
  coalesce(c.reloptions::text, 'NULL')     AS reloptions,
  CASE WHEN c.relacl IS NULL THEN 'NULL' ELSE array_to_string(ARRAY(SELECT x::text FROM unnest(c.relacl) x ORDER BY x::text COLLATE "C"), ',') END AS relacl_ordenado,
  (SELECT coalesce(string_agg(p, ',' ORDER BY o), '') FROM unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']) WITH ORDINALITY AS u(p, o) WHERE has_table_privilege('anon', c.oid, p))          AS anon_privs,
  (SELECT coalesce(string_agg(p, ',' ORDER BY o), '') FROM unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']) WITH ORDINALITY AS u(p, o) WHERE has_table_privilege('authenticated', c.oid, p))  AS authenticated_privs,
  (SELECT coalesce(string_agg(p, ',' ORDER BY o), '') FROM unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']) WITH ORDINALITY AS u(p, o) WHERE has_table_privilege('service_role', c.oid, p))   AS service_role_privs,
  CASE WHEN c.relkind = 'v' THEN md5(pg_get_viewdef(c.oid)) END AS md5_definicion_vista,
  CASE c.relkind WHEN 'r' THEN (xpath('/row/n/text()', query_to_xml(format('SELECT count(*) AS n FROM public.%I', t.nombre), false, true, '')))[1]::text END AS n_filas
FROM (VALUES
  ('billing_duplicate_attempts'), ('billing_state_transitions'), ('billing_verification_attempts'), ('consultas'), ('feature_flags'),
  ('luna_costos_diarios'), ('paypal_events'), ('plantillas_juridicas'), ('queries_log'), ('subscriptions'),
  ('v_biblio_posible_anon_erronea'), ('vectores_conocimiento')
) AS t(nombre)
LEFT JOIN pg_class c ON c.oid = to_regclass('public.' || t.nombre)
ORDER BY t.nombre;
ROLLBACK;

-- ============================================================================
-- BLOQUE D — Permisos por defecto de public (una fila por entrada de pg_default_acl del esquema public, orden por rol y tipo)
--   PRE  (Fase A), rol creador postgres:  r (tablas)     {postgres=arwdDxtm/postgres,anon=Dxtm/postgres,authenticated=Dxtm/postgres,service_role=Dxtm/postgres}
--                                         S (secuencias) {postgres=rwU/postgres}
--                                         f (funciones)  {postgres=X/postgres}
--   POST (Fase D), rol creador postgres:  r (tablas)     {postgres=arwdDxtm/postgres,service_role=Dxtm/postgres}   <- ÚNICO cambio de este bloque
--                                         S y f sin cambio.
--   Filas del rol supabase_admin (y de otros esquemas, si las hubiera): SIN CAMBIO (residuo 1: 4b no puede alterarlas).
--   Se muestra la ACL con el orden del catálogo (defaclacl::text) y también ordenada con COLLATE "C".
-- ============================================================================
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT
  current_setting('transaction_read_only') AS transaction_read_only,
  (now() AT TIME ZONE 'UTC')               AS ts_utc,
  d.defaclrole::regrole::text              AS rol_creador,
  coalesce(d.defaclnamespace::regnamespace::text, '(global)') AS esquema,
  d.defaclobjtype::text                    AS tipo,
  d.defaclacl::text                        AS acl_catalogo,
  array_to_string(ARRAY(SELECT x::text FROM unnest(d.defaclacl) x ORDER BY x::text COLLATE "C"), ',') AS acl_ordenado
FROM pg_default_acl d
WHERE d.defaclnamespace = 'public'::regnamespace
ORDER BY 3, 5;
ROLLBACK;

-- ============================================================================
-- BLOQUE E — Testigos del Paso 4c (NO aplicado): IGUAL antes y después del Paso 4b
--   auditor_rolcanlogin = true · feature_flags_tiene_auditor = true (auditor_devops_ro=r/postgres) · auditor_select_ff = true ·
--   auditor_en_nspacl: observar el valor (la migración 4c retira la entrada explícita de USAGE); public_nspacl: texto completo del ACL del esquema public.
--   Estos 5 valores deben ser idénticos en la Fase A y la Fase D de 4b.
-- ============================================================================
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT
  current_setting('transaction_read_only') AS transaction_read_only,
  (now() AT TIME ZONE 'UTC')               AS ts_utc,
  (SELECT rolcanlogin FROM pg_roles WHERE rolname = 'auditor_devops_ro')                                                   AS auditor_rolcanlogin,
  EXISTS (SELECT 1 FROM pg_class c, aclexplode(c.relacl) a WHERE c.oid = 'public.feature_flags'::regclass AND a.grantee = 'auditor_devops_ro'::regrole) AS feature_flags_tiene_auditor,
  has_table_privilege('auditor_devops_ro', 'public.feature_flags', 'SELECT')                                                AS auditor_select_ff,
  EXISTS (SELECT 1 FROM pg_namespace n, aclexplode(n.nspacl) a WHERE n.nspname = 'public' AND a.grantee = 'auditor_devops_ro'::regrole) AS auditor_en_nspacl,
  (SELECT n.nspacl::text FROM pg_namespace n WHERE n.nspname = 'public')                                                    AS public_nspacl;
ROLLBACK;

-- ============================================================================
-- CRITERIO DE ACEPTACIÓN (lo verifica el Auditor sobre la salida cruda; el Auditor construye su propia tabla A-vs-D)
-- Fase A: transaction_read_only = on en los 5 bloques; Bloque A: huella_v5 = 360; bv 92658; backup_ola18 92513; backup_jca 0; ff 9; ff_huella d3ac8ca216813840e9ef9ed7f440a806;
--         n_buscar = 5; n_luna = 2; db = postgres.
--         Bloque B: las 7 filas con los valores de línea base (post-4a) indicados arriba.
--         Bloque C: las 12 filas con los valores PRE indicados arriba (12 filas, ninguna con tipo = NO EXISTE).
--         Bloque D: filas del rol postgres con los valores PRE indicados.
--         Bloque E: auditor_rolcanlogin = true; feature_flags_tiene_auditor = true; auditor_select_ff = true.
-- Fase D: TODO idéntico a la Fase A salvo (1) ts_utc y (2) únicamente:
--         Bloque C — columnas relacl_ordenado, anon_privs, authenticated_privs en las 11 filas (10 tablas y la vista), reloptions de la vista, y la fila de luna_costos_diarios
--                    (relacl_ordenado y service_role_privs), con los valores POST indicados. n_filas, RLS, FORCE RLS, n_politicas, owner y md5_definicion_vista sin cambio.
--         Bloque D — solo la fila (postgres, public, r): acl pasa al valor POST.
--         Bloque B y Bloque E: sin cambio alguno.
-- Cualquier otra diferencia = DETENERSE y reportar al CLO y al Auditor antes de cualquier rollback.
-- REGISTRO OBLIGATORIO DE LA FASE C (el ejecutor no imprime la hora): anotar en la terminal la hora UTC justo antes (UTC_INICIO) y justo después (UTC_FIN), y el EXIT_CODE
--         de la Fase C; anotar también el EXIT_CODE de la Fase B (--simular). Pegar las líneas «Plan…» y «→ archivo» del ejecutor. Solo el orden 3 (--desde 3 --hasta 3).
-- VENTANA: no ejecutar la Fase C antes de 24 h desde la Fase C del Paso 4a (UTC_FIN 2026-12-14 04:57:11.075 UTC; no antes de 2026-12-15 04:57:12 UTC = 22:57 del 14-dic en Honduras)
--         y solo con la revisión de logs posterior al 4a sin errores de permiso denegado (ver dictamen del Auditor).
-- ============================================================================

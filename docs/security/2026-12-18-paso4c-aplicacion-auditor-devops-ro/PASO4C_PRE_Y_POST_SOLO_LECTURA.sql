-- PASO 4c — Verificaciones en SOLO LECTURA antes (Fase A) y después (Fase D) — para la orden literal SEPARADA del CLO sobre
-- supabase/migrations/20261211120300_paso4c_harden_auditor_devops_ro.sql (orden 4 del manifiesto MANIFIESTO_PASO2C_SEGURIDAD.json,
-- sha256 9999b6c6dfa6c1977782eceab2d9092ac638f79af9889b6a3ca4a584fc61c030; rollback supabase/rollbacks/20261211120300_paso4c_harden_auditor_devops_ro_rollback.sql,
-- sha256 b719898e3985964b421a6357040d1bb9164bb4ce3f2eaa9ec93a0ced6b1f3799, orden inverso 1 (se revierte primero), solo por --rollback con orden literal separada).
-- Entregado por Auditor DevOps. Producción: thgrhueckkjdutjvcufp. El Auditor no se conecta; lo ejecuta el operador.
-- DATABASE_URL solo desde el entorno (input oculto); nunca en chat ni en logs. Este archivo NO escribe nada: cada bloque abre BEGIN READ ONLY y cierra con ROLLBACK.
-- Se ejecuta el MISMO archivo, completo, en Fase A (antes) y Fase D (después). Pegar la salida CRUDA y COMPLETA (los 6 bloques) en el PR de evidencia.
--
-- QUÉ HACE EL PASO 4c (lectura del archivo de migración, no suposición):
--   1. ALTER ROLE auditor_devops_ro NOLOGIN;                                   (rolcanlogin true -> false)
--   2. REVOKE SELECT ON TABLE public.feature_flags FROM auditor_devops_ro;      (se retira la entrada auditor_devops_ro=r/postgres de su relacl)
--   3. REVOKE USAGE ON SCHEMA public FROM auditor_devops_ro;                   (se retira SOLO la entrada EXPLÍCITA auditor_devops_ro=U/pg_database_owner del ACL del esquema)
--   NO toca tablas, vistas, funciones, filas, RLS, políticas, permisos por defecto, membresías, ni otros roles. No elimina el rol.
--   NOTA: el esquema public conserva «=U/pg_database_owner» (USAGE para PUBLIC); por eso has_schema_privilege(auditor_devops_ro, public, USAGE) seguirá siendo true
--   aunque no quede entrada explícita. El control efectivo es NOLOGIN.
--   Dato conocido (auditoría de permisos del 11-dic): rolvaliduntil del rol = 2026-10-02 05:59:59 UTC (vencida), rolconfig {default_transaction_read_only=on};
--   sin objetos propios; no es miembro de ningún rol; único miembro del rol: postgres (ADMIN OPTION, concedida por supabase_admin).
--
-- LÍNEA BASE: las 7 funciones del Bloque B llevan el estado POSTERIOR al Paso 4a; los 12 objetos del Bloque C y los permisos por defecto del Bloque D llevan el
-- estado POSTERIOR al Paso 4b. NINGUNO debe cambiar con el Paso 4c, salvo la entrada de auditor_devops_ro en feature_flags (ver Bloque C).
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
--   Las 7 filas deben ser IDÉNTICAS en la Fase A y en la Fase D de 4c (salvo ts_utc) y con estos valores:
--     buscar_biblioteca(vector,text,text,integer)                     md5 ef294dd346afbc6d28f9557385c05045 secdef false proconfig NULL  proacl postgres=X/postgres,service_role=X/postgres  public/anon/authenticated_exec false, service_role_exec true
--     buscar_biblioteca_v2(vector,text,text,integer,boolean)          md5 ad99a36b16681b09dc5a4a9f054422d6 secdef false proconfig NULL  proacl postgres=X/postgres,service_role=X/postgres  (igual)
--     buscar_biblioteca_v3(vector,text,text,integer,boolean,text)     md5 014170b079719e734134dee986f7b28b secdef false proconfig {"search_path=public, pg_temp",hnsw.iterative_scan=relaxed_order,hnsw.max_scan_tuples=10000}  proacl postgres=X/postgres,service_role=X/postgres
--     buscar_conocimiento_comunidad(vector,text,text,integer)         md5 ea4914173f890a68135438493325ed09 secdef false proconfig NULL  proacl postgres=X/postgres,service_role=X/postgres
--     buscar_plantilla(vector,text,integer)                           md5 8a5aa42c3b16939bd1fb4943f941f368 secdef false proconfig NULL  proacl postgres=X/postgres,service_role=X/postgres
--     luna_liquidar_costo(date,text,bigint)                           md5 259ac59b9598c2ba2fd1d4aa36064288 secdef true  proconfig {"search_path=pg_catalog, pg_temp"}  proacl postgres=X/postgres,service_role=X/postgres
--     luna_reservar_costo(date,text,bigint,bigint)                    md5 415f29ee765333cef7ae16cd7bbc4399 secdef true  proconfig {"search_path=pg_catalog, pg_temp"}  proacl postgres=X/postgres,service_role=X/postgres
--   Owner postgres en las 7. Cualquier diferencia entre A y D = DETENERSE (4c no toca funciones).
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
-- BLOQUE C — Estado POSTERIOR al Paso 4b (INVARIANTES de 4c): 10 tablas + 1 vista + luna_costos_diarios (12 filas, orden por nombre).
--   Valores esperados en la Fase A y en la Fase D de 4c (son los valores POST del archivo del Paso 4b):
--     las 9 tablas "estándar" (billing_duplicate_attempts, billing_state_transitions, billing_verification_attempts, consultas, paypal_events,
--         plantillas_juridicas, queries_log, subscriptions, vectores_conocimiento):
--         relacl_ordenado = postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres ; anon_privs = authenticated_privs = (vacío) ;
--         service_role_privs = SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN
--     feature_flags (RLS true, FORCE RLS true):
--         relacl_ordenado = auditor_devops_ro=r/postgres,postgres=arwdDxtm/postgres,service_role=rDxtm/postgres  (Fase A de 4c)
--                         -> postgres=arwdDxtm/postgres,service_role=rDxtm/postgres                             (Fase D de 4c: ÚNICO cambio de este bloque)
--         anon_privs = authenticated_privs = (vacío) ; service_role_privs = SELECT,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN
--     v_biblio_posible_anon_erronea (vista): reloptions = {security_invoker=true} ; relacl_ordenado = postgres=arwdDxtm/postgres,service_role=Dxtm/postgres ;
--         anon_privs = authenticated_privs = (vacío) ; service_role_privs = TRUNCATE,REFERENCES,TRIGGER,MAINTAIN
--     luna_costos_diarios: relacl_ordenado = postgres=arwdDxtm/postgres ; anon_privs = authenticated_privs = service_role_privs = (vacío)
--   Todo lo demás (tipo, owner, RLS, FORCE RLS, n_politicas, n_filas, md5_definicion_vista) IGUAL en la Fase A y la Fase D.
--   Si la Fase A de 4c NO muestra estos valores POST de 4b, el Paso 4b no está aplicado o cambió algo: DETENERSE antes de la Fase C.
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
-- BLOQUE D — Permisos por defecto de public (una fila por entrada de pg_default_acl del esquema public, orden por rol y tipo).
--   Estado POSTERIOR al Paso 4b, INVARIANTE en 4c (idéntico en la Fase A y la Fase D de 4c):
--     rol creador postgres:  r (tablas)     {postgres=arwdDxtm/postgres,service_role=Dxtm/postgres}
--                            S (secuencias) {postgres=rwU/postgres}
--                            f (funciones)  {postgres=X/postgres}
--     filas del rol supabase_admin: sin cambio (residuo 1 del Paso 4b). Ninguna fila debe mencionar a auditor_devops_ro.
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
-- BLOQUE E — OBJETIVOS DEL PASO 4c: el rol auditor_devops_ro, una fila.
--   PRE  (Fase A): rol_existe true · rolcanlogin TRUE · rolinherit true · rolsuper/rolcreaterole/rolcreatedb/rolreplication/rolbypassrls false ·
--                  rolvaliduntil 2026-10-02 05:59:59+00 (se muestra según la zona horaria de la sesión; p. ej. 2026-10-01 23:59:59-06 en UTC-6) · rolconfig {default_transaction_read_only=on} ·
--                  feature_flags_entrada_explicita true · auditor_select_ff true · --                  public_entrada_explicita true · auditor_usage_public_efectivo true · public_nspacl = {pg_database_owner=UC/pg_database_owner,=U/pg_database_owner,postgres=U/pg_database_owner,
--                  anon=U/pg_database_owner,authenticated=U/pg_database_owner,service_role=U/pg_database_owner,auditor_devops_ro=U/pg_database_owner}
--                  (el orden del catálogo puede variar; comparar los elementos) ·
--                  auditor_select_backup_ola18 false · auditor_select_backup_jca false ·
--                  miembros_del_rol = postgres (miembro postgres, admin_option true, grantor supabase_admin) · roles_del_auditor = (ninguno) ·
--                  objetos_propios_total 0 · default_acl_que_mencionan_al_rol 0 · politicas_que_mencionan_al_rol 0 · sesiones_activas 0.
--   POST (Fase D): SOLO cambian: rolcanlogin FALSE · feature_flags_entrada_explicita false · auditor_select_ff false · public_entrada_explicita false ·
--                  public_nspacl sin la entrada auditor_devops_ro=U/pg_database_owner (los demás elementos iguales).
--                  auditor_usage_public_efectivo sigue TRUE (USAGE de PUBLIC, esperado). Todo lo demás idéntico a la Fase A.
--   Si rol_existe es false, o hay sesiones_activas > 0, u objetos_propios_total > 0, u otra membresía: DETENERSE y reportar antes de la Fase C.
--   Las sesiones se cuentan en pg_stat_activity por usename; el propio operador se conecta con otro rol (postgres), así que no debe contarse a sí mismo.
-- ============================================================================
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT
  current_setting('transaction_read_only')                                   AS transaction_read_only,
  (now() AT TIME ZONE 'UTC')                                                  AS ts_utc,
  EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'auditor_devops_ro')          AS rol_existe,
  (SELECT rolcanlogin     FROM pg_roles WHERE rolname = 'auditor_devops_ro')  AS rolcanlogin,
  (SELECT rolinherit      FROM pg_roles WHERE rolname = 'auditor_devops_ro')  AS rolinherit,
  (SELECT rolsuper        FROM pg_roles WHERE rolname = 'auditor_devops_ro')  AS rolsuper,
  (SELECT rolcreaterole   FROM pg_roles WHERE rolname = 'auditor_devops_ro')  AS rolcreaterole,
  (SELECT rolcreatedb     FROM pg_roles WHERE rolname = 'auditor_devops_ro')  AS rolcreatedb,
  (SELECT rolreplication  FROM pg_roles WHERE rolname = 'auditor_devops_ro')  AS rolreplication,
  (SELECT rolbypassrls    FROM pg_roles WHERE rolname = 'auditor_devops_ro')  AS rolbypassrls,
  (SELECT rolvaliduntil::text FROM pg_roles WHERE rolname = 'auditor_devops_ro') AS rolvaliduntil,
  (SELECT coalesce(rolconfig::text, 'NULL') FROM pg_roles WHERE rolname = 'auditor_devops_ro') AS rolconfig,
  EXISTS (SELECT 1 FROM pg_class c, aclexplode(c.relacl) a WHERE c.oid = 'public.feature_flags'::regclass AND a.grantee = 'auditor_devops_ro'::regrole AND a.privilege_type = 'SELECT') AS feature_flags_entrada_explicita,
  has_table_privilege('auditor_devops_ro', 'public.feature_flags', 'SELECT')  AS auditor_select_ff,
  EXISTS (SELECT 1 FROM pg_namespace n, aclexplode(n.nspacl) a WHERE n.nspname = 'public' AND a.grantee = 'auditor_devops_ro'::regrole AND a.privilege_type = 'USAGE') AS public_entrada_explicita,
  has_schema_privilege('auditor_devops_ro', 'public', 'USAGE')                AS auditor_usage_public_efectivo,
  (SELECT n.nspacl::text FROM pg_namespace n WHERE n.nspname = 'public')      AS public_nspacl,
  has_table_privilege('auditor_devops_ro', 'public.biblioteca_vectores_backup_ola18_20261210', 'SELECT')      AS auditor_select_backup_ola18,
  has_table_privilege('auditor_devops_ro', 'public.biblioteca_vectores_ola18_jca_1987_01_backup', 'SELECT')   AS auditor_select_backup_jca,
  (SELECT coalesce(string_agg(m.member::regrole::text || '(admin=' || m.admin_option::text || ',grantor=' || m.grantor::regrole::text || ')', ',' ORDER BY m.member::regrole::text COLLATE "C"), '(ninguno)')
     FROM pg_auth_members m WHERE m.roleid = 'auditor_devops_ro'::regrole)   AS miembros_del_rol,
  (SELECT coalesce(string_agg(m.roleid::regrole::text, ',' ORDER BY m.roleid::regrole::text COLLATE "C"), '(ninguno)')
     FROM pg_auth_members m WHERE m.member = 'auditor_devops_ro'::regrole)   AS roles_del_auditor,
  ( (SELECT count(*) FROM pg_class      WHERE relowner = 'auditor_devops_ro'::regrole)
  + (SELECT count(*) FROM pg_proc       WHERE proowner = 'auditor_devops_ro'::regrole)
  + (SELECT count(*) FROM pg_namespace  WHERE nspowner = 'auditor_devops_ro'::regrole)
  + (SELECT count(*) FROM pg_type       WHERE typowner = 'auditor_devops_ro'::regrole)
  + (SELECT count(*) FROM pg_database   WHERE datdba   = 'auditor_devops_ro'::regrole) )::int AS objetos_propios_total,
  (SELECT count(*)::int FROM pg_default_acl d WHERE d.defaclrole = 'auditor_devops_ro'::regrole
       OR EXISTS (SELECT 1 FROM aclexplode(d.defaclacl) a WHERE a.grantee = 'auditor_devops_ro'::regrole)) AS default_acl_que_mencionan_al_rol,
  (SELECT count(*)::int FROM pg_policy p WHERE 'auditor_devops_ro'::regrole = ANY (p.polroles)) AS politicas_que_mencionan_al_rol,
  (SELECT count(*)::int FROM pg_stat_activity s WHERE s.usename = 'auditor_devops_ro') AS sesiones_activas
;
ROLLBACK;

-- ============================================================================
-- BLOQUE F — Dependientes y privilegios efectivos de auditor_devops_ro (detalle; solo lectura). Filas devueltas:
--   F1 SESIONES   : una fila por sesión de auditor_devops_ro (esperado: NINGUNA fila, antes y después).
--   F2 OBJETOS    : objetos cuyo dueño es auditor_devops_ro (esperado: NINGUNA fila).
--   F3 MEMBRESIAS : membresías del rol (miembro de / miembros del rol), con admin_option (esperado: solo «miembros del rol: postgres»).
--   F4 PRIVILEGIOS: relaciones, esquemas y funciones donde auditor_devops_ro aparece en una ACL explícita (acl contiene 'auditor_devops_ro=').
--                   PRE: public.feature_flags (SELECT) y el esquema public (USAGE). POST: NINGUNA fila.
--   F5 EFECTIVOS  : privilegios efectivos heredados de PUBLIC u otros (no son entradas a nombre del rol y 4c NO los cambia): p. ej. CONNECT y TEMP sobre la base,
--                   y SELECT sobre las vistas extensions.pg_stat_statements / pg_stat_statements_info si existen. Esperado IGUAL antes y después.
--   Cualquier fila inesperada (sesión, objeto propio, membresía, privilegio) en la Fase A = DETENERSE y reportar al CLO y al Auditor.
-- ============================================================================
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, (now() AT TIME ZONE 'UTC') AS ts_utc,
       'F1 SESIONES' AS tipo, coalesce(s.application_name, '') || ' | ' || coalesce(s.state, '') || ' | ' || coalesce(s.backend_type, '') || ' | desde ' || coalesce(s.backend_start::text, '') AS detalle
FROM pg_stat_activity s WHERE s.usename = 'auditor_devops_ro'
UNION ALL
SELECT current_setting('transaction_read_only'), (now() AT TIME ZONE 'UTC'), 'F2 OBJETOS',
       'relacion ' || c.relkind::text || ' ' || c.relnamespace::regnamespace::text || '.' || c.relname
FROM pg_class c WHERE c.relowner = 'auditor_devops_ro'::regrole
UNION ALL
SELECT current_setting('transaction_read_only'), (now() AT TIME ZONE 'UTC'), 'F2 OBJETOS', 'funcion ' || p.oid::regprocedure::text
FROM pg_proc p WHERE p.proowner = 'auditor_devops_ro'::regrole
UNION ALL
SELECT current_setting('transaction_read_only'), (now() AT TIME ZONE 'UTC'), 'F2 OBJETOS', 'esquema ' || n.nspname
FROM pg_namespace n WHERE n.nspowner = 'auditor_devops_ro'::regrole
UNION ALL
SELECT current_setting('transaction_read_only'), (now() AT TIME ZONE 'UTC'), 'F3 MEMBRESIAS',
       CASE WHEN m.roleid = 'auditor_devops_ro'::regrole THEN 'miembros del rol: ' ELSE 'el auditor es miembro de: ' END
       || CASE WHEN m.roleid = 'auditor_devops_ro'::regrole THEN m.member::regrole::text ELSE m.roleid::regrole::text END
       || ' (admin=' || m.admin_option::text || ', grantor=' || m.grantor::regrole::text || ')'
FROM pg_auth_members m WHERE m.roleid = 'auditor_devops_ro'::regrole OR m.member = 'auditor_devops_ro'::regrole
UNION ALL
SELECT current_setting('transaction_read_only'), (now() AT TIME ZONE 'UTC'), 'F4 PRIVILEGIOS',
       'relacion ' || c.relnamespace::regnamespace::text || '.' || c.relname || ' ' || a.privilege_type
FROM pg_class c, aclexplode(c.relacl) a WHERE a.grantee = 'auditor_devops_ro'::regrole
UNION ALL
SELECT current_setting('transaction_read_only'), (now() AT TIME ZONE 'UTC'), 'F4 PRIVILEGIOS', 'esquema ' || n.nspname || ' ' || a.privilege_type
FROM pg_namespace n, aclexplode(n.nspacl) a WHERE a.grantee = 'auditor_devops_ro'::regrole
UNION ALL
SELECT current_setting('transaction_read_only'), (now() AT TIME ZONE 'UTC'), 'F4 PRIVILEGIOS', 'funcion ' || p.oid::regprocedure::text || ' ' || a.privilege_type
FROM pg_proc p, aclexplode(p.proacl) a WHERE a.grantee = 'auditor_devops_ro'::regrole
UNION ALL
SELECT current_setting('transaction_read_only'), (now() AT TIME ZONE 'UTC'), 'F5 EFECTIVOS', 'base CONNECT=' || has_database_privilege('auditor_devops_ro', current_database(), 'CONNECT')::text
       || ' TEMP=' || has_database_privilege('auditor_devops_ro', current_database(), 'TEMP')::text
UNION ALL
SELECT current_setting('transaction_read_only'), (now() AT TIME ZONE 'UTC'), 'F5 EFECTIVOS', 'extensions.pg_stat_statements SELECT=' || has_table_privilege('auditor_devops_ro', to_regclass('extensions.pg_stat_statements'), 'SELECT')::text
WHERE to_regclass('extensions.pg_stat_statements') IS NOT NULL
UNION ALL
SELECT current_setting('transaction_read_only'), (now() AT TIME ZONE 'UTC'), 'F5 EFECTIVOS', 'extensions.pg_stat_statements_info SELECT=' || has_table_privilege('auditor_devops_ro', to_regclass('extensions.pg_stat_statements_info'), 'SELECT')::text
WHERE to_regclass('extensions.pg_stat_statements_info') IS NOT NULL
ORDER BY 3, 4;
ROLLBACK;

-- ============================================================================
-- CRITERIO DE ACEPTACIÓN (lo verifica el Auditor sobre la salida cruda; el Auditor construye su propia tabla A-vs-D)
-- Fase A: transaction_read_only = on en los 6 bloques; Bloque A: huella_v5 = 360; bv 92658; backup_ola18 92513; backup_jca 0; ff 9; ff_huella d3ac8ca216813840e9ef9ed7f440a806;
--         n_buscar = 5; n_luna = 2; db = postgres.
--         Bloque B: las 7 filas con la línea base posterior al 4a.
--         Bloque C: las 12 filas con el estado POSTERIOR al 4b (incluida feature_flags con auditor_devops_ro=r/postgres).
--         Bloque D: permisos por defecto posteriores al 4b.
--         Bloque E: valores PRE indicados arriba (rolcanlogin true, entradas explícitas true, sesiones 0, objetos propios 0).
--         Bloque F: sin sesiones, sin objetos propios; membresía solo postgres; privilegios explícitos solo feature_flags SELECT y esquema public USAGE.
-- Fase D: TODO idéntico a la Fase A salvo (1) ts_utc y (2) únicamente:
--         Bloque E — rolcanlogin true -> false; feature_flags_entrada_explicita y auditor_select_ff true -> false; public_entrada_explicita true -> false;
--                    public_nspacl pierde solo la entrada auditor_devops_ro=U/pg_database_owner. auditor_usage_public_efectivo sigue true.
--         Bloque C — solo feature_flags.relacl_ordenado pierde auditor_devops_ro=r/postgres.
--         Bloque F — desaparecen las filas F4 de feature_flags y del esquema public; el resto idéntico.
--         Bloques A, B y D: sin cambio alguno.
-- Cualquier otra diferencia = DETENERSE y reportar al CLO y al Auditor antes de cualquier rollback.
-- REGISTRO OBLIGATORIO DE LAS FASES B Y C (el ejecutor no imprime la hora): anotar en la terminal la hora UTC justo antes (UTC_INICIO) y justo después (UTC_FIN),
--         y el EXIT_CODE, de la Fase B (--simular --desde 4 --hasta 4) Y de la Fase C (corrida real, solo orden 4, --desde 4 --hasta 4).
--         Pegar las líneas «Plan…» y «→ archivo» del ejecutor. Solo el orden 4.
-- REFERENCIA OBLIGATORIA: citar en el PR de evidencia la hora UTC_INICIO/UTC_FIN y el EXIT_CODE de la Fase C del Paso 4b archivada en su PR (y su commit en main),
--         para dejar constancia de la dispensa de la ventana de 24 h entre 4b y 4c decidida por el CLO.
-- ORDEN: el Paso 4c requiere su PROPIA orden literal del CLO, separada de la del Paso 4b. La frase AUTORIZO ROLLBACK PASO2C 4c queda disponible pero NO autorizada.
-- ============================================================================

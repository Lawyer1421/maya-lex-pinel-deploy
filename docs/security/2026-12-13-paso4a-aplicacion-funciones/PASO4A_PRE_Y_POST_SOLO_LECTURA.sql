-- PASO 4a — Verificaciones en SOLO LECTURA antes (Fase A) y después (Fase D) — para la orden literal del CLO sobre
-- supabase/migrations/20261211120100_paso4a_harden_functions_execute.sql (sha256 4b34d4cb025e782218c2adab51a87b03fd6a8a5804452278f21c57aa3291bb71).
-- Entregado por Auditor DevOps. Producción: thgrhueckkjdutjvcufp. El Auditor no se conecta; lo ejecuta el operador.
-- DATABASE_URL solo desde el entorno (input oculto); nunca en chat ni en logs. Este archivo NO escribe nada: cada bloque abre BEGIN READ ONLY y cierra con ROLLBACK.
-- Se ejecuta el MISMO archivo, completo, en Fase A (antes) y Fase D (después). Pegar la salida CRUDA y COMPLETA (los 3 bloques) en el PR de evidencia.
-- Las funciones se identifican por NOMBRE desde pg_proc (oid::regprocedure): si existiera una sobrecarga inesperada, aparecerá como fila extra y el recuento lo delata.

-- ============================================================================
-- BLOQUE A — Integridad y huella de producción (idéntico antes y después)
-- ============================================================================
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT
  current_setting('transaction_read_only')                         AS transaction_read_only,   -- on
  (now() AT TIME ZONE 'UTC')                                        AS ts_utc,
  current_database()                                                AS db,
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
-- BLOQUE B — Las 5 funciones buscar_* y las 2 luna_*, una fila por función real (pg_proc), con permisos efectivos
--   PRE  (Fase A): buscar_biblioteca, buscar_conocimiento_comunidad, buscar_plantilla: proacl {=X/postgres,postgres=X/postgres,service_role=X/postgres}
--                  (PUBLIC y por tanto anon/authenticated ejecutan); v2: proacl NULL (ACL por defecto: PUBLIC ejecuta).
--   POST (Fase D): las CUATRO (biblioteca, v2, conocimiento_comunidad, plantilla): proacl EXACTO {postgres=X/postgres,service_role=X/postgres};
--                  public_exec = false, anon_exec = false, authenticated_exec = false, service_role_exec = true.
--   v3 y luna_*: IGUAL antes y después (v3 proacl {postgres=X/postgres,service_role=X/postgres}, md5 014170b0…, proconfig con hnsw.*;
--                luna_*: secdef true, proconfig {"search_path=pg_catalog, pg_temp"} tras el Paso 3, md5 259ac59b… / 415f29ee…).
--   md5_prosrc de TODAS idéntico antes y después (4a no cambia cuerpos).
-- ============================================================================
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT
  current_setting('transaction_read_only')                                   AS transaction_read_only,
  (now() AT TIME ZONE 'UTC')                                                  AS ts_utc,
  p.oid::regprocedure::text                                                   AS funcion,
  md5(p.prosrc)                                                               AS md5_prosrc,   -- v2 ad99a36b… · v3 014170b0… · liquidar 259ac59b… · reservar 415f29ee…
  p.prosecdef                                                                 AS secdef,
  coalesce(p.proconfig::text, 'NULL')                                         AS proconfig,
  CASE WHEN p.proacl IS NULL THEN 'NULL' ELSE array_to_string(ARRAY(SELECT x::text FROM unnest(p.proacl) x ORDER BY x::text), ',') END AS proacl_ordenado,
  p.proowner::regrole::text                                                   AS owner,        -- postgres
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
-- BLOQUE C — Testigos de que 4b y 4c NO se aplicaron (IGUAL antes y después del Paso 4a)
-- ============================================================================
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT
  current_setting('transaction_read_only') AS transaction_read_only,
  (now() AT TIME ZONE 'UTC')               AS ts_utc,
  (SELECT coalesce(c.reloptions::text, 'NULL') FROM pg_class c WHERE c.oid = to_regclass('public.v_biblio_posible_anon_erronea')) AS vista_reloptions,   -- NULL
  (SELECT c.relacl::text FROM pg_class c WHERE c.oid = to_regclass('public.v_biblio_posible_anon_erronea')) AS vista_relacl,   -- {postgres=arwdDxtm/postgres,anon=Dxtm/postgres,authenticated=Dxtm/postgres,service_role=Dxtm/postgres}
  (SELECT c.relacl::text FROM pg_class c WHERE c.oid = to_regclass('public.luna_costos_diarios')) AS luna_costos_relacl,   -- sin cambio (4b lo cambiará, no 4a)
  (SELECT c.relacl::text FROM pg_class c WHERE c.oid = to_regclass('public.feature_flags')) AS feature_flags_relacl,        -- con auditor_devops_ro=r/postgres (4c no aplicado)
  (SELECT rolcanlogin FROM pg_roles WHERE rolname = 'auditor_devops_ro') AS auditor_rolcanlogin;                          -- true
ROLLBACK;

-- ============================================================================
-- CRITERIO DE ACEPTACIÓN (lo verifica el Auditor sobre la salida cruda; el Auditor construye su propia tabla A-vs-D)
-- Fase A: transaction_read_only = on en los 3 bloques; huella_v5 = 360; bv 92658; backup_ola18 92513; backup_jca 0; ff 9; ff_huella d3ac8ca2…;
--         n_buscar = 5; n_luna = 2; las 7 filas del Bloque B con los valores PRE indicados arriba; v3 y luna_* como se indica.
-- Fase D: TODO idéntico a la Fase A salvo (1) ts_utc y (2) en las filas buscar_biblioteca, buscar_biblioteca_v2, buscar_conocimiento_comunidad y buscar_plantilla:
--         proacl_ordenado = postgres=X/postgres,service_role=X/postgres · public_exec/anon_exec/authenticated_exec = false · service_role_exec = true.
--         Cuerpos (md5), secdef, proconfig, owner de las 7 funciones: sin cambio. v3 sin cambio.
--         Testigos de 4b/4c (Bloque C): sin cambio.
-- Cualquier otra diferencia = DETENERSE y reportar al CLO y al Auditor antes de cualquier rollback.
-- Registrar la hora UTC de la Fase C (el ejecutor no la imprime): anotar la hora de la terminal justo antes y después, y el EXIT_CODE.
-- ============================================================================

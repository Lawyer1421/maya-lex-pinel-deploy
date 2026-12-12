-- ═══════════════════════════════════════════════════════════════════════════
-- 20261211120200_paso4b_harden_tables_view_defaults.sql  (Paso 4b · NO APLICADO; requiere orden literal del CLO)
--
-- Misma corrección que PR #203 (biblioteca_vectores), ahora en las demás tablas: RLS no protege TRUNCATE y anon/authenticated
-- tienen TRUNCATE, TRIGGER, REFERENCES y MAINTAIN sin necesitarlos.
--   1. Revoca esos 4 privilegios a anon y authenticated en las 10 tablas del PR #204 y en la vista v_biblio_posible_anon_erronea.
--   2. Vista: security_invoker = true.
--   3. luna_costos_diarios: revoca TRUNCATE, TRIGGER, REFERENCES y MAINTAIN a service_role (las funciones luna_* son SECURITY DEFINER
--      del dueño y no dependen de ellos).
--   4. Permisos por defecto de postgres en public: las tablas nuevas ya no los otorgan a anon/authenticated.
-- NO toca SELECT/INSERT/UPDATE/DELETE de ningún rol, ni políticas, ni filas, ni biblioteca_vectores.
--
-- FAIL-CLOSED: sin guardas de omisión; si falta cualquier objeto (p. ej. en staging) la sentencia falla y se revierte todo.
-- LÍMITE (residuo 1): los permisos por defecto de tablas creadas por supabase_admin no pueden alterarse desde postgres.
-- Rollback: supabase/rollbacks/20261211120200_paso4b_harden_tables_view_defaults_rollback.sql
-- ═══════════════════════════════════════════════════════════════════════════

BEGIN;

REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.billing_duplicate_attempts FROM anon, authenticated;
REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.billing_state_transitions FROM anon, authenticated;
REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.billing_verification_attempts FROM anon, authenticated;
REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.consultas FROM anon, authenticated;
REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.feature_flags FROM anon, authenticated;
REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.paypal_events FROM anon, authenticated;
REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.plantillas_juridicas FROM anon, authenticated;
REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.queries_log FROM anon, authenticated;
REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.subscriptions FROM anon, authenticated;
REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.vectores_conocimiento FROM anon, authenticated;

REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.v_biblio_posible_anon_erronea FROM anon, authenticated;
ALTER VIEW public.v_biblio_posible_anon_erronea SET (security_invoker = true);

REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.luna_costos_diarios FROM service_role;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLES FROM anon, authenticated;

DO $paso4b_aserciones$
DECLARE
  t record;
  acl_actual text;
  rel oid;
  priv text;
  rol text;
BEGIN
  -- ACL exacto esperado tras la migración (sin la entrada de auditor_devops_ro, que gestiona el Paso 4c).
  FOR t IN
    SELECT * FROM (VALUES
      ('billing_duplicate_attempts',      'postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres'),
      ('billing_state_transitions',       'postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres'),
      ('billing_verification_attempts',   'postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres'),
      ('consultas',                       'postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres'),
      ('feature_flags',                   'postgres=arwdDxtm/postgres,service_role=rDxtm/postgres'),
      ('paypal_events',                   'postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres'),
      ('plantillas_juridicas',            'postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres'),
      ('queries_log',                     'postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres'),
      ('subscriptions',                   'postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres'),
      ('vectores_conocimiento',           'postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres'),
      ('v_biblio_posible_anon_erronea',   'postgres=arwdDxtm/postgres,service_role=Dxtm/postgres'),
      ('luna_costos_diarios',             'postgres=arwdDxtm/postgres')
    ) AS v(nombre, acl_esperado)
  LOOP
    rel := to_regclass(format('public.%I', t.nombre));
    IF rel IS NULL THEN
      RAISE EXCEPTION 'paso4b: no existe public.%', t.nombre;
    END IF;
    SELECT array_to_string(ARRAY(SELECT x::text FROM unnest(c.relacl) x WHERE x::text NOT LIKE 'auditor_devops_ro=%' ORDER BY x::text), ',')
      INTO acl_actual FROM pg_class c WHERE c.oid = rel;
    IF acl_actual IS DISTINCT FROM (SELECT array_to_string(ARRAY(SELECT y FROM unnest(string_to_array(t.acl_esperado, ',')) y ORDER BY y), ',')) THEN
      RAISE EXCEPTION 'paso4b: relacl de public.% no es el esperado (actual: %; esperado: %)', t.nombre, acl_actual, t.acl_esperado;
    END IF;
    IF t.nombre <> 'luna_costos_diarios' THEN
      FOREACH rol IN ARRAY ARRAY['anon','authenticated'] LOOP
        FOREACH priv IN ARRAY ARRAY['TRUNCATE','TRIGGER','REFERENCES','MAINTAIN'] LOOP
          IF has_table_privilege(rol, rel, priv) THEN
            RAISE EXCEPTION 'paso4b: % conserva % sobre public.%', rol, priv, t.nombre;
          END IF;
        END LOOP;
      END LOOP;
    ELSE
      FOREACH priv IN ARRAY ARRAY['TRUNCATE','TRIGGER','REFERENCES','MAINTAIN'] LOOP
        IF has_table_privilege('service_role', rel, priv) THEN
          RAISE EXCEPTION 'paso4b: service_role conserva % sobre public.luna_costos_diarios', priv;
        END IF;
      END LOOP;
    END IF;
  END LOOP;

  -- Vista: reloptions exactas.
  IF (SELECT c.reloptions FROM pg_class c WHERE c.oid = 'public.v_biblio_posible_anon_erronea'::regclass) IS DISTINCT FROM ARRAY['security_invoker=true']::text[] THEN
    RAISE EXCEPTION 'paso4b: reloptions de la vista no es exactamente {security_invoker=true}';
  END IF;

  -- Permisos por defecto de postgres en public (tablas, funciones y secuencias).
  IF (SELECT array_to_string(ARRAY(SELECT x::text FROM unnest(d.defaclacl) x ORDER BY x::text), ',')
        FROM pg_default_acl d WHERE d.defaclrole = 'postgres'::regrole AND d.defaclnamespace = 'public'::regnamespace AND d.defaclobjtype = 'r')
     IS DISTINCT FROM 'postgres=arwdDxtm/postgres,service_role=Dxtm/postgres' THEN
    RAISE EXCEPTION 'paso4b: pg_default_acl (tablas) de postgres en public no es el esperado';
  END IF;
  IF (SELECT array_to_string(ARRAY(SELECT x::text FROM unnest(d.defaclacl) x ORDER BY x::text), ',')
        FROM pg_default_acl d WHERE d.defaclrole = 'postgres'::regrole AND d.defaclnamespace = 'public'::regnamespace AND d.defaclobjtype = 'f')
     IS DISTINCT FROM 'postgres=X/postgres' THEN
    RAISE EXCEPTION 'paso4b: pg_default_acl (funciones) de postgres en public cambió';
  END IF;
  IF (SELECT array_to_string(ARRAY(SELECT x::text FROM unnest(d.defaclacl) x ORDER BY x::text), ',')
        FROM pg_default_acl d WHERE d.defaclrole = 'postgres'::regrole AND d.defaclnamespace = 'public'::regnamespace AND d.defaclobjtype = 'S')
     IS DISTINCT FROM 'postgres=rwU/postgres' THEN
    RAISE EXCEPTION 'paso4b: pg_default_acl (secuencias) de postgres en public cambió';
  END IF;
END
$paso4b_aserciones$;

COMMIT;

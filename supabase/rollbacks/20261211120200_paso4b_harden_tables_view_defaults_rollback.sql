-- ROLLBACK del Paso 4b (20261211120200_paso4b_harden_tables_view_defaults.sql). Exige orden literal separada del CLO.
-- Restaura TRUNCATE, TRIGGER, REFERENCES y MAINTAIN a anon/authenticated en las 10 tablas y la vista, security_invoker (RESET),
-- los 4 privilegios de service_role sobre luna_costos_diarios y los permisos por defecto de postgres en public.
-- Fail-closed: verifica relacl, reloptions y pg_default_acl exactos; si algo no coincide, RAISE EXCEPTION y se revierte todo.

BEGIN;

GRANT TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.billing_duplicate_attempts TO anon, authenticated;
GRANT TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.billing_state_transitions TO anon, authenticated;
GRANT TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.billing_verification_attempts TO anon, authenticated;
GRANT TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.consultas TO anon, authenticated;
GRANT TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.feature_flags TO anon, authenticated;
GRANT TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.paypal_events TO anon, authenticated;
GRANT TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.plantillas_juridicas TO anon, authenticated;
GRANT TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.queries_log TO anon, authenticated;
GRANT TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.subscriptions TO anon, authenticated;
GRANT TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.vectores_conocimiento TO anon, authenticated;

GRANT TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.v_biblio_posible_anon_erronea TO anon, authenticated;
ALTER VIEW public.v_biblio_posible_anon_erronea RESET (security_invoker);

GRANT TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.luna_costos_diarios TO service_role;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLES TO anon, authenticated;

DO $rb4b_aserciones$
DECLARE
  t record;
  rel oid;
  acl_actual text;
BEGIN
  -- ACL original (sin la entrada de auditor_devops_ro, que gestiona el Paso 4c).
  FOR t IN
    SELECT * FROM (VALUES
      ('billing_duplicate_attempts',    'anon=Dxtm/postgres,authenticated=Dxtm/postgres,postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres'),
      ('billing_state_transitions',     'anon=Dxtm/postgres,authenticated=Dxtm/postgres,postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres'),
      ('billing_verification_attempts', 'anon=Dxtm/postgres,authenticated=Dxtm/postgres,postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres'),
      ('consultas',                     'anon=Dxtm/postgres,authenticated=Dxtm/postgres,postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres'),
      ('feature_flags',                 'anon=Dxtm/postgres,authenticated=Dxtm/postgres,postgres=arwdDxtm/postgres,service_role=rDxtm/postgres'),
      ('paypal_events',                 'anon=Dxtm/postgres,authenticated=Dxtm/postgres,postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres'),
      ('plantillas_juridicas',          'anon=Dxtm/postgres,authenticated=Dxtm/postgres,postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres'),
      ('queries_log',                   'anon=Dxtm/postgres,authenticated=Dxtm/postgres,postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres'),
      ('subscriptions',                 'anon=Dxtm/postgres,authenticated=Dxtm/postgres,postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres'),
      ('vectores_conocimiento',         'anon=Dxtm/postgres,authenticated=Dxtm/postgres,postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres'),
      ('v_biblio_posible_anon_erronea', 'anon=Dxtm/postgres,authenticated=Dxtm/postgres,postgres=arwdDxtm/postgres,service_role=Dxtm/postgres'),
      ('luna_costos_diarios',           'postgres=arwdDxtm/postgres,service_role=Dxtm/postgres')
    ) AS v(nombre, acl_esperado)
  LOOP
    rel := to_regclass(format('public.%I', t.nombre));
    IF rel IS NULL THEN
      RAISE EXCEPTION 'rollback4b: no existe public.%', t.nombre;
    END IF;
    SELECT array_to_string(ARRAY(SELECT x::text FROM unnest(c.relacl) x WHERE x::text NOT LIKE 'auditor_devops_ro=%' ORDER BY x::text), ',')
      INTO acl_actual FROM pg_class c WHERE c.oid = rel;
    IF acl_actual IS DISTINCT FROM (SELECT array_to_string(ARRAY(SELECT y FROM unnest(string_to_array(t.acl_esperado, ',')) y ORDER BY y), ',')) THEN
      RAISE EXCEPTION 'rollback4b: relacl de public.% no es el original (actual: %)', t.nombre, acl_actual;
    END IF;
  END LOOP;

  IF (SELECT c.reloptions FROM pg_class c WHERE c.oid = 'public.v_biblio_posible_anon_erronea'::regclass) IS NOT NULL THEN
    RAISE EXCEPTION 'rollback4b: reloptions de la vista debe quedar NULL';
  END IF;
  IF (SELECT array_to_string(ARRAY(SELECT x::text FROM unnest(d.defaclacl) x ORDER BY x::text), ',')
        FROM pg_default_acl d WHERE d.defaclrole = 'postgres'::regrole AND d.defaclnamespace = 'public'::regnamespace AND d.defaclobjtype = 'r')
     IS DISTINCT FROM 'anon=Dxtm/postgres,authenticated=Dxtm/postgres,postgres=arwdDxtm/postgres,service_role=Dxtm/postgres' THEN
    RAISE EXCEPTION 'rollback4b: pg_default_acl (tablas) de postgres en public no es el original';
  END IF;
END
$rb4b_aserciones$;

COMMIT;

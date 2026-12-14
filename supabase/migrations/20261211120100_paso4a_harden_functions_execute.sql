-- ═══════════════════════════════════════════════════════════════════════════
-- 20261211120100_paso4a_harden_functions_execute.sql  (Paso 4a · NO APLICADO; requiere orden literal del CLO)
--
-- Retira EXECUTE a PUBLIC, anon y authenticated en las 4 funciones de búsqueda públicas y lo deja solo para service_role
-- (más el dueño). Orden deliberado: primero GRANT a service_role (buscar_biblioteca_v2 primero: tiene tráfico real, PR #207),
-- después REVOKE, para no abrir una ventana sin acceso para la aplicación. Todo en una sola transacción.
-- NO toca public.buscar_biblioteca_v3.
--
-- Firmas exactas de producción (una sola sobrecarga por nombre; PR #208 y #209).
-- FAIL-CLOSED: sin guardas de omisión; si falta alguna función el GRANT falla y se revierte todo.
-- buscar_biblioteca_v2 tenía proacl NULL; al terminar queda con ACL explícito {postgres=X/postgres,service_role=X/postgres}.
-- Rollback: supabase/rollbacks/20261211120100_paso4a_harden_functions_execute_rollback.sql
-- ═══════════════════════════════════════════════════════════════════════════

BEGIN;

GRANT EXECUTE ON FUNCTION public.buscar_biblioteca_v2(public.vector, text, text, integer, boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.buscar_biblioteca(public.vector, text, text, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.buscar_conocimiento_comunidad(public.vector, text, text, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.buscar_plantilla(public.vector, text, integer) TO service_role;

REVOKE EXECUTE ON FUNCTION public.buscar_biblioteca_v2(public.vector, text, text, integer, boolean) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.buscar_biblioteca(public.vector, text, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.buscar_conocimiento_comunidad(public.vector, text, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.buscar_plantilla(public.vector, text, integer) FROM PUBLIC, anon, authenticated;

DO $paso4a_aserciones$
DECLARE
  s text;
  oid_f oid;
BEGIN
  FOREACH s IN ARRAY ARRAY[
    'public.buscar_biblioteca_v2(public.vector, text, text, integer, boolean)',
    'public.buscar_biblioteca(public.vector, text, text, integer)',
    'public.buscar_conocimiento_comunidad(public.vector, text, text, integer)',
    'public.buscar_plantilla(public.vector, text, integer)'
  ] LOOP
    oid_f := to_regprocedure(s);
    IF oid_f IS NULL THEN
      RAISE EXCEPTION 'paso4a: no existe %', s;
    END IF;
    IF (SELECT proacl FROM pg_proc WHERE oid = oid_f) IS NULL THEN
      RAISE EXCEPTION 'paso4a: proacl de % es NULL (queda el EXECUTE por defecto de PUBLIC)', s;
    END IF;
    IF (SELECT array_to_string(ARRAY(SELECT x::text FROM unnest(proacl) x ORDER BY x::text), ',') FROM pg_proc WHERE oid = oid_f)
       IS DISTINCT FROM 'postgres=X/postgres,service_role=X/postgres' THEN
      RAISE EXCEPTION 'paso4a: proacl de % no es exactamente {postgres=X/postgres,service_role=X/postgres}', s;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_proc p, aclexplode(p.proacl) a WHERE p.oid = oid_f AND a.grantee = 0) THEN
      RAISE EXCEPTION 'paso4a: % conserva EXECUTE para PUBLIC', s;
    END IF;
    IF NOT has_function_privilege('service_role', oid_f, 'EXECUTE') THEN
      RAISE EXCEPTION 'paso4a: service_role no puede ejecutar %', s;
    END IF;
    IF has_function_privilege('anon', oid_f, 'EXECUTE') OR has_function_privilege('authenticated', oid_f, 'EXECUTE') THEN
      RAISE EXCEPTION 'paso4a: anon o authenticated pueden ejecutar %', s;
    END IF;
  END LOOP;
END
$paso4a_aserciones$;

COMMIT;

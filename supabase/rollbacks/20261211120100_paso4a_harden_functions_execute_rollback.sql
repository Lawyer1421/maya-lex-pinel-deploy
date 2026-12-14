-- ROLLBACK del Paso 4a (20261211120100_paso4a_harden_functions_execute.sql). Exige orden literal separada del CLO.
-- Restaura EXECUTE para PUBLIC en las 4 funciones. anon y authenticated lo recuperan por herencia de PUBLIC, igual que antes:
-- NO se les otorgan entradas explícitas porque el estado original no las tenía (sería un ACL distinto del original).
--
-- buscar_biblioteca_v2: el estado original era proacl NULL (ACL por defecto). PostgreSQL no permite volver a NULL con GRANT/REVOKE; el
-- rollback deja un proacl EXPLÍCITO funcionalmente equivalente {=X/postgres,postgres=X/postgres}, a propósito, para no recrear la
-- función ni alterar su OID/queryid. Las otras 3 funciones recuperan {=X/postgres,postgres=X/postgres,service_role=X/postgres}.
-- Fail-closed: cualquier función ausente o ACL distinto del esperado revierte todo.

BEGIN;

REVOKE EXECUTE ON FUNCTION public.buscar_biblioteca_v2(public.vector, text, text, integer, boolean) FROM service_role;
GRANT EXECUTE ON FUNCTION public.buscar_biblioteca_v2(public.vector, text, text, integer, boolean) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.buscar_biblioteca(public.vector, text, text, integer) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.buscar_conocimiento_comunidad(public.vector, text, text, integer) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.buscar_plantilla(public.vector, text, integer) TO PUBLIC;

DO $rb4a_aserciones$
DECLARE
  f record;
  oid_f oid;
BEGIN
  FOR f IN
    SELECT * FROM (VALUES
      ('public.buscar_biblioteca_v2(public.vector, text, text, integer, boolean)'::text, '=X/postgres,postgres=X/postgres'::text),
      ('public.buscar_biblioteca(public.vector, text, text, integer)'::text,             '=X/postgres,postgres=X/postgres,service_role=X/postgres'::text),
      ('public.buscar_conocimiento_comunidad(public.vector, text, text, integer)'::text, '=X/postgres,postgres=X/postgres,service_role=X/postgres'::text),
      ('public.buscar_plantilla(public.vector, text, integer)'::text,                    '=X/postgres,postgres=X/postgres,service_role=X/postgres'::text)
    ) AS v(firma, acl_esperado)
  LOOP
    oid_f := to_regprocedure(f.firma);
    IF oid_f IS NULL THEN
      RAISE EXCEPTION 'rollback4a: no existe %', f.firma;
    END IF;
    IF (SELECT array_to_string(ARRAY(SELECT x::text FROM unnest(proacl) x ORDER BY x::text), ',') FROM pg_proc WHERE oid = oid_f)
       IS DISTINCT FROM (SELECT array_to_string(ARRAY(SELECT y FROM unnest(string_to_array(f.acl_esperado, ',')) y ORDER BY y), ',')) THEN
      RAISE EXCEPTION 'rollback4a: proacl de % no es el esperado', f.firma;
    END IF;
    IF NOT (has_function_privilege('service_role', oid_f, 'EXECUTE')
            AND has_function_privilege('anon', oid_f, 'EXECUTE')
            AND has_function_privilege('authenticated', oid_f, 'EXECUTE')) THEN
      RAISE EXCEPTION 'rollback4a: service_role, anon y authenticated deben poder ejecutar % (vía PUBLIC)', f.firma;
    END IF;
  END LOOP;
END
$rb4a_aserciones$;

COMMIT;

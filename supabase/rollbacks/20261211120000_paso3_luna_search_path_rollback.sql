-- ROLLBACK del Paso 3 (20261211120000_paso3_luna_search_path.sql). Exige orden literal separada del CLO.
-- Restaura search_path = public en ambas funciones luna_* (estado previo: proconfig {search_path=public}).
-- Fail-closed: si falta una función o proconfig, md5(prosrc), SECURITY DEFINER o proacl no son exactos, RAISE EXCEPTION y se revierte todo.
-- Solo se ejecuta tras revertir 4c, 4b y 4a (orden inverso), por la ruta auditada de ejecutar-sql.ts --rollback.

BEGIN;

ALTER FUNCTION public.luna_liquidar_costo(date, text, bigint) SET search_path = public;
ALTER FUNCTION public.luna_reservar_costo(date, text, bigint, bigint) SET search_path = public;

DO $rb3_aserciones$
DECLARE
  f record;
BEGIN
  FOR f IN
    SELECT * FROM (VALUES
      ('public.luna_liquidar_costo(date, text, bigint)'::text,       '259ac59b9598c2ba2fd1d4aa36064288'::text),
      ('public.luna_reservar_costo(date, text, bigint, bigint)'::text, '415f29ee765333cef7ae16cd7bbc4399'::text)
    ) AS v(firma, md5_esperado)
  LOOP
    IF to_regprocedure(f.firma) IS NULL THEN
      RAISE EXCEPTION 'rollback3: no existe %', f.firma;
    END IF;
    IF (SELECT p.proconfig FROM pg_proc p WHERE p.oid = to_regprocedure(f.firma)) IS DISTINCT FROM ARRAY['search_path=public']::text[] THEN
      RAISE EXCEPTION 'rollback3: proconfig de % no es exactamente {search_path=public}', f.firma;
    END IF;
    IF (SELECT md5(p.prosrc) FROM pg_proc p WHERE p.oid = to_regprocedure(f.firma)) IS DISTINCT FROM f.md5_esperado THEN
      RAISE EXCEPTION 'rollback3: el cuerpo de % no coincide con el esperado', f.firma;
    END IF;
    IF (SELECT p.prosecdef FROM pg_proc p WHERE p.oid = to_regprocedure(f.firma)) IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'rollback3: % no es SECURITY DEFINER', f.firma;
    END IF;
    -- ACL exacta (conjunto ordenado). Estado verificado en produccion: sin entrada PUBLIC, solo postgres y service_role.
    IF (SELECT array_to_string(ARRAY(SELECT x::text FROM unnest(p.proacl) x ORDER BY x::text), ',') FROM pg_proc p WHERE p.oid = to_regprocedure(f.firma))
       IS DISTINCT FROM 'postgres=X/postgres,service_role=X/postgres' THEN
      RAISE EXCEPTION 'rollback3: proacl de % no es exactamente {postgres=X/postgres,service_role=X/postgres}', f.firma;
    END IF;
  END LOOP;
END
$rb3_aserciones$;

COMMIT;

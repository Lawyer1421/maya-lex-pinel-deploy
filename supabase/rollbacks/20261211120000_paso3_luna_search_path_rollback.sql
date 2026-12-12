-- ROLLBACK del Paso 3 (20261211120000_paso3_luna_search_path.sql). Exige orden literal separada del CLO.
-- Restaura search_path = public en ambas funciones luna_* (estado previo: proconfig {search_path=public}).
-- Fail-closed: si falta una función o el resultado no es exacto, RAISE EXCEPTION y se revierte todo.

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
  END LOOP;
END
$rb3_aserciones$;

COMMIT;

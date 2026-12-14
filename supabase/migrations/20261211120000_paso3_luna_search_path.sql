-- ═══════════════════════════════════════════════════════════════════════════
-- 20261211120000_paso3_luna_search_path.sql  (Paso 3 · NO APLICADO; requiere orden literal del CLO)
--
-- Endurece las dos funciones SECURITY DEFINER de costos de Luna: search_path de «public» a «pg_catalog, pg_temp».
-- Solo cambia proconfig. NO cambia el cuerpo (md5(prosrc) intacto), ni dueño, ni proacl.
-- Es viable porque todas las referencias a objetos de public ya van calificadas (public.luna_costos_diarios) y el resto
-- resuelve en pg_catalog (docs/security/2026-12-11-paso1-precheck-luna-create-pgss/).
--
-- FAIL-CLOSED: sin guardas de omisión. Si falta cualquiera de las dos funciones (p. ej. staging, donde no existen),
-- el ALTER FUNCTION falla y se revierte toda la transacción. Las aserciones finales validan valores exactos.
-- Rollback: supabase/rollbacks/20261211120000_paso3_luna_search_path_rollback.sql
-- ═══════════════════════════════════════════════════════════════════════════

BEGIN;

ALTER FUNCTION public.luna_liquidar_costo(date, text, bigint) SET search_path = pg_catalog, pg_temp;
ALTER FUNCTION public.luna_reservar_costo(date, text, bigint, bigint) SET search_path = pg_catalog, pg_temp;

DO $paso3_aserciones$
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
      RAISE EXCEPTION 'paso3: no existe %', f.firma;
    END IF;
    IF (SELECT p.proconfig FROM pg_proc p WHERE p.oid = to_regprocedure(f.firma)) IS DISTINCT FROM ARRAY['search_path=pg_catalog, pg_temp']::text[] THEN
      RAISE EXCEPTION 'paso3: proconfig de % no es exactamente {search_path=pg_catalog, pg_temp}', f.firma;
    END IF;
    IF (SELECT md5(p.prosrc) FROM pg_proc p WHERE p.oid = to_regprocedure(f.firma)) IS DISTINCT FROM f.md5_esperado THEN
      RAISE EXCEPTION 'paso3: el cuerpo (prosrc) de % no coincide con el esperado', f.firma;
    END IF;
    IF NOT (SELECT p.prosecdef FROM pg_proc p WHERE p.oid = to_regprocedure(f.firma)) THEN
      RAISE EXCEPTION 'paso3: % dejó de ser SECURITY DEFINER', f.firma;
    END IF;
    IF (SELECT array_to_string(ARRAY(SELECT x::text FROM unnest(p.proacl) x ORDER BY x::text), ',') FROM pg_proc p WHERE p.oid = to_regprocedure(f.firma))
       IS DISTINCT FROM 'postgres=X/postgres,service_role=X/postgres' THEN
      RAISE EXCEPTION 'paso3: proacl de % cambió (se esperaba postgres + service_role)', f.firma;
    END IF;
  END LOOP;
END
$paso3_aserciones$;

COMMIT;

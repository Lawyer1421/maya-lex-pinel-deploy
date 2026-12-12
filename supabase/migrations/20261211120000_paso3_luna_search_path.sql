-- ═══════════════════════════════════════════════════════════════════════════
-- 20261211120000_paso3_luna_search_path.sql  (Paso 3 · BORRADOR, NO APLICADO)
--
-- Endurece las dos funciones SECURITY DEFINER de costos de Luna: pasa su search_path de
-- «public» (sin pg_temp explícito) a «pg_catalog, pg_temp». Solo cambia proconfig.
-- NO cambia el cuerpo (md5(prosrc) intacto), ni owner, ni proacl.
-- Es viable porque todas las referencias a objetos de public ya van calificadas
-- (public.luna_costos_diarios) y el resto resuelve en pg_catalog
-- (docs/security/2026-12-11-paso1-precheck-luna-create-pgss/).
--
-- Firmas exactas de producción (thgrhueckkjdutjvcufp), según pg_get_function_identity_arguments:
--   luna_liquidar_costo(p_dia date, p_plan text, p_delta_micro_usd bigint)
--   luna_reservar_costo(p_dia date, p_plan text, p_micro_usd bigint, p_tope_micro_usd bigint)
--
-- Gobernanza: BORRADOR. No aplicar en producción ni en staging sin orden literal del CLO.
-- Idempotente (repetirla no cambia nada) y tolerante a staging, donde luna_* no existe.
-- Rollback (no versionado a propósito; ver docs/security/2026-12-11-paso2b-ensayo-desechable/):
--   ALTER FUNCTION public.luna_liquidar_costo(date, text, bigint) SET search_path = public;
--   ALTER FUNCTION public.luna_reservar_costo(date, text, bigint, bigint) SET search_path = public;
-- ═══════════════════════════════════════════════════════════════════════════

DO $paso3$
BEGIN
  IF to_regprocedure('public.luna_liquidar_costo(date, text, bigint)') IS NOT NULL THEN
    ALTER FUNCTION public.luna_liquidar_costo(date, text, bigint) SET search_path = pg_catalog, pg_temp;
  END IF;
  IF to_regprocedure('public.luna_reservar_costo(date, text, bigint, bigint)') IS NOT NULL THEN
    ALTER FUNCTION public.luna_reservar_costo(date, text, bigint, bigint) SET search_path = pg_catalog, pg_temp;
  END IF;
END
$paso3$;

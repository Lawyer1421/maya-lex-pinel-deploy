-- ═══════════════════════════════════════════════════════════════════════════
-- 20261211120100_paso4a_harden_functions_execute.sql  (Paso 4a · BORRADOR, NO APLICADO)
--
-- Retira EXECUTE a PUBLIC, anon y authenticated en las 4 funciones de búsqueda públicas y lo deja
-- solo para service_role (más el dueño). Orden deliberado: primero GRANT a service_role (buscar_biblioteca_v2
-- primero, que tiene tráfico real: pg_stat_statements, PR #207), después REVOKE, para no abrir una
-- ventana sin acceso para la aplicación.
--
-- Firmas exactas de producción (una sola sobrecarga por nombre; PR #208):
--   buscar_biblioteca_v2(vector, text, text, integer, boolean)  [proacl = NULL]
--   buscar_biblioteca(vector, text, text, integer)
--   buscar_conocimiento_comunidad(vector, text, text, integer)
--   buscar_plantilla(vector, text, integer)
-- NO toca public.buscar_biblioteca_v3 (su proacl y su md5(prosrc) deben salir idénticos).
--
-- Gobernanza: BORRADOR. No aplicar sin orden literal del CLO. Idempotente y tolerante a que alguna
-- función no exista (staging). Rollback en docs/security/2026-12-11-paso2b-ensayo-desechable/.
-- ═══════════════════════════════════════════════════════════════════════════

DO $paso4a$
DECLARE
  sigs text[] := ARRAY[
    'public.buscar_biblioteca_v2(public.vector, text, text, integer, boolean)',
    'public.buscar_biblioteca(public.vector, text, text, integer)',
    'public.buscar_conocimiento_comunidad(public.vector, text, text, integer)',
    'public.buscar_plantilla(public.vector, text, integer)'
  ];
  s text;
BEGIN
  -- 1) GRANT primero
  FOREACH s IN ARRAY sigs LOOP
    IF to_regprocedure(s) IS NOT NULL THEN
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', s);
    END IF;
  END LOOP;
  -- 2) REVOKE después
  FOREACH s IN ARRAY sigs LOOP
    IF to_regprocedure(s) IS NOT NULL THEN
      EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', s);
    END IF;
  END LOOP;
END
$paso4a$;

-- ═══════════════════════════════════════════════════════════════════════════
-- 20261211120200_paso4b_harden_tables_view_defaults.sql  (Paso 4b · BORRADOR, NO APLICADO)
--
-- Misma corrección que PR #203 (biblioteca_vectores), ahora en las demás tablas: RLS no protege
-- TRUNCATE, y anon/authenticated tienen TRUNCATE, TRIGGER, REFERENCES y MAINTAIN sin necesitarlos.
--   1. Revoca esos 4 privilegios a anon y authenticated en las 10 tablas del PR #204.
--   2. Vista v_biblio_posible_anon_erronea: mismo REVOKE + security_invoker = true.
--   3. luna_costos_diarios: quita TRUNCATE, TRIGGER, REFERENCES a service_role (las funciones luna_*
--      son SECURITY DEFINER del dueño y no dependen de ellos).
--   4. Permisos por defecto de postgres en public: las tablas nuevas ya no los otorgan a anon/authenticated.
-- NO toca SELECT/INSERT/UPDATE/DELETE de ningún rol, ni políticas, ni filas, ni biblioteca_vectores.
--
-- LÍMITE (residuo 1, fuera de esta migración): los permisos por defecto de tablas creadas por
-- supabase_admin no pueden alterarse desde postgres (no es superusuario).
--
-- Gobernanza: BORRADOR. No aplicar sin orden literal del CLO. Idempotente y tolerante a objetos
-- ausentes (staging). Rollback en docs/security/2026-12-11-paso2b-ensayo-desechable/.
-- ═══════════════════════════════════════════════════════════════════════════

DO $paso4b$
DECLARE
  t text;
  tablas text[] := ARRAY[
    'billing_duplicate_attempts', 'billing_state_transitions', 'billing_verification_attempts',
    'consultas', 'feature_flags', 'paypal_events', 'plantillas_juridicas',
    'queries_log', 'subscriptions', 'vectores_conocimiento'
  ];
BEGIN
  FOREACH t IN ARRAY tablas LOOP
    IF to_regclass(format('public.%I', t)) IS NOT NULL THEN
      EXECUTE format('REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.%I FROM anon, authenticated', t);
    END IF;
  END LOOP;

  IF to_regclass('public.v_biblio_posible_anon_erronea') IS NOT NULL THEN
    REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.v_biblio_posible_anon_erronea FROM anon, authenticated;
    ALTER VIEW public.v_biblio_posible_anon_erronea SET (security_invoker = true);
  END IF;

  IF to_regclass('public.luna_costos_diarios') IS NOT NULL THEN
    REVOKE TRUNCATE, TRIGGER, REFERENCES ON TABLE public.luna_costos_diarios FROM service_role;
  END IF;
END
$paso4b$;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLES FROM anon, authenticated;

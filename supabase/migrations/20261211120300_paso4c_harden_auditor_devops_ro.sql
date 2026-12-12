-- ═══════════════════════════════════════════════════════════════════════════
-- 20261211120300_paso4c_harden_auditor_devops_ro.sql  (Paso 4c · BORRADOR, NO APLICADO)
--
-- El Auditor DevOps no se conecta a la base (NOTA_ACLARATORIA_PRECARGA_OLA18.md §6); su rol
-- auditor_devops_ro tiene rolcanlogin = true y permisos remanentes. Esta migración:
--   1. ALTER ROLE auditor_devops_ro NOLOGIN.
--   2. REVOKE SELECT ON public.feature_flags (si la tabla existe).
--   3. REVOKE USAGE ON SCHEMA public.
-- Todo bajo guarda: si el rol no existe (p. ej. staging), no hace nada.
--
-- Gobernanza: BORRADOR. No aplicar sin orden literal del CLO. Idempotente.
-- Rollback en docs/security/2026-12-11-paso2b-ensayo-desechable/.
-- ═══════════════════════════════════════════════════════════════════════════

DO $paso4c$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'auditor_devops_ro') THEN
    ALTER ROLE auditor_devops_ro NOLOGIN;
    IF to_regclass('public.feature_flags') IS NOT NULL THEN
      REVOKE SELECT ON TABLE public.feature_flags FROM auditor_devops_ro;
    END IF;
    REVOKE USAGE ON SCHEMA public FROM auditor_devops_ro;
  END IF;
END
$paso4c$;

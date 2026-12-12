-- ═══════════════════════════════════════════════════════════════════════════
-- 20261211120300_paso4c_harden_auditor_devops_ro.sql  (Paso 4c · NO APLICADO; requiere orden literal del CLO)
--
-- El Auditor DevOps no se conecta a la base (NOTA_ACLARATORIA_PRECARGA_OLA18.md §6); su rol auditor_devops_ro tiene
-- rolcanlogin = true y permisos remanentes. Esta migración:
--   1. ALTER ROLE auditor_devops_ro NOLOGIN.
--   2. REVOKE SELECT ON public.feature_flags.
--   3. REVOKE USAGE ON SCHEMA public (solo retira la entrada EXPLÍCITA del rol).
--
-- NOTA: el esquema public conserva «=U/pg_database_owner» (USAGE para PUBLIC), así que has_schema_privilege(auditor, public, USAGE)
-- seguirá siendo true por herencia de PUBLIC aunque no quede entrada explícita. El control efectivo es NOLOGIN. Revocar USAGE a
-- PUBLIC en public rompería a todos los roles y queda fuera de alcance.
--
-- Permisos verificados en producción (consulta de solo lectura, Paso 2C): postgres tiene ADMIN OPTION sobre auditor_devops_ro
-- (concedida por supabase_admin) y CREATEROLE, lo que basta para ALTER ROLE … NOLOGIN y para revertirlo con LOGIN.
-- FAIL-CLOSED: sin guardas de omisión; si el rol o la tabla no existen la sentencia falla y se revierte todo.
-- Rollback: supabase/rollbacks/20261211120300_paso4c_harden_auditor_devops_ro_rollback.sql
-- ═══════════════════════════════════════════════════════════════════════════

BEGIN;

ALTER ROLE auditor_devops_ro NOLOGIN;
REVOKE SELECT ON TABLE public.feature_flags FROM auditor_devops_ro;
REVOKE USAGE ON SCHEMA public FROM auditor_devops_ro;

DO $paso4c_aserciones$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'auditor_devops_ro') THEN
    RAISE EXCEPTION 'paso4c: no existe el rol auditor_devops_ro';
  END IF;
  IF (SELECT rolcanlogin FROM pg_roles WHERE rolname = 'auditor_devops_ro') THEN
    RAISE EXCEPTION 'paso4c: auditor_devops_ro conserva LOGIN';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_class c, aclexplode(c.relacl) a
             WHERE c.oid = 'public.feature_flags'::regclass AND a.grantee = 'auditor_devops_ro'::regrole) THEN
    RAISE EXCEPTION 'paso4c: auditor_devops_ro sigue apareciendo en el ACL de public.feature_flags';
  END IF;
  IF has_table_privilege('auditor_devops_ro', 'public.feature_flags', 'SELECT') THEN
    RAISE EXCEPTION 'paso4c: auditor_devops_ro conserva SELECT sobre public.feature_flags';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_namespace n, aclexplode(n.nspacl) a
             WHERE n.nspname = 'public' AND a.grantee = 'auditor_devops_ro'::regrole) THEN
    RAISE EXCEPTION 'paso4c: queda una entrada explícita de auditor_devops_ro en el ACL del esquema public';
  END IF;
END
$paso4c_aserciones$;

COMMIT;

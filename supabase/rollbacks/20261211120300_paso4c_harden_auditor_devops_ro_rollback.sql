-- ROLLBACK del Paso 4c (20261211120300_paso4c_harden_auditor_devops_ro.sql). Exige orden literal separada del CLO.
-- Restaura LOGIN, SELECT sobre public.feature_flags y USAGE sobre el esquema public para auditor_devops_ro.
-- Permisos verificados en producción (solo lectura): postgres tiene ADMIN OPTION sobre el rol (consulta de solo lectura del Paso 2C), lo que permite revertir NOLOGIN.
-- Fail-closed: verifica rolcanlogin y los ACL; si algo no coincide, RAISE EXCEPTION y se revierte todo.

BEGIN;

ALTER ROLE auditor_devops_ro LOGIN;
GRANT SELECT ON TABLE public.feature_flags TO auditor_devops_ro;
GRANT USAGE ON SCHEMA public TO auditor_devops_ro;

DO $rb4c_aserciones$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'auditor_devops_ro') THEN
    RAISE EXCEPTION 'rollback4c: no existe el rol auditor_devops_ro';
  END IF;
  IF NOT (SELECT rolcanlogin FROM pg_roles WHERE rolname = 'auditor_devops_ro') THEN
    RAISE EXCEPTION 'rollback4c: auditor_devops_ro no recuperó LOGIN';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_class c WHERE c.oid = 'public.feature_flags'::regclass AND c.relacl::text[] @> ARRAY['auditor_devops_ro=r/postgres']) THEN
    RAISE EXCEPTION 'rollback4c: public.feature_flags no tiene auditor_devops_ro=r/postgres';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_namespace n WHERE n.nspname = 'public' AND n.nspacl::text[] @> ARRAY['auditor_devops_ro=U/pg_database_owner']) THEN
    RAISE EXCEPTION 'rollback4c: el esquema public no tiene auditor_devops_ro=U/pg_database_owner';
  END IF;
END
$rb4c_aserciones$;

COMMIT;

-- Rollback de 20261211041600_revoke_biblioteca_vectores_privileges.sql.
-- SOLO por orden literal del CLO. Restablece privilegios que permitían a anon y authenticated
-- ejecutar TRUNCATE sobre public.biblioteca_vectores; no se recomienda.
GRANT SELECT ON TABLE public.biblioteca_vectores TO auditor_devops_ro;
GRANT TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.biblioteca_vectores TO anon, authenticated;

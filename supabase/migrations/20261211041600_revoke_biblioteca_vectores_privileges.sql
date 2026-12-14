-- ═══════════════════════════════════════════════════════════════════════════
-- 20261211041600_revoke_biblioteca_vectores_privileges.sql  (remediación de privilegios)
--
-- Retira privilegios sobre public.biblioteca_vectores que no necesita ningún rol de aplicación
-- y que el hallazgo informativo de OLA 18 dejó agendado (NOTA_ACLARATORIA_PRECARGA_OLA18.md §5):
--   1. SELECT a auditor_devops_ro (el Auditor DevOps no se conecta a la base; solo audita).
--   2. TRUNCATE, TRIGGER, REFERENCES, MAINTAIN a anon y authenticated. RLS no protege TRUNCATE:
--      con ese privilegio, un cliente anónimo o autenticado podía vaciar la tabla.
--
-- NO se revoca SELECT a anon ni a authenticated (no lo tienen; el acceso lo rige RLS), NO se
-- alteran las políticas RLS y NO se toca ninguna fila. service_role y postgres no cambian.
--
-- Gobernanza: autorizado por el CLO (orden literal del 11-dic-2026). Los REVOKE ya se ejecutaron
-- a mano en producción (thgrhueckkjdutjvcufp) con evidencia en
-- docs/security/2026-12-11-revoke-biblioteca-vectores/. Esta migración deja el cambio versionado
-- y es IDEMPOTENTE: repetirla no produce error ni cambios. No aplicar en staging
-- (aicakncgtuiiuomflkqj) sin autorización del CLO.
-- Sin rollback versionado a propósito: re-otorgar TRUNCATE/TRIGGER/REFERENCES/MAINTAIN a anon/authenticated
-- exige orden literal del CLO.
-- ═══════════════════════════════════════════════════════════════════════════

REVOKE SELECT ON TABLE public.biblioteca_vectores FROM auditor_devops_ro;
REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.biblioteca_vectores FROM anon, authenticated;

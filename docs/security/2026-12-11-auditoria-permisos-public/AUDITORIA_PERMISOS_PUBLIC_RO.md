# AUDITORÍA DIAGNÓSTICA DE PERMISOS — esquema `public` y rol `auditor_devops_ro`

Solo lectura (`BEGIN READ ONLY`, `transaction_read_only` = `on` en todas las llamadas), autorizada por el CLO el 11-dic-2026, tras la fusión del PR #203 (`main` = `76dc3a2f3dc4b5b14abb87f60e52808cc70ae7e7`). Informativa: **no se ejecutó ninguna escritura, `REVOKE`, `GRANT` ni `ALTER ROLE`**. SQL ejecutado: `AUDITORIA_PERMISOS_PUBLIC_RO.sql`; salidas crudas sin editar: `AUDITORIA_PERMISOS_PUBLIC_RO_CRUDA.txt`.

**Alcance.** El conector accede a **producción** (`thgrhueckkjdutjvcufp`, auditoría completa de los 4 puntos, `now()` 2026-12-11T04:29Z–04:30Z) y también a **staging** (`aicakncgtuiiuomflkqj`); en staging se hizo una versión resumida (tablas y puntos 2–4 en una llamada). El conector no está configurado como solo lectura a nivel de credenciales: la garantía es la transacción `READ ONLY` de cada llamada. Conteos de producción intactos al cierre: `biblioteca_vectores` 92,658; respaldo C9 92,513; tabla del paso 0 0; `feature_flags` 9 filas, huella `d3ac8ca216813840e9ef9ed7f440a806`; `buscar_biblioteca_v2` `ad99a36b…`, `v3` `014170b0…` (staging: 1,449 y 7 filas).

## Hallazgos principales (producción)

1. **Privilegios residuales de `anon` y `authenticated` en 10 tablas y 1 vista.** Tienen `TRUNCATE`, `TRIGGER`, `REFERENCES` y `MAINTAIN` (sin `SELECT`/`INSERT`/`UPDATE`/`DELETE`) sobre: `billing_duplicate_attempts`, `billing_state_transitions`, `billing_verification_attempts`, `consultas`, `feature_flags`, `paypal_events`, `plantillas_juridicas`, `queries_log`, `subscriptions`, `vectores_conocimiento` y la vista `v_biblio_posible_anon_erronea`. Es el mismo defecto que se corrigió en `biblioteca_vectores` (PR #203): RLS no protege `TRUNCATE`.
2. **Los defaults crean el defecto de nuevo.** `pg_default_acl` para el esquema `public`: las tablas que cree `postgres` nacen con `anon`/`authenticated`/`service_role` = `Dxtm/postgres` (`TRUNCATE`, `TRIGGER`, `REFERENCES`, `MAINTAIN`); las que cree `supabase_admin` nacen con `arwdDxtm` para `anon` y `authenticated` (plantilla estándar de Supabase; solo RLS protege). Las secuencias nuevas de `supabase_admin` nacen con `rwU` para `anon`/`authenticated`. Por eso las tablas de respaldo recientes (creadas con `CREATE TABLE … AS` más `REVOKE`) sí están limpias, pero cualquier tabla nueva sin `REVOKE` explícito hereda el riesgo.
3. **RLS:** las 41 tablas de `public` tienen RLS activado (ninguna sin RLS); `FORCE RLS` solo en `feature_flags`. Hay 15 políticas; ninguna otorga a `anon`. Las tablas operativas usan `service_only_*` (`auth.role() = 'service_role'`); `legal_feedback_telemetry` tiene una política de `INSERT` para `authenticated` (`user_id = auth.uid()` o nulo), pero `authenticated` no tiene privilegio `INSERT` sobre esa tabla (su `relacl` solo da privilegios a `postgres` y `service_role`), así que la política no tiene efecto práctico hoy. Las 26 tablas de respaldo (`*_backup`) tienen RLS sin políticas y solo `service_role` con `Dxtm`.
4. **Ningún privilegio de lectura/escritura de datos para `anon`** en ninguna tabla de `public`; `authenticated` tampoco tiene `SELECT`/DML en producción (todas las tablas son de acceso por `service_role`).
5. **Privilegios por columna:** 180 filas en `information_schema.column_privileges` para `anon`/`authenticated`/`PUBLIC`/`auditor_devops_ro`; todas son `REFERENCES` (derivadas del privilegio de tabla) salvo `SELECT` de `auditor_devops_ro` sobre las 6 columnas de `feature_flags`. **No hay ACL a nivel de columna** (`attacl` nulo en todo `public`) ni concesiones a `PUBLIC`.
6. **Funciones:** 124 en `public`, 118 ejecutables por `anon` y `authenticated` (funciones de extensiones creadas por `supabase_admin`, p. ej. pgvector); 2 son `SECURITY DEFINER` y ninguna es ejecutable por `anon`/`authenticated`.

## Estado de `auditor_devops_ro` (producción)

- **Atributos:** no superusuario; `rolinherit` sí; **`rolcanlogin` sí**; sin `bypassrls`, `createrole`, `createdb`, `replication`; `rolconnlimit` −1.
- **`rolvaliduntil` = 2026-10-02T05:59:59Z → ya venció** (hace más de dos meses): con autenticación por contraseña el rol no puede iniciar sesión hoy. No impide otros métodos de autenticación que no usen contraseña; confirmar con la configuración de acceso.
- **`rolconfig` = `default_transaction_read_only=on`** (también en `pg_db_role_setting`): es un valor por defecto, **no una garantía** (el rol puede anularlo con `SET`).
- **Membresías:** no es miembro de ningún rol; el único miembro del rol es `postgres` (membresía de creación). Sin objetos propios (0 relaciones, 0 funciones, 0 esquemas); sin entradas en `pg_default_acl`.
- **Permisos remanentes:** `SELECT` sobre `public.feature_flags` (ACL explícita; con `FORCE RLS` y política de solo `service_role`, un login directo vería 0 filas, pero el privilegio existe); `USAGE` sobre el esquema `public` (ACL explícita); `SELECT` sobre las vistas `extensions.pg_stat_statements` y `extensions.pg_stat_statements_info` (privilegio efectivo sin ACL explícita a su nombre; origen probable `PUBLIC` o la configuración estándar de Supabase, no verificado; esas vistas pueden exponer texto de consultas a quien se conecte); `CONNECT` y `TEMP` a la base (vía `PUBLIC`); `USAGE` de `information_schema` (estándar). Sin `CREATE` en ninguna parte. Sin privilegios en funciones ni secuencias.
- **Recomendación técnica sobre `rolcanlogin`** (no ejecutada): el Auditor confirmó por escrito que no se conecta a la base y la clave ya venció. Lo más seguro es **retirar la capacidad de login**: `ALTER ROLE auditor_devops_ro NOLOGIN;` (reversible). Después, `REVOKE SELECT ON TABLE public.feature_flags FROM auditor_devops_ro; REVOKE USAGE ON SCHEMA public FROM auditor_devops_ro;`. Si el rol ya no se necesita, `DROP OWNED BY auditor_devops_ro; DROP ROLE auditor_devops_ro;` (el rol no posee objetos). Cada una exige orden literal del CLO.

## Recomendaciones sobre privilegios (no ejecutadas; requieren orden literal del CLO)

1. Replicar el PR #203 en las 10 tablas y la vista del hallazgo 1: `REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE … FROM anon, authenticated;` (migración versionada e idempotente).
2. Endurecer los defaults del rol que controla el proyecto: `ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLES FROM anon, authenticated;`. Los defaults de `supabase_admin` los gestiona la plataforma; tratar toda tabla nueva con `REVOKE` explícito en la migración.
3. Revisar quién necesita `EXECUTE` en las 118 funciones expuestas a `anon`/`authenticated` (la mayoría de extensión).
4. Decidir sobre `pg_stat_statements` y `CONNECT`/`TEMP` de `PUBLIC` (estándar de Supabase; revisar exposición por roles con login).

## Staging (`aicakncgtuiiuomflkqj`, resumido)

- 30 relaciones en `public`, todas con RLS (6 con `FORCE`). **`biblioteca_vectores` de staging conserva `TRUNCATE`/`TRIGGER`/`REFERENCES`/`MAINTAIN` para `anon` y `authenticated`** (el PR #203 se aplicó solo en producción); lo mismo en 25 tablas más. `authenticated` tiene DML completo en 6 tablas de usuario protegidas por RLS (`conversation_messages`, `conversation_sessions`, `expediente_embeddings`, `expedientes`, `study_artifacts`, `user_preferences`), esperable por diseño.
- Mismos defaults en `pg_default_acl` de `public`. 121 funciones (116 ejecutables por `anon`, 0 `SECURITY DEFINER`). 16 políticas. Sin ACL de columna. **El rol `auditor_devops_ro` no existe en staging.**

## Huellas SHA-256 (calculadas desde disco)

Se informan en el cuerpo del PR y en el reporte final (un archivo no puede contener su propia huella).

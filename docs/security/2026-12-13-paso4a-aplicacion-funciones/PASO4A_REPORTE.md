# PASO 4a — Aplicación en producción: endurecimiento de EXECUTE en las 4 funciones de búsqueda

**Estado:** PASO 4a APLICADA en producción (`thgrhueckkjdutjvcufp`), EXIT_CODE=0. Este PR solo archiva evidencia; no se fusiona sin orden del CLO.

Base: `origin/main` = `4feeebd4102676964308fc70c981dacefe587f39`. Migración aplicada: orden 2 del manifiesto `MANIFIESTO_PASO2C_SEGURIDAD.json`, `supabase/migrations/20261211120100_paso4a_harden_functions_execute.sql`, SHA-256 `4b34d4cb025e782218c2adab51a87b03fd6a8a5804452278f21c57aa3291bb71` (firma de PASO2C verificada por el ejecutor). Ejecutada por el operador desde un worktree LF; el Auditor y este agente no se conectaron a producción.

## 1. Marcas de la Fase C (aplicación real)

| Marca | Valor |
|---|---|
| `UTC_INICIO` | 2026-12-14 04:57:07.863 UTC |
| `UTC_FIN` | 2026-12-14 04:57:11.075 UTC |
| `EXIT_CODE` | 0 |
| Pasos ejecutados | solo el orden 2 (`--desde 2 --hasta 2`) |

Fase A fresca: `ts_utc` 2026-12-14 04:55:53.741196. Fase D: `ts_utc` 2026-12-14 04:57:12.182935. Los 6 bloques de A y D abrieron con `transaction_read_only = on`.

## 2. Fase A fresca vs. Fase D (comparación programática de la salida cruda)

Bloque A (integridad) y Bloque C (testigos de 4b y 4c): **idénticos** salvo `ts_utc`. Valores: `huella_v5` 360, `bv` 92658, `backup_ola18` 92513, `backup_jca` 0, `ff` 9, `ff_huella` `d3ac8ca216813840e9ef9ed7f440a806`, `n_buscar` 5, `n_luna` 2; vista con `reloptions` NULL; `auditor_devops_ro` con `rolcanlogin` true y SELECT sobre `feature_flags` (4b y 4c no aplicados).

Bloque B, únicas diferencias (16 campos, todos permitidos por el criterio de aceptación):

| Función | `proacl_ordenado` A → D | `public_exec` | `anon_exec` | `authenticated_exec` | `service_role_exec` |
|---|---|---|---|---|---|
| `buscar_biblioteca(vector,text,text,integer)` | `=X/postgres,postgres=X/postgres,service_role=X/postgres` → `postgres=X/postgres,service_role=X/postgres` | true → false | true → false | true → false | true (sin cambio) |
| `buscar_biblioteca_v2(vector,text,text,integer,boolean)` | `NULL` → `postgres=X/postgres,service_role=X/postgres` | true → false | true → false | true → false | true (sin cambio) |
| `buscar_conocimiento_comunidad(vector,text,text,integer)` | `=X/postgres,postgres=X/postgres,service_role=X/postgres` → `postgres=X/postgres,service_role=X/postgres` | true → false | true → false | true → false | true (sin cambio) |
| `buscar_plantilla(vector,text,integer)` | `=X/postgres,postgres=X/postgres,service_role=X/postgres` → `postgres=X/postgres,service_role=X/postgres` | true → false | true → false | true → false | true (sin cambio) |

Sin cambio (A = D): `md5_prosrc`, `secdef`, `proconfig` y `owner` de las 7 funciones; `buscar_biblioteca_v3` (md5 `014170b0…`, proacl `postgres=X/postgres,service_role=X/postgres`, proconfig con `hnsw.*`); `luna_liquidar_costo` y `luna_reservar_costo` (md5 `259ac59b…` y `415f29ee…`, secdef true, `search_path=pg_catalog, pg_temp`, mismo proacl). Los valores PRE de la Fase A coinciden con el criterio del archivo SQL. Cualquier otra diferencia: **0**.

## 3. Constancias

- **Omisiones: 0.** `PASO4A_EJECUCION_CRUDA.txt` contiene las cuatro salidas completas (A, B, C, D) en ese orden, con un encabezado `=====` de este agente por sección.
- Ediciones al archivo crudo: (1) fines de línea CRLF de PowerShell normalizados a LF; (2) la salida de Fase C conserva literalmente su codificación deteriorada de consola (`┬À`, `ÔåÆ` por `·`, `→`); no se corrigió.
- Higiene: 0 credenciales, 0 cadenas de conexión, 0 JWT, 0 datos de `auth.users`, 0 correos, 0 IP, 0 rutas absolutas locales en los 3 archivos.
- `buscar_biblioteca_v3`, 4b, 4c, `hnsw.*` y las tablas no se tocaron. Rollback disponible solo por la ruta auditada, `--rollback`, con orden literal separada del CLO (frase `AUTORIZO ROLLBACK PASO2C 4a`; el rollback 4a deja `buscar_biblioteca_v2` con ACL explícito, no NULL, matiz ya aprobado).

## 4. Huellas SHA-256 (bytes LF)

| Archivo | Bytes | SHA-256 |
|---|---|---|
| `PASO4A_PRE_Y_POST_SOLO_LECTURA.sql` | 8318 | `f47498e673ead367ef9a605cfb1e88cd9efa206a44192e42cd5bab63e32b2931` |
| `PASO4A_EJECUCION_CRUDA.txt` | 9783 | `faaf75358e3c7820eb841056314a9d66e46cbc25779e985242dd616f8c5dca91` |
| `PASO4A_REPORTE.md` | — | en el mensaje del PR (no puede constar en sí mismo) |

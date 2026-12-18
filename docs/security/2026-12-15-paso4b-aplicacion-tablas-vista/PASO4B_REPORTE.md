# PASO 4b — Aplicación en producción: privilegios de tablas, vista `security_invoker` y privilegios por defecto

**Estado:** PASO 4b APLICADA en producción (`thgrhueckkjdutjvcufp`), EXIT_CODE=0. Este PR solo archiva evidencia; no se fusiona sin orden del CLO.

Base: `origin/main` = `e12bfca1eba214b020488f976fa024b6e820943c`. Migración aplicada: orden 3 del manifiesto `MANIFIESTO_PASO2C_SEGURIDAD.json`, `supabase/migrations/20261211120200_paso4b_harden_tables_view_defaults.sql`, SHA-256 `ca8373c77730affc3a197ebe62363456647888cc01ae6b22f2f01945acf7101f` (`[firma CLO verificada]`). Ejecutada por el operador desde un worktree LF; este agente no se conectó a producción.

## 1. Marcas de tiempo y códigos de salida

| Fase | Marca / resultado |
|---|---|
| A fresca (solo lectura) | `ts_utc` 2026-12-16 16:52:29.612829 |
| B (`--simular --desde 3 --hasta 3`, sin conexión) | solo orden 3, `[firma CLO verificada]`, `EXIT_CODE=0` |
| C (aplicación real) `UTC_INICIO` | 2026-12-16 16:55:26.035 UTC |
| C `UTC_FIN` | 2026-12-16 16:55:29.839 UTC |
| C `EXIT_CODE` | 0 (solo orden 3) |
| D (postcheck solo lectura) | `ts_utc` 2026-12-16 16:55:32.437833; `EXIT_CODE_FASE_D=0` |

`transaction_read_only = on` en los 5 bloques (SHOW y SELECT) de la Fase A y de la Fase D.

## 2. Ventana mínima de 24 h tras el Paso 4a

Paso 4a: `UTC_FIN` 2026-12-14 04:57:11.075 UTC (archivado en `e12bfca1`, `PASO4A_EJECUCION_CRUDA.txt`). Paso 4b: `UTC_INICIO` 2026-12-16 16:55:26.035 UTC. Diferencia: 2 d 11 h 58 min 14.960 s = **59 h 58 min 14.960 s**, mayor que las 24 h exigidas (y que el mínimo de 2026-12-15 04:57:12 UTC).

## 3. Fase A fresca vs. Fase D (comparación programática de la salida cruda)

**38 campos modificados** (sin contar `ts_utc`), todos previstos; **0 diferencias inesperadas**.

Bloque C (36 campos: 10 objetos × `relacl_ordenado` + privilegios revocados, más `reloptions` de la vista y `luna_costos_diarios`):

| Objeto | Campos que cambian |
|---|---|
| `billing_duplicate_attempts`, `billing_state_transitions`, `billing_verification_attempts`, `consultas`, `feature_flags`, `paypal_events`, `plantillas_juridicas`, `queries_log`, `subscriptions`, `vectores_conocimiento` (10 tablas × 3) | `relacl_ordenado` pierde las entradas `anon=Dxtm` y `authenticated=Dxtm`; `anon_privs` y `authenticated_privs` pasan de `TRUNCATE,REFERENCES,TRIGGER,MAINTAIN` a vacío (30) |
| `v_biblio_posible_anon_erronea` (vista) | `reloptions` `NULL` → `{security_invoker=true}`; `relacl_ordenado` sin `anon` ni `authenticated`; `anon_privs` y `authenticated_privs` a vacío (4) |
| `luna_costos_diarios` | `relacl_ordenado` `postgres=arwdDxtm/postgres,service_role=Dxtm/postgres` → `postgres=arwdDxtm/postgres`; `service_role_privs` `TRUNCATE,REFERENCES,TRIGGER,MAINTAIN` → vacío (2) |

Bloque D (2 campos): fila `postgres`, `public`, `r`: `acl_catalogo` `{postgres=arwdDxtm/postgres,anon=Dxtm/postgres,authenticated=Dxtm/postgres,service_role=Dxtm/postgres}` → `{postgres=arwdDxtm/postgres,service_role=Dxtm/postgres}`, y su `acl_ordenado` equivalente. 30 + 4 + 2 = 36 (Bloque C) y 2 (Bloque D); total 38.

**Sin cambio (A = D):** Bloque A (`huella_v5` 360, `bv` 92658, `backup_ola18` 92513, `backup_jca` 0, `ff` 9, `ff_huella` `d3ac8ca2…`, `n_buscar` 5, `n_luna` 2); Bloque B (las 7 funciones, post-4a: `md5_prosrc`, `secdef`, `proconfig`, `proacl_ordenado`, `owner` y permisos efectivos); Bloque E (testigos de 4c: `auditor_devops_ro` con LOGIN, SELECT sobre `feature_flags` y USAGE sobre `public`, sin cambio); y en el Bloque C `n_filas`, `rls`, `force_rls`, `n_politicas`, `owner` y `md5_definicion_vista`.

## 4. Monitoreo §9 post-4a (salidas crudas completas en `PASO4B_EJECUCION_CRUDA.txt`)

- **`pg_stat_statements` por rol** (solo lectura, 2026-12-16 16:52:27 UTC): 80 filas, solo de los roles `postgres` (75) y `service_role` (5). **Ninguna fila de `anon` ni de `authenticated`.** `service_role` registra las llamadas de PostgREST a las funciones de búsqueda (216, 216, 70, 15 y 3). Es una instantánea acumulada, no una ventana posterior a 4a: sustenta la ausencia de `anon` y `authenticated`, pero no por sí sola un recuento de cero llamadas después de 4a.
- **`postgres_logs`** (últimos 7 días; capturado 2026-12-18 12:45 UTC): una sola coincidencia, la propia sentencia de aplicación del Paso 4a (2026-12-14T04:57:11.119). 0 errores 42501 y 0 mensajes `permission denied` posteriores, según la observación del operador.
- **`edge_logs`** (consulta `%/rest/v1/rpc/buscar_%`; capturado 2026-12-18 13:38 UTC): 0 filas. Cautela: la consulta filtra por texto de `event_message`; que no devuelva filas no demuestra por sí solo ausencia de tráfico RPC (el tráfico de `service_role` consta en `pg_stat_statements`), y la ruta puede no estar en ese campo.
- **Salud operativa `/api/chat`:** sin incidentes tras 4a, según el CLO (declaración, no medida por este agente).

## 5. Constancias

- **Omisiones: 0.** `PASO4B_EJECUCION_CRUDA.txt` contiene en este orden las salidas completas de A, B, C, D, `pg_stat_statements` §9 y logs §9, con un encabezado `=====` de este agente por sección.
- Ediciones al crudo: fines de línea CRLF normalizados a LF. La salida de Fase C conserva literalmente la codificación deteriorada de la consola (`┬À`, `ÔåÆ`); `paso4a_pg_stat_s9` conserva la misma en textos de consultas. No se corrigió.
- Higiene: 0 credenciales, 0 cadenas de conexión, 0 JWT, 0 cookies o claves de API, 0 datos de usuarios de autenticación, 0 correos, 0 IP, 0 rutas absolutas locales en los 3 archivos.
- No se tocaron 4c, `buscar_biblioteca_v3` ni `hnsw.*`. Rollback solo por la ruta auditada `--rollback`, con orden literal separada del CLO (`AUTORIZO ROLLBACK PASO2C 4b`), siempre después de revertir 4c si estuviera aplicado.

## 6. Huellas SHA-256 (bytes LF)

| Archivo | Bytes | SHA-256 |
|---|---|---|
| `PASO4B_PRE_Y_POST_SOLO_LECTURA.sql` | 19467 | `0d743e8cf5185aecb87bfaa0197e5aa94ac6b1c5bd568e256ed6fd1fc240bc5a` |
| `PASO4B_EJECUCION_CRUDA.txt` | 52303 | `4e92e63cc0d6c187b9dc1456f19ce63dffb414333bde7f22cec59c3265cb2df1` |
| `PASO4B_REPORTE.md` | — | en el mensaje del PR (no puede constar en sí mismo) |

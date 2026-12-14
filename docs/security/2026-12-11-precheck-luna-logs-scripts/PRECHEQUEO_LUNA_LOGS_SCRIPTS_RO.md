# PRECHEQUEO DE SOLO LECTURA: `search_path` de `luna_*`, logs de API y roles de conexión de scripts (2026-12-11)

Alcance: **solo evidencia**; cero migraciones, cero cambios de código, cero escrituras en producción (`thgrhueckkjdutjvcufp`) o staging (`aicakncgtuiiuomflkqj`). Toda consulta SQL se ejecutó en `BEGIN READ ONLY;` con `transaction_read_only = on` y `ts_utc` en el `SELECT`. SQL: `PRECHEQUEO_LUNA_LOGS_SCRIPTS_RO.sql`; salida literal: `PRECHEQUEO_LUNA_LOGS_SCRIPTS_RO_CRUDA.txt`. Base: `origin/main` = `ad77798619fb64ad3d31f1a6423cb20ae557a2e6`. Este documento no contiene valores de variables, cadenas de conexión, claves, IP ni correos: solo nombres de variables y `archivo:línea`.

## 1. `luna_*`: lenguaje, `SECURITY DEFINER`, `proconfig` y `search_path`

### 1.1 Producción (`ts_utc` 2026-12-11 16:33:18.673982+00)

| Función | `lanname` | `prosecdef` | Propietario | `proconfig` | `proacl` |
|---|---|---|---|---|---|
| `luna_liquidar_costo(p_dia date, p_plan text, p_delta_micro_usd bigint)` | sql | **true** | postgres | `{search_path=public}` | `{postgres=X/postgres,service_role=X/postgres}` |
| `luna_reservar_costo(p_dia date, p_plan text, p_micro_usd bigint, p_tope_micro_usd bigint)` | plpgsql | **true** | postgres | `{search_path=public}` | `{postgres=X/postgres,service_role=X/postgres}` |

**Evaluación expresa:**

- `proconfig` **sí fija `search_path`** (no es NULL) y `public` aparece **primero y único**.
- **No incluye `pg_temp` de forma explícita.** Según la documentación de PostgreSQL, cuando `pg_temp` no figura en `search_path` se busca **primero** para relaciones y tipos; en una función `SECURITY DEFINER` (propietario `postgres`) eso permite, en teoría, que un rol con permiso de crear objetos temporales «sombree» una tabla o tipo no calificado usado por la función. Mitigante verificado: `EXECUTE` solo para `postgres` y `service_role` (`anon`, `authenticated` y PUBLIC no ejecutan; ver PR #205).
- Las otras funciones de la base con `search_path` fijado usan la convención del proyecto `public, pg_temp` (`buscar_biblioteca_v3`, `paypal_apply_event`, `paypal_apply_downgrade`).
- **Hallazgo técnico para la orden de remediación (a ordenar por el CLO, no ejecutado aquí):** las dos funciones `luna_*` son las **únicas `SECURITY DEFINER`** de las 10 propias de producción y deberían fijar `search_path = public, pg_temp` (o `pg_catalog, public, pg_temp`) y calificar los objetos que usan. Tampoco es necesario un cambio de `proacl`.

### 1.2 Las otras 8 funciones propias en producción (todas `SECURITY INVOKER`, propietario postgres)

| Función | `proconfig` | `proacl` |
|---|---|---|
| `buscar_biblioteca` | **NULL** | `{=X/postgres,postgres=X/postgres,service_role=X/postgres}` |
| `buscar_biblioteca_v2` | **NULL** | NULL (defecto) |
| `buscar_biblioteca_v3` | `search_path=public, pg_temp`; `hnsw.iterative_scan=relaxed_order`; `hnsw.max_scan_tuples=10000` | `{postgres=X/postgres,service_role=X/postgres}` |
| `buscar_conocimiento_comunidad` | **NULL** | `{=X/postgres,postgres=X/postgres,service_role=X/postgres}` |
| `buscar_plantilla` | **NULL** | `{=X/postgres,postgres=X/postgres,service_role=X/postgres}` |
| `paypal_apply_downgrade` | `search_path=public, pg_temp` | `{postgres=X/postgres,service_role=X/postgres}` |
| `paypal_apply_event` | `search_path=public, pg_temp` | `{postgres=X/postgres,service_role=X/postgres}` |
| `resolver_articulo_exacto` | **NULL** | `{postgres=X/postgres,service_role=X/postgres}` |

`proconfig` NULL (5): `buscar_biblioteca`, `buscar_biblioteca_v2`, `buscar_conocimiento_comunidad`, `buscar_plantilla`, `resolver_articulo_exacto`. Ninguna es `SECURITY DEFINER`, por lo que la ausencia de `search_path` fijo no es una escalada de privilegios; es una observación de robustez.

### 1.3 Staging (`ts_utc` 2026-12-11 16:33:19.429587+00)

- **Staging no tiene `luna_liquidar_costo` ni `luna_reservar_costo`** (ni `buscar_biblioteca`, `buscar_conocimiento_comunidad`, `buscar_plantilla`). Sus 7 funciones propias son `buscar_biblioteca_v2`, `buscar_biblioteca_v3`, `paypal_apply_downgrade`, `paypal_apply_event`, `resolver_articulo_exacto`, `stripe_apply_event` y `subscriptions_sync_provider`. El esquema `luna` es una diferencia producción↔staging; el código marca su DDL como «PROPUESTA NO APLICADA» (`lib/luna/cost-counter.ts:10`).
- `buscar_biblioteca_v2` en staging tiene `proconfig = {hnsw.iterative_scan=relaxed_order, hnsw.max_scan_tuples=10000}`; en producción es NULL (deriva producción↔staging, coherente con PR #199 «solo se versiona»).
- En staging, `stripe_apply_event` y `subscriptions_sync_provider` ya fijan `search_path=public, pg_temp`. (`stripe_apply_event` no existe en producción; ver PR #205.)

## 2. Registros de la API: fuente, ventana y cobertura

**Fuente exacta:** logs de la plataforma Supabase consultados con el conector de lectura (`query_logs`, tabla `logs`, `source = 'edge_logs'`; es el log de borde/PostgREST de la API) y, como complemento, `pg_stat_statements` en `BEGIN READ ONLY;`. La herramienta solo admite ventanas de **≤ 24 h**: se consultaron 3 ventanas consecutivas en producción y 2 en staging. Solo se informan agregados (conteo, ruta, rol, timestamp mínimo/máximo); no se extrajo ninguna IP, correo, JWT ni cuerpo de petición.

### 2.1 Cobertura temporal (demostración de que el log no está vacío)

| Proyecto | Ventanas consultadas | `timestamp` mínimo observado | `timestamp` máximo observado | Eventos HTTP totales (`edge_logs`) |
|---|---|---|---|---|
| Producción | 2026-12-08T16:40Z → 2026-12-11T16:40Z (3 × 24 h) | 2026-12-08T17:12:20.973 | 2026-12-11T16:20:20.394 | **2,392** |
| Staging | 2026-12-09T16:40Z → 2026-12-11T16:40Z (2 × 24 h) | 2026-12-09T16:40:13.835 | 2026-12-11T15:44:35.446 | **11,071** |

Desglose por rol del JWT (`request.sb.jwt.authorization.payload.role`, o el rol de la `apikey` si no hay `authorization`):

| Proyecto | `service_role` | `supabase_admin` | `anon` | `authenticated` |
|---|---|---|---|---|
| Producción | 2,387 | 5 | **0** | **0** |
| Staging | 11,070 | 1 | **0** | **0** |

Detalle por ventana (producción): 08→09 dic: 11 eventos (9 + 1 `service_role` y 1 `supabase_admin`); 09→10 dic: 797 (794 `service_role`, 3 `supabase_admin`); 10→11 dic: 1,584 (1,583 `service_role` sobre `/rest/v1/biblioteca_vectores`, 1 `supabase_admin`). Detalle (staging): 09→10 dic: 7,509 (7,508 `service_role`, 1 `supabase_admin`); 10→11 dic: 3,562 (`service_role`, `/rest/v1/biblioteca_vectores`). Otras fuentes presentes en producción en la primera ventana: `postgres_logs` (37), `postgrest_logs` (7), `supavisor_logs` (5).

### 2.2 Invocaciones a las cuatro funciones candidatas

Rutas buscadas en `edge_logs`: `/rest/v1/rpc/buscar_biblioteca`, `/rest/v1/rpc/buscar_biblioteca_v2`, `/rest/v1/rpc/buscar_conocimiento_comunidad`, `/rest/v1/rpc/buscar_plantilla`.

- **Producción:** **0 invocaciones** de las cuatro en las ventanas anteriores. Control positivo de que el log registra RPC: sí capturó **1** invocación `/rest/v1/rpc/paypal_apply_downgrade` con rol `service_role` (2026-12-09T11:13:49.011).
- **Staging:** **0 invocaciones** de cualquier ruta `/rest/v1/rpc/`; además, tres de las cuatro funciones ni siquiera existen allí.
- **Límite honesto:** el volumen de la API es bajo (en producción solo 1 RPC en 3 días) y la cobertura es de 72 h (producción) y 48 h (staging); no se consultaron ventanas anteriores, así que **no se demuestra la ausencia de uso en periodos más largos** con este log.

### 2.3 `pg_stat_statements` (complemento; sin datos personales)

Producción: extensión instalada, 1,888 entradas, `stats_reset` 2026-07-13 19:27:24 (acumulado ~5 meses). Staging: 1,498 entradas, `stats_reset` 2026-07-17 16:55:40. Se agrupó por **rol ejecutor** (`userid`), que sí distingue `anon`, `authenticated`, `service_role` y `postgres`:

| Función (producción) | Rol ejecutor | Llamadas totales | Llamadas excluyendo consultas de metadatos/DDL |
|---|---|---|---|
| `buscar_biblioteca_v2` | postgres | 3,091 | 3,066 |
| `buscar_biblioteca_v2` | service_role | 435 | 0 (consultas de metadatos de PostgREST) |
| `buscar_biblioteca` | service_role | 70 | 0 (metadatos) |
| `buscar_biblioteca` | postgres | 6 | 4 |
| `buscar_conocimiento_comunidad` | postgres | 2 | 0 |
| `buscar_plantilla` | service_role | 15 | 0 (metadatos) |
| `buscar_plantilla` | postgres | 3 | 1 |

**Conclusión:** en producción, desde 2026-07-13, **ningún rol `anon` ni `authenticated` aparece ejecutando las cuatro funciones**; solo `postgres` (consultas directas: baterías de verificación, scripts) y `service_role` (en su mayoría consultas de metadatos de PostgREST). En staging: `buscar_biblioteca_v2` 21 llamadas y `buscar_biblioteca_v3` presentes; ninguna de las otras tres. Entradas del rol `anon` en producción: **1** (un `set_config` de `search_path`, sin relación con las funciones). Límite: `pg_stat_statements` es acumulado, sin marca de tiempo por llamada, y puede reiniciarse.

**Nota sobre el estado de las RPC en el log de producción:** el `service_role` apenas llama a RPC por HTTP en la ventana consultada, pero `pg_stat_statements` muestra el uso histórico. Ambas fuentes coinciden en que **ningún cliente `anon`/`authenticated` usa las cuatro funciones**, lo que respalda —sin probarlo de forma absoluta— que revocar EXECUTE a PUBLIC/anon/authenticated no rompería llamadas legítimas.

## 3. Integridad (producción, ts_utc 2026-12-11 16:35:31.776497+00)

| Objeto | Esperado | Observado |
|---|---|---|
| `public.biblioteca_vectores` | 92,658 | **92,658** |
| `public.biblioteca_vectores_backup_ola18_20261210` | 92,513 | **92,513** |
| `public.biblioteca_vectores_ola18_jca_1987_01_backup` | 0 | **0** |
| `public.feature_flags` | 9 filas | **9** |
| huella `feature_flags` | `d3ac8ca216813840e9ef9ed7f440a806` | **`d3ac8ca216813840e9ef9ed7f440a806`** |

## 4. Auditoría estática del rol de conexión de scripts

Archivos inspeccionados: `scripts/` (todo), `out/` (generado y no versionado: está en `.gitignore`, por lo que sus líneas corresponden a la copia local), los `ejecutar_prod.ps1` versionados bajo `docs/` y `.env.example` (solo nombres de variables; **no se leyó ningún `.env` real**). El script maestro `ejecutar_prod.ps1` no existe en la raíz: lo generan `scripts/olas/paquete-ola.ts` y reside en cada paquete (`out/ola*/…`).

### 4.1 `scripts/`

| `archivo:línea` | Variable | Rol efectivo |
|---|---|---|
| `scripts/audit-paypal-data.ts:51` | `NEXT_PUBLIC_SUPABASE_URL` | — (solo URL; no es credencial) |
| `scripts/audit-paypal-data.ts:51` | `SUPABASE_SERVICE_ROLE_KEY` | service_role |
| `scripts/backup-before-paypal-migration.ts:22` | `DATABASE_URL` | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `scripts/check-analytics.ts:36` | `NEXT_PUBLIC_SUPABASE_URL` | — (solo URL; no es credencial) |
| `scripts/check-analytics.ts:37` | `SUPABASE_SERVICE_ROLE_KEY` | service_role |
| `scripts/check-analytics.ts:38` | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon (ver §4.3) |
| `scripts/gap-analysis-local.py:87` | `NEXT_PUBLIC_SUPABASE_URL` | — (solo URL; no es credencial) |
| `scripts/gap-analysis-local.py:88` | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon (ver §4.3) |
| `scripts/gap-analysis-local.py:89` | `SUPABASE_DB_PASSWORD` | usuario de BD de la conexión directa (no es JWT; ver §4.3) |
| `scripts/migrate-analytics.ts:48` | `DATABASE_URL` | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `scripts/migrate-analytics.ts:49` | `NEXT_PUBLIC_SUPABASE_URL` | — (solo URL; no es credencial) |
| `scripts/migrate-analytics.ts:50` | `SUPABASE_SERVICE_ROLE_KEY` | service_role |
| `scripts/migrate-paypal-state-machine.ts:36` | `DATABASE_URL` | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `scripts/migrate-paypal-state-machine.ts:37` | `NEXT_PUBLIC_SUPABASE_URL` | — (solo URL; no es credencial) |
| `scripts/migrate-paypal-state-machine.ts:38` | `SUPABASE_SERVICE_ROLE_KEY` | service_role |
| `scripts/reconcile-paypal-subscriptions.ts:94` | `NEXT_PUBLIC_SUPABASE_URL` | — (solo URL; no es credencial) |
| `scripts/reconcile-paypal-subscriptions.ts:95` | `SUPABASE_SERVICE_ROLE_KEY` | service_role |
| `scripts/olas/ejecutar-sql.ts:76` | `DATABASE_URL` | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `scripts/olas/paquete-ola.ts:325` | `DATABASE_URL` | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `scripts/olas/paquete-ola.ts:356` | `DATABASE_URL` | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `scripts/retrieval/remedir-m-hnsw.ts:780` | `DATABASE_URL` | postgres (usuario de la cadena de conexión directa; ver §4.2) |

### 4.2 `ejecutar_prod.ps1` versionados bajo `docs/`

| `archivo:línea` | Variable | Rol efectivo |
|---|---|---|
| `docs/corpus/fase2/rpc-sync/ejecutar_prod.ps1:20` | `DATABASE_URL` | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `docs/corpus/fase2/rpc-sync/ejecutar_staging.ps1:20` | `DATABASE_URL` | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `docs/corpus/fase2/2026-11-27-correccion-c2-lp-art28/ejecutar_prod.ps1:20` | `DATABASE_URL` | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `docs/corpus/fase2/2026-11-27-correccion-c2-lp-art28/ejecutar_staging.ps1:20` | `DATABASE_URL` | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `docs/corpus/fase2/2026-11-29-correccion-c3-lgm/ejecutar_prod.ps1:27` | `DATABASE_URL` | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `docs/corpus/fase2/2026-11-29-correccion-c3-lgm/ejecutar_staging.ps1:27` | `DATABASE_URL` | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `docs/corpus/staging/2026-11-25-correccion-marca-legacy/ejecutar_prod.ps1:23` | `DATABASE_URL` | postgres (usuario de la cadena de conexión directa; ver §4.2) |

### 4.3 Notas sobre el rol efectivo

1. **`DATABASE_URL` → `postgres`.** El rol lo fija el usuario de la cadena de conexión, cuyo valor no se leyó (por regla). La evidencia indirecta de la base es coherente: en `pg_stat_statements` de producción los `INSERT INTO biblioteca_vectores` los ejecuta **solo el rol `postgres`** (40 entradas; 0 de `service_role`), que es la vía de los paquetes `ejecutar_prod.ps1`/`ejecutar-sql.ts` (`scripts/olas/ejecutar-sql.ts:76`). `scripts/retrieval/remedir-m-hnsw.ts:801` abre la conexión con `default_transaction_read_only=on`.
2. **`SUPABASE_SERVICE_ROLE_KEY` → `service_role`** (`audit-paypal-data.ts:51`, `check-analytics.ts:37`, `migrate-analytics.ts:50`, `migrate-paypal-state-machine.ts:38`, `reconcile-paypal-subscriptions.ts:95`).
3. **Dos referencias a `anon`, ninguna operativa:**
   - `scripts/check-analytics.ts:38` lee `NEXT_PUBLIC_SUPABASE_ANON_KEY` y la usa en `:75` solo para una **prueba negativa de RLS** (espera error de acceso); es un script de verificación, no operativo.
   - `scripts/gap-analysis-local.py:88` declara `NEXT_PUBLIC_SUPABASE_ANON_KEY` pero **no la usa para conectar** (la conexión usa la contraseña de BD de `:89`, con un usuario de conexión directa); es un ejecutor de consultas de solo lectura, no operativo.
4. **No se encontró ningún token `authenticated`** ni ningún script operativo (migraciones, cargas, correcciones, ejecutores de paquetes, reconciliaciones) que use `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Los clientes de navegador del código de la aplicación (`lib/supabase-browser.ts`, `src/lib/supabase/browser.ts`) usan la clave anónima por diseño; no son scripts operativos.
5. `.env.example` declara las variables `NEXT_PUBLIC_SUPABASE_URL` (`:35`), `NEXT_PUBLIC_SUPABASE_ANON_KEY` (`:36`), `SUPABASE_SERVICE_ROLE_KEY` (`:37`) y `DATABASE_URL` (`:42`) (solo nombres).

### 4.4 `out/` (22 paquetes de OLA; copia local no versionada)

| Archivo | Variable | Líneas | Rol efectivo |
|---|---|---|---|
| `out/ola1-cpp/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola1-cpp/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola10-not/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola10-not/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola11-adop/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola11-adop/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola12-la/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola12-la/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola12-ljc/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola12-ljc/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola12-loat/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola12-loat/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola12-lp/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola12-lp/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola13-lmun/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola13-lmun/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola13-lpa/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola13-lpa/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola13-rlmun/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola13-rlmun/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola14-lgap/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola14-lgap/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola15-lgm/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola15-lgm/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola16-rrgm/paquete/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola16-rrgm/paquete/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola17-linq/paquete/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola17-linq/paquete/ejecutar_staging.ps1` | `DATABASE_URL` | :30 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola18-ljca/paquete/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola18-ljca/paquete/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola2-cp/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola2-cp/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola3-con/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola3-con/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola4-cc/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola4-cc/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola5-cf/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola5-cf/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola6-cpc/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola6-cpc/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola7-ct/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola7-ct/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola9-ctrib/ejecutar_prod.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |
| `out/ola9-ctrib/ejecutar_staging.ps1` | `DATABASE_URL` | :29 | postgres (usuario de la cadena de conexión directa; ver §4.2) |

## 5. Límites

- Fotografía a 2026-12-11 ~16:33–16:36 UTC. Los logs cubren 72 h (producción) y 48 h (staging); `pg_stat_statements` es acumulado.
- El rol efectivo de `DATABASE_URL` se infiere (no se leyó el valor); la inferencia se apoya en la evidencia de §4.3.
- El Auditor DevOps no ejecuta SQL de escritura ni fusiona PRs; este PR se abre sin fusionar.

## 6. Huellas SHA-256

| Archivo | SHA-256 |
|---|---|
| `PRECHEQUEO_LUNA_LOGS_SCRIPTS_RO.sql` | 04bda3cd16bb673318eda86d22e28ecdcaafebff766f86e33d423e0c011758e6 |
| `PRECHEQUEO_LUNA_LOGS_SCRIPTS_RO_CRUDA.txt` | a7e5cde8e420e863a0daf2c7d99fe8629d8490bebd0c3ff299b173e460e3b85c |

La huella de este `.md` se informa en el PR y en el reporte (no puede contener la suya).

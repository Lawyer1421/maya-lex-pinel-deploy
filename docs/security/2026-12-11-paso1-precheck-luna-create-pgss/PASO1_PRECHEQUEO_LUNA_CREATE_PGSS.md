# PASO 1 · PRECHEQUEO DE SOLO LECTURA: cuerpo de `luna_*`, privilegio `CREATE` en `public` y `pg_stat_statements` de `service_role` (2026-12-11)

Alcance: **solo evidencia**; cero migraciones, cero cambios de código, cero escrituras. Base: `origin/main` = `2408add4b9043cc66d382b3f353d6c0d9f778456`. Producción: `thgrhueckkjdutjvcufp`. Cada bloque SQL abre con `BEGIN READ ONLY;`, incluye `current_setting('transaction_read_only') AS transaction_read_only` y `now() AS ts_utc` y cierra con `ROLLBACK;`; los 7 bloques archivados devolvieron `transaction_read_only = on`. Archivos hermanos (rutas completas desde la raíz del repositorio; todas las rutas de este documento son relativas a esa raíz):

- `docs/security/2026-12-11-paso1-precheck-luna-create-pgss/PASO1_PRECHEQUEO_LUNA_CREATE_PGSS.sql`
- `docs/security/2026-12-11-paso1-precheck-luna-create-pgss/PASO1_PRECHEQUEO_LUNA_CREATE_PGSS_CRUDA.txt`

## 0. Constancia de salidas omitidas y de higiene (Criterio 6)

- **Salidas omitidas: 1.** La primera ejecución del Bloque 4b (enviada 2026-12-11T17:16:50.585Z) no se archiva porque su SQL contenía, como verificación de higiene, los literales de los patrones prohibidos. Se repitió sin ellos (enviada 17:17:32.690Z; los patrones se construyen con `chr()`/concatenación) con **resultado idéntico** (mismos 5 queryid, mismas `calls`/`rows`, `contiene_patron_sensible = false` en las 5 filas). Salvo esa, **0 omisiones**: el `.txt` es la salida literal sin truncar ni editar.
- Escaneo previo al commit sobre los 3 archivos: 0 coincidencias de cadenas de conexión, JWT, claves, variables de conexión, correos, direcciones IPv4 e IPv6. Única observación del patrón heurístico de IPv6 (hex más `::` más hex): un cast de PostgREST (a bigint, parámetro 5) dentro de las consultas normalizadas (no es una dirección); se conserva sin editar.
- Los textos `CREATE`/`TEMPORARY` del `.sql` son nombres de privilegio (argumento de `has_schema_privilege`/`has_database_privilege`) y columnas `puede_create`; **no hay ninguna sentencia de escritura, `GRANT`/`REVOKE`, `ALTER` ni `CREATE`** en el `.sql`.

## 1. Integridad «ANTES» y «DESPUÉS» (producción)

| Medida | Esperado | ANTES (ts_utc 2026-12-11 17:16:39.071438+00) | DESPUÉS (ts_utc 2026-12-11 17:17:23.441088+00) |
|---|---|---|---|
| `public.biblioteca_vectores` | 92,658 | 92,658 | 92,658 |
| `public.biblioteca_vectores_backup_ola18_20261210` | 92,513 | 92,513 | 92,513 |
| `public.biblioteca_vectores_ola18_jca_1987_01_backup` | 0 | 0 | 0 |
| `public.feature_flags` | 9 | 9 | 9 |
| huella md5 `feature_flags` | `d3ac8ca216813840e9ef9ed7f440a806` | `d3ac8ca216813840e9ef9ed7f440a806` | `d3ac8ca216813840e9ef9ed7f440a806` |
| md5(`prosrc`) `buscar_biblioteca_v2` | `ad99a36b16681b09dc5a4a9f054422d6` | `ad99a36b16681b09dc5a4a9f054422d6` | `ad99a36b16681b09dc5a4a9f054422d6` |
| md5(`prosrc`) `buscar_biblioteca_v3` | `014170b079719e734134dee986f7b28b` | `014170b079719e734134dee986f7b28b` | `014170b079719e734134dee986f7b28b` |
| md5(`pg_get_functiondef`) v2 | (no informado) | `70d325453f2c9b06dd5a7984d0a0ae0b` | `70d325453f2c9b06dd5a7984d0a0ae0b` |
| md5(`pg_get_functiondef`) v3 | (no informado) | `76777af9228db7d8b572c2f453aacee3` | `76777af9228db7d8b572c2f453aacee3` |

**Aclaración de huella:** las huellas esperadas `ad99a36b…` y `014170b0…` corresponden a **`md5(prosrc)`** (el cuerpo), no a `md5(pg_get_functiondef)` (cuerpo más cabecera); la orden pedía `pg_get_functiondef`, por lo que se calcularon y se informan **ambas**. Con `md5(prosrc)` coinciden exactamente con lo esperado; las de `pg_get_functiondef` son nuevas, quedan como referencia, y son idénticas en ANTES y DESPUÉS. Resultado: **ANTES = DESPUÉS en los 9 valores; cero cambios.**

## 2. Cuerpo completo de `luna_liquidar_costo` y `luna_reservar_costo` (ts_utc 2026-12-11 17:16:41.337915+00)

| Función | Lenguaje | `prosecdef` | `proconfig` | `proacl` | Propietario | md5(`prosrc`) |
|---|---|---|---|---|---|---|
| `luna_liquidar_costo(p_dia date, p_plan text, p_delta_micro_usd bigint)` → void | sql | true | `{search_path=public}` | `{postgres=X/postgres,service_role=X/postgres}` | postgres | `259ac59b9598c2ba2fd1d4aa36064288` |
| `luna_reservar_costo(p_dia date, p_plan text, p_micro_usd bigint, p_tope_micro_usd bigint)` → boolean | plpgsql | true | `{search_path=public}` | `{postgres=X/postgres,service_role=X/postgres}` | postgres | `415f29ee765333cef7ae16cd7bbc4399` |

Definición desplegada de `luna_liquidar_costo` (cuerpo):

```sql
  update public.luna_costos_diarios
     set gastado_micro = greatest(0, gastado_micro + p_delta_micro_usd), actualizado_en = now()
   where dia = p_dia and plan = p_plan;
```

Definición desplegada de `luna_reservar_costo` (cuerpo):

```sql
declare filas int;
begin
  if p_micro_usd < 0 or p_tope_micro_usd <= 0 or p_plan not in ('free','academico','premium') then return false; end if;
  insert into public.luna_costos_diarios (dia, plan) values (p_dia, p_plan) on conflict do nothing;
  update public.luna_costos_diarios
     set gastado_micro = gastado_micro + p_micro_usd, consultas = consultas + 1, actualizado_en = now()
   where dia = p_dia and plan = p_plan and gastado_micro + p_micro_usd <= p_tope_micro_usd;
  get diagnostics filas = row_count;
  return filas = 1;
end
```

### 2.1 Comparación contra el repositorio

- **No existe en `supabase/migrations/`** (búsqueda de `luna_reservar_costo`, `luna_liquidar_costo` y `luna_costos_diarios` en `supabase/`: 0 resultados). Constancia expresa: **las funciones desplegadas no tienen migración versionada.**
- La única fuente en el repositorio es la propuesta no aplicada `docs/luna/PROPUESTA_NO_APLICADA_luna_costos.sql` (commit `4edc3f7`; su cabecera dice «NO es una migración… no se ejecuta»). Comparación línea por línea:

| Función | Líneas en la propuesta | Resultado |
|---|---|---|
| `luna_reservar_costo` | `docs/luna/PROPUESTA_NO_APLICADA_luna_costos.sql:19-27` (cuerpo; cabecera `:17-18`; cierre `:28`) | **Idéntico** al cuerpo desplegado (`declare filas int;` … `return filas = 1;`), línea por línea; lo único distinto es el formato de la cabecera (`set search_path = public` en el archivo; `SET search_path TO 'public'` en `pg_get_functiondef`) y el `end $$` frente a `end` |
| `luna_liquidar_costo` | `docs/luna/PROPUESTA_NO_APLICADA_luna_costos.sql:33-35` (cabecera `:31-32`; cierre `:36`) | **Idéntico**, línea por línea |

- Permisos: la propuesta (`:43-47`) revoca a `public, anon, authenticated` y concede a `service_role`; el `proacl` desplegado (`{postgres=X/postgres,service_role=X/postgres}`) coincide. La propuesta fija `search_path = public` (`:18`, `:32`), igual que el despliegue.
- **Hallazgo documental:** la propuesta se titula «NO_APLICADA» pero **está aplicada en producción**; el repositorio y la base están desalineados en este punto (y staging no tiene estas funciones).

### 2.2 Referencias **no calificadas con esquema** (lista exhaustiva)

Ninguna de las dos funciones usa casts explícitos (`::tipo` o `CAST(...)`): **0 casts explícitos.** Todas las tablas ya van calificadas con `public.`.

**`luna_liquidar_costo`** (sql, `docs/luna/PROPUESTA_NO_APLICADA_luna_costos.sql:33-35`):

| # | Referencia no calificada | Clase | Resolución |
|---|---|---|---|
| 1 | `now()` (`:34`) | función | `pg_catalog.now()` |
| 2 | `+` en `gastado_micro + p_delta_micro_usd` (`:34`) | operador (bigint + bigint) | `pg_catalog` |
| 3 | `=` en `dia = p_dia` (`:35`) | operador (date = date) | `pg_catalog` |
| 4 | `=` en `plan = p_plan` (`:35`) | operador (text = text) | `pg_catalog` |
| 5 | `0` literal en `greatest(0, …)` (`:34`) | cast implícito int → bigint | `pg_catalog` |
| — | `greatest(...)` | expresión condicional de SQL (no se resuelve por `search_path`) | n/a |
| — | `set x = …` | asignación de SQL (no es operador) | n/a |

Tablas: `public.luna_costos_diarios` (`:33`, calificada). Tipos en la firma: `date`, `text`, `bigint`, `void` (`pg_catalog`, resueltos al crear la función).

**`luna_reservar_costo`** (plpgsql, `:19-27`):

| # | Referencia no calificada | Clase | Resolución |
|---|---|---|---|
| 1 | `int` en `declare filas int` (`:19`) | tipo (palabra clave SQL) | `pg_catalog.int4` |
| 2 | `<` en `p_micro_usd < 0` (`:21`) | operador (bigint < int, cast implícito) | `pg_catalog` |
| 3 | `<=` en `p_tope_micro_usd <= 0` (`:21`) | operador | `pg_catalog` |
| 4 | `not in ('free','academico','premium')` (`:21`) | operador (`<>`/`=` sobre text; literales unknown → text) | `pg_catalog` |
| 5 | `+` en `gastado_micro + p_micro_usd` (`:24`) | operador (bigint + bigint) | `pg_catalog` |
| 6 | `+` en `consultas + 1` (`:24`) | operador (bigint + int) | `pg_catalog` |
| 7 | `now()` (`:24`) | función | `pg_catalog.now()` |
| 8 | `=` en `dia = p_dia` (`:25`) | operador (date = date) | `pg_catalog` |
| 9 | `=` en `plan = p_plan` (`:25`) | operador (text = text) | `pg_catalog` |
| 10 | `+` en `gastado_micro + p_micro_usd <= …` (`:25`) | operador | `pg_catalog` |
| 11 | `<=` en `… <= p_tope_micro_usd` (`:25`) | operador (bigint <= bigint) | `pg_catalog` |
| 12 | `=` en `filas = 1` (`:27`) | operador (int = int) | `pg_catalog` |
| — | `get diagnostics filas = row_count`, `on conflict do nothing`, `return`, `if … then`, `or`, `and` | sintaxis de plpgsql/SQL | n/a |

Tablas: `public.luna_costos_diarios` calificada en `:22`, `:23`, `:33` (**3 de 3 referencias de tabla ya calificadas**). Cast implícito de literales int → bigint en `:21` y `:24`; literales unknown → text en `:21`.

**Conclusión para el Paso 3:** **no existe ningún objeto del esquema `public` referenciado sin calificar** (el único objeto de `public` que usan es la tabla `luna_costos_diarios`, siempre como `public.luna_costos_diarios`). Todo lo no calificado (`now()` y los operadores `+ < <= = <>`, más los tipos `int`, `date`, `text`, `bigint`) vive en `pg_catalog`. Por tanto procede **`SET search_path = pg_catalog, pg_temp`**, sin necesidad de calificar nada antes (solo `ALTER FUNCTION … SET search_path`, sin reescribir el cuerpo; `md5(prosrc)` no cambiaría: `259ac59b…` y `415f29ee…`). Alternativa válida y más conservadora: `SET search_path = public, pg_temp` (el estándar del proyecto en `buscar_biblioteca_v3` y `paypal_*`). Recomendación técnica: la primera, por reducir al mínimo la superficie; ambas eliminan el `pg_temp` implícito en primer lugar. Se ordenará y verificará por separado.

## 3. Privilegio `CREATE` en el esquema `public` (ts_utc 2026-12-11 17:16:41.891234+00)

`pg_namespace` (`nspname = 'public'`): propietario `pg_database_owner`; `nspacl` = `{pg_database_owner=UC/pg_database_owner,=U/pg_database_owner,postgres=U/pg_database_owner,anon=U/pg_database_owner,authenticated=U/pg_database_owner,service_role=U/pg_database_owner,auditor_devops_ro=U/pg_database_owner}`.

| Rol | `CREATE` en `public` | `USAGE` en `public` | `rolcanlogin` |
|---|---|---|---|
| PUBLIC | **false** | true | n/a |
| anon | **false** | true | false |
| authenticated | **false** | true | false |
| service_role | **false** | true | false |
| authenticator | **false** | true | true |
| supabase_admin | true | true | true |
| postgres | true | true | true |
| auditor_devops_ro | **false** | true | true |
| otros roles con `CREATE = true` | solo `pg_database_owner` (rol interno, sin login) | true | false |

- `postgres` tiene `CREATE` por pertenecer a `pg_database_owner` (`UC`); `supabase_admin` por ser superusuario. **Ningún rol de aplicación ni de API** (`anon`, `authenticated`, `service_role`, `authenticator`, PUBLIC) ni `auditor_devops_ro` puede crear objetos en `public`.
- Consecuencia para las `luna_*`: un `search_path = public` solo es explotable por sombreado en `public` por quien pueda crear allí (`postgres`, `supabase_admin`: ya privilegiados). Queda el sombreado por **objetos temporales** (`pg_temp`): `has_database_privilege(…, 'TEMPORARY')` es **true** para PUBLIC, `anon`, `authenticated`, `service_role`, `authenticator`, `postgres` y `auditor_devops_ro` (ts_utc 2026-12-11 17:16:52.793+00), y `CREATE` en la base solo para `postgres`. Como `luna_*` solo es ejecutable por `service_role`, el riesgo práctico es bajo (un llamador `service_role` que creara una tabla temporal homónima), pero real en teoría; de ahí que el cierre correcto sea fijar `pg_temp` al final.

## 4. `pg_stat_statements` del rol `service_role` (producción)

- **`pg_stat_statements_info` accesible:** `stats_reset` = **2026-07-13 19:27:24.124097+00**; `dealloc` = 0 (no hubo desalojo de entradas). Acumulado de ~151 días.
- Entradas totales de `service_role`: **64**; las que mencionan `buscar_biblioteca_v2`, `buscar_biblioteca` o `buscar_plantilla`: **5**.
- **Sin** el filtro `NOT ILIKE '%pg_catalog%'` (ts_utc 2026-12-11 17:17:33.851708+00):

| queryid | `calls` | `rows` | Función invocada (texto normalizado) | Clasificación |
|---|---|---|---|---|
| `-8108570846275557288` | 216 | 216 | `public.buscar_biblioteca_v2` (4 argumentos) | **RPC real** (PostgREST) |
| `-4032940668234670494` | 216 | 216 | `public.buscar_biblioteca_v2` (5 argumentos, `solo_norma_vigente`) | **RPC real** |
| `-4640432594149376279` | 3 | 3 | `public.buscar_biblioteca_v2` (4 argumentos) | **RPC real** |
| `5318127005418623299` | 70 | 70 | `public.buscar_biblioteca` (legado, 4 argumentos) | **RPC real** |
| `2947666684321504516` | 15 | 15 | `public.buscar_plantilla` | **RPC real** |

**Conteos exactos:** llamadas RPC reales = 216 + 216 + 3 + 70 + 15 = **520** (de las cuales `buscar_biblioteca_v2` 435, `buscar_biblioteca` 70, `buscar_plantilla` 15); consultas de metadatos/introspección = **0**. Las 5 entradas son el envoltorio de PostgREST (`WITH pgrst_source AS (… json_to_record … LATERAL "public"."<función>"(…))`), que contiene `pg_catalog.count(...)`: **por eso** el filtro `NOT ILIKE '%pg_catalog%'` usado en el PR #206 las descartaba como si fueran metadatos. El texto normalizado no contiene literales (parámetros `$1`…`$13`); `contiene_patron_sensible = false` en las 5. No se enmascaró nada.

### 4.1 Fe de erratas del PR #206

El PR #206 (`PRECHEQUEO_LUNA_LOGS_SCRIPTS_RO.md` §2.3) clasificó como «metadatos de PostgREST» las 435 llamadas de `service_role` a `buscar_biblioteca_v2`, las 70 a `buscar_biblioteca` y las 15 a `buscar_plantilla`. **Era un error de clasificación**: son **llamadas RPC reales**. Correcciones:

- `buscar_biblioteca_v2`: la usa `service_role` por HTTP (coherente con `lib/legal-retrieval/semantic-retriever.ts:205` y `:212`).
- **`buscar_biblioteca` (legado) NO está sin uso:** `service_role` la invocó **70 veces** desde 2026-07-13, aunque el repositorio no tiene ninguna llamada `.rpc('buscar_biblioteca'…)` (solo un comentario en `lib/legal-retrieval/semantic-retriever.ts:159`). Hay un llamador fuera del repositorio actual (despliegue antiguo u otro cliente con `service_role`). Antes de retirar la función hay que identificarlo.
- `buscar_plantilla`: la usa `service_role` (15 llamadas), coherente con `lib/self-learning/buscar-plantilla.ts:31`.
- Se mantiene la conclusión de fondo: ningún rol `anon`/`authenticated` ejecuta estas funciones; revocar a PUBLIC/`anon`/`authenticated` conservando `service_role` no rompe estas llamadas.
- Límite: `pg_stat_statements` es acumulado y no tiene marca de tiempo por llamada; no permite saber si las 70 llamadas de `buscar_biblioteca` son recientes.

## 5. Límites

- Fotografía a 2026-12-11 ~17:16–17:18 UTC.
- El Auditor DevOps no ejecuta SQL de escritura ni fusiona PRs: este PR se abre sin fusionar y espera auditoría y autorización literal del CLO.

## 6. Huellas SHA-256

| Archivo | SHA-256 |
|---|---|
| `PASO1_PRECHEQUEO_LUNA_CREATE_PGSS.sql` | ad9c8d07c303991b9b3b7f6600ed2422df159a725da6e1b4bbe32285555815d9 |
| `PASO1_PRECHEQUEO_LUNA_CREATE_PGSS_CRUDA.txt` | 0d593b45c23e6e956cfd35666d263f57bd18603cacd7f916af04de25b2ea6f7d |

La huella de este `.md` se informa en el PR y en el reporte (no puede contener la suya).

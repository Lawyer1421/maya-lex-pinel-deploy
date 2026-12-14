# Paso 2B · Cierre de 3 pendientes en producción, ensayo en base desechable PostgreSQL 17 y borradores de migración (3, 4a, 4b, 4c)

Base: `origin/main` = `9e8495faf54b80b5fb16fa9f3c30d18faf600ea6` (PR #208 fusionado). Producción: `thgrhueckkjdutjvcufp`. Fecha: 2026-12-11/12 (UTC).
Estado: **BORRADORES. Nada se aplicó en producción ni en staging.** Cada migración y cada rollback requiere orden literal separada del CLO.

## 0. Omisiones, desviaciones y límites (leer primero)

- **Salidas omitidas de producción: 0.** Los 8 bloques `P-0` a `P-7` figuran completos en `PASO2B_PRECHEQUEO_PROD_Y_ENSAYO_CRUDA.txt`. Todos corrieron en `BEGIN READ ONLY … ROLLBACK` con `transaction_read_only = on`.
- **Consultas de producción adicionales** a las ordenadas, todas de solo lectura: `P-3b` (duplicados de `queryid` con el mismo texto y extensión `vector`), `P-5` (catálogo de estructura para la réplica: roles, ACL, `pg_default_acl`, `reloptions`, RLS, firmas) y `P-6` (cuerpos de función en base64). Se hicieron para replicar fielmente y para el Pendiente 3. No leen datos de usuario.
- **Iteraciones del ensayo no archivadas.** Antes de la ejecución final completa que se archiva, hubo varias ejecuciones del driver con errores de mi propio script (por ejemplo, `SET hnsw.*` sin privilegio al crear `buscar_biblioteca_v3`, una conversión de `relkind` y una ACL de tabla de apoyo). Se corrigieron y se rehízo todo desde una base nueva; solo se archiva la última. Esas iteraciones no tocaron producción.
- **DESVIACIÓN DE ALCANCE: la extensión `vector` (pgvector) NO está disponible.** El equipo no tiene Docker con motor Linux operativo (WSL no instalado), ni compilador, ni binarios de pgvector para el PostgreSQL 17 local. El ensayo usa **PostgreSQL 17.12 real** (binarios locales, cluster propio y temporal), pero `public.vector` y `public.<=>` son un **sustituto** (dominio sobre `real[]` y un operador que devuelve 0) creado en el mismo esquema que en producción. Efecto: las funciones se crean con su `prosrc` exacto (md5 verificado) y las pruebas de permisos, `search_path`, ACL, roles y RLS son válidas; **no** se prueba la búsqueda vectorial ni los parámetros `hnsw.*` como GUC reales (se fijan como marcadores de configuración en `proconfig` de `buscar_biblioteca_v3`, solo para comprobar que no cambian). Conviene repetir el ensayo con la extensión real (imagen `pgvector/pgvector:pg17`) cuando haya Docker funcional.
- **Fuente de la réplica:** NO es un volcado `pg_dump --schema-only`. Procede de (a) metadatos de catálogo de producción consultados en solo lectura (`P-5`, `P-6`) y (b) las definiciones archivadas en los PR #204–#208. Las columnas de las 10 tablas son marcadores mínimos (solo importan ACL, RLS, políticas y dueño). La tabla `documentos_aprendizaje` no se consultó en producción: se creó mínima y con `ALL` para `service_role` solo para que `buscar_conocimiento_comunidad` sea invocable.
- **Firmas corregidas respecto al borrador de la orden:** el borrador citaba `luna_liquidar_costo(date, integer)` y `luna_reservar_costo(date, integer, integer)`. Las firmas reales de producción son `luna_liquidar_costo(date, text, bigint)` y `luna_reservar_costo(date, text, bigint, bigint)`. Las migraciones usan las reales.
- **Ubicación de los borradores:** se crearon en `supabase/migrations/` como ordenó. Riesgo: cualquier flujo que aplique esa carpeta (por ejemplo `supabase db push` contra staging) los aplicaría. Cada archivo lleva cabecera «BORRADOR, NO APLICADO». Decisión del CLO: dejarlos ahí hasta autorizar, o moverlos a `docs/`.

## 1. Integridad en producción (ANTES y DESPUÉS)

| Elemento | Esperado | ANTES (00:13:15Z) | DESPUÉS-1 (00:13:36Z) | DESPUÉS final (00:27:19Z) |
|---|---|---|---|---|
| `biblioteca_vectores` | 92,658 | 92,658 | 92,658 | 92,658 |
| respaldo C9 | 92,513 | 92,513 | 92,513 | 92,513 |
| respaldo paso 0 | 0 | 0 | 0 | 0 |
| `feature_flags` filas | 9 | 9 | 9 | 9 |
| huella `feature_flags` | `d3ac8ca216813840e9ef9ed7f440a806` | igual | igual | igual |
| md5(prosrc) `luna_liquidar_costo` | `259ac59b…` | `259ac59b9598c2ba2fd1d4aa36064288` | igual | igual |
| md5(prosrc) `luna_reservar_costo` | `415f29ee…` | `415f29ee765333cef7ae16cd7bbc4399` | igual | igual |
| md5(prosrc) `buscar_biblioteca_v2` | `ad99a36b…` | `ad99a36b16681b09dc5a4a9f054422d6` | igual | igual |
| md5(prosrc) `buscar_biblioteca_v3` | `014170b0…` | `014170b079719e734134dee986f7b28b` | igual | igual |
| `proacl` `buscar_biblioteca_v3` | (control) | `{postgres=X/postgres,service_role=X/postgres}` | igual | igual |

Se ejecutó un DESPUÉS-1 al cerrar los 3 pendientes y un DESPUÉS final tras las consultas adicionales y el ensayo. No hay diferencias.

## 2. Los 3 pendientes cerrados en producción

### Pendiente 1 · B-5 `buscar_conocimiento_comunidad` en `pg_stat_statements` (todos los roles, sin filtro `pg_catalog`)

`stats_reset` = 2026-07-13 19:27:24 UTC. Hay **2 registros, ambos del rol `postgres`**, ninguno de `service_role`, `anon`, `authenticated` ni `authenticator`:

| Rol | `queryid` | `calls` | `rows` | `toplevel` | Texto normalizado |
|---|---|---|---|---|---|
| `postgres` | `8524091729180656167` | 1 | 0 | true | `create or replace function buscar_conocimiento_comunidad(…) … security invoker …` (la DDL de creación) |
| `postgres` | `-2933437628877151229` | 1 | 0 | true | `grant execute on function buscar_conocimiento_comunidad to service_role` |

Conclusión: ningún rol ha **invocado** la función por RPC desde 2026-07-13; los únicos rastros son la DDL de creación y el `GRANT`. Esto cierra B-5 para todos los roles, con la salvedad habitual de que `pg_stat_statements` solo cubre desde `stats_reset` y de que entradas poco frecuentes pueden haber sido expulsadas (`dealloc` fue 0 en el Paso 1).

### Pendiente 2 · Sobrecargas en todos los esquemas

`pg_proc JOIN pg_namespace` sin filtro de esquema devuelve **4 filas, todas en `public`**, una por nombre. No hay copias en `extensions`, `graphql_public` ni otros.

| `nspname` | oid | Función | Argumentos | `prosecdef` | `proconfig` | `proacl` |
|---|---|---|---|---|---|---|
| public | 25815 | `buscar_biblioteca` | `query_embedding vector, coleccion_filtro text, materia_filtro text, limite integer` | false | NULL | `{=X/postgres,postgres=X/postgres,service_role=X/postgres}` |
| public | 140208 | `buscar_biblioteca_v2` | `query_embedding vector, coleccion_filtro text, materia_filtro text, limite integer, solo_norma_vigente boolean` | false | NULL | `NULL` |
| public | 139962 | `buscar_conocimiento_comunidad` | `query_embedding vector, materia_filtro text, tipo_filtro text, limite integer` | false | NULL | `{=X/postgres,postgres=X/postgres,service_role=X/postgres}` |
| public | 139976 | `buscar_plantilla` | `query_embedding vector, tipo_filtro text, limite integer` | false | NULL | `{=X/postgres,postgres=X/postgres,service_role=X/postgres}` |

### Pendiente 3 · Causa de los «dos `queryid`» de `buscar_biblioteca_v2`

**Veredicto: NO DEMOSTRABLE con los catálogos.** Hechos observados (`P-3` y `P-3b`):

1. En realidad hay **tres** registros de `service_role` sobre `buscar_biblioteca_v2`, no dos: uno con 5 argumentos (`solo_norma_vigente`, `queryid -4032940668234670494`, 216 llamadas, texto distinto, `md5_query d1255630…`) y **dos con 4 argumentos** (`-4640432594149376279` con 3 llamadas y `-8108570846275557288` con 216). El total es 435 llamadas (216 + 3 + 216), como en el PR #207.
2. Los dos de 4 argumentos tienen **texto normalizado idéntico** (mismo `md5_query 8ab74ab7210b09e2b18b02ba5c5536a4` y mismo `len_query` 943), mismo rol, mismo `dbid` (5), `toplevel = true`, `plans = 0`. Todos los campos visibles que podrían distinguirlos son iguales.
3. Es el **único** caso de texto repetido con `queryid` distinto entre las consultas PostgREST sobre las cuatro funciones (`P-3b`).
4. `queryid` es un hash del árbol de análisis, que incluye los **OID** de los objetos referenciados (función, tipos). Con texto, rol, base y nivel iguales, la diferencia solo puede estar en algo que el catálogo no conserva (p. ej. un OID distinto de la función o del tipo `vector` en otro momento). `pg_stat_statements` no guarda el árbol, ni OID históricos, ni fecha de primera ejecución por entrada.
5. Dato de contexto, no prueba: la función actual tiene OID 140208, muy superior al de `buscar_biblioteca` (25815) y al de la extensión `vector` (25476/25477), compatible con que `v2` se haya recreado en algún momento, pero igualmente consistente con haberse creado más tarde.

No se afirma ninguna causa. La evidencia cruda está en la sección `P-3` y `P-3b` del `.txt`.

## 3. Borradores de migración (verificados contra la evidencia)

Nombres de las 10 tablas verificados en `docs/security/2026-12-11-auditoria-permisos-public/AUDITORIA_PERMISOS_PUBLIC_RO.md`: `billing_duplicate_attempts`, `billing_state_transitions`, `billing_verification_attempts`, `consultas`, `feature_flags`, `paypal_events`, `plantillas_juridicas`, `queries_log`, `subscriptions`, `vectores_conocimiento` (más la vista `v_biblio_posible_anon_erronea`). Los `relacl` de producción (`P-5`) confirman `anon=Dxtm, authenticated=Dxtm` en las 10 y en la vista.

| Archivo | Contenido |
|---|---|
| `supabase/migrations/20261211120000_paso3_luna_search_path.sql` | `ALTER FUNCTION … SET search_path = pg_catalog, pg_temp` en `luna_liquidar_costo(date, text, bigint)` y `luna_reservar_costo(date, text, bigint, bigint)`, con guarda `to_regprocedure` |
| `supabase/migrations/20261211120100_paso4a_harden_functions_execute.sql` | primero `GRANT EXECUTE … TO service_role` (v2 primero) y después `REVOKE EXECUTE … FROM PUBLIC, anon, authenticated` en las 4 funciones; con guarda; sin tocar `v3` |
| `supabase/migrations/20261211120200_paso4b_harden_tables_view_defaults.sql` | `REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN … FROM anon, authenticated` en las 10 tablas y la vista; `security_invoker = true`; `REVOKE TRUNCATE, TRIGGER, REFERENCES` a `service_role` sobre `luna_costos_diarios`; `ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE …` |
| `supabase/migrations/20261211120300_paso4c_harden_auditor_devops_ro.sql` | `ALTER ROLE auditor_devops_ro NOLOGIN`, `REVOKE SELECT` en `feature_flags`, `REVOKE USAGE` en el esquema `public`, todo bajo `IF EXISTS` del rol |

## 4. Ensayo en PostgreSQL 17

**Instancia:** motor PostgreSQL 17.12 (`PostgreSQL 17.12 on x86_64-windows, compiled by msvc-19.44.35230, 64-bit`), cluster nuevo y temporal en un directorio temporal, puerto 55432, base `maya_lex_paso2b_desechable`, superusuario de arranque `supabase_admin`. **Es distinta de producción y de staging** (nunca hubo conexión a ninguna de las dos; el cluster ya existente en el equipo no se tocó). `pg_available_extensions` no lista `vector` (ver §0). La base se eliminó al terminar (`DROP DATABASE`, 0 bases restantes), se detuvo el cluster y se borró su directorio de datos (constancia al final del `.txt`).

**Fidelidad de la réplica contra producción** (secciones «fidelidad» del `.txt`):
- `pg_default_acl` del esquema `public`: las 6 filas coinciden con producción (`postgres` r/f/S y `supabase_admin` r/f/S).
- ACL del esquema `public`: idéntica a producción, incluido `=U/pg_database_owner`.
- `relacl` de las 10 tablas, la vista, `luna_costos_diarios` y `biblioteca_vectores`: iguales como conjuntos de privilegios (el orden de los `aclitem` no se compara).
- `md5(prosrc)` de las 7 funciones: iguales a producción (`259ac59b…`, `415f29ee…`, `ad99a36b…`, `014170b0…`, `ef294dd3…`, `ea491417…`, `8a5aa42c…`); `v2` con `proacl = NULL`; `v3` con `proacl` `{postgres=X/postgres,service_role=X/postgres}` y el mismo `proconfig`.
- Roles: `postgres` como **no superusuario** con `CREATEROLE`, `CREATEDB`, `BYPASSRLS` y `REPLICATION` (igual que producción), de modo que los residuos 1 y 2 se reproducen de verdad; `auditor_devops_ro` creado por `postgres`.

### 4.1 Resultados por migración (ANTES → DESPUÉS)

| Paso | Qué cambia (foto) | Qué NO cambia (foto) | Pruebas con `SET ROLE` | Reaplicar (idempotencia) | Rollback individual |
|---|---|---|---|---|---|
| **3** | solo `proconfig` de `luna_*`: `{search_path=public}` → `{"search_path=pg_catalog, pg_temp"}` | `md5(prosrc)`, `proacl`, dueño, `secdef` | topes de reserva, validaciones, liquidación, piso en 0 y `delta NULL` con **salida idéntica** antes y después; el sombreado con tabla temporal homónima no afecta (0 filas en la temporal, las filas van a `public.luna_costos_diarios`) | foto idéntica | foto idéntica a la anterior y a la base |
| **4a** | `proacl` de las 4 funciones: dejan de tener `PUBLIC`; solo `postgres` y `service_role`; `v2` pasa de `NULL` a `{postgres=X,service_role=X}` | `buscar_biblioteca_v3` byte a byte | `service_role`: EXECUTE `t` en las 4 antes y después. `anon`/`authenticated`: `t` antes, `f` después; las llamadas reales pasan de fallar por permisos de **tabla** a `permission denied for function …` | foto idéntica | idéntica salvo un único matiz de `v2` (ver §4.2-b) |
| **4b** | `relacl` de las 10 tablas y la vista sin `TRUNCATE/TRIGGER/REFERENCES/MAINTAIN` para `anon`/`authenticated`; `luna_costos_diarios` sin `TRUNCATE/TRIGGER/REFERENCES` para `service_role`; vista con `{security_invoker=true}`; `pg_default_acl` de `postgres` sin `anon`/`authenticated` | `SELECT/INSERT/UPDATE/DELETE`, políticas, RLS, filas | `service_role` `TRUNCATE luna_costos_diarios`: permitido antes, `permission denied` después; `luna_reservar_costo`/`luna_liquidar_costo` siguen operando después; `anon` y `authenticated` `TRUNCATE` en las 10 tablas: `PERMITIDO` antes, `DENEGADO` después; una tabla nueva de `postgres` pasa de `anon=Dxtm,authenticated=Dxtm` a sin ellos | foto idéntica | foto idéntica a la anterior |
| **4c** | `rolcanlogin` `t` → `f`; `SELECT` en `feature_flags` `t` → `f` | todo lo demás | ver §4.2-a | foto idéntica | foto idéntica a la anterior |

Secuencia completa: aplicar las 4 en orden → pruebas (la salida de Paso 3 es idéntica a la de antes) → rollback de las 4 en orden inverso → foto igual a la base salvo el matiz de `v2` → volver a aplicar las 4 → foto idéntica a la primera aplicación. **`buscar_biblioteca_v3` (con `proacl`, `proconfig` y md5) fue idéntica en las 8 fotos comparadas** (base, tras cada migración, tras las 4, tras los 4 rollbacks y tras reaplicar).

### 4.2 Hallazgos del ensayo que cambian lo esperado

a. **El `REVOKE USAGE ON SCHEMA public FROM auditor_devops_ro` no logra `USAGE = false`.** Tras 4c, `has_schema_privilege('auditor_devops_ro','public','USAGE')` sigue en **`true`** porque el esquema `public` otorga `=U/pg_database_owner` a PUBLIC (esa entrada existe también en producción, `P-5`). El `REVOKE` elimina solo la entrada explícita. El control efectivo de 4c es `NOLOGIN` (que sí queda en `false`) más `SELECT` en `feature_flags` (`false`). Revocar `USAGE` a PUBLIC en `public` rompería a todos los roles y está fuera de alcance. La migración se dejó como se ordenó.
b. **Rollback de 4a y `proacl` de `v2`:** el original era `NULL` (ACL por defecto). Tras el rollback queda `{=X/postgres,postgres=X/postgres}`, que es **efectivamente idéntico** (mismos privilegios), pero ya no es literalmente `NULL`; PostgreSQL no vuelve a `NULL` con `GRANT/REVOKE`. Volver al `NULL` literal exigiría recrear la función, lo que cambiaría su OID y su `queryid`; no se recomienda. Las otras 3 funciones vuelven con el mismo conjunto de privilegios.
c. **Antes de 4a, `anon` y `authenticated` ya no leían datos:** tienen EXECUTE (`has_function_privilege = t`) pero las funciones son `SECURITY INVOKER` y esos roles no tienen `SELECT` en `biblioteca_vectores`, `vectores_conocimiento` ni `plantillas_juridicas`, así que la llamada fallaba por permisos de **tabla**. El 4a añade una segunda barrera (permiso de función). No cambia lo que `anon` puede leer hoy; endurece la superficie.
d. **Comportamiento preexistente de `luna_liquidar_costo` con `delta NULL`:** `greatest(0, gastado_micro + NULL)` devuelve 0, así que un `delta` nulo **pone el acumulado del día en 0**. Es idéntico antes y después del Paso 3 (no lo introduce ni lo corrige esta migración). Conviene decidirlo aparte: un llamador que pase `NULL` borra el tope de gasto del día.
e. **Sombreado:** los cuerpos de `luna_*` califican `public.luna_costos_diarios`, así que una tabla temporal homónima no los afecta ni antes ni después. El Paso 3 es endurecimiento preventivo (cierra la resolución de nombres sin calificar y retira `public` del `search_path`), no corrige un exploit demostrado.
f. **Riesgo no ensayado en producción:** `ALTER ROLE … NOLOGIN` por `postgres` (no superusuario) funcionó en la réplica porque `postgres` creó el rol. Si en producción `auditor_devops_ro` lo creó otro rol sin darle `ADMIN` a `postgres`, la sentencia podría fallar con error de permisos.

### 4.3 Residuos pendientes de decisión separada del CLO

1. **Tablas nuevas creadas por `supabase_admin`:** sus permisos por defecto en `public` (`arwdDxtm` a `anon`, `authenticated` y `service_role`) **no pueden alterarse desde `postgres`** (no es superusuario). Prueba: `ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin … REVOKE` ejecutado como `postgres` → `ERROR: permission denied to change default privileges`; y una tabla nueva de `supabase_admin` conserva `anon=arwdDxtm` antes y después de 4b. Solo un superusuario puede cambiarlo.
2. **Funciones nuevas creadas por `postgres`:** nacen con `proacl = NULL`, es decir, **EXECUTE para PUBLIC** (`anon` y `authenticated` con EXECUTE = `t`), antes y después de todas las migraciones. El `pg_default_acl` de `postgres` para funciones en `public` (`{postgres=X/postgres}`) solo añade al dueño y no retira el privilegio por defecto de PUBLIC. Cerrarlo requeriría `ALTER DEFAULT PRIVILEGES FOR ROLE postgres REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC` (forma global, sin `IN SCHEMA`), que afecta a todo lo que `postgres` cree después y puede romper integraciones. No se incluye en ninguna migración.

## 5. Scripts de rollback (cada uno exige orden literal separada del CLO)

Probados en el ensayo (individualmente y en orden inverso).

### Rollback 3
```sql
ALTER FUNCTION public.luna_liquidar_costo(date, text, bigint) SET search_path = public;
ALTER FUNCTION public.luna_reservar_costo(date, text, bigint, bigint) SET search_path = public;
```

### Rollback 4a
```sql
REVOKE EXECUTE ON FUNCTION public.buscar_biblioteca_v2(public.vector, text, text, integer, boolean) FROM service_role;
GRANT EXECUTE ON FUNCTION public.buscar_biblioteca_v2(public.vector, text, text, integer, boolean) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.buscar_biblioteca(public.vector, text, text, integer) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.buscar_conocimiento_comunidad(public.vector, text, text, integer) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.buscar_plantilla(public.vector, text, integer) TO PUBLIC;
```

### Rollback 4b
```sql
DO $rb4b$
DECLARE t text;
  tablas text[] := ARRAY['billing_duplicate_attempts','billing_state_transitions','billing_verification_attempts','consultas','feature_flags','paypal_events','plantillas_juridicas','queries_log','subscriptions','vectores_conocimiento'];
BEGIN
  FOREACH t IN ARRAY tablas LOOP
    IF to_regclass(format('public.%I', t)) IS NOT NULL THEN
      EXECUTE format('GRANT TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.%I TO anon, authenticated', t);
    END IF;
  END LOOP;
  IF to_regclass('public.v_biblio_posible_anon_erronea') IS NOT NULL THEN
    GRANT TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.v_biblio_posible_anon_erronea TO anon, authenticated;
    ALTER VIEW public.v_biblio_posible_anon_erronea RESET (security_invoker);
  END IF;
  IF to_regclass('public.luna_costos_diarios') IS NOT NULL THEN
    GRANT TRUNCATE, TRIGGER, REFERENCES ON TABLE public.luna_costos_diarios TO service_role;
  END IF;
END
$rb4b$;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLES TO anon, authenticated;
```

### Rollback 4c
```sql
DO $rb4c$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'auditor_devops_ro') THEN
    ALTER ROLE auditor_devops_ro LOGIN;
    IF to_regclass('public.feature_flags') IS NOT NULL THEN
      GRANT SELECT ON TABLE public.feature_flags TO auditor_devops_ro;
    END IF;
    GRANT USAGE ON SCHEMA public TO auditor_devops_ro;
  END IF;
END
$rb4c$;
```

## 6. Archivos y huellas

Los 7 archivos del PR son: los 3 de esta carpeta (`PASO2B_PRECHEQUEO_PROD_Y_ENSAYO.sql`, `PASO2B_PRECHEQUEO_PROD_Y_ENSAYO_CRUDA.txt` y este `.md`) y las 4 migraciones de `supabase/migrations/`. Sus SHA-256 se informan en el PR y en el reporte (un archivo no puede contener su propia huella). Rutas relativas a la raíz del repositorio; sin credenciales, cadenas de conexión, tokens, correos, direcciones IP ni rutas absolutas locales.

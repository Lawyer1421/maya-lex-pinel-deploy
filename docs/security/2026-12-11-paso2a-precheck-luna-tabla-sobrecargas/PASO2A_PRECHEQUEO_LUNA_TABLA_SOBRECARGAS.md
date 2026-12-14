# Paso 2A · Prechequeo de solo lectura: tabla `luna_costos_diarios`, roles, `pg_stat_statements` y sobrecargas

Producción (`thgrhueckkjdutjvcufp`), 2026-12-11 ~21:38 UTC. Base: `origin/main` b26751b (tras el merge del PR #207). Todos los bloques: `BEGIN READ ONLY` … `ROLLBACK`, `transaction_read_only = on`. Cero escrituras, DDL o DCL. Omisiones de salidas: 0. Datos sensibles: 0 (sin cadenas de conexión, claves, JWT, correos ni IP).

## 1. Integridad ANTES = DESPUÉS

| Elemento | Esperado | ANTES (21:38:34Z) | DESPUÉS (21:38:58Z) |
|---|---|---|---|
| `biblioteca_vectores` | 92,658 | 92,658 | 92,658 |
| respaldo C9 | 92,513 | 92,513 | 92,513 |
| respaldo paso 0 | 0 | 0 | 0 |
| `feature_flags` filas | 9 | 9 | 9 |
| huella `feature_flags` | `d3ac8ca216813840e9ef9ed7f440a806` | igual | igual |
| md5(prosrc) `luna_liquidar_costo` | `259ac59b…` | `259ac59b9598c2ba2fd1d4aa36064288` | igual |
| md5(prosrc) `luna_reservar_costo` | `415f29ee…` | `415f29ee765333cef7ae16cd7bbc4399` | igual |
| md5(prosrc) `buscar_biblioteca_v2` | `ad99a36b…` | `ad99a36b16681b09dc5a4a9f054422d6` | igual |
| md5(prosrc) `buscar_biblioteca_v3` | `014170b0…` | `014170b079719e734134dee986f7b28b` | igual |

## 2. Cierre B-3 · `public.luna_costos_diarios`

- Dueño: `postgres`. `relrowsecurity = true`; `relforcerowsecurity = false`.
- `relacl`: `{postgres=arwdDxtm/postgres,service_role=Dxtm/postgres}`.
- Privilegios (`role_table_grants`): `postgres` los 7 (DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE; grantable); `service_role` solo REFERENCES, TRIGGER, TRUNCATE.
- **Políticas en `pg_policies`: 0.** Con RLS activo y sin políticas, los roles sujetos a RLS no ven ni modifican filas.
- Sin ningún privilegio para PUBLIC, `anon` ni `authenticated`.
- Observación: `service_role` no tiene SELECT/INSERT/UPDATE/DELETE como privilegio de tabla (solo `Dxtm` = REFERENCES, TRIGGER, TRUNCATE, MAINTAIN). `luna_*` son SECURITY DEFINER y operan con los privilegios del dueño, lo que explica que funcionen. TRUNCATE para `service_role` es un permiso de tabla amplio; no se actúa sobre él.

## 3. Cierre B-4 · roles y dueño de la BD

| Rol | rolsuper | rolcreaterole | rolcreatedb | rolbypassrls |
|---|---|---|---|---|
| `postgres` | false | true | true | true |
| `supabase_admin` | true | true | true | true |

Base `postgres`, dueño `postgres` (`datdba`). Coherente con §3 del Paso 1: `pg_database_owner` resuelve a `postgres`, y ese rol (más `supabase_admin`) es el único con CREATE en `public`.

## 4. Cierre B-5 · `buscar_conocimiento_comunidad` en `pg_stat_statements`

- `stats_reset` = 2026-07-13 19:27:24 UTC.
- Registros con `service_role` y `query ILIKE '%buscar_conocimiento_comunidad%'`: **0** (sin filtro `pg_catalog`).
- Conclusión: desde el último reinicio de estadísticas, `service_role` no la invocó. Esto no cubre antes de esa fecha ni otros roles; el registro de API ya cubrió `anon`/`authenticated` en el PR #206.

## 5. Sobrecargas y firmas exactas

Una sola firma por nombre (sin sobrecargas ocultas), todas `prosecdef = false` y `proconfig = NULL`.

| oid | Función | Argumentos | `proacl` |
|---|---|---|---|
| 25815 | `buscar_biblioteca` | `query_embedding vector, coleccion_filtro text, materia_filtro text, limite integer` | `{=X/postgres,postgres=X/postgres,service_role=X/postgres}` |
| 140208 | `buscar_biblioteca_v2` | `query_embedding vector, coleccion_filtro text, materia_filtro text, limite integer, solo_norma_vigente boolean` | `NULL` (valor por defecto) |
| 139962 | `buscar_conocimiento_comunidad` | `query_embedding vector, materia_filtro text, tipo_filtro text, limite integer` | `{=X/postgres,postgres=X/postgres,service_role=X/postgres}` |
| 139976 | `buscar_plantilla` | `query_embedding vector, tipo_filtro text, limite integer` | `{=X/postgres,postgres=X/postgres,service_role=X/postgres}` |

Lectura: las cuatro tienen EXECUTE para PUBLIC (`=X`; en `v2` por el `NULL` por defecto). Cualquier `REVOKE … FROM PUBLIC` futuro debe apuntar a la firma exacta de cada fila; con una sola sobrecarga por nombre no hay ambigüedad. `buscar_biblioteca_v2` y `buscar_biblioteca` tienen tráfico de `service_role` (PR #207), por lo que un revoke debe conservar `service_role`. Nada se modificó en este paso.

## 6. SHA-256

Los hashes de los blobs commiteados se informan en el PR y en el reporte final.

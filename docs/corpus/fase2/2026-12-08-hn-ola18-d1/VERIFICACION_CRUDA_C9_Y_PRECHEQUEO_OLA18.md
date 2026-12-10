# Verificación cruda del respaldo C9 y pre-chequeo inmediato — OLA 18

Solo lectura en producción (`thgrhueckkjdutjvcufp`). Cero escrituras, cero tablas nuevas; OLA 18 no cargada. Todas las cifras de este documento salen del archivo `.json`, que se generó por programa a partir de la salida cruda (`.txt`); no hay cifras tecleadas.

- SQL: `VERIFICACION_CRUDA_C9_Y_PRECHEQUEO_OLA18.sql` (SHA-256 `b03223f69e9816f45e7b8502bc7886d9c389e24a6cf9af9132dba9f56e4dcb02`) — idéntico, carácter por carácter, al ejecutado.
- Salida cruda sin editar: `VERIFICACION_CRUDA_C9_Y_PRECHEQUEO_OLA18.txt` (SHA-256 `3dd2c6e1c4db3b726dcf2aac368da6ddeeb25ee21eb53628492bb1496179bd57`).

## Sesiones

| Sesión | Contenido | `transaction_read_only` | inicio (`now()`) | cierre (`clock_timestamp()`) |
|---|---|---|---|---|
| A | catálogo, tamaños, RLS, privilegios, políticas, estadísticas, actividad, funciones, flags | on | 2026-12-10T19:37:32.186562+00:00 | 2026-12-10T19:37:41.766413+00:00 |
| B | huellas de filas completas del respaldo | on | 2026-12-10T19:40:59.856109+00:00 | 2026-12-10T19:41:40.066049+00:00 |
| C | huellas de filas completas de producción | on | 2026-12-10T19:47:21.625247+00:00 | 2026-12-10T19:48:04.041985+00:00 |

Se dividió en tres sesiones porque calcular las huellas de ambas tablas en una sola llamada agotó el tiempo del cliente. Intentos descartados sin efecto (solo lectura): B y C en su primera versión (tiempo agotado; una de las dos sesiones C posteriores terminó con `ECONNRESET`).

## Conteos

| Concepto | Respaldo | Producción |
|---|---|---|
| Filas | 92,513 | 92,513 |
| IDs distintos | 92,513 | 92,513 |
| OLA 17 / OLA 18 | 100 / 0 | 100 / 0 |
| md5 de ids | `b36de82bf774d50520c1ca0578ac64bb` | `b36de82bf774d50520c1ca0578ac64bb` |
| Colección `mayalex_instrumentos` | 42,378 | 42,378 |
| Colección `mayalex_normativos` | 49,171 | 49,171 |
| Colección `mayalex_procedimental` | 964 | 964 |

## Huellas de filas completas (todas las columnas y el embedding)

| Colección | respaldo | producción |
|---|---|---|
| `mayalex_instrumentos` | `e089a065c0033140148d23d608b6247f` | `e089a065c0033140148d23d608b6247f` |
| `mayalex_normativos` | `325cd76f6d07aad68365bcb393b56375` | `325cd76f6d07aad68365bcb393b56375` |
| `mayalex_procedimental` | `1ec6b03d559535330dc6b213e213b401` | `1ec6b03d559535330dc6b213e213b401` |
| **Global SHA-256** | `1d5a6d078ff8588e1b6d6b765a091c54bbba6c108c29dfaed187dab8f1435fbf` | `1d5a6d078ff8588e1b6d6b765a091c54bbba6c108c29dfaed187dab8f1435fbf` |

## Tamaños

| Tabla | total (bytes) | total | heap (bytes) | heap | índices (bytes) | índices |
|---|---|---|---|---|---|---|
| `biblioteca_vectores` | 601,620,480 | 574 MB | 203,644,928 | 194 MB | 148,152,320 | 141 MB |
| `biblioteca_vectores_backup_ola18_20261210` | 364,060,672 | 347 MB | 128,974,848 | 123 MB | 0 | 0 bytes |

## RLS, propietario y ACL

| Tabla | `relrowsecurity` | `relforcerowsecurity` | propietario | `relacl` |
|---|---|---|---|---|
| `biblioteca_vectores` | True | False | postgres | `{postgres=arwdDxtm/postgres,anon=Dxtm/postgres,authenticated=Dxtm/postgres,service_role=arwdDxtm/postgres,auditor_devops_ro=r/postgres}` |
| `biblioteca_vectores_backup_ola18_20261210` | True | False | postgres | `{postgres=arwdDxtm/postgres,service_role=Dxtm/postgres}` |

## Privilegios por rol (`aclexplode(relacl)`; `PUBLIC` aparecería con grantee `PUBLIC`)

| Tabla | rol | privilegios |
|---|---|---|
| `biblioteca_vectores` | anon | MAINTAIN, REFERENCES, TRIGGER, TRUNCATE |
| `biblioteca_vectores` | auditor_devops_ro | SELECT |
| `biblioteca_vectores` | authenticated | MAINTAIN, REFERENCES, TRIGGER, TRUNCATE |
| `biblioteca_vectores` | postgres | DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| `biblioteca_vectores` | service_role | DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| `biblioteca_vectores_backup_ola18_20261210` | postgres | DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| `biblioteca_vectores_backup_ola18_20261210` | service_role | MAINTAIN, REFERENCES, TRIGGER, TRUNCATE |

Privilegios concedidos a `PUBLIC`: 0. La lista completa de `information_schema.role_table_grants` está en el `.json` (`privilegios_role_table_grants`).

## Políticas RLS

| tabla | política | permisiva | roles | cmd | qual | with_check |
|---|---|---|---|---|---|---|
| `biblioteca_vectores` | `service_only_biblioteca` | PERMISSIVE | `{public}` | ALL | `(( SELECT auth.role() AS role) = 'service_role'::text)` | `(( SELECT auth.role() AS role) = 'service_role'::text)` |

La tabla de respaldo tiene RLS activado y **ninguna política** (denegación por defecto para roles sujetos a RLS).

## Estadísticas y actividad

| tabla | n_live_tup | n_tup_ins | n_tup_upd | n_tup_del | seq_scan | idx_scan | last_autovacuum |
|---|---|---|---|---|---|---|---|
| `biblioteca_vectores` | 92513 | 93303 | 188705 | 759 | 813 | 572396 | 2026-11-25T13:04:29.187801+00:00 |
| `biblioteca_vectores_backup_ola18_20261210` | 92513 | 92513 | 0 | 0 | 20 | None | 2026-12-10T16:14:00.65184+00:00 |

Sesiones de la base (agregadas; sin texto de consultas): ver `pg_stat_activity` en el `.json`. En la sesión A solo la propia sesión del cliente (`mgmt-api`) estaba activa.

## Funciones y flags

| función | md5(`prosrc`) | md5(`pg_get_functiondef`) |
|---|---|---|
| `buscar_biblioteca_v2` | `ad99a36b16681b09dc5a4a9f054422d6` | `70d325453f2c9b06dd5a7984d0a0ae0b` |
| `buscar_biblioteca_v3` | `014170b079719e734134dee986f7b28b` | `76777af9228db7d8b572c2f453aacee3` |

`feature_flags`: 9 filas, huella `d3ac8ca216813840e9ef9ed7f440a806`. Tabla del Paso 0 (`biblioteca_vectores_ola18_jca_1987_01_backup`) existe: False.

## Comprobaciones

- ✓ sesiones_en_read_only
- ✓ respaldo_92513_ids_distintos
- ✓ prod_92513_ids_distintos
- ✓ prod_ola17_100_ola18_0
- ✓ respaldo_ola17_100_ola18_0
- ✓ md5_ids_iguales_y_esperado
- ✓ por_coleccion_iguales
- ✓ huellas_por_coleccion_respaldo_igual_prod
- ✓ huella_global_esperada
- ✓ md5_prosrc_v2_v3
- ✓ feature_flags_9_y_huella
- ✓ tabla_paso0_inexistente

## Hallazgos sobre privilegios (no se modificó nada)

- `biblioteca_vectores` tiene `anon` y `authenticated` con `REFERENCES`, `TRIGGER`, `TRUNCATE` y `MAINTAIN` (sin lectura ni escritura de datos; RLS activo con la política `service_only_biblioteca`). `TRUNCATE` no está sujeto a RLS; PostgREST no lo expone, pero es un privilegio por defecto de Supabase que conviene revisar. Es preexistente.
- La tabla de respaldo **no** concede nada a `anon` ni `authenticated`, pero `service_role` conserva `REFERENCES`, `TRIGGER`, `TRUNCATE` y `MAINTAIN` (privilegios por defecto), sin lectura de datos.
- El rol `auditor_devops_ro` tiene `SELECT` sobre `biblioteca_vectores` pero **no** sobre la tabla de respaldo; el Auditor DevOps no podrá leerla con ese rol hasta que se le conceda (acto de escritura que esta tarea no autoriza).

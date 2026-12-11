# Respaldo C9 previo a OLA 18 — producción (`thgrhueckkjdutjvcufp`)

Autorización del CLO acotada a crear el respaldo C9 de `biblioteca_vectores`. Cero DML sobre `biblioteca_vectores`, cero cambios en `feature_flags`, paso 99 no ejecutado, **OLA 18 (145 filas) no cargada**.

- SQL: `RESPALDO_C9_OLA18.sql` — SHA-256 `ba58aac31065a4f89d9196400f6eef998cb871fa811dc33d2f56aa9c884dfd0e`.
- Tabla de respaldo: **`public.biblioteca_vectores_backup_ola18_20261210`** (347 MB, RLS habilitado, sin permisos para `anon` ni `authenticated`, sin índices).

## 1. Por qué no se ejecutó el Paso 0 del paquete tal cual
`00_precheck_y_respaldo_prod.sql` crea `biblioteca_vectores_ola18_jca_1987_01_backup`, un snapshot solo de las filas *legacy* del instrumento (hoy 0), no una copia de las 92,513. Ejecutarlo habría dejado una tabla vacía y habría hecho fallar el Paso 0 real al cargar («ya existe»). Se usó el nombre alternativo autorizado y el Paso 0 queda intacto. Esa tabla no existe (verificado).

## 2. Ejecución
`CREATE TABLE … AS SELECT * FROM biblioteca_vectores` en una sola transacción, con guardas previas (92,513 filas, 0 de OLA 18, respaldo inexistente) y posterior (respaldo = 92,513). Inicio 2026-12-10T16:11:55Z.
**Incidencia:** el cliente agotó el tiempo, pero la transacción seguía activa en el servidor (visible en `pg_stat_activity`) y confirmó; la tabla apareció a las 16:14:29Z. No se reintentó. Una verificación posterior demasiado pesada también agotó el tiempo (solo lectura, sin efectos) y se dividió en dos.

## 3. Verificación en solo lectura (`transaction_read_only` = on)
| Verificación | Resultado |
|---|---|
| Filas del respaldo / ids distintos | 92,513 / 92,513 |
| `biblioteca_vectores` en producción | 92,513 (100 de OLA 17, 0 de OLA 18) |
| Respaldo OLA 17 / OLA 18 | 100 / 0 |
| Por colección (respaldo = producción) | `mayalex_normativos` 49,171 · `mayalex_instrumentos` 42,378 · `mayalex_procedimental` 964 |
| md5 de ids, respaldo = producción | `b36de82bf774d50520c1ca0578ac64bb` |
| md5 de filas completas (todas las columnas y embedding), respaldo = producción | normativos `325cd76f6d07aad68365bcb393b56375` · instrumentos `e089a065c0033140148d23d608b6247f` · procedimental `1ec6b03d559535330dc6b213e213b401` |
| **Huella global SHA-256** (de las 3 anteriores, ver método en el `.json`) | `1d5a6d078ff8588e1b6d6b765a091c54bbba6c108c29dfaed187dab8f1435fbf` |
| md5 `buscar_biblioteca_v2` / `v3` | `ad99a36b16681b09dc5a4a9f054422d6` / `014170b079719e734134dee986f7b28b` (sin cambios) |
| `feature_flags` | 9 filas, huella `d3ac8ca216813840e9ef9ed7f440a806` (sin cambios) |

Las huellas de filas completas se calcularon en dos llamadas separadas (respaldo 16:16:12Z, producción 16:17:03Z) y son idénticas; el respaldo es, por lo tanto, copia exacta de producción en ese momento.

## 4. Punto de restauración (declarado por el CLO)
Panel de Supabase, `thgrhueckkjdutjvcufp` / `maya-lex-ia-pinel-hn` `PRODUCTION`: **10 Dec 2026 08:19:29 (+0000)**, tipo `PHYSICAL`, verificado visualmente a las 10:08 CST / 16:08 UTC. Se registra tal como lo informó el CLO; Claude Code no tiene acceso al panel y no lo verificó.

## 5. Estado
Condición (b) de `CRITERIO_EVALUACION_OLA18.md` (respaldo C9 de 92,513 filas) cumplida. Siguen pendientes (a) cierre conforme de OLA 17 por el Auditor DevOps y (c) orden literal separada del CLO sin paso 99.

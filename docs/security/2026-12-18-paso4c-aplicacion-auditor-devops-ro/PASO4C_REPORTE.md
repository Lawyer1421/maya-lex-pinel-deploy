# PASO 4c — Aplicación en producción: `auditor_devops_ro` sin LOGIN y sin privilegios explícitos

**Estado:** PASO 4c APLICADA en producción (`thgrhueckkjdutjvcufp`), EXIT_CODE=0. Este PR solo archiva evidencia; no se fusiona sin orden del CLO. Ningún rollback autorizado ni ejecutado.

Base: `origin/main` = `f134f745d40a8a1c8dcb9626918588b20cb8365a`. Migración aplicada: orden 4 del manifiesto `MANIFIESTO_PASO2C_SEGURIDAD.json`, `supabase/migrations/20261211120300_paso4c_harden_auditor_devops_ro.sql`, SHA-256 `9999b6c6dfa6c1977782eceab2d9092ac638f79af9889b6a3ca4a584fc61c030` (`[firma CLO verificada]`). Ejecutada por el operador desde un worktree LF; este agente no se conectó a producción. Orden literal del CLO para el orden 4 emitida por separado.

## 1. Cronología UTC y códigos de salida (todos respaldados en `PASO4C_EJECUCION_CRUDA.txt`)

| Fase | `UTC_INICIO` | `UTC_FIN` | Código de salida |
|---|---|---|---|
| B (`--simular --desde 4 --hasta 4`, sin conexión) | 2026-12-18 14:01:28.720 | 2026-12-18 14:01:32.440 | `EXIT_CODE=0` |
| A (precheck, solo lectura) | 2026-12-18 14:07:42.501 | 2026-12-18 14:07:46.902 | `EXIT_CODE_FASE_A=0` |
| C (aplicación real, solo orden 4) | 2026-12-18 14:10:23.995 | 2026-12-18 14:10:26.642 | `EXIT_CODE=0` |
| D (postcheck, solo lectura) | 2026-12-18 14:10:26.848 | 2026-12-18 14:10:29.092 | `EXIT_CODE_FASE_D=0` |

En las 4 fases consta literalmente el código 0 (cierra `P4B-B1`). Las fases A y D lo registran con la etiqueta `EXIT_CODE_FASE_A` y `EXIT_CODE_FASE_D`; las fases B y C, con `EXIT_CODE`. Fase B y Fase C muestran únicamente el orden 4, la huella `9999b6c6…1c030` y `[firma CLO verificada]`; 0 apariciones de `ABORTADO` y de rollback. La Fase B ya había mostrado lo mismo antes de la autorización. Fases A y D: 6 bloques cada una, con `BEGIN` y `ROLLBACK` (6/6) y `transaction_read_only = on` en todos (SHOW y SELECT), sin ningún `COMMIT`.

## 2. Ventana 4b → 4c

Paso 4b (archivado en `f134f745`, PR #214): Fase C `UTC_INICIO` 2026-12-16 16:55:26.035, `UTC_FIN` 2026-12-16 16:55:29.839, `EXIT_CODE=0`. Paso 4c: Fase C `UTC_INICIO` 2026-12-18 14:10:23.995. Diferencia desde el `UTC_FIN` del 4b: 1 d 21 h 14 min 54.156 s = **45 h 14 min 54.156 s**, superior a las 24 h (además de la dispensa previa del CLO).

## 3. Fase A (precheck)

`huella_v5` 360, `bv` 92658, `backup_ola18` 92513, `backup_jca` 0, `ff` 9, `ff_huella` `d3ac8ca2…`, `n_buscar` 5, `n_luna` 2, `db` postgres. Bloque E (`auditor_devops_ro`): `rol_existe` true, `rolcanlogin` true, sin privilegios de superusuario ni de creación, `rolvaliduntil` 2026-10-02 05:59:59+00, `rolconfig` `{default_transaction_read_only=on}`, miembro `postgres (admin=true, grantor=supabase_admin)`, **`sesiones_activas = 0`**, **`objetos_propios_total = 0`**, `default_acl_que_mencionan_al_rol` 0, `politicas_que_mencionan_al_rol` 0. Bloque F: sin sesiones ni objetos propios; privilegios explícitos solo `public.feature_flags SELECT` y esquema `public USAGE`. Bloques B (7 funciones) y D (permisos por defecto) idénticos a los de la Fase D del Paso 4b archivada en `f134f745`. Bloque C: las 12 filas igualan a la Fase D del 4b salvo `paypal_events.n_filas` (72, antes 71): una fila nueva de datos de negocio entre ambas fechas, no un cambio de permisos.

## 4. Fase A vs. Fase D (comparación programática de la salida cruda)

**8 cambios, todos previstos; 0 inesperados** (sin contar `ts_utc`): 6 campos modificados y 2 filas retiradas.

| Bloque | Objeto | A → D |
|---|---|---|
| E | `rolcanlogin` | `true` → `false` |
| E | `feature_flags_entrada_explicita` | `true` → `false` |
| E | `auditor_select_ff` | `true` → `false` |
| E | `public_entrada_explicita` | `true` → `false` |
| E | `public_nspacl` | pierde únicamente el elemento `auditor_devops_ro=U/pg_database_owner`; los demás 6 elementos iguales |
| C | `feature_flags.relacl_ordenado` | pierde únicamente `auditor_devops_ro=r/postgres` |
| F | F4 PRIVILEGIOS | desaparece la fila `esquema public USAGE` |
| F | F4 PRIVILEGIOS | desaparece la fila `relacion public.feature_flags SELECT` |

**Sin cambio (A = D):** Bloque A completo; Bloque B (7 funciones: `md5_prosrc`, `secdef`, `proconfig`, `proacl_ordenado`, `owner`, permisos efectivos); Bloque D; las otras 11 filas del Bloque C y los demás campos de `feature_flags` (`n_filas`, `rls`, `force_rls`, `n_politicas`, `owner`, `md5_definicion_vista`); del Bloque E, `auditor_usage_public_efectivo` (sigue `true`, USAGE heredado de PUBLIC, previsto), `rolvaliduntil`, `rolconfig`, membresías, `sesiones_activas` 0, `objetos_propios_total` 0 y los privilegios sobre los respaldos; Bloque F F3 y las 3 filas F5 (CONNECT/TEMP, `pg_stat_statements`, `pg_stat_statements_info`). No se tocaron la integridad de las tablas, las funciones del 4a ni las tablas, la vista y los privilegios por defecto del 4b.

## 5. Constancias

- **Omisiones: 0.** `PASO4C_EJECUCION_CRUDA.txt` contiene, en este orden, las salidas completas de A, B, C y D, con un encabezado `=====` de este agente por sección.
- Ediciones al crudo: fines de línea CRLF de las fases A, C y D normalizados a LF; sin otra modificación (el crudo es UTF-8 sin deterioro de codificación).
- Higiene: 0 credenciales, 0 cadenas de conexión, 0 JWT, 0 claves de API ni cookies, 0 datos de usuarios de autenticación, 0 correos, 0 IP, 0 rutas absolutas locales y 0 CR en los 3 archivos.
- No se tocaron 4a, 4b ni `buscar_biblioteca_v3`. Rollback disponible solo por la ruta auditada `--rollback`, con orden literal separada del CLO (`AUTORIZO ROLLBACK PASO2C 4c`); no autorizado.

## 6. Huellas SHA-256 (bytes LF)

| Archivo | Bytes | SHA-256 |
|---|---|---|
| `PASO4C_PRE_Y_POST_SOLO_LECTURA.sql` | 27177 | `2c396cbac841a66334703cb59adfdf4ce1cb676f57bae6765bf07593a2682a19` |
| `PASO4C_EJECUCION_CRUDA.txt` | 30660 | `e5a1d0c6dab6c64f2166ba25144190e183610756ba5cee2c2926d543b3600521` |
| `PASO4C_REPORTE.md` | — | en un comentario del PR (no puede constar en sí mismo) |

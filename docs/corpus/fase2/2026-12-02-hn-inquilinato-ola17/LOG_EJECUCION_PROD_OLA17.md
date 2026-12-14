# Log de ejecución en producción · OLA 17 (`OLA17_LI_1966_01`) · 2026-12-09

**Proyecto:** `maya-lex-ia-pinel-hn` (ref `thgrhueckkjdutjvcufp`). **Ejecutó:** el CLO, localmente, con `out\ola17-linq\paquete\ejecutar_prod.ps1` (manifiesto `d6cd6dd651cca65106684bc7706466ea344f966b451346edb88750cf7b533daf`), pasos 0–3, paso 99 excluido. Esta sesión **no** ejecutó el script ni escribió en la base: solo archiva los logs que el CLO dejó en su equipo y los contrasta en solo lectura ([POST_AUDITORIA_PROD_OLA17.md](POST_AUDITORIA_PROD_OLA17.md)).

**Origen de los archivos:** `out/ola17-linq/prechequeo_inmediato_ola17.txt` (modificado 2026-12-09 17:32 hora local) y `out/ola17-linq/log_prod_ola17.txt` (17:34 hora local), no versionados.

**Limpieza aplicada (únicamente caracteres, ninguna cifra ni texto de contenido alterado):** el segundo log fue capturado por PowerShell con la página de códigos 850: los bordes de tabla (`┌ ─ ┬ ┐ │ ├ ┼ ┤ └ ┴ ┘`), la flecha `→` y el punto medio `·` aparecían como secuencias mojibake (p. ej. `ÔöîÔöÇ…`, `ÔåÆ`, `┬À`). Se revirtió la decodificación (UTF-8 leído como cp850) línea por línea; las líneas sin mojibake no se tocaron. **Una excepción irrecuperable:** en la línea 1 un separador (probablemente `—`) se había perdido en la captura como el carácter de control `0x1A`; se muestra como `?`. El primer archivo ya era texto ASCII legible y se transcribe tal cual.

**Verificación de contenido sensible (ambos archivos, antes de archivar):** 0 URI (`postgres://`, `http(s)://`), 0 contraseñas, 0 tokens/claves (`eyJ…`, `sbp_…`, `apikey`, `secret`), 0 correos. El único identificador de proyecto presente es el ref `thgrhueckkjdutjvcufp`, que no es una credencial. `DATABASE_URL` no figura (el script la pide oculta y borra las variables de sesión, como se ve al final del log).

## 1. Pre-chequeo inmediato (`prechequeo_inmediato_ola17.txt`)

```text
          ts_servidor          |   base   | total_filas | filas_ola17 | filas_ola18 | filas_ley_inquilinato | tabla_respaldo_existente |              md5_v2              |              md5_v3              | feature_flags_filas |     huella_feature_flags_md5     
-------------------------------+----------+-------------+-------------+-------------+-----------------------+--------------------------+----------------------------------+----------------------------------+---------------------+----------------------------------
 2026-12-09 23:32:29.457119+00 | postgres |       92413 |           0 |           0 |                     0 |                          | ad99a36b16681b09dc5a4a9f054422d6 | 014170b079719e734134dee986f7b28b |                   9 | d3ac8ca216813840e9ef9ed7f440a806
(1 row)
```

Coincide con la línea base de [PRECHEQUEO_PROD_OLA17.md](PRECHEQUEO_PROD_OLA17.md) y con la batería «ANTES»: 92,413 filas, 0 de OLA 17/OLA 18/`LEY_INQUILINATO`, sin tabla de respaldo, md5 v2/v3 y `feature_flags` sin cambios.

## 2. Log de la ejecución de los pasos 0–3 (`log_prod_ola17.txt`, limpiado)

```text
== OLA17 · HN:LEY_INQUILINATO ? PROD (thgrhueckkjdutjvcufp) ==
Plan OLA17 · OLA17_LI_1966_01 → prod (thgrhueckkjdutjvcufp):
  0. prod/00_precheck_y_respaldo_prod.sql  sha256 4dcdd7079840641d87509454af43d44e2a7a2d75991893f6bb6c60ad067962ec  [firma CLO verificada]
  1. prod/01_datos_prod.sql  sha256 762dfe7a7cbb9a19fbee7ada52ab17bfe9d9122ce52d52807251959d59f86090  [firma CLO verificada]
  2. prod/02_embeddings_prod.sql  sha256 2051f2523f6c7745aac9d66a34eb5637a13c19107f433ccc56cd12def3e2d160  [firma CLO verificada]
  3. prod/03_activacion_v5_prod.sql  sha256 47b7f4a7712af7e4e09be5d2b621a437483421a267cd86cb96a0db0862a288d7  [firma CLO verificada]
→ prod/00_precheck_y_respaldo_prod.sql
┌─────────┬───────────────────┐
│ (index) │ filas_respaldadas │
├─────────┼───────────────────┤
│ 0       │ '0'               │
└─────────┴───────────────────┘
→ prod/01_datos_prod.sql
→ prod/02_embeddings_prod.sql
→ prod/03_activacion_v5_prod.sql
┌─────────┬───────┬──────────┬──────────┬──────────────────┬─────────┬───────────┬───────────────┬────────┐
│ (index) │ filas │ visibles │ estado_v │ primary_vigentes │ context │ derogados │ con_embedding │ sha_ok │
├─────────┼───────┼──────────┼──────────┼──────────────────┼─────────┼───────────┼───────────────┼────────┤
│ 0       │ '100' │ '100'    │ 'V5'     │ '82'             │ '18'    │ '18'      │ '100'         │ '100'  │
└─────────┴───────┴──────────┴──────────┴──────────────────┴─────────┴───────────┴───────────────┴────────┘
OK: pasos completados.
Variables de sesión borradas.

```

Lectura: los cuatro SQL se ejecutaron en el orden del plan (0 → 1 → 2 → 3) con huellas SHA-256 y firma CLO verificadas; el paso 0 respaldó **0** filas (no había filas previas del instrumento); el paso 3 reporta 100 filas visibles en `V5`: 82 `primary_vigentes`, 18 `context`/`derogados`, 100 con embedding y 100 con `sha_ok`; cierre `OK: pasos completados.`. El paso 99 (reversión) no figura en el plan ejecutado.

## 3. Constancia del respaldo físico (Condiciones 4 y 5)

Según lo comunicado por el CLO, Supabase tiene confirmado para este proyecto un **respaldo físico diario** con marca **`09 Dec 2026 08:19:25 +0000 PHYSICAL`**, anterior a la ejecución (pre-chequeo 23:32:29 UTC). Esta sesión no tiene acceso al panel de Supabase ni a la API de respaldos, por lo que **no pudo verificarlo de forma independiente**: se archiva como constancia declarada por el CLO. Adicionalmente, el paso 0 creó la tabla `biblioteca_vectores_ola17_li_1966_01_backup` con 0 filas (guarda C9 del paquete), confirmada en la post-auditoría.

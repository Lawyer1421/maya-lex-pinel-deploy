# BITÁCORA DE EJECUCIÓN — OLA 18, PASOS 0 A 3 (`OLA18_JCA_1987_01`)

**Procedencia de esta bitácora.** La ejecución fue hecha **localmente por el CLO** en su PowerShell (`.\ejecutar_prod.ps1 -DesdePaso 0 -HastaPaso 3`), con project ref, frase de confirmación y `DATABASE_URL` tecleados por el CLO; este entorno (Claude Code) no ejecutó ninguna escritura y no vio la consola. Lo que sigue en «Salida reportada por el CLO» es la salida que el CLO comunicó, transcrita sin interpretarla. La **evidencia independiente** de que la ejecución ocurrió como se reporta son las verificaciones de solo lectura de la Fase C (`VERIFICACION_POSTCARGA_INTEGRIDAD_OLA18.md`). No se dispuso de un volcado crudo de la consola del CLO; si el Auditor lo exige, el CLO debe aportarlo.

## Vínculo con el pre-chequeo

`PRECHEQUEO_MINUTO_EJECUCION_OLA18.md` (SHA-256 `c2125aaf6c6c91369d920c2d8644f50dd85a6db534cb072db7fa900ddf482907`), sesión `BEGIN READ ONLY` con `now()` = `2026-12-11T02:44:51.697584+00:00` (sesión `2026-12-11T02:44:51Z`): 92,513 filas (100 de OLA 17, 0 de OLA 18), respaldo C9 con 92,513 filas, `buscar_biblioteca_v2` `ad99a36b…`, `buscar_biblioteca_v3` `014170b0…`, `feature_flags` 9 filas `d3ac8ca2…`. Todas las condiciones se cumplían antes de ejecutar.

## Salida reportada por el CLO (ejecución local en producción `thgrhueckkjdutjvcufp`, manifiesto `958d01232b62b2cb75b1a5203b5475443381f2295251a09df1684fbfac65a379`)

| Paso | Archivo | SHA-256 verificado | Resultado reportado |
|---|---|---|---|
| 0 | `prod/00_precheck_y_respaldo_prod.sql` | `30369dabb4853233162ca96fb48aa5a25aedc990aef8404713c647d319cceedd` | `filas_respaldadas: 0` |
| 1 | `prod/01_datos_prod.sql` | `e6b4975d90c000e412d96a5c4cf194ab400bf978a36f521ecad375eb3c8fd9c0` | completado |
| 2 | `prod/02_embeddings_prod.sql` | `4da3699563b9a90c821b239f1954dedf990509d3026d690d8ce7788016c92ef9` | completado |
| 3 | `prod/03_activacion_v5_prod.sql` | `3465690402f590b12d23a2fd94ee65cc05f47d1932b9a867307c80339f83d51a` | `filas = 145`, `visibles = 145`, `estado_v = V5`, `primary_vigentes = 133`, `context = 12`, `derogados = 12`, `con_embedding = 145`, `sha_ok = 145` |

Cierre reportado: `OK: pasos completados. Variables de sesión borradas.` Las cuatro huellas coinciden con las del manifiesto (verificadas también en disco por Claude Code antes de la ejecución: `manifiesto_paquete.json` = `958d0123…a379`).

## Constancias

- **Paso 99 no ejecutado.** El paso 99 del paquete (`prod/99_reversion_prod.sql`, sha256 `06fa69e0fcef8c158128733b9fa6cf00df1f19201823c00d564a2c482990fd28`) es la reversión `DELETE … WHERE ingest_batch = 'OLA18_JCA_1987_01'` y no se ejecutó (`-HastaPaso 3`). Tras la carga el lote sigue presente (145 filas), lo que corrobora que no se ejecutó. Las órdenes anteriores lo describían como `ANALYZE`/`REINDEX`; el archivo real es una reversión.
- **Tabla inocua del paso 0.** El paso 0 creó `public.biblioteca_vectores_ola18_jca_1987_01_backup` con 0 filas (el lote no existía), RLS activado y sin permisos para `anon`/`authenticated` según su propio script. Verificada después de la carga: existe y tiene 0 filas (`VERIFICACION_POSTCARGA_INTEGRIDAD_OLA18.md`). No es el respaldo de seguridad: ese es `biblioteca_vectores_backup_ola18_20261210` (C9, 92,513 filas).
- **Sin reversión automática**, sin cambios en `feature_flags`, `buscar_biblioteca_v2` ni `buscar_biblioteca_v3` (huellas intactas, ver verificación posterior).
- **Resultado confirmado de forma independiente** por Claude Code en solo lectura: 92,658 filas, 145 de OLA 18 (133 vigentes / 12 derogadas, V5, `sha_ok = 145`), 92,513 preexistentes con huellas idénticas a C9.

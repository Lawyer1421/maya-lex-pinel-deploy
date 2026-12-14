# PRECHEQUEO AL MINUTO DE EJECUTAR — OLA 18 (`OLA18_JCA_1987_01`)

Producción (`thgrhueckkjdutjvcufp`), una sesión `BEGIN READ ONLY`. Script: `PRECHEQUEO_MINUTO_EJECUCION_OLA18.sql`; salida cruda sin editar: `PRECHEQUEO_MINUTO_EJECUCION_OLA18_CRUDA.txt`. Cero escrituras. Precede a la ejecución local por el CLO de `ejecutar_prod.ps1 -DesdePaso 0 -HastaPaso 3`.

**`now()` exacto de la sesión: `2026-12-11T02:44:51.697584+00:00`** (cierre `02:44:57.199882+00:00`). `transaction_read_only` = `on`.

| Verificación | Esperado | Observado | Resultado |
|---|---|---|---|
| `biblioteca_vectores` filas | 92,513 | 92,513 (ids distintos 92,513) | OK |
| de OLA 17 (`OLA17_LI_1966_01`) | 100 | 100 | OK |
| de OLA 18 (por lote) | 0 | 0 | OK |
| de la ley JCA (por instrumento o `norm_id`) | 0 | 0 | OK |
| `biblioteca_vectores_backup_ola18_20261210` filas | 92,513 | 92,513 | OK |
| `buscar_biblioteca_v2` md5(prosrc) | `ad99a36b16681b09dc5a4a9f054422d6` | igual | OK |
| `buscar_biblioteca_v3` md5(prosrc) | `014170b079719e734134dee986f7b28b` | igual | OK |
| `feature_flags` filas | 9 | 9 | OK |
| `feature_flags` huella md5 | `d3ac8ca216813840e9ef9ed7f440a806` | igual | OK |
| Tabla del paso 0 `biblioteca_vectores_ola18_jca_1987_01_backup` | no existe (el paso 0 falla si existe) | no existe | OK |

Observaciones: el cliente devuelve solo el resultado de la última sentencia, por lo que `SHOW` y `SELECT now()` constan por los campos `transaction_read_only` y `now_inicio` de la misma transacción. El paso 0 del paquete crea una tabla de respaldo del lote que quedará vacía (el lote no existe aún); es inocua y el paso 1 exige que exista.

**Veredicto: todas las condiciones se cumplen; listo para la ejecución local por el CLO.** Esta verificación no autoriza ni ejecuta el paso 99 ni la carga.

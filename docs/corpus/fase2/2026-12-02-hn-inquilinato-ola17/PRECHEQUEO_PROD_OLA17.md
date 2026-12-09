# Pre-chequeo de producción · OLA 17 (`OLA17_LI_1966_01`) · solo lectura · 2026-12-09

**Naturaleza:** un único `SELECT` sobre producción; ninguna escritura, `feature_flags` intacto. Se ejecutó **antes** de cualquier orden de carga, como línea base inmediata previa al despliegue de los pasos 0–3 (el CLO decide el momento; si pasa tiempo o cambia algo, se repite).
**SQL exacto:** [PRECHEQUEO_PROD_OLA17.sql](PRECHEQUEO_PROD_OLA17.sql) · SHA-256 del archivo (LF, 0 CR): `ecc1a020f357cdf3743a64e69fd6e9d1dacae38ed594cd30de13ed9b6260097c` (la consulta se envió con el texto íntegro del archivo, comentarios incluidos).
**Proyecto:** `thgrhueckkjdutjvcufp` (producción, `maya-lex-ia-pinel-hn`). El ref **no se puede leer desde SQL**: es el proyecto al que se dirigió la llamada; `current_database()` devuelve el nombre de la base (`postgres`), igual en todos los proyectos de Supabase. La identidad del destino se corrobora además por el contenido (92,413 filas y los hashes propios de producción, distintos de staging: 1,449 filas y v2 `d03fce83…`).

## Salida cruda

**Corrida vigente (repetición, `2026-12-09 23:03:54.466639+00`)**, previa a la batería «ANTES» ([BATERIA_30_ANTES_PROD_OLA17.md](BATERIA_30_ANTES_PROD_OLA17.md)):

```json
[{"ts_servidor":"2026-12-09 23:03:54.466639+00","base":"postgres","total_filas":92413,"filas_ola17":0,"filas_ola18":0,"filas_ley_inquilinato":0,"tabla_respaldo_existente":null,"md5_v2":"ad99a36b16681b09dc5a4a9f054422d6","md5_v3":"014170b079719e734134dee986f7b28b","feature_flags_filas":9,"huella_feature_flags_md5":"d3ac8ca216813840e9ef9ed7f440a806"}]
```

Corrida anterior (`2026-12-09 22:50:29.90433+00`), mismos valores:

```json
[{"ts_servidor":"2026-12-09 22:50:29.90433+00","base":"postgres","total_filas":92413,"filas_ola17":0,"filas_ola18":0,"filas_ley_inquilinato":0,"tabla_respaldo_existente":null,"md5_v2":"ad99a36b16681b09dc5a4a9f054422d6","md5_v3":"014170b079719e734134dee986f7b28b","feature_flags_filas":9,"huella_feature_flags_md5":"d3ac8ca216813840e9ef9ed7f440a806"}]
```

## Contraste con lo exigido

| Verificación | Esperado | Observado | |
|---|---:|---:|:-:|
| Total de filas en producción | 92,413 | 92,413 | ✔ |
| Filas de `OLA17_LI_1966_01` | 0 | 0 | ✔ |
| Filas de `OLA18_JCA_1987_01` | 0 | 0 | ✔ |
| `md5(prosrc)` de `buscar_biblioteca_v2` | `ad99a36b16681b09dc5a4a9f054422d6` | `ad99a36b16681b09dc5a4a9f054422d6` | ✔ |
| `md5(prosrc)` de `buscar_biblioteca_v3` | `014170b079719e734134dee986f7b28b` | `014170b079719e734134dee986f7b28b` | ✔ |
| `feature_flags`: filas / huella | 9 / `d3ac8ca216813840e9ef9ed7f440a806` | 9 / `d3ac8ca216813840e9ef9ed7f440a806` | ✔ |
| Extra: filas del instrumento `LEY_INQUILINATO` (cubre las que copiaría el respaldo del paso 0) | 0 | 0 | ✔ |
| Extra: la tabla de respaldo `biblioteca_vectores_ola17_li_1966_01_backup` no existe (guarda del paso 0) | no existe | `null` | ✔ |

## Paquete local y simulación (mismo día)

- Paquete regenerado desde la rama: `manifiesto_paquete.json` = `d6cd6dd651cca65106684bc7706466ea344f966b451346edb88750cf7b533daf` (coincide carácter por carácter).
- `--simular` de producción, pasos 0–3 (paso 99 excluido): verde; huellas de los cuatro SQL verificadas y firma CLO verificada en cada uno.
- Script de producción: `out\ola17-linq\paquete\ejecutar_prod.ps1` (SHA-256 `fe8dfc6256618a7fda4663d127039bbb399602395de5116aa92e89abeb9b93fd`). Pide el ref, la frase `PROMOVER OLA17_LI_1966_01 A PROD` y `DATABASE_URL` oculta; no se ejecutó.

## Alcance

Este pre-chequeo **no sustituye** al paso 0 (respaldo C9): lo precede. Los pasos 0–3 están acotados al lote `OLA17_LI_1966_01` (y a las filas del instrumento `LEY_INQUILINATO` para el respaldo); ninguno condiciona su ejecución al total global de 92,413 filas, que se verifica aquí, en solo lectura, antes de ejecutar. Sin orden literal del CLO y sin dictamen favorable del Auditor DevOps no se ejecuta nada. 0 credenciales, 0 URI y 0 correos en este documento.

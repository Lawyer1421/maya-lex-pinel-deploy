# Informe de auditoría C6 · STAGING · OLA 17 · Ley de Inquilinato (`OLA17_LI_1966_01`)

**Fecha:** 2026-12-09 · **Naturaleza:** solo lectura (`SELECT`); Claude Code no escribió en ninguna base ni tocó `feature_flags` · **Destinatario:** Auditor DevOps (junto con la revisión C3/C4 de la OLA 18)
**Ejecución auditada:** pasos 0–4 de staging, corridos por el operador con el ejecutor (`OK: pasos completados`); paso 99 excluido. Manifiesto `d6cd6dd651cca65106684bc7706466ea344f966b451346edb88750cf7b533daf` (regenerado por Claude Code el 2026-12-09 desde la rama y coincidente; `--simular` verde antes de la ejecución).
**Consulta:** [C6_AUDITORIA_STAGING_SOLO_LECTURA.sql](C6_AUDITORIA_STAGING_SOLO_LECTURA.sql) (ejecutada por partes: el MCP devuelve solo el último resultado de un lote).

## 1. Resultados en staging (`aicakncgtuiiuomflkqj`)

| Verificación | Esperado | Observado | |
|---|---:|---:|:-:|
| Total de filas de `biblioteca_vectores` | 1,304 | 1,304 | ✔ |
| Filas del lote `OLA17_LI_1966_01` | 100 | 100 | ✔ |
| Residuales del borrador `OLA17_INQUILINATO_2026_12_02` | 0 | 0 (el paso 0 retiró las 91) | ✔ |
| Filas ajenas al lote | 1,204 | 1,204 | ✔ |
| Huella de las ajenas (md5 de `id‖hash_contenido` ordenado) | `50bb426151885f366c3a0ea492b8ed71` | `50bb426151885f366c3a0ea492b8ed71` (línea base del 2026-12-09, anterior a la ejecución) | ✔ |
| PRIMARY vigentes (`es_norma_vigente = true`, sin `rol`) | 82 | 82 | ✔ |
| Derogadas por CPC 921(5) (CONTEXT, sin `-TEXTO-1966`) | 9 | 9 | ✔ |
| Históricas `…-TEXTO-1966` | 9 | 9 | ✔ |
| `es_norma_vigente` true / false | 82 / 18 | 82 / 18 | ✔ |
| `revision_pendiente` false / true | 100 / 0 (V4, visibles) | 100 / 0 | ✔ |
| `estado_v = V4` | 100 | 100 | ✔ |
| Con embedding | 100 | 100 | ✔ |
| `sha256(contenido) = hash_contenido` | 100 | 100 | ✔ |
| `num_articulo_norm` distintos / nulos | 91 / 9 | 91 / 9 (las 9 históricas) | ✔ |

## 2. Producción (`thgrhueckkjdutjvcufp`) y `feature_flags`

| Verificación | Resultado |
|---|---|
| Filas de `biblioteca_vectores` | **92,413** (intacta) |
| Filas de lotes `OLA17%` / `OLA18%` / instrumento `LEY_INQUILINATO` | 0 / 0 / 0 |
| `feature_flags` producción | 9 filas, última modificación 2026-11-01 (anterior a este trabajo): sin filas nuevas ni cambios |
| `feature_flags` staging | 7 filas, última modificación 2026-09-28: sin cambios |
| Paso 99 | **No ejecutado**: el lote existe (100 filas) y la ejecución de staging lo excluyó |

Las consultas a producción fueron `SELECT` de conteo; no hay línea base previa de `feature_flags`, por lo que «sin cambios» se infiere de que `updated_at` es anterior al 2026-12-09.

## 3. Alcance y límites

- Se verifican conteos, clasificación, hashes e integridad; **no** se repitió el ensayo de recuperación por RPC (`resolver_articulo_exacto`, búsqueda semántica) sobre staging: eso lo cubrió el ensayo PGlite (43 comprobaciones). Puede añadirse en solo lectura si el Auditor lo pide.
- Los hashes de los SQL ejecutados son los del manifiesto (el ejecutor los verifica byte a byte antes de correr); Claude Code no tiene la salida del terminal del operador, solo su resumen.
- Las filas del lote siguen saliendo CONTEXT en la aplicación mientras R4 (registro en código) esté abierta.

## 4. Controles

0 credenciales y 0 correos en este informe y en los archivos del commit (escaneo del diff). Sin merge de #199 ni #200.

**Conclusión:** C6 cumplida sin hallazgos: staging coincide con lo firmado y producción y `feature_flags` siguen intactos.

## 5. Reverificación posterior y nota sobre `revision_pendiente`

- **Segunda lectura (2026-12-09, solo lectura):** staging 1,304 filas, borrador 0, lote 100, ajenas con huella `50bb426151885f366c3a0ea492b8ed71`, 0 filas OLA18; producción 92,413 filas, 0 filas de OLA17/OLA18, `feature_flags` 9 filas con última modificación 2026-11-01.
- **`revision_pendiente`:** las 100 filas del lote tienen `revision_pendiente = false` (0 en `true`), no `true`. Es lo correcto en V4: el paso 4 (`04_visibilidad_v4_staging.sql`) las hace visibles, y el pliego (D5(d)) exige `false` en las 100. Con `true` ninguna función de búsqueda las devolvería.
- **OLA 18 (preparación de staging 1–4, sin ejecutar):** el paquete regenerado en la rama da el manifiesto `958d01232b62b2cb75b1a5203b5475443381f2295251a09df1684fbfac65a379` (coincide carácter por carácter) y `--simular` de staging 1–4 pasa (firma verificada en el paso 4). Script: `out/ola18-ljca/paquete/ejecutar_staging.ps1` (frase: `PROMOVER OLA18_JCA_1987_01 A STAGING`).

# Informe de auditoría C6 · STAGING · OLA 18 · Ley de la Jurisdicción de lo Contencioso Administrativo (`OLA18_JCA_1987_01`)

**Fecha:** 2026-12-09 · **Naturaleza:** solo lectura (`SELECT`); Claude Code no escribió en ninguna base ni tocó `feature_flags` · **Destinatario:** Auditor DevOps (C3/C4 de OLA 18)
**Ejecución auditada:** pasos 1–4 de staging corridos por el operador (`OK: pasos completados`); paso 99 excluido. Manifiesto `958d01232b62b2cb75b1a5203b5475443381f2295251a09df1684fbfac65a379` (regenerado desde la rama y coincidente carácter por carácter; `--simular` verde antes de la ejecución).

## 1. Staging (`aicakncgtuiiuomflkqj`)

| Verificación | Esperado | Observado | |
|---|---:|---:|:-:|
| Total de filas | 1,449 | 1,449 | ✔ |
| Lote `OLA18_JCA_1987_01` | 145 | 145 | ✔ |
| Lote `OLA17_LI_1966_01` | 100 | 100 | ✔ |
| Borrador OLA 17 residual | 0 | 0 | ✔ |
| Filas ajenas a ambos lotes | 1,204 | 1,204 | ✔ |
| Huella de las ajenas | `50bb426151885f366c3a0ea492b8ed71` | `50bb426151885f366c3a0ea492b8ed71` | ✔ |
| PRIMARY vigentes (`es_norma_vigente = true`, sin `rol`) | 133 | 133 | ✔ |
| CONTEXT con `es_norma_vigente = false` | 12 | 12 | ✔ |
| `revision_pendiente` false / true | 145 / 0 | 145 / 0 | ✔ |
| `estado_v = V4` | 145 | 145 | ✔ |
| Con embedding / `sha256(contenido) = hash_contenido` | 145 / 145 | 145 / 145 | ✔ |
| Históricas `…-TEXTO-1987` (sin `num_articulo_norm`) | 9 | 9 | ✔ |
| `num_articulo_norm` distintos / nulos | 136 / 9 | 136 / 9 | ✔ |
| `materia` | `10_LEYES_REGLAMENTOS` (única) | `10_LEYES_REGLAMENTOS` (1 valor) | ✔ |
| Filas con instrumento ≠ `LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO`, jurisdicción ≠ `HN` o `fuente_tipo` ≠ `codigo` | 0 | 0 | ✔ |

## 2. Los 13 artículos superados (R3-JCA)

| Art. | Fila de número | `es_norma_vigente` | Tratamiento verificado |
|---|---|:-:|---|
| 1, 34, 45, 47, 76, 82, 100, 124 | PRIMARY | true | Redacción reformada (D.266-2013) + histórica `…-TEXTO-1987` (CONTEXT, `false`) |
| 66 | PRIMARY | true | Redacción literal del art. 211 del Código Tributario + histórica `…-TEXTO-1987` (`false`) |
| 4 | PRIMARY | true | **Texto original de 1987** con constancia `REFORMA_PENDIENTE_D161_2000` (R1-JCA), `TRUE_PRESUNTA` |
| 39, 50 | CONTEXT | **false** | Constancia `SUPERADO_TEXTO_VIGENTE_NO_DISPONIBLE` (R6-JCA); metadata `DEROGADO` |
| 94 | CONTEXT | **false** | Constancia `DEROGACION_EXPRESA_LJC` (art. 123 de la LJC, D.244-2003) |

**Precisión sobre «ninguno de los 13 como vigente»:** ningún texto superado figura como vigente **salvo el art. 4**, que por la decisión aprobada (R1-JCA) entra PRIMARY con la redacción de 1987 y su constancia de reforma pendiente. Los arts. 39, 50 y 94 son CONTEXT no vigentes; los otros nueve son vigentes con la redacción **reformada**, y su texto de 1987 queda como histórica no vigente.

## 3. Producción (`thgrhueckkjdutjvcufp`) y `feature_flags`

| Verificación | Resultado |
|---|---|
| Filas de `biblioteca_vectores` | **92,413** (intacta) |
| Filas de lotes `OLA17%` / `OLA18%` o de los instrumentos `LEY_INQUILINATO` / `LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO` | 0 |
| `feature_flags` | 9 filas; última modificación 2026-11-01 (sin cambios) |
| Paso 99 | No ejecutado |

## 4. Alcance y controles

- Verificados conteos, clasificación, hashes, materia, metadata de constancias y no regresión de OLA 17 y de las filas ajenas. **No** se repitió la recuperación por RPC (exacta y semántica) en staging: la cubrió el ensayo PGlite de 38 comprobaciones.
- Los hashes de los SQL ejecutados son los del manifiesto (el ejecutor los verifica antes de correr); Claude Code no vio la salida del terminal del operador, solo su resumen.
- Las filas salen CONTEXT en la aplicación mientras R4 (registro en código) siga abierta.
- 0 credenciales y 0 correos en este informe. Sin merge ni cierre de #200.

**Conclusión:** C6 de OLA 18 cumplida sin hallazgos; staging coincide con lo firmado, OLA 17 y las ajenas siguen intactas, y producción y `feature_flags` no cambiaron.

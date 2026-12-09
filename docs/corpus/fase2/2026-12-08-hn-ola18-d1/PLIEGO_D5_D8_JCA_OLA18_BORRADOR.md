# Pliego D5–D8 · OLA 18 · Ley de la Jurisdicción de lo Contencioso Administrativo (Decreto No. 189-87, La Gaceta No. 25,416, 31-dic-1987) · FIRMADO

**Estado:** D1–D8 FIRMADAS (2026-12-09, Abg. y Not. Fredy Omar Pinel Flores, CLO) · D1–D4 firmadas el 2026-12-08; D5–D8 firmadas hoy para el paquete `OLA18_JCA_1987_01` (manifiesto `958d01232b62b2cb75b1a5203b5475443381f2295251a09df1684fbfac65a379`, 145 filas) · Condiciones de ejecución: ninguna escritura sin orden expresa posterior del CLO; staging por orden del CLO; producción solo tras la auditoría de staging, la auditoría DevOps de C3/C4 y autorización expresa posterior; paso 99 sin autorizar
**Fecha:** 2026-12-09 · **Instrumento:** `HN:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO` · **Lote:** `OLA18_JCA_1987_01` · **Materia:** `10_LEYES_REGLAMENTOS`
**Antecedentes:** [pliego D1–D4 (firmadas)](PLIEGO_D1_D4_JCA_OLA18_BORRADOR.md) · [cotejo](REPORTE_COTEJO_D1_JCA_OLA18.md) · [R3-JCA](R3_JCA_BARRIDO.md)

> **Firma.** La línea **Estado** lleva la fórmula de firma que lee el ejecutor (`scripts/olas/ejecutar-sql.ts`), estampada por instrucción expresa del CLO el 2026-12-09. La firma **no ejecuta nada**: abre la posibilidad de que el operador corra los pasos con firma solo cuando el CLO lo ordene (§10). Solo lectura: no se ha escrito nada en ninguna base.

## 1. Resoluciones del CLO (2026-12-09)

- **`materia` = `10_LEYES_REGLAMENTOS`** para todo el lote (consulta READ ONLY a producción del 2026-12-08: no existe `04_ADMINISTRATIVO`; la LPA, la LGAP y Municipalidades usan este valor).
- **Estructura D5–D8, opción (a): 145 filas V5 = 133 PRIMARY + 12 CONTEXT** (§3), sujeta a la verificación del código tributario (§4).
- **Cotejo visual autorizado** de La Gaceta No. 33,336 (Decreto No. 266-2013), págs. 11–13 del PDF de FAOLEX (§5).
- Generador `scripts/olas/ola18-ljca.ts` y ensayo PGlite en modo LF (§6–§7).
- **Resoluciones del CLO sobre el reporte del commit `078d07e` (2026-12-09):** 145 filas aprobadas, sin componer texto por inferencia donde hay elisiones (arts. 39 y 50 permanecen CONTEXT hasta aportar La Gaceta); art. 66 PRIMARY literal; lectura de la pág. 14 del PDF ratificada retroactivamente; `.gitattributes` LF aprobado; testigo único a 130 ppi y literalidad «al acto impugnado» (art. 82 a) aprobados con la reserva documental.

## 2. Hallazgo H1-JCA

La copia de 2003 trae el texto original de 1987. El barrido [R3-JCA](R3_JCA_BARRIDO.md) halló **13 artículos superados** (D.266-2013: arts. 1, 34, 39, 45, 47, 76, 82, 100, 124; Código Tributario: 39, 50, 66; D.161-2000: 4(a); derogado el 94 por el art. 123 de la Ley sobre Justicia Constitucional). Cargarlos como vigentes con el texto de 1987 sería un error jurídico del mismo tipo que el H1 de la OLA 17.

## 3. Estructura aprobada

| Grupo | Artículos | Tratamiento | Filas |
|---|---|---|---:|
| Sin reforma conocida | los 123 restantes | PRIMARY vigente (`TRUE_PRESUNTA`), `revision_pendiente = false`, `vigente_desde = 1988-07-01` | 123 |
| Reformados con texto vigente | 1, 34, 45, 47, 76, 82, 100, 124 (D.266-2013) y 66 (Cód. Tributario art. 211) | PRIMARY con la redacción vigente **+** histórica `…:N-TEXTO-1987` (CONTEXT, `es_norma_vigente = false`, sin `num_articulo_norm`) | 9 + 9 |
| Art. 4(a) | 4 | PRIMARY con el texto original de 1987 y constancia `REFORMA_PENDIENTE_D161_2000` (R1-JCA) | 1 |
| Superados sin texto vigente | 39, 50 | CONTEXT (`es_norma_vigente = false`) con el texto de 1987 y constancia `SUPERADO_TEXTO_VIGENTE_NO_DISPONIBLE` (R6-JCA) | 2 |
| Derogado | 94 | CONTEXT derogado (LJC art. 123), texto íntegro | 1 |
| **Total** | | **PRIMARY 133 + CONTEXT 12** | **145** |

Constancias del dictamen D1–D4 incorporadas a la metadata (sin alterar el texto): art. 134 (supletoriedad actual: CPC 211-2006 y LPA 152-87), art. 101 (concordancia histórica con el art. 349 del Código Penal de 1983, D.144-83, hoy D.130-2017), erratas conservadas «lo daños» (art. 101) y «defensa previas» (art. 63), art. 136 (Gaceta 25,416; vigencia 1-jul-1988).

## 4. Verificación del Código Tributario en producción (READ ONLY, 2026-12-09)

El Código Tributario (Decreto No. 170-2016) **sí está cargado**: lote `OLA9_CTRIB_2024_01`, 215 filas visibles, todas vigentes, materia `08_TRIBUTARIO`. Su art. 211 (numeral 1) está en producción y se extrajo literalmente, pero **la fuente transcribe los arts. 39 y 50 con elisiones** («Esta caución no es requerida…», «Cuando no se fijare cuantía….», «Si el demandado…», «Presentada la demanda…»). La misma elisión consta en la copia consolidada SAR (corte 2019) que existe como fila legacy oculta (`mayalex_normativos:tributario_2016_a211`): **no hay en el corpus una versión completa**.

| Artículo | Resultado de la verificación | Consecuencia |
|---|---|---|
| 66 | Texto completo y literal: «Las defensas previas no suspenden el plazo para contestar la demanda. Sin embargo, la pieza principal de la demanda se debe mantener en suspenso hasta que el Órgano Jurisdiccional resuelva las defensas previas interpuestas.» | **Verificado.** PRIMARY con esa redacción (incluido en las 145 filas) |
| 39 | Primer párrafo reformado completo; párrafos 2 a 4 elididos | **No se promueve a PRIMARY**: la condición del CLO («si el texto del art. 211 está disponible») no se cumple |
| 50 | Párrafo segundo completo; primer párrafo elidido | **No se promueve a PRIMARY** por la misma razón |

Por tanto **el lote sigue en 145 filas (133 + 12), no en 147**. La alternativa de 147 filas exigiría componer los arts. 39 y 50 por inferencia (entender la elisión «…» como «sin cambio» y rellenarla con el texto del Decreto 266-2013 —art. 39— y de 1987 —art. 50—): es una decisión del CLO que **no** se tomó aquí; si se aprueba, se regenera el paquete (las huellas de §6 cambian).

## 5. Cotejo visual de La Gaceta No. 33,336 (Decreto No. 266-2013)

- **Fuente:** `hon219001.pdf` (FAOLEX), SHA-256 `ed9f0d9cd7da6f648a04abc7d021f067d81cc0efe8819ebef52066ca6ee4d5ea`, 16 págs.; el art. 4 del decreto (reformas a la Ley de la Jurisdicción de lo Contencioso Administrativo) está en las **págs. 12 y 13** del PDF (La Gaceta págs. A.30 y A.31) y termina en la **pág. 14** (primeras líneas del art. 124, La Gaceta A.32): se leyó también esa parte del art. 124, que cae fuera de las págs. 11–13 autorizadas, porque el artículo continúa allí.
- **Método:** lectura de las imágenes renderizadas a 130 ppi y transcripción de cada artículo palabra por palabra; la capa OCR del PDF (de mala calidad) se descartó. Texto y huella por artículo: [`JCA_reformas_texto_cotejado.json`](JCA_reformas_texto_cotejado.json) (LF, SHA-256 `01c8bc91570755c3147df4a4ccfaa719faafec54a4def993783e03aae9938b41`).
- **Resultado:** arts. 1, 34, 45, 47, 76, 82, 100 y 124 transcritos completos; los comienzos del art. 39 y del art. 4 del decreto coinciden con lo citado. Observaciones: (i) el art. 1 añade un segundo párrafo (exclusión de los entes sujetos a medios alternativos de resolución de disputas) y quita la coma de «general, de la Administración»; (ii) el art. 45 sustituye «Consejo de Ministros» por «Consejo de Secretarios de Estado» en el último párrafo; (iii) el art. 47 añade el literal d) (constancia de la DEI); (iv) el art. 82 a) se imprime «anulará total o parcialmente **al** acto impugnado», se conserva tal cual con la constancia `LITERAL_IMPRESO`; (v) el art. 100 sustituye los intereses comerciales de seis meses por el interés legal civil o mercantil hasta doce meses.
- **Limitaciones:** testigo único (escaneo de La Gaceta tal como lo publica FAOLEX); lectura hecha por Claude Code, no revisada por un segundo lector; imagen de 130 ppi con ruido. La vigencia de estas redacciones es presunta (R3-JCA: no se barrió La Gaceta posterior a 2014 ni existe consolidado oficial a la vista).

## 6. Huellas SHA-256 definitivas (verificadas en una exportación LF de la rama)

Generadas con `npx tsx scripts/olas/ola18-ljca.ts --ensayar`; repetidas sobre una exportación limpia de la rama (`git archive`) con huellas idénticas. Los archivos de entrada del directorio se fijan en LF (`.gitattributes`). El generador no escribe en ninguna base de datos.

| Destino | Paso | Archivo | Bytes | SHA-256 completo | Firma |
|---|---:|---|---:|---|---|
| staging | 1 | `01_insert_staging.sql` | 318,688 | `b0219e206ce81f1ec099d6cdbcc7222b4dae832874ce9a22f1c12bef01052345` | no |
| staging | 2 | `02_embeddings_staging.sql` | 560,255 | `9dd92c7029560ed9739929f49a4180f560f5ff0eeb33919fb3a93c807687413d` | no |
| staging | 3 | `03_verificacion_staging.sql` | 1,960 | `3b4d6ab086bfb5d03f7e02fec89f3f41f43a454faa82be592194f4e7133bbb5d` | no |
| staging | 4 | `04_visibilidad_v4_staging.sql` | 16,782 | `edeba3c090dfe3a5f8f3c8998c85decdc7107a3c6d10f0cfe9562d63417b493b` | **sí** |
| prod | 0 | `00_precheck_y_respaldo_prod.sql` | 1,540 | `30369dabb4853233162ca96fb48aa5a25aedc990aef8404713c647d319cceedd` | **sí** |
| prod | 1 | `01_datos_prod.sql` | 324,042 | `e6b4975d90c000e412d96a5c4cf194ab400bf978a36f521ecad375eb3c8fd9c0` | **sí** |
| prod | 2 | `02_embeddings_prod.sql` | 569,606 | `4da3699563b9a90c821b239f1954dedf990509d3026d690d8ce7788016c92ef9` | **sí** |
| prod | 3 | `03_activacion_v5_prod.sql` | 17,314 | `3465690402f590b12d23a2fd94ee65cc05f47d1932b9a867307c80339f83d51a` | **sí** |
| prod | 99 | `99_reversion_prod.sql` (solo por orden del CLO) | 495 | `06fa69e0fcef8c158128733b9fa6cf00df1f19201823c00d564a2c482990fd28` | **sí** |
| — | — | `manifiesto_paquete.json` | — | `958d01232b62b2cb75b1a5203b5475443381f2295251a09df1684fbfac65a379` | — |
| — | — | `rows.jsonl` | — | `c5e2ee9ef0009244dda53cb56117b92ced5c2cc4cd50db1d89074ca62581189a` | — |
| — | — | `ejecutar_staging.ps1` | — | `a41b342be5673423baf4cbe93d4c721516117dd3fe4fe0e0205cb77dd2fe8672` | — |
| — | — | `ejecutar_prod.ps1` | — | `a051fd6e3568aa045aed7488634c4cb604a0f2f9e60d768894522271e868db11` | — |
| — | — | texto de trabajo (`texto_sha256`) | — | `289a46381f784bfdb463939b3a488c18fd365b0e752fce353c29358994e1298c` | — |
| — | — | `manifiesto_articulos_V5.json` (versionado en esta carpeta) | — | `00ad58548440808bc61de4588b7678bfcda56723d7d532cce44490fc2184491b` | — |
| — | — | `JCA_D189-87_articulado_parrafos.txt` (mismo texto firmado de D2, con párrafos) | — | `4b027faa21113a696b63315310c603d5a70af4255d269f4c2322988226cec9af` | — |

No hay `staging/00`: staging no tiene borrador previo de la OLA 18. El paquete en sí (`out/ola18-ljca/paquete`) no se versiona: es regenerable. Estas huellas cambian si cambia cualquier decisión de §3 o §4.

## 7. Ensayo PGlite · superado: 38 comprobaciones

Registro local `out/ola18-ljca/paquete/ensayo_pglite.log`. Staging V4 (04 antes de 01 aborta; 01 y 02 idempotentes; 03 de solo lectura; el lote oculto no resuelve por la RPC exacta; postcondiciones: 145 filas, 133 PRIMARY vigentes, 12 CONTEXT no vigentes, 136 números distintos, 9 históricas sin número, 145 embeddings, hashes y materia correctos) y producción V5 (01 sin respaldo aborta; respaldo blindado; 01/02 idempotentes; 03 aborta si se altera el contenido de una fila vigente o de una histórica, o si una histórica se numera; 03 repetido aborta; barrido 1–136 por `resolver_articulo_exacto`: 133 vigentes y 39, 50, 94 no vigentes; ruta de `search.ts`: 133; barrido semántico con el embedding de cada una de las 145 filas: ninguna histórica ni no vigente; los 9 reformados llevan la redacción vigente y el art. 4 la original; guardián CLO → CONTEXT mientras R4 siga abierta; filas ajenas intactas; 99 ×2 retira el lote). Preguntas de muestra: art. 45 en la posición 1, art. 47 en la 9, art. 48 en la 11 de 20.

## 8. Decisiones D5–D8 y bloque de firma

| Decisión | Propuesta | Firma |
|---|---|---|
| D5 | Estructura de §3 (145 filas), materia `10_LEYES_REGLAMENTOS`, constancias de D1–D4, cotejo de §5, reservas de §9 | ☑ 2026-12-09 |
| D6 | Embeddings recalculados y SQL con las huellas completas de §6 | ☑ 2026-12-09 |
| D7 | Ensayo de §7; staging por carga limpia (no hay borrador que retirar) | ☑ 2026-12-09 |
| D8 | Producción 0–3 solo tras la auditoría de staging y con autorización expresa; paso 99 sin autorizar; PR de código R4 | ☑ 2026-12-09 |

**Firma estampada** por instrucción expresa del CLO el 2026-12-09 en la línea **Estado** (arriba). El bloque coincide con la fórmula que lee el ejecutor; no ejecuta nada.

## 9. Reservas

| Reserva | Texto | Estado |
|---|---|---|
| R1-JCA | Art. 4(a): redacción original de 1987; reforma del D.161-2000 pendiente de La Gaceta | Abierta |
| R2-JCA | Copia de la Corte (2003) con nota que cita La Gaceta 25,416; sin edición de La Gaceta; `vigente_desde = 1988-07-01` aprobado | Abierta |
| R3-JCA | Barrido parcial: sin La Gaceta del Código Tributario ni del D.161-2000 ni posterior a 2014; leyes ajenas al corpus no barridas | Abierta |
| R4 | Registro del instrumento en el código (PR posterior a la carga; mientras tanto las filas salen CONTEXT) | Abierta |
| R5-JCA | Supletoriedad (art. 134): constancia del dictamen; sin metadata adicional | Abierta |
| R6-JCA | Arts. 39 y 50 sin texto vigente completo (CONTEXT) | Abierta |

## 10. Condiciones de ejecución

1. La firma de este pliego **no autoriza ninguna escritura**; staging y producción siguen sin el lote.
2. Staging solo por orden expresa del CLO, y producción solo con autorización posterior a la auditoría de staging. El paso 99 queda sin autorizar. Claude Code no ejecuta SQL en ninguna base: el operador corre los `.ps1` desde la rama (el paquete se regenera con el generador; si un byte cambia, el ejecutor aborta).

*Pliego preparado por Claude Code el 2026-12-09 y firmado por el CLO el mismo día.*

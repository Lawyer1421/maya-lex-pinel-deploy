# Pliego D5–D8 · OLA 17 · Ley de Inquilinato (Decreto Legislativo No. 50, 24-ago-1966) · FIRMADO

**Estado:** D1–D8 FIRMADAS (2026-12-08, Abg. y Not. Fredy Omar Pinel Flores, CLO) · D1–D4 firmadas el 2026-12-02 en el expediente; D5–D8 firmadas hoy para el paquete `OLA17_LI_1966_01` (manifiesto `d6cd6dd651cca65106684bc7706466ea344f966b451346edb88750cf7b533daf`) · Condiciones de ejecución: ninguna escritura sin orden expresa posterior del CLO; staging por orden del CLO; producción solo tras la auditoría de staging, la auditoría DevOps de C3/C4 y autorización expresa posterior; paso 99 sin autorizar

**Resoluciones del CLO (2026-12-08, sobre el PR #200):** D5(a) aprobado con ajuste expreso (82 vigentes + 9 derogados por CPC 921(5) + 9 históricas `…-TEXTO-1966`); corte del art. 91 aprobado (276 caracteres); arts. 59 y 60 con doble registro no vigente aprobados; **R5-INQ aceptada con su alcance acotado** ([informe](R5_INQ_BARRIDO_POSTERIOR_1998.md)). El paquete V5 se regeneró desde una exportación LF limpia de la rama (`git archive`, sin conversión CRLF) y el ensayo PGlite volvió a superar **43 comprobaciones**: las huellas de §4 son las **definitivas** para esta versión de decisiones (idénticas a las de la primera corrida). D5–D8 firmadas el 2026-12-08 (línea **Estado**); cualquier cambio de decisión altera las huellas.

**Fecha de corte:** 2026-12-08 · **Instrumento:** `HN:LEY_INQUILINATO` · **Lote en staging (borrador):** `OLA17_INQUILINATO_2026_12_02` (91 filas, ocultas)
**Documentos hermanos:** [expediente firmado](EXPEDIENTE_OLA17_INQUILINATO.md) · [auditoría de staging](AUDITORIA_STAGING_OLA17.md) · [borrador de solicitud de producción](SOLICITUD_PRODUCCION_OLA17_BORRADOR.md)

> **Firma.** La línea **Estado** lleva la fórmula de firma que lee el ejecutor (`scripts/olas/ejecutar-sql.ts`), estampada por instrucción expresa del CLO el 2026-12-08. La firma **no ejecuta nada**: abre la posibilidad de que el operador corra los pasos con firma solo cuando el CLO lo ordene (§9). No cambia ningún texto ya firmado en el expediente.

## 0. Resumen

- La OLA 17 firmada el 2026-12-02 cargó en staging un **borrador de una sola pasada** (`01_staging_carga.sql`, `9e8c0d6b…`): 91 filas ocultas, sin vigencia declarada. **No es un lote V5/V4**: no sigue el esquema de las OLA 1 a 16 (ver §2).
- Para que en producción las búsquedas recuperen los artículos vigentes, las filas deben cargarse como V5 (visibles y vigentes) y el instrumento debe registrarse en el código (D8). El paquete V5 lo genera `scripts/olas/ola17-linq.ts`; este pliego lo define y consigna sus huellas y su ensayo (§4, §5), ya cumplidos antes de la firma.
- La auditoría de este borrador encontró **un punto que impide pasar el lote tal cual**: en los 9 artículos reformados por el Decreto 866 (21, 27, 28, 58, 59, 60, 68, 71 y 74), el texto cargado es la **redacción original de 1966**, no la reformada. Cargarlos como «vigentes» con la redacción superada sería un error jurídico (§2, H1).
- **Resultado del barrido R5-INQ:** el art. 921(5) del CPC (D.211-2006) **deroga expresamente** los arts. 59, 60, 61, 62, 63, 64, 66, 67 y 72 de esta ley. Por tanto el paquete es de **100 filas = 82 PRIMARY vigentes + 9 PRIMARY derogados (CONTEXT) + 9 históricas CONTEXT**, no «91 vigentes». Es un ajuste de la literalidad de D5(a), **aprobado por el CLO el 2026-12-08** (§6, D5(f)).
- **H0 (nuevo):** la fila del art. 91 del borrador contiene 17,786 caracteres porque arrastra el texto del D.866 completo; el generador la corta en «DECRETO NUMERO 866» (art. 91 = 276 caracteres). Corte **aprobado por el CLO el 2026-12-08** (§6, D5(g)).
- Reservas que **se conservan íntegras**: copias locales A y B sin testigo oficial; artefactos literales del art. 51 (`seren`, `articulo`, `desearen`); ningún artículo declara vigencia oficial (§7).

## 1. Antecedentes firmados (no se reabren)

| Pieza | Huella / dato | Estado |
|---|---|---|
| Paquete de borrador (91 filas) | `PAQUETE_OLA17_INQUILINATO.jsonl` · `17f03cc0ec4864769e359fe7115ac8057ade48a6d5f8f21b949b22539dd5377f` | usado para staging |
| SQL de carga en staging | `01_staging_carga.sql` · `9e8c0d6bdd7b41397ecbb1de77369fa635a25242b89648d00c5881066fcd48c6` | ejecutado el 2026-12-02 |
| Copia base A | `Ley del Inquilinato Corregida.pdf` · `5044510fee75b6f5622cef47e8ac5e0fe93c4aabc8a8ee2d40311c039b3aabf6` | sin testigo oficial |
| Copia de contraste B | `Ley de Inquilinato.pdf` · `f70c537b1ba455acc00f65309e64ff61b0dd753868d742b7a1622cef50545c92` | sin testigo oficial |
| Decisiones del CLO | I-1 e I-21 (texto de B); I-11 (texto de A); I-12 («o» de B); I-2 e I-7 (documentadas) | firmadas 2026-12-02 |
| Auditoría de staging | 91 filas, 91 artículos distintos, 91 embeddings de 384 dimensiones verificados, 0 visibles en la búsqueda pública | 2026-12-02 |

## 2. Hallazgos de la auditoría del borrador (propuesta de tratamiento)

Verificados el 2026-12-08 con consultas `SELECT` a staging y la lectura del paquete. Todos se tratan en el paquete V5 (§3) y en las decisiones D5–D8 firmadas (§6).

| # | Hallazgo | Gravedad | Tratamiento propuesto |
|---|---|---|---|
| **H1** | En los 9 artículos reformados por el Decreto 866 (21, 27, 28, 58, 59, 60, 68, 71, 74), `texto_trabajo` = texto original de 1966; la redacción reformada está en `texto_vigente_reforma_866` y **no se cargó**. | **Alta** | D5(a): para cada uno, fila PRIMARY con la redacción del D.866 (`es_norma_vigente = true`) y fila **histórica CONTEXT** con el texto de 1966 (`…:N-TEXTO-1966`, `es_norma_vigente = false`, `num_articulo_norm` vacío), como el patrón `…-TEXTO-2011` de la OLA 16. Total propuesto: **91 + 9 = 100 filas**. |
| H2 | `fuente_tipo = 'ley'`; en todas las filas V5 es `codigo` (la ruta exacta de la aplicación solo busca `codigo`). | Media | D5(c): `codigo`, como RLMUN y RRGM. |
| H3 | `fuente` = «Copias locales A y B (sin testigo oficial)»; las filas V5 llevan el nombre del instrumento. | Media | D5(c): «Ley de Inquilinato (Decreto Legislativo No. 50, 1966)»; la reserva de testigo va en `metadata.reservas`. |
| H4 | Metadata mínima (`estado`, `vigencia`, `norm_id`, `ola`, `reservas`): faltan `estado_v`, `pdf_sha256`, `article_sha256`, `constancias`, `motivo_rol`, `edicion_fuente`, `texto_origen`, `ordinal`, etc. | Media | D5(c): el esquema de metadata de las OLA 13 a 16. |
| H5 | `es_norma_vigente` NULL y `revision_pendiente = true` en las 91 (por diseño del borrador: «vigencia no declarada»). Con esa condición ninguna función de búsqueda las devuelve. | — | D5(d) y D8: ver el párrafo siguiente. |
| H6 | `id` de lote `OLA17_INQUILINATO_2026_12_02` (con fecha), distinto del patrón `OLAn_<SIGLA>_<año>_01`. | Baja | D7: ver la opción de recarga. |
| H7 | El instrumento no está registrado en el código (catálogo de identidad, detector, gate, guardianes). | Media | D8: PR de código posterior a la carga, como R4 de la OLA 16. Hasta entonces, las filas V5 salen CONTEXT en la aplicación (falla cerrado). |
| H8 | Art. 26, párrafo tercero (timbres): derogado por el D.131-98, art. 30, pero **impreso** en el texto. Art. 90: conserva el D.11/1965 «en su parte conducente», derogado después por el art. 22 del D.866 (I-2). | Media | D5(e): se conserva el texto literal impreso, con constancia `DEROGACION_PARCIAL` (art. 26, párr. 3) y `NOTA_DEROGACION` (art. 90) en la metadata, sin borrar texto. |

**Sobre `revision_pendiente` y la búsqueda en producción (H5).** Las funciones `buscar_biblioteca_v2`, `buscar_biblioteca_v3` y `resolver_articulo_exacto` exigen `revision_pendiente = false`; la búsqueda con solo vigentes exige además `es_norma_vigente = true`. Para que producción recupere los artículos, las filas deben entrar con `revision_pendiente = false`, `es_norma_vigente = true` (PRIMARY) y `num_articulo_norm` informado. Esa clasificación **no declara vigencia oficial**: es una presunción del CLO acotada en metadatos (`vigencia = TRUE_PRESUNTA`, igual que RLMUN) con `motivo_rol` y `reservas`. Las 9 históricas quedan `es_norma_vigente = false` y sin `num_articulo_norm`, así que no salen por número ni por la búsqueda de vigentes. Los controles que lo demuestran se definen y su resultado consta en §5 (ensayo superado).

## 3. El paquete propuesto

| Campo | Valor propuesto |
|---|---|
| `id` | `<lote>:LEY_INQUILINATO:<n>`; históricas `…:<n>-TEXTO-1966` |
| Filas | **100** = 82 PRIMARY vigentes + 9 PRIMARY derogados por el CPC 921(5) (CONTEXT) + 9 históricas CONTEXT (D5(a) + R5-INQ). Los arts. 59 y 60 son a la vez reformados por el D.866 y derogados por el CPC: su fila PRIMARY lleva la redacción del D.866 como CONTEXT derogado, y su histórica el texto de 1966 |
| `materia` | `02_CIVIL` (ya firmada en el borrador; se mantiene) |
| `coleccion` / `jurisdiccion` / `fuente_tipo` | `mayalex_normativos` / `HN` / `codigo` |
| `contenido` | texto firmado (art. 91 cortado en «DECRETO NUMERO 866», H0) del expediente, con las decisiones I-1, I-21, I-11, I-12; en los 9 reformados, el PRIMARY lleva la redacción del D.866 |
| `vigente_desde` | `NULL` en todas: ni la publicación del D.50 ni la del D.866 constan con fecha de La Gaceta (el número de Gaceta del D.866 está en blanco en la copia A). **No se inventan fechas.** |
| Enlaces | PRIMARY `version_anterior_id` → histórica; histórica `version_vigente_id` → PRIMARY |
| `reservas` | `R1-INQ`, `R2-INQ`, `R3-INQ` y `R5-INQ` (§7) en las 100 filas; `R3-INQ` además marca el art. 51 |
| `vigencia` | `TRUE_PRESUNTA` en los PRIMARY; `FALSE` en las históricas |
| Texto de las incidencias menores | I-13 a I-28 se conservan sin cambio de texto (ver `04_INCIDENCIAS_COTEJO.md`); no se «corrige» nada de B |

El **embedding** debe recalcularse: cambia el texto de 9 filas y se añaden 9; el modelo es el de todas las olas (`Xenova/multilingual-e5-small`, prefijo «passage: », 384 dimensiones, solo los primeros 512 tokens: el art. 51, de 17,786 caracteres, queda representado por su comienzo).

## 4. Huellas del manifiesto

Las del borrador están en §1. Las del paquete V5 las genera `scripts/olas/ola17-linq.ts` sobre `scripts/olas/paquete-ola.ts` (sin cambios en este), en un PR de código **sin escrituras en bases de datos**. Se consignan aquí con el SHA-256 completo que el ejecutor exige citar:

| Destino | Paso | Archivo | SHA-256 completo (definitivo) | Firma |
|---|---|---|---|---|
| staging | 0 | `00_retiro_borrador_staging.sql` (opción A de D7; guardas: lote nuevo ausente, 91 filas ocultas del borrador, ROW_COUNT=91) | `fa87a1052c38d3975cd1748c129fc8f67eebf9cf9a524f36ef6824c6c9da9396` | por orden del CLO |
| staging | 1 | `01_insert_staging.sql` | `10773bfa8304ed4efa6ad381d1add090ec0f231e93056d513db07e50334b5a7c` | no |
| staging | 2 | `02_embeddings_staging.sql` | `e4a6f5244ed047368f9f64af4eaa916e370dad1fd83a10178d1bb2105841aa74` | no |
| staging | 3 | `03_verificacion_staging.sql` | `f2fa211f21aa7b21266f9867358bebbd54879456c8d72601767edc4ea8002195` | no |
| staging | 4 | `04_visibilidad_v4_staging.sql` | `efe9947f1afa28cfd6e0996bc2d3987d6754980387a1b08cf0e09d660f433478` | **sí** |
| prod | 0 | `00_precheck_y_respaldo_prod.sql` | `4dcdd7079840641d87509454af43d44e2a7a2d75991893f6bb6c60ad067962ec` | **sí** |
| prod | 1 | `01_datos_prod.sql` | `762dfe7a7cbb9a19fbee7ada52ab17bfe9d9122ce52d52807251959d59f86090` | **sí** |
| prod | 2 | `02_embeddings_prod.sql` | `2051f2523f6c7745aac9d66a34eb5637a13c19107f433ccc56cd12def3e2d160` | **sí** |
| prod | 3 | `03_activacion_v5_prod.sql` | `47b7f4a7712af7e4e09be5d2b621a437483421a267cd86cb96a0db0862a288d7` | **sí** |
| prod | 99 | `99_reversion_prod.sql` (solo por orden del CLO) | `babd2043d8c13229f91ad53168ff512fb89c18567fe82f0bae2418de99fa89ea` | **sí** |
| — | — | `manifiesto_paquete.json` | `d6cd6dd651cca65106684bc7706466ea344f966b451346edb88750cf7b533daf` | — |
| — | — | `rows.jsonl` | `8cf084714e00e4d55ecb573d5ee007bd07e6215d584e7e3c2378ed61d863ef02` | — |
| — | — | `ejecutar_staging.ps1` | `96715ff7c765eeea673cf34a6936873aaf66b4bf8791c4e94198221fdb79e7d5` | — |
| — | — | `ejecutar_prod.ps1` | `fe8dfc6256618a7fda4663d127039bbb399602395de5116aa92e89abeb9b93fd` | — |
| — | — | texto de trabajo (`texto_sha256`) | `8206d49024844a00b91229f2f1d9535dbc2c4bd8acb16be0744940255afae63a` | — |
| — | — | `manifiesto_articulos_V5.json` (versionado en esta carpeta) | `88740bb485f29e8c7be988ed9760845cab6a22d5a74ebd9ac8fa77466810a51a` | — |

Generadas con `npx tsx scripts/olas/ola17-linq.ts --ensayar`; verificadas también sobre una exportación LF limpia de la rama (`git archive`), con huellas idénticas. El paquete en sí (`out/ola17-linq/paquete`) no se versiona: es regenerable. El generador no escribe en ninguna base de datos.

## 5. Ensayo requerido (PGlite, sin tocar ninguna base) · **superado: 43 comprobaciones**

Resultado del 2026-12-08 (registro local `out/ola17-linq/paquete/ensayo_pglite.log`): borrador cargado con su SQL real; el paso 0 aborta si una fila del borrador está visible o repetida; pasos 01–04 y prod 00–03 idempotentes y con guardas; barrido 1–91 por `resolver_articulo_exacto` (82 vigentes, 9 derogados); la ruta de `search.ts` devuelve 82; la búsqueda semántica solo-vigentes nunca devuelve históricas ni derogadas (2,000 resultados); art. 91 = 276 caracteres; guardián CLO → CONTEXT mientras R4 siga abierta; filas ajenas intactas; paso 99 ×2 retira el lote. Los puntos 1 y 3 siguientes se leen con la clasificación 82/18 en lugar de «91».


El generador se aceptó porque el ensayo superó, como mínimo:
1. **Conteos:** 100 filas = 91 PRIMARY + 9 históricas; 91 números distintos 1–91 resuelven 91 filas vigentes.
2. **R3-INQ (históricas):** ninguna de las 9 históricas sale por número, por la consulta exacta (`resolver_articulo_exacto`) ni por la búsqueda semántica con solo vigentes, ni siquiera con el embedding exacto de su propio texto; sin filtro de vigencia salen marcadas `false`.
3. **Recuperación en producción:** con `revision_pendiente = false` y `es_norma_vigente = true`, los 91 PRIMARY salen por la ruta exacta y por la semántica; con el borrador actual (`true`/NULL), 0 salen.
4. **Texto:** en los arts. 21, 27, 28, 58, 59, 60, 68, 71 y 74 el PRIMARY es la redacción del D.866 y su histórica la de 1966; el texto de los demás 82 coincide byte a byte con el firmado.
5. **Huellas:** hash de contenido, `article_sha256` y embedding verificados fila a fila; dos corridas dan las mismas huellas.
6. **No regresión:** `verificar-firmadas.ts` (16/16 hoy) pasa a **17/17** con el lote; las OLA 1 a 16 siguen idénticas.

## 6. Decisiones D5–D8 (firmadas)

**D5 · Clasificación y metadatos.**
- **(a)** *(aprobado por el CLO 2026-12-08)* Los 9 artículos reformados por el D.866: PRIMARY con la redacción reformada + histórica de 1966 (recomendado), o PRIMARY solo con el texto de 1966 más constancia (no recomendado: deja como «vigente» la redacción superada).
- **(b)** Presunción de vigencia: `TRUE_PRESUNTA` en los 91 PRIMARY, sin declararla oficial, **con la reserva R5-INQ**. Alternativa: no cargar a producción hasta tener testigo (la ley quedaría fuera de la búsqueda).
- **(c)** `fuente_tipo = codigo`, nombre de fuente del instrumento y metadata del esquema OLA 13–16 (H2–H4).
- **(d)** `revision_pendiente = false` en los 100.
- **(e)** Art. 26 (párr. 3) y art. 90: texto literal conservado con constancia, sin borrarlo (H8).
- **(f)** *Aprobado por el CLO 2026-12-08:* arts. 59, 60, 61, 62, 63, 64, 66, 67 y 72 derogados expresamente por el CPC 921(5): quedan como CONTEXT derogado con texto íntegro (no se borra), no como PRIMARY vigentes.
- **(g)** *Aprobado por el CLO 2026-12-08:* corte del art. 91 en «DECRETO NUMERO 866» (H0).

**D6 · Embeddings y SQL.** Recalcular (§3); los SQL de §4 con sus huellas completas; `prod/99_reversion_prod.sql` sin autorizar.

**D7 · Ensayo y staging.**
- Aceptar el ensayo de §5.
- **Opción A (recomendada):** reversión por lote del borrador en staging **solo por orden expresa del CLO** y carga limpia del paquete V5 con un `id` de lote nuevo (por ejemplo `OLA17_LI_1966_01`).
- **Opción B:** conservar el `id` del lote y actualizar las filas existentes con `UPDATE`. Cambia contenido, embeddings y metadata de las 91, y añade 9: es más invasiva que A y no se recomienda.
- Después, el operador ejecuta solo staging y Claude Code audita en solo lectura (§9 de este pliego).

**D8 · Producción y código.**
- Tras la auditoría de staging, producción pasos 0–3 **con autorización expresa posterior** del CLO (solicitud: [borrador](SOLICITUD_PRODUCCION_OLA17_BORRADOR.md)). Paso 99 solo por orden.
- Después: verificación de solo lectura (§10), versionado del SQL ejecutado en `docs/corpus/produccion-ejecutada/` y PR de código (R4) que registre `LEY_INQUILINATO` en el catálogo de identidad, el detector, el gate y los guardianes, y añada el lote a `verificar-firmadas.ts` (17).

## 7. Reservas

| Reserva | Texto | Estado |
|---|---|---|
| R1-INQ | Copias A y B sin testigo oficial; ni La Gaceta de 1966, 1979 y 1998 ni el CEDIJ están en el equipo | **Abierta.** Consta en la metadata de las 100 filas |
| R2-INQ | El número de La Gaceta del D.866 está en blanco en la copia A; el texto del D.131-98 solo se conoce por la cita en la copia A | **Abierta** |
| R3-INQ | Artefactos de B en el art. 51 (`seren`, `articulo`, `desearen`): conservados y marcados, sin corregir | **Abierta** |
| R4 | Registro del instrumento en el código | **Abierta**, PR posterior a la carga; mientras tanto las filas salen CONTEXT (falla cerrado) |
| R5-INQ | Barrido documental de reformas o derogaciones posteriores a 1998 ([informe](R5_INQ_BARRIDO_POSTERIOR_1998.md)). Encontró la derogación **expresa** de 9 artículos por el CPC 921(5) (ya aplicada en el paquete). **Limitado a las fuentes del equipo y del corpus**: no se vio La Gaceta ni el archivo del Congreso posterior a 1998 | **Aceptada por el CLO (2026-12-08)** con su alcance acotado; consta en la metadata de las 100 filas |

## 8. Decisiones para firma

| Decisión | Propuesta | Firma |
|---|---|---|
| D5 | **FIRMADA** · (a) **aprobado por el CLO**, con la clasificación 82 vigentes + 9 derogados CPC + 9 históricas (f); (g) corte del art. 91; (b) `TRUE_PRESUNTA` con R5-INQ; (c) `codigo`, nombre de fuente y metadata OLA 13–16; (d) `revision_pendiente = false`; (e) art. 26 y art. 90 con constancia | ☑ 2026-12-08 |
| D6 | **FIRMADA** · Embeddings recalculados y los SQL con las huellas completas de §4 | ☑ 2026-12-08 |
| D7 | **FIRMADA** · Ensayo de §5; carga en staging por la **opción A** (la que implementa el paquete: retiro del borrador por lote y carga limpia; la opción B no está generada) | ☑ 2026-12-08 |
| D8 | **FIRMADA** · Producción 0–3 solo tras la auditoría de staging y con tu autorización expresa; paso 99 sin autorizar; PR de código R4 | ☑ 2026-12-08 |

## 9. Condiciones de ejecución

1. La firma de este pliego **no ejecuta ninguna escritura**. Staging y producción siguen como están (staging: borrador oculto; producción: sin el lote) hasta que el CLO dé una orden expresa.
2. Cumplido antes de la firma: paquete generado (§4), ensayo superado (§5) y huellas completas.
3. Staging solo por orden expresa del CLO, y producción solo con la autorización posterior a la auditoría de staging.
4. El paso 99 queda sin autorizar. Claude Code no ejecuta SQL en ninguna base: el operador corre los `.ps1` en su terminal.

*Pliego preparado por Claude Code el 2026-12-08 a petición del CLO y firmado por el CLO el mismo día. Sin escrituras en bases de datos.*

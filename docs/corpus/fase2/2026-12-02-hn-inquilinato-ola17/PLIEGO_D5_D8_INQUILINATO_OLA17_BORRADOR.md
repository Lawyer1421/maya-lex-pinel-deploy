# Pliego D5–D8 · OLA 17 · Ley de Inquilinato (Decreto Legislativo No. 50, 24-ago-1966) · BORRADOR

**Estado:** BORRADOR · PENDIENTE DE REVISIÓN Y FIRMA DEL CLO · no autoriza ninguna escritura

**Fecha de corte:** 2026-12-08 · **Instrumento:** `HN:LEY_INQUILINATO` · **Lote en staging (borrador):** `OLA17_INQUILINATO_2026_12_02` (91 filas, ocultas)
**Documentos hermanos:** [expediente firmado](EXPEDIENTE_OLA17_INQUILINATO.md) · [auditoría de staging](AUDITORIA_STAGING_OLA17.md) · [borrador de solicitud de producción](SOLICITUD_PRODUCCION_OLA17_BORRADOR.md)

> **Advertencia de formato.** Este documento no contiene la fórmula de firma que lee el ejecutor (`scripts/olas/ejecutar-sql.ts`). Hasta que el CLO la escriba en la línea **Estado**, ningún paso con firma puede ejecutarse. Este pliego es una propuesta; no cambia ningún texto ya firmado en el expediente.

## 0. Resumen

- La OLA 17 firmada el 2026-12-02 cargó en staging un **borrador de una sola pasada** (`01_staging_carga.sql`, `9e8c0d6b…`): 91 filas ocultas, sin vigencia declarada. **No es un lote V5/V4**: no sigue el esquema de las OLA 1 a 16 (ver §2).
- Para que en producción las búsquedas recuperen los artículos vigentes, las filas deben cargarse como V5 (visibles y vigentes) y el instrumento debe registrarse en el código (D8). Hoy no existe ese paquete; **este pliego lo define y propone**, y su generación y ensayo son trabajo previo a la firma (§4, §5).
- La auditoría de este borrador encontró **un punto que impide pasar el lote tal cual**: en los 9 artículos reformados por el Decreto 866 (21, 27, 28, 58, 59, 60, 68, 71 y 74), el texto cargado es la **redacción original de 1966**, no la reformada. Cargarlos como «vigentes» con la redacción superada sería un error jurídico (§2, H1).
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

Verificados el 2026-12-08 con consultas `SELECT` a staging y la lectura del paquete. **Ninguno se ha corregido todavía.**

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

**Sobre `revision_pendiente` y la búsqueda en producción (H5).** Las funciones `buscar_biblioteca_v2`, `buscar_biblioteca_v3` y `resolver_articulo_exacto` exigen `revision_pendiente = false`; la búsqueda con solo vigentes exige además `es_norma_vigente = true`. Para que producción recupere los artículos, las filas deben entrar con `revision_pendiente = false`, `es_norma_vigente = true` (PRIMARY) y `num_articulo_norm` informado. Esa clasificación **no declara vigencia oficial**: es una presunción del CLO acotada en metadatos (`vigencia = TRUE_PRESUNTA`, igual que RLMUN) con `motivo_rol` y `reservas`. Las 9 históricas quedan `es_norma_vigente = false` y sin `num_articulo_norm`, así que no salen por número ni por la búsqueda de vigentes. Los controles que lo demuestran se definen en §5; su resultado aún no existe.

## 3. El paquete propuesto

| Campo | Valor propuesto |
|---|---|
| `id` | `<lote>:LEY_INQUILINATO:<n>`; históricas `…:<n>-TEXTO-1966` |
| Filas | **100** = 91 PRIMARY + 9 históricas CONTEXT (decisión D5(a)) |
| `materia` | `02_CIVIL` (ya firmada en el borrador; se mantiene) |
| `coleccion` / `jurisdiccion` / `fuente_tipo` | `mayalex_normativos` / `HN` / `codigo` |
| `contenido` | texto firmado del expediente, con las decisiones I-1, I-21, I-11, I-12; en los 9 reformados, el PRIMARY lleva la redacción del D.866 |
| `vigente_desde` | `NULL` en todas: ni la publicación del D.50 ni la del D.866 constan con fecha de La Gaceta (el número de Gaceta del D.866 está en blanco en la copia A). **No se inventan fechas.** |
| Enlaces | PRIMARY `version_anterior_id` → histórica; histórica `version_vigente_id` → PRIMARY |
| `reservas` | `R1-INQ`, `R2-INQ`, `R3-INQ` y `R5-INQ` (§7) en las 100 filas; `R3-INQ` además marca el art. 51 |
| `vigencia` | `TRUE_PRESUNTA` en los PRIMARY; `FALSE` en las históricas |
| Texto de las incidencias menores | I-13 a I-28 se conservan sin cambio de texto (ver `04_INCIDENCIAS_COTEJO.md`); no se «corrige» nada de B |

El **embedding** debe recalcularse: cambia el texto de 9 filas y se añaden 9; el modelo es el de todas las olas (`Xenova/multilingual-e5-small`, prefijo «passage: », 384 dimensiones, solo los primeros 512 tokens: el art. 51, de 17,786 caracteres, queda representado por su comienzo).

## 4. Huellas del manifiesto

Las del borrador están en §1. Las del paquete V5 **no existen todavía**: hay que generarlas con un generador nuevo sobre `scripts/olas/paquete-ola.ts` (sin cambios en este), por ejemplo `scripts/olas/ola17-linq.ts`, en un PR de código **sin escrituras en bases de datos**. Se completarán en esta tabla, con el SHA-256 completo que el ejecutor exige citar:

| Destino | Paso | Archivo | SHA-256 | Firma |
|---|---|---|---|---|
| staging | — | reversión del borrador `OLA17_INQUILINATO_2026_12_02` (opción A de D7) | *pendiente de generar* | por orden del CLO |
| staging | 1 | `01_insert_staging.sql` | *pendiente de generar* | no |
| staging | 2 | `02_embeddings_staging.sql` | *pendiente de generar* | no |
| staging | 3 | `03_verificacion_staging.sql` | *pendiente de generar* | no |
| staging | 4 | `04_visibilidad_v4_staging.sql` | *pendiente de generar* | **sí** |
| prod | 0 | `00_precheck_y_respaldo_prod.sql` | *pendiente de generar* | **sí** |
| prod | 1 | `01_datos_prod.sql` | *pendiente de generar* | **sí** |
| prod | 2 | `02_embeddings_prod.sql` | *pendiente de generar* | **sí** |
| prod | 3 | `03_activacion_v5_prod.sql` | *pendiente de generar* | **sí** |
| prod | 99 | `99_reversion_prod.sql` (solo por orden del CLO) | *pendiente de generar* | **sí** |
| — | — | `manifiesto_paquete.json`, `rows.jsonl`, `ejecutar_staging.ps1`, `ejecutar_prod.ps1` | *pendiente de generar* | — |

## 5. Ensayo requerido (PGlite, sin tocar ninguna base)

El generador no se acepta hasta que el ensayo supere, como mínimo:
1. **Conteos:** 100 filas = 91 PRIMARY + 9 históricas; 91 números distintos 1–91 resuelven 91 filas vigentes.
2. **R3-INQ (históricas):** ninguna de las 9 históricas sale por número, por la consulta exacta (`resolver_articulo_exacto`) ni por la búsqueda semántica con solo vigentes, ni siquiera con el embedding exacto de su propio texto; sin filtro de vigencia salen marcadas `false`.
3. **Recuperación en producción:** con `revision_pendiente = false` y `es_norma_vigente = true`, los 91 PRIMARY salen por la ruta exacta y por la semántica; con el borrador actual (`true`/NULL), 0 salen.
4. **Texto:** en los arts. 21, 27, 28, 58, 59, 60, 68, 71 y 74 el PRIMARY es la redacción del D.866 y su histórica la de 1966; el texto de los demás 82 coincide byte a byte con el firmado.
5. **Huellas:** hash de contenido, `article_sha256` y embedding verificados fila a fila; dos corridas dan las mismas huellas.
6. **No regresión:** `verificar-firmadas.ts` (16/16 hoy) pasa a **17/17** con el lote; las OLA 1 a 16 siguen idénticas.

## 6. Decisiones D5–D8 (propuestas)

**D5 · Clasificación y metadatos.**
- **(a)** Los 9 artículos reformados por el D.866: PRIMARY con la redacción reformada + histórica de 1966 (recomendado), o PRIMARY solo con el texto de 1966 más constancia (no recomendado: deja como «vigente» la redacción superada).
- **(b)** Presunción de vigencia: `TRUE_PRESUNTA` en los 91 PRIMARY, sin declararla oficial, **con la reserva R5-INQ**. Alternativa: no cargar a producción hasta tener testigo (la ley quedaría fuera de la búsqueda).
- **(c)** `fuente_tipo = codigo`, nombre de fuente del instrumento y metadata del esquema OLA 13–16 (H2–H4).
- **(d)** `revision_pendiente = false` en los 100.
- **(e)** Art. 26 (párr. 3) y art. 90: texto literal conservado con constancia, sin borrarlo (H8).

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
| R5-INQ | **No se ha hecho un barrido de reformas, derogaciones expresas o tácitas posteriores a 1998** (por ejemplo, por normas procesales o de arrendamiento posteriores). La presunción de vigencia de D5(b) descansa en esa reserva. Si el barrido encuentra otra norma, se detiene la carga y se reabre la D4 | **Abierta**. Recomendado cerrarla (o aceptarla expresamente) antes de la firma |

## 8. Decisiones para firma

| Decisión | Propuesta | Firma |
|---|---|---|
| D5 | (a) 91 PRIMARY + 9 históricas; (b) `TRUE_PRESUNTA` con R5-INQ; (c) `codigo`, nombre de fuente y metadata OLA 13–16; (d) `revision_pendiente = false`; (e) art. 26 y art. 90 con constancia | ☐ |
| D6 | Embeddings recalculados y los SQL con las huellas completas de §4 | ☐ |
| D7 | Ensayo de §5; opción A o B de la carga en staging | ☐ |
| D8 | Producción 0–3 solo tras la auditoría de staging y con tu autorización expresa; paso 99 sin autorizar; PR de código R4 | ☐ |

## 9. Condiciones de ejecución

1. Este pliego **no autoriza ninguna escritura**. Staging y producción siguen como están (staging: borrador oculto; producción: sin el lote).
2. Antes de la firma: generar el paquete (§4), pasar el ensayo (§5) y completar las huellas.
3. Staging solo por orden expresa del CLO, y producción solo con la autorización posterior a la auditoría de staging.
4. El paso 99 queda sin autorizar. Claude Code no ejecuta SQL en ninguna base: el operador corre los `.ps1` en su terminal.

*Borrador preparado por Claude Code el 2026-12-08 a petición del CLO. Sin escrituras en bases de datos.*

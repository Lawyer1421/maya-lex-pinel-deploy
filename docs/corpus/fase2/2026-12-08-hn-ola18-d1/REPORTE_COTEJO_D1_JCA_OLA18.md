# Informe de cotejo D1 · OLA 18 · Ley de la Jurisdicción de lo Contencioso Administrativo (D.189-87) · 2026-12-08

Solo lectura. Texto cotejado: [`JCA_D189-87_articulado_preliminar.txt`](JCA_D189-87_articulado_preliminar.txt), SHA-256 `01670c68ec00c0a6c5ec563036428ca029e2554912c7c2db9e4b8d91122c7d57` (lectura en LF). Fuente: PDF `10ab9ac8…1cf1d` (33 págs.).

## 1. Método

1. **Cotejo palabra por palabra, dos extractores independientes.** Se extrajo la capa de texto del PDF con un segundo extractor (pdf.js) y se comparó su secuencia de palabras (9,706 desde el «Artículo 1.») con la del texto preliminar (9,334 palabras), con resincronización ante cualquier diferencia.
2. **Controles estructurales por artículo:** numeración 1–136 consecutiva; terminación de cada artículo; secuencia de incisos; remisiones a artículos; menciones de decretos posteriores; caracteres anómalos, mayúsculas pegadas y palabras repetidas.
3. **Revisión visual de las 33 páginas** renderizadas (págs. 2 y 33 en la primera pasada; págs. 1 y 3–32 en la segunda, el mismo día).

## 2. Resultados

| Control | Resultado |
|---|---|
| Diferencias de palabras entre el PDF y el texto preliminar | **0.** Las 55 diferencias de la comparación son solo: encabezados de Título/Capítulo/Sección (descartados a propósito), marcas de pie de página (glifos sin unicode) y el superíndice de nota final |
| Artículos 1–136 | Presentes, consecutivos, sin duplicados ni saltos |
| Cortes truncados / texto de decretos posteriores anexo | **Ninguno** (todos los artículos terminan en puntuación; sin «Decreto N°» reformador anexo; el art. 136 cierra con la fecha de emisión) |
| Incisos | Secuencias correctas; el art. 3 usa `ch)` (letra «ch» del alfabeto español), no es error. El art. 52 menciona los incisos «a), b) y c)» y «ch)» del art. 51 |
| Remisiones internas | Todas ≤ 136. El art. 101 remite al «Artículo 349 del Código Penal» (norma externa; ver §3) |
| Errores de transcripción tipo OCR | **No detectados** (la copia es un PDF con texto nativo, no OCR). Erratas propias del original reproducidas tal cual: «lo daños y perjuicios» (art. 101), «defensa previas» (art. 63) |
| Revisión visual 33/33 | Coincide con el texto preliminar; **sin otras notas al pie, marginales ni fe de erratas** fuera de la capa de texto; solo la nota del art. 136 (La Gaceta 25,416). Al pie de cada página, un número de página repetido |

## 3. Hallazgos para el CLO

1. **Corrección al D1 de fuentes.** El diagnóstico D1 dijo que el art. 136 «no trae su nota» y que la copia no trae número de La Gaceta. **Era incorrecto:** la imagen de la página 33 muestra la nota al pie «Publicado en el Diario Oficial La Gaceta número **25416** de fecha **31 de diciembre de 1987**». Esa nota está dibujada sin mapa de caracteres, por eso la capa de texto no la recoge y mi extracción inicial no la vio. Se corrige el D1. Sigue siendo una **copia de la Corte Suprema (2003)**, no la edición de La Gaceta; el dato de la nota es un indicio, no un testigo oficial, y **no levanta R2-JCA** por sí solo.
2. **Art. 4(a) con la reforma de 2000 sin incorporar:** se confirma en la imagen (pág. 2) que la copia trae la redacción original. Reserva acotada en el pliego §3.
3. **Art. 101** remite al art. 349 del Código Penal, con numeración del Código Penal de la época (1983). No se modifica el texto; se puede añadir una constancia de «remisión a norma sustituida» si el CLO lo ordena (el Código Penal vigente es el de 2017, OLA 2).
4. **Art. 134** (supletoriedad del Código de Procedimientos Civiles y de la LOAT): el CPC (D.211-2006) derogó el Código de Procedimientos Civiles antiguo en gran parte. La relación queda para dictamen del CLO (R5-JCA); en la lista de normas derogadas por el CPC 921 que se conoce no figura esta ley.
5. **Limitación residual:** la revisión visual de las páginas 1 y 3–32 se hizo en mosaicos de cuatro páginas a baja resolución: sirve para descartar notas, marginales y fe de erratas, no para releer palabra por palabra contra la imagen (eso lo cubre la comparación de dos extractores, que solo prueba fidelidad a la capa de texto). Una errata impresa idéntica en el PDF se conserva por diseño.

## 4. Conclusión

Texto preliminar **conforme** con la capa de texto del PDF en los 136 artículos, sin cortes ni anexos. Listo para tu revisión de D1 y D2; ver la fórmula de firma en [`PLIEGO_D1_D4_JCA_OLA18_BORRADOR.md`](PLIEGO_D1_D4_JCA_OLA18_BORRADOR.md).

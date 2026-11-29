# Reporte preliminar · OLA 16 · Reglamento del Registro de Garantías Mobiliarias · diagnóstico de fuentes y cotejo D1

**Fecha:** 2026-11-28 · **Rama:** `feat/fase2-ola16-rrgm-cotejo-d1` · **Estado:** PRELIMINAR. Decisiones del CLO incorporadas (§6 fidelidad literal, §7 reserva R1-RRGM, §6 hallazgo colateral verificado); el expediente D1–D4 sigue pendiente

> **Alcance.** Diagnóstico de fuentes y cotejo OCR del texto base (D1). **No** decide vigencia (D4) ni clasificación, y **no escribe en ninguna base de datos**. Script: `scripts/olas/ocr-rrgm.ts`. Texto preliminar: [`RRGM_OLA16_articulado_preliminar.txt`](RRGM_OLA16_articulado_preliminar.txt).

## 0. Resumen

- **Texto base:** Acuerdo No. 2074-2010 (Secretaría de Finanzas, 21-dic-2010), publicado en **La Gaceta No. 32,466 del 14-mar-2011**, págs. A.9–A.17.
  - 28 artículos, numerados sin títulos ni capítulos.
  - Vigente desde su publicación (art. 28).
  - El Anexo A (formularios registrales, págs. 10–27 del escaneo) queda **fuera del articulado**.
- **Reforma:** Acuerdo No. 001-2020 (Finanzas, 08-ene-2020), publicado en **La Gaceta No. 35,166 del 4-feb-2020**, vigente desde su publicación (su art. 7). Es una reforma **parcial por literales** de los arts. 2, 5, 9 y 11 y de los formularios del Anexo A (§3).
- **Testigos del texto base: uno solo.**
  - Las tres copias en OneDrive y la del TSC en internet son **el mismo archivo**: SHA-256 `0af76a20…`, byte a byte.
  - No se halló ningún testigo independiente (§1).
- **Cotejo D1:**
  - tres lecturas OCR de la misma imagen;
  - voto palabra por palabra;
  - y, por haber un solo testigo, una **lectura de cotejo completa, renglón por renglón, contra la imagen**.
- **Correcciones:** 165 resoluciones verificadas contra la imagen. Entre ellas, **16 renglones que las tres lecturas perdieron** y 36 numerales o literales mal leídos.
- **Texto preliminar:** 28/28 artículos con sus literales en secuencia; SHA-256 (LF) `159bb86627cf64e3d0aa14c3e6d1ed4a6c08aa5a559e418a0d4dc34da83c2fd9`.
- **Verificaciones:** todas las remisiones internas y externas son coherentes, salvo **una del propio original** (art. 8(e) → «Artículo 2(h)»). Hay además otras lecturas impresas así en La Gaceta; con esa remisión suman siete. **Decisión del CLO: fidelidad literal**, como erratas editoriales de origen (§6).

## 1. Fuentes y testigos

| Fuente | Ubicación | SHA-256 | Uso |
|---|---|---|---|
| **La Gaceta 32,466** (escaneo, 27 págs., gris a 100 ppi, «HP PDF Formatter», 12-may-2011) | OneDrive `Email attachments/Documentos/CODIGOS/Reglamento del Registro de Garantías Mobiliarias.pdf` | `0af76a202a4c39069fe6aeacf5cbac4bd168b6a46ff5ee361a680739c190ae71` | **Base D1** (págs. 1–9 = A.9–A.17) |
| Copias de la misma | OneDrive `01_NOTARIA_PUBLICA/03_TRAMITES_ADMINISTRATIVOS/` y `Escritorio/…/PDF ALL/` | `0af76a20…`, idénticas | — |
| Copia del TSC | `tsc.gob.hn/web/leyes/Reglamento del Registro de Garantías Mobiliarias.pdf` | `0af76a20…`, **byte a byte la misma** | No es testigo independiente: el archivo local proviene de ahí |
| **La Gaceta 35,166**, Acuerdo 001-2020 (PDF nativo, InDesign, 7 págs.) | OneDrive `05_LEYES_Y_CODIGOS/Acuerdo_001-2020_Reforma_Reglamento_RGM_Gaceta_35166.pdf` | `d54d09691e8a3503ee7fd89973a9dd0e4307e971a3c567c5693f773c642c4b24` | Reforma (D4) y testigo **oficial** de los literales que reescribe |

**Búsqueda de testigos, sin resultado:**
- **OneDrive:** búsqueda completa por nombre; solo aparecen las copias anteriores.
- **CCIT:** el único PDF de la CCIT es un informe de operaciones del Registro (agosto de 2023), no el Reglamento.
- **FAOLEX** y el catálogo de la biblioteca del TSC: no tienen otra edición.
- **IAIP:** no se intentó, porque su portal está detrás de Cloudflare (lección de la OLA 15).

Testigos posibles para el CLO: la edición impresa de La Gaceta 32,466, el IAIP (descarga manual) o el Congreso Nacional y el CEDIJ.

## 2. Estructura del articulado base

| Págs. del escaneo (Gaceta) | Contenido |
|---|---|
| 1 (A.9), columna izquierda | Encabezado del Acuerdo, considerandos, «POR TANTO», «ACUERDA», título «Reglamento del Registro de Garantías Mobiliarias» y art. 1 |
| 1–9 (A.9–A.17) | Arts. 1–28, a dos columnas con raya vertical; epígrafe en negrita por artículo; literales (a)–(m) y numerales romanos (i)–(xiv) |
| 9 (A.17), al final | Firmas: Porfirio Lobo Sosa y William Chong Wong, Secretario de Finanzas |
| 10–27 | **Anexo A:** formularios registrales con sus instrucciones al reverso. El art. 27 los adopta como anexo; no son articulado |

**Arts. 1–28:**

| Arts. | Materia |
|---|---|
| 1 | Objeto |
| 2 | Definiciones, (a)–(m) |
| 3 | Acceso al Registro |
| 4 | Pago de derechos |
| 5 | Personas autorizadas |
| 6 | Procedimiento de inscripción |
| 7 | Responsabilidades del Registro |
| 8 | Búsqueda |
| 9–13 | Identificación del deudor garante y del acreedor garantizado |
| 14 | Descripción de los bienes |
| 15 | Información adicional |
| 16 | Razones de rechazo, (i)–(xiv) |
| 17 | Aviso de rechazo |
| 18 | Ineficacia |
| 19 | Modificación |
| 20 | Ejecución |
| 21 | Terminación de la ejecución |
| 22–23 | Cancelación |
| 24 | Prórroga |
| 25 | Búsqueda certificada |
| 26 | Derechos de registro (arancel fijado por el Instituto de la Propiedad) |
| 27 | Formularios |
| 28 | Vigencia |

## 3. Acuerdo 001-2020: qué reforma

| Art. del Acuerdo | Reforma en el Reglamento | Forma |
|---|---|---|
| 1 | **Art. 2**, literales (a), (d) y (l); **art. 9**, (a)(i) y (ii); **art. 11**, (a)(i) y (iii) | Nueva redacción de cada literal. Lo que no cambia se cita con «…». Motivos: DEI → «Administración Tributaria» (art. 195.2 del Código Tributario) y URSAC → **DIRRSAC** (PCM-055-2017) |
| 2 | **Art. 5**, literal (b) | Adición del «Formulario Registral de Cesión» |
| 3 | **Art. 9**, (a)(iii) | Adición: persona jurídica de otro tipo, identificada por su RTN |
| 4 | **Anexo A** | Cambios generales y específicos en los nueve formularios |
| 5–7 | — | Instrucción a la CCIT, coordinación, vigencia |

**Observaciones para D4:**
1. Todas las menciones de la DEI y de la URSAC del texto base (arts. 2, 9 y 11) caen dentro de los literales reformados: no queda ninguna sin actualizar.
2. El Acuerdo cita el **epígrafe del art. 9** como «Identificación del Deudor Garante – Comerciante Social, Asociación Civil **u Otro**». El original dice «… Comerciante Social o Asociación Civil». Es una reforma **implícita** del epígrafe, porque el art. 1 del Acuerdo no la enuncia. El del art. 11 no cambia.
3. El art. 7 del Acuerdo dice «el presente **Decreto**» (errata del Acuerdo).
4. El **art. 2(m)** sigue diciendo que el acceso se pide «al **Registro Mercantil de Francisco Morazán**». Desde el D.50-2016, que reformó el art. 47 de la LGM (OLA 15), el Registro lo administra el Instituto de la Propiedad, con la CCIT y el Registro Mercantil FM como centro asociado. Hay que decidir si el art. 2(m) se afecta (D4).
5. No se ha hecho el barrido de otras reformas de 2011 a 2026 (pendiente para D4).

## 4. Cotejo D1

**Método** (`scripts/olas/ocr-rrgm.ts`):
- Corte entre columnas por la raya vertical: 9/9 páginas.
- Cada columna a 300 ppi, con Tesseract `spa` en tres modos: psm 4, psm 6 y psm 6 sobre renglones reespaciados (como en la OLA 15).
- Voto por posición, alineando contra la lectura con más palabras reales:
  - **una omisión de dos lecturas solo gana frente a basura** sin letras ni cifras;
  - una palabra real que lee una sola lectura queda en conflicto.
- Sustitución por el vocabulario del corpus firmado.
- **Lectura de cotejo completa contra la imagen**: las 18 columnas, en mitades, renglón por renglón.

**Cifras:**

| Paso | Resultado |
|---|---|
| Posiciones votadas | 7,416: 6,616 unánimes, 633 por mayoría, 167 en conflicto |
| Conflictos | 123 de ruido (logotipo, recuadros, raya, transparencias del reverso) y 26 renglones con texto real, resueltos con la imagen |
| Sustituciones por vocabulario | 26 (tildes) |
| **Resoluciones verificadas contra la imagen** | **165**, con el motivo de cada una en el script. Las categorías siguientes se solapan: un renglón puede tener varios errores |
| — renglones perdidos por **las tres** lecturas | **16**, casi todos de tipo **condensado**, más apretados que el resto |
| — numerales y literales mal leídos o perdidos | 36: «(1)» por «(i)/(l)/(f)», «(6)» por «(b)», «(ú)» por «(ii)», «(xi)» por «(xiii)»… |
| — formas pegadas | 35: «Lainformación», «Sila», «delos», «Enel», «esono»… |
| — palabras perdidas o mal leídas | 29: «Un», «La», «ya», «a», «e», «o» como «0», «Gobiemo»… |
| — puntuación y rayas | 20 |
| — tildes | 14 |
| Encabezados «Artículo N.» | 28/28, en orden |
| Literales y numerales | En secuencia en los 28 artículos, salvo la anomalía impresa del art. 13 (§6) |

**Lecciones** (amplían las de la OLA 15):
- **Con un solo testigo, el voto entre lecturas de la misma imagen no basta.** Las tres lecturas comparten puntos ciegos:
  - renglones condensados enteros;
  - el artículo «Un» tras «(c)»;
  - numerales romanos leídos igual de mal por dos lecturas («(xi)» por «(xiii)»).

  La lectura de cotejo completa es obligatoria.
- **El separador automático de formas pegadas daña palabras válidas** que no están en el corpus («subsecuente» → «sub se cuente»). Se desactivó, porque todas las formas pegadas quedaron resueltas explícitamente.
- **El guion de fin de renglón puede ser el de un compuesto impreso** («información adicional-⏎acreedores», como «adicional-bienes»). Se conserva cuando ambos lados son palabras y la unión no lo es.

## 5. Verificaciones

**Cifras:**
- **Números de inscripción y de identificación:**
  - 16 dígitos para la inscripción inicial (4 + 2 + 2 + 7 + 1);
  - 14 para el RTN;
  - 13 para la identidad (4 + 4 + 5);
  - 10 para la URSAC (4 + 6).

  Cada desglose suma su total.
- **Horario y plazos:**
  - ventanillas de 8:00 A.M. a 5:00 P.M.;
  - presentación electrónica las 24 horas del día;
  - cancelación por el acreedor en 15 días;
  - prórroga en los 6 meses previos, por 5 años.
- **Otras cifras:**
  - el Código de Serie **Windows 1252**;
  - los **Decretos 62-2004** (Ley del Registro Nacional de las Personas) y **208-2003** (Ley de Migración y Extranjería);
  - la Ley publicada el **28 de enero de 2010** (coincide con La Gaceta 32,125 de la OLA 15).

**Remisiones internas:** todas las detectadas («Artículo N(…) de este Reglamento»). Todas apuntan a un artículo existente y, cuando citan literal, a uno que existe. Las de número romano (11(a)(ii), 12(a)(ii)) también existen. **Excepción del original:** el art. 8(e) remite al «Artículo **2(h)**» para los bienes con número de serie, pero 2(h) define «Registro»; la definición está en **2(i)**, que es la que cita correctamente el art. 14(d). Se conserva y se informa.

**Remisiones a la Ley** (contra el texto de la LGM firmado en la OLA 15):

| Artículo de la LGM | Tema |
|---|---|
| 42(5) | Registro automatizado, mínima calificación, documentos adjuntos |
| 43 | Legitimación para inscribir |
| 44 | Formulario registral |
| 44(2) | Descripción genérica o específica |
| 44(4) | Bienes por incorporación o destino |
| 45 | Vigencia de la inscripción |
| 49 | Solicitudes ante el Registro |
| 58 | Procedimiento de ejecución |
| 61 | Terminación de la ejecución |
| 71 | Cancelación |
| 85 | Reglamento |
| **17(6)(d)** | «Presente el formulario registral de terminación de la garantía mobiliaria» |

**Todas coherentes.**

## 6. Para la decisión del CLO: lecturas impresas así en La Gaceta 32,466

Se reproducen tal como se publicaron. Son posibles erratas del original, no del OCR:

| Renglón | Artículo | Impreso | Posible lectura correcta |
|---|---|---|---|
| 2i22 | 2(k)(i) | «la secuencia **de de** la inscripción» | «la secuencia de la inscripción» |
| 2i31 | 2(l) | «el número asignado **una** asociación civil» | «asignado **a** una asociación civil» |
| 3d34 | 6(d) | «(ICANN). **1252.** El Registro…» | sin el «1252.» suelto |
| 6i03 | 13 | literales **(a), (b), (c), (a), (d)** | (a)–(e) |
| 7d31 | 19(b) | «los **Artículo** 9 al 13» | «los Artículos 9 al 13» |
| — | 8(e) | «Artículo **2(h)**» | «Artículo 2(i)» |
| 6i28 | 14(b) | «y el nombre **el** propietario» | «del propietario» |

**Decisión del CLO (2026-11-28): fidelidad literal.** Las siete lecturas de esta tabla se conservan **tal como las publicó La Gaceta 32,466**. Eso incluye la secuencia de literales (a), (b), (c), (a), (d) del art. 13 y la remisión del art. 8(e) al «Artículo 2(h)». Quedan anotadas como **erratas editoriales de origen**, y en la matriz cada una llevará su constancia con la lectura probable. **No hay fe de erratas:** el texto preliminar `159bb866…` no cambia.

**Hallazgo colateral, OLA 15: verificado contra la imagen (2026-11-28).**
- **Texto firmado:** el art. 42(5) de la LGM (`84effbdb…`, fila `OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:42`, en producción) dice «que se limitará únicamente **. ala** verificación».
- **Imagen:** La Gaceta 32,125 (testigo base, `dc919517…`, pág. 11, columna derecha, recorte a 300 ppi) imprime «que se limitará únicamente **a la** verificación», sin punto suelto y con «a la» separado.
- **Conclusión:** se **confirma un residuo de OCR** que pasó el D1 de la OLA 15. La lectura de esa página ya traía «ala verificación».
- **Es el único caso del patrón:** un barrido del texto firmado no encontró ningún otro punto suelto entre palabras.
- **Candidato a expediente separado** (corrección «C3 · LGM art. 42»), con su propio dictamen, respaldo, ensayo y firma del CLO, porque cambia el contenido y la huella de una fila firmada y en producción. No se toca nada en esta rama.

## 7. Riesgo residual y pendientes antes del expediente D1–D4

- **Reserva `R1-RRGM`: testigo único (aprobada por el CLO, 2026-11-28; equivale a la R1 de la OLA 15).**
  - El texto D1 descansa en un solo escaneo de La Gaceta 32,466 a 100 ppi (`0af76a20…`), del que la copia del TSC es el mismo archivo.
  - Las omisiones de renglones, palabras y numerales quedaron resueltas con la lectura de cotejo completa, pero **pueden quedar diferencias finas** (una coma, una tilde) en renglones no marcados.
  - La reserva se levanta cotejando con un segundo testigo independiente (Gaceta impresa, IAIP o Congreso Nacional).
- **D2:** decidir si el texto lleva los epígrafes (sí, como la LGM) y cómo se presentan los literales.
- **D3:** consolidar con el Acuerdo 001-2020:
  - nueva redacción de los literales 2(a), (d) y (l), 9(a)(i)–(iii) y 11(a)(i) e (iii);
  - adición en 5(b);
  - epígrafe implícito del art. 9.

  El texto oficial es el de La Gaceta 35,166, de capa nativa, sin OCR.
- **D4:**
  - vigencia (texto base desde el 14-mar-2011; reforma desde el 4-feb-2020);
  - barrido de otras reformas de 2011 a 2026;
  - efecto del D.50-2016 sobre el art. 2(m) (Registro Mercantil de Francisco Morazán);
  - versiones históricas de los literales reformados (como el art. 47 de 2010 en la OLA 15).
- **Identidad en el código:** el Reglamento necesitará su propio instrumento (p. ej. `REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS`). Ese PR de código cerraría también el hallazgo **B-R7-RGM** de la OLA 15.

## 8. Archivos

| Archivo | SHA-256 | Contenido |
|---|---|---|
| `RRGM_OLA16_articulado_preliminar.txt` | `159bb86627cf64e3d0aa14c3e6d1ed4a6c08aa5a559e418a0d4dc34da83c2fd9` (LF) | 28 líneas, una por artículo |
| `scripts/olas/ocr-rrgm.ts` | — | OCR, voto, `RESOLUCIONES` (165, con motivo), `RUIDO` y construcción del texto |
| `out/ola16-rrgm/ocr/` (no versionado) | — | Imágenes por columna, TSV de las tres lecturas, `renglones.txt` (marca `*` en los resueltos), `cotejo.json` y hojas de conflictos |
EOF
# Reporte preliminar · OLA 16 · Reglamento del Registro de Garantías Mobiliarias · diagnóstico de fuentes y cotejo D1

**Fecha:** 2026-11-28, actualizado 2026-11-29 · **Rama:** `feat/fase2-ola16-rrgm-cotejo-d1` · **Estado:** PRELIMINAR. Decisiones del CLO incorporadas (§6 fidelidad literal, §6 hallazgo colateral verificado). **Reserva R1-RRGM levantada** por cotejo de doble testigo (§4 bis, §7). El expediente D1–D4 sigue pendiente

> **Alcance.** Diagnóstico de fuentes y cotejo OCR del texto base (D1). **No** decide vigencia (D4) ni clasificación, y **no escribe en ninguna base de datos**. Script: `scripts/olas/ocr-rrgm.ts`. Texto preliminar: [`RRGM_OLA16_articulado_preliminar.txt`](RRGM_OLA16_articulado_preliminar.txt).

## 0. Resumen

- **Texto base:** Acuerdo No. 2074-2010 (Secretaría de Finanzas, 21-dic-2010), publicado en **La Gaceta No. 32,466 del 14-mar-2011**, págs. A.9–A.17.
  - 28 artículos, numerados sin títulos ni capítulos.
  - Vigente desde su publicación (art. 28).
  - El Anexo A (formularios registrales, págs. 10–27 del escaneo) queda **fuera del articulado**.
- **Reforma:** Acuerdo No. 001-2020 (Finanzas, 08-ene-2020), publicado en **La Gaceta No. 35,166 del 4-feb-2020**, vigente desde su publicación (su art. 7). Es una reforma **parcial por literales** de los arts. 2, 5, 9 y 11 y de los formularios del Anexo A (§3).
- **Testigos del texto base: dos, independientes.**
  - Las tres copias en OneDrive y la del TSC en internet son **el mismo archivo**: SHA-256 `0af76a20…`, byte a byte (testigo base).
  - **Segundo testigo (hallado el 2026-11-29):** el escaneo que publica la CCIT, operadora del Registro, `6ddef96e…`. Es otro escaneo de la misma impresión, a 150 ppi y en color (§1).
- **Cotejo D1:**
  - tres lecturas OCR de la misma imagen;
  - voto palabra por palabra;
  - y, por haber un solo testigo, una **lectura de cotejo completa, renglón por renglón, contra la imagen**.
- **Correcciones:** 167 resoluciones verificadas contra la imagen. Entre ellas, **16 renglones que las tres lecturas perdieron** y 36 numerales o literales mal leídos.
- **Cotejo de doble testigo (§4 bis):**
  - 6,984 palabras del texto preliminar contra tres lecturas OCR del testigo CCIT; 6,813 (97.55 %) quedan confirmadas literalmente;
  - las 171 restantes se explican todas: 49 se examinaron en recortes de ambas imágenes y 122 son errores mecánicos del OCR del testigo;
  - **4 palabras corregidas** (en 4 renglones): «específica» (art. 14) y «fisica», sin tilde, como está impreso (arts. 9, 10 y 12).
- **Texto preliminar:** 28/28 artículos con sus literales en secuencia; SHA-256 (LF) `a2c75b4f6c056432c6e10795720411a23be8f9808c2fbf204e103b1b2c146b52` (sustituye a `159bb866…`).
- **Verificaciones:** todas las remisiones internas y externas son coherentes, salvo **una del propio original** (art. 8(e) → «Artículo 2(h)»). Hay además otras lecturas impresas así en La Gaceta; con esa remisión suman siete. **Decisión del CLO: fidelidad literal**, como erratas editoriales de origen (§6).

## 1. Fuentes y testigos

| Fuente | Ubicación | SHA-256 | Uso |
|---|---|---|---|
| **La Gaceta 32,466** (escaneo, 27 págs., gris a 100 ppi, «HP PDF Formatter», 12-may-2011) | OneDrive `Email attachments/Documentos/CODIGOS/Reglamento del Registro de Garantías Mobiliarias.pdf` | `0af76a202a4c39069fe6aeacf5cbac4bd168b6a46ff5ee361a680739c190ae71` | **Base D1** (págs. 1–9 = A.9–A.17) |
| Copias de la misma | OneDrive `01_NOTARIA_PUBLICA/03_TRAMITES_ADMINISTRATIVOS/` y `Escritorio/…/PDF ALL/` | `0af76a20…`, idénticas | — |
| Copia del TSC | `tsc.gob.hn/web/leyes/Reglamento del Registro de Garantías Mobiliarias.pdf` | `0af76a20…`, **byte a byte la misma** | No es testigo independiente: el archivo local proviene de ahí |
| **La Gaceta 32,466**, escaneo publicado por la **CCIT** (9 págs. = A.9–A.17, color, 150 ppi, 610 × 935 pt, «MergerPdf.dll») | `ccit.hn/ley-de-garantias-mobiliarias`, botón «Reglamento del Registro» (`ccit.hn/_files/ugd/7ccb0d_d8abc8796cad4e0ba69e61f98d3878de.pdf`); copia local `out/ola16-rrgm/web_barrido/RRGM_CCIT.pdf` | `6ddef96e1a76e5afb3e7ae6c313406a53acb1caf7d650cfb22bce665a5e1cabc` | **Segundo testigo** (§4 bis): otro escaneo de la misma impresión, otro encuadre |
| **La Gaceta 35,166**, Acuerdo 001-2020 (PDF nativo, InDesign, 7 págs.) | OneDrive `05_LEYES_Y_CODIGOS/Acuerdo_001-2020_Reforma_Reglamento_RGM_Gaceta_35166.pdf` | `d54d09691e8a3503ee7fd89973a9dd0e4307e971a3c567c5693f773c642c4b24` | Reforma (D4) y testigo **oficial** de los literales que reescribe |

**Búsqueda de testigos:**
- **OneDrive:** búsqueda completa por nombre; solo aparecen las copias anteriores.
- **CCIT:** la primera búsqueda (2026-11-28) solo halló un informe de operaciones del Registro (agosto de 2023). En el barrido D3/D4 (2026-11-29) apareció el **segundo testigo**: la página de la CCIT sobre la LGM enlaza su propio escaneo del Reglamento (fila de arriba).
- **FAOLEX** y el catálogo de la biblioteca del TSC: no tienen otra edición.
- **IAIP:** no se intentó, porque su portal está detrás de Cloudflare (lección de la OLA 15).

Con el testigo de la CCIT ya no hace falta otro para el D1. Quedan como fuentes adicionales la edición impresa de La Gaceta 32,466, el IAIP (descarga manual) o el Congreso Nacional y el CEDIJ.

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
| **Resoluciones verificadas contra la imagen** | **167** (165 de la lectura de cotejo y 2 nuevas del cotejo de doble testigo, §4 bis), con el motivo de cada una en el script. Las categorías siguientes se solapan: un renglón puede tener varios errores |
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

## 4 bis. Cotejo de doble testigo (2026-11-29): levantamiento de la reserva R1-RRGM

**Orden del CLO (2026-11-29):** cotejar carácter por carácter el texto preliminar contra el escaneo de la CCIT y resolver cada discrepancia frente a ambas imágenes.

**Método** (`scripts/olas/cotejo-rrgm.ts`, que reutiliza el OCR de `ocr-rrgm.ts` con otra fuente):
- El testigo CCIT pasa por el mismo OCR que la base: corte de columnas por la raya (9/9 páginas), 300 ppi y tres lecturas (psm 4, psm 6, renglones). Encabezados «Artículo N.» hallados: 28/28 en cada lectura.
- Por artículo, el texto preliminar se alinea palabra por palabra con cada lectura del testigo. Una palabra queda **confirmada** solo si alguna lectura del testigo da **exactamente** la misma forma: letras, mayúsculas, tildes y puntuación pegada.
- Cada palabra no confirmada se clasifica. Las que no son un error mecánico ya conocido del OCR se examinan en **recortes del mismo renglón en ambas imágenes** (base a 100 ppi y CCIT a 150 ppi, ampliados). El veredicto de cada una queda en `VERIFICADAS`, dentro del script.
- El OCR del testigo es independiente del de la base: otra imagen, otro encuadre, otra resolución. Por eso sus errores no coinciden con los de la base, y donde difieren deciden las dos imágenes.

**Cifras (texto final `a2c75b4f…`):**

| Resultado | Palabras |
|---|---:|
| Palabras del texto preliminar | 6,984 |
| **Confirmadas literalmente por el testigo CCIT** | **6,813 (97.55 %)** |
| No confirmadas | 171 |
| — examinadas en recortes de **ambas imágenes** (`VERIFICADAS`) | **49**: el texto preliminar coincide con lo impreso en ambas |
| — formas pegadas por el OCR del testigo («Enel», «Sila», «Lainformación», «Todaslas»…) | 77 (38 más 39 de la palabra vecina absorbida) |
| — literales y numerales mal leídos por el OCR del testigo («(1)» por «(i)/(l)/(f)», «(£)» por «(f)/(g)», «(€)» por «(c)», «(6)» por «(b)») | 34 |
| — confusiones de glifo del OCR del testigo («Fjecutiva», «financicras», «tormulario», «sc», «sca», «0» por «o») | 11 |
| **Discrepancias sin explicar** | **0** |

**Examinadas en ambas imágenes, entre otras:**
- **Numerales romanos** que el testigo leyó con una «i» de menos en las tres lecturas: 2(k)(ii) y (iii), 9(a)(ii), 10(a)(ii), 11(a)(ii) y (iii), 12(a)(ii) y (iii), 16(a)(ii), (iii), (vii), (viii), (xii) y (xiii), 22(b)(ii) y (iii). **Todos impresos como en el texto.**
- **Puntuación:**
  - punto final de los epígrafes de los arts. 8 y 24 (el testigo leyó coma);
  - «serie**,**» en el art. 16(a)(vi): en la CCIT hay una mancha tenue sobre la coma, menor que el punto de una «i», y la base no la tiene.

  **Como en el texto.**
- **Rayas** de los epígrafes de los arts. 9–12 y del art. 13: raya corta espaciada «–» en ambas imágenes.
- **Guion** de «información adicional-⏎acreedores» (art. 16(a)(ix)): a fin de renglón en ambas, con «adicional-bienes» en mitad del renglón siguiente. Se mantiene el compuesto.
- **Último renglón del art. 22** («con el Artículo 23 de este Reglamento.»): presente en ambas imágenes, encima del pie «A. 16». El OCR del testigo lo descartó junto con el pie.
- **Otros:**
  - «Registro» (art. 6(e)): la marca sobre la «o» en la CCIT es una mancha;
  - «o» minúscula en el art. 16(a)(xi);
  - «11(a)(ii)» en el art. 13;
  - «(c), (d)(i); y, (d)(iii)» en el art. 14(e).

**Correcciones al texto preliminar (4 palabras, 4 renglones; nuevas o modificadas en `RESOLUCIONES`):**

| Renglón | Artículo | Texto `159bb866…` | Impreso (ambas imágenes) | Causa |
|---|---|---|---|---|
| 6i22 | 14(a) | «especifica» | «**específica**» | La base, a 100 ppi, no distingue la tilde; en la CCIT es nítida. Error de la lectura de cotejo con un solo testigo |
| 4d26 | 9(b)(ii) | «física» | «**fisica**» | Impreso **sin tilde**, con la ligadura «fi» de la tipografía. La lectura de cotejo la había normalizado; por la decisión de fidelidad literal (§6) se restituye lo impreso |
| 5i13 | 10(d) | «física» | «**fisica**» | Ídem |
| 5d22 | 12(a)(vi) | «física» | «**fisica**» | Ídem |

**Contraprueba.** «Dirección física» en el art. 11(a)(vi) y «correspondencia física» en el art. 3(d) están impresos **con** tilde y **sin** ligadura, y el OCR del testigo los lee «física» exactamente. La diferencia viene de la composición tipográfica del original, no del escaneo.

**Marca no textual del art. 9(b)(ii).**
- Tras «Honduras.» hay una «ç» en **ambas** imágenes.
- La lectura con un solo testigo la tomó por una mancha del escaneo. Al estar en los dos, es una marca de la impresión, o del ejemplar que ambos escanearon.
- Se mantiene fuera del texto, porque está después del punto final y no forma palabra.
- Se anota para la constancia del D1.

**Resultado:** ambos testigos confirman el texto preliminar `a2c75b4f…` en las 6,984 palabras. **La reserva R1-RRGM queda levantada (§7).**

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
| 4d26, 5i13, 5d22 | 9(b)(ii), 10(d), 12(a)(vi) | «dirección **fisica**», sin tilde (añadida el 2026-11-29 por el cotejo de doble testigo, §4 bis) | «dirección física» |

**Decisión del CLO (2026-11-28): fidelidad literal.** Las siete lecturas de esta tabla se conservan **tal como las publicó La Gaceta 32,466**. Eso incluye la secuencia de literales (a), (b), (c), (a), (d) del art. 13 y la remisión del art. 8(e) al «Artículo 2(h)». Quedan anotadas como **erratas editoriales de origen**, y en la matriz cada una llevará su constancia con la lectura probable. **No hay fe de erratas.** Con esta decisión, el texto preliminar `159bb866…` no cambió el 2026-11-28. El 2026-11-29 lo cambió el cotejo de doble testigo (§4 bis): «específica» y la tilde ausente de «fisica», que la misma decisión obliga a conservar. Texto vigente: `a2c75b4f…`.

**Hallazgo colateral, OLA 15: verificado contra la imagen (2026-11-28).**
- **Texto firmado:** el art. 42(5) de la LGM (`84effbdb…`, fila `OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:42`, en producción) dice «que se limitará únicamente **. ala** verificación».
- **Imagen:** La Gaceta 32,125 (testigo base, `dc919517…`, pág. 11, columna derecha, recorte a 300 ppi) imprime «que se limitará únicamente **a la** verificación», sin punto suelto y con «a la» separado.
- **Conclusión:** se **confirma un residuo de OCR** que pasó el D1 de la OLA 15. La lectura de esa página ya traía «ala verificación».
- **Es el único caso del patrón:** un barrido del texto firmado no encontró ningún otro punto suelto entre palabras.
- **Candidato a expediente separado** (corrección «C3 · LGM art. 42»), con su propio dictamen, respaldo, ensayo y firma del CLO, porque cambia el contenido y la huella de una fila firmada y en producción. No se toca nada en esta rama.

## 7. Riesgo residual y pendientes antes del expediente D1–D4

- ~~**Reserva `R1-RRGM`: testigo único**~~ (aprobada por el CLO el 2026-11-28; equivalía a la R1 de la OLA 15). **LEVANTADA el 2026-11-29**, por orden del CLO, con el cotejo de doble testigo (§4 bis).
  - Segundo testigo: escaneo de La Gaceta 32,466 publicado por la CCIT, `6ddef96e…`, a 150 ppi, independiente del de la base.
  - 6,813 de 6,984 palabras confirmadas literalmente por el OCR del testigo; las 171 restantes, explicadas una por una, sin ninguna discrepancia abierta.
  - Las «diferencias finas» que la reserva temía existían: **4 palabras**, todas tildes (§4 bis). Quedan corregidas; el texto pasa de `159bb866…` a `a2c75b4f…`.
- **D2:** decidir si el texto lleva los epígrafes (sí, como la LGM) y cómo se presentan los literales.
- **D3:** consolidar con el Acuerdo 001-2020:
  - nueva redacción de los literales 2(a), (d) y (l), 9(a)(i)–(iii) y 11(a)(i) e (iii);
  - adición en 5(b);
  - epígrafe implícito del art. 9.

  El texto oficial es el de La Gaceta 35,166, de capa nativa, sin OCR.
- **D4:**
  - vigencia (texto base desde el 14-mar-2011; reforma desde el 4-feb-2020);
  - barrido de otras reformas: no consta ninguna posterior al Acuerdo 001-2020. El barrido no es exhaustivo y queda bajo la **reserva `R2-RRGM`** (decisión del CLO, 2026-11-29; [diagnóstico D3/D4](../2026-11-28-hn-rrgm-ola16/DIAGNOSTICO_D3_D4_RRGM_OLA16.md) §1);
  - art. 2(m) frente al D.50-2016: **PRIMARY vigente y citable**, con nota aclaratoria (decisión del CLO, 2026-11-29; diagnóstico §4);
  - versiones históricas de los literales reformados (como el art. 47 de 2010 en la OLA 15).
- **C3 · LGM art. 42:** el residuo «únicamente . ala verificación» (§6) queda registrado como **candidato separado C3**, que se atenderá **después de la OLA 16** (decisión del CLO, 2026-11-29).
- **Identidad en el código:** el Reglamento necesitará su propio instrumento (p. ej. `REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS`). Ese PR de código cerraría también el hallazgo **B-R7-RGM** de la OLA 15.

## 8. Archivos

| Archivo | SHA-256 | Contenido |
|---|---|---|
| `RRGM_OLA16_articulado_preliminar.txt` | `a2c75b4f6c056432c6e10795720411a23be8f9808c2fbf204e103b1b2c146b52` (LF) | 28 líneas, una por artículo. Sustituye a `159bb866…` (§4 bis) |
| `scripts/olas/ocr-rrgm.ts` | — | OCR (parametrizado por fuente: `FuenteOcr`), voto, `RESOLUCIONES` (167, con motivo), `RUIDO` y construcción del texto |
| `scripts/olas/cotejo-rrgm.ts` | — | Cotejo de doble testigo contra la CCIT: alineación por artículo, clasificación de las palabras no confirmadas y `VERIFICADAS` (veredictos sobre ambas imágenes) |
| `out/ola16-rrgm/ocr/` (no versionado) | — | Imágenes por columna, TSV de las tres lecturas, `renglones.txt` (marca `*` en los resueltos), `cotejo.json` y hojas de conflictos |
| `out/ola16-rrgm/ocr_ccit/` (no versionado) | — | Lo mismo para el testigo CCIT, más `cotejo_ccit.json` con cada discrepancia y su clase |

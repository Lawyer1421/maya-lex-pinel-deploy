# Expediente D1–D4 y matriz de clasificación · OLA 16 · `HN:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS`

**Estado D1:** FIRMADA (2026-11-29, Abg. y Not. Fredy Omar Pinel Flores, CLO) · R1-RRGM levantada por doble testigo
**Estado D2:** FIRMADA (2026-11-29, Abg. y Not. Fredy Omar Pinel Flores, CLO)
**Estado D3:** FIRMADA (2026-11-29, Abg. y Not. Fredy Omar Pinel Flores, CLO)
**Estado D4:** FIRMADA (2026-11-29, Abg. y Not. Fredy Omar Pinel Flores, CLO) · con la reserva R2-RRGM (barrido de reformas posteriores a febrero de 2020 no exhaustivo)
**Estado matriz:** FIRMADA (2026-11-29, Abg. y Not. Fredy Omar Pinel Flores, CLO) · con las reservas R2-RRGM, R3 y R4

**Instrumento:** Reglamento del Registro de Garantías Mobiliarias, Acuerdo No. 2074-2010 de la Secretaría de Finanzas (21-dic-2010).
- Publicado en La Gaceta No. 32,466 el 14-mar-2011, págs. A.9–A.17.
- Reformado por el **Acuerdo No. 001-2020** (Secretaría de Finanzas, 8-ene-2020), publicado en La Gaceta No. 35,166 el 4-feb-2020.

**Lote propuesto:** `OLA16_RRGM_2020_01` · **Fecha:** 2026-11-29 · **Rama:** `feat/fase2-ola16-rrgm-d4-matriz` (desde `main` `1d39f66`)
**Generador de la matriz:** `scripts/olas/ola16-rrgm-matriz.ts`. Solo lee archivos locales: no escribe en ninguna base de datos ni genera SQL.

> **Alcance.** Este expediente decide el texto (D1–D3), la vigencia (D4) y la clasificación (matriz). **No autoriza ninguna escritura.** El paquete V4/V5 (embeddings, SQL y huellas) y su autorización (D5–D8) se presentarán después en el pliego completo, que debe citar las huellas de §6. D1–D4 y la matriz quedaron firmados el 2026-11-29 (§8).

## Resumen

- **D1 (texto base de 2011):** el texto del cotejo de doble testigo (PR #188, `a2c75b4f…`), sin cambios. La reserva **R1-RRGM queda levantada**: dos escaneos independientes de La Gaceta 32,466 (`0af76a20…` y `6ddef96e…`) confirman las 6,984 palabras.
- **D2 (presentación):** 28 artículos, uno por fila, con su epígrafe. El Reglamento no tiene títulos ni capítulos, así que no hay encabezados que cortar. Las erratas de origen se conservan, por fidelidad literal, con su constancia.
- **D3 (consolidación con el Acuerdo 001-2020):** **10 operaciones** en los **arts. 2, 5, 9 y 11**:
  - 8 sustituciones de literales;
  - 1 adición, el 9(a)(iii);
  - el epígrafe del art. 9.

  Cada texto de 2020 se toma de la **capa nativa** de La Gaceta 35,166, sin OCR, y el generador exige que aparezca **literalmente** en ella.
- **D4 (vigencia):**
  - texto base, desde el **14-mar-2011** (art. 28);
  - literales reformados, desde el **4-feb-2020** (art. 7 del Acuerdo);
  - art. 2(m): **PRIMARY vigente con nota aclaratoria** (decisión del CLO, 2026-11-29);
  - reserva **R2-RRGM** sobre el barrido de reformas posteriores a febrero de 2020.
- **Matriz: 32 filas.**
  - **28 PRIMARY vigentes**: 24 artículos con el texto de 2011 y los arts. 2, 5, 9 y 11 con el texto consolidado de 2020;
  - **4 CONTEXT derogados**: los textos originales de 2011 de los arts. 2, 5, 9 y 11, con `es_norma_vigente = false` y `num_articulo_norm` vacío.

## 1. Fuentes

| Fuente | Archivo | SHA-256 | Uso |
|---|---|---|---|
| La Gaceta 32,466, escaneo de 100 ppi (testigo base; la copia del TSC es el mismo archivo) | OneDrive `…\CODIGOS\Reglamento del Registro de Garantías Mobiliarias.pdf`; copia local `out/ola16-rrgm/fuentes/RRGM_Acuerdo_2074-2010.pdf` | `0af76a202a4c39069fe6aeacf5cbac4bd168b6a46ff5ee361a680739c190ae71` | D1 |
| La Gaceta 32,466, escaneo de la **CCIT** (150 ppi, color; segundo testigo) | `ccit.hn/_files/ugd/7ccb0d_d8abc8796cad4e0ba69e61f98d3878de.pdf`; copia local `out/ola16-rrgm/web_barrido/RRGM_CCIT.pdf` | `6ddef96e1a76e5afb3e7ae6c313406a53acb1caf7d650cfb22bce665a5e1cabc` | D1 (doble testigo) |
| **La Gaceta 35,166**, Acuerdo 001-2020 (PDF nativo, InDesign) | OneDrive `…\05_LEYES_Y_CODIGOS\Acuerdo_001-2020_Reforma_Reglamento_RGM_Gaceta_35166.pdf`; copia local `out/ola16-rrgm/fuentes/Acuerdo_001-2020_Gaceta_35166.pdf` | `d54d09691e8a3503ee7fd89973a9dd0e4307e971a3c567c5693f773c642c4b24` | D3 y D4 |
| Texto D1 de doble testigo | `docs/corpus/fase2/ocr/RRGM_OLA16_articulado_preliminar.txt` | `a2c75b4f6c056432c6e10795720411a23be8f9808c2fbf204e103b1b2c146b52` (LF) | D1, entrada del generador |

Antecedentes: [reporte del cotejo D1](../ocr/REPORTE_COTEJO_D1_RRGM_OLA16.md) (§4 bis, doble testigo) y [diagnóstico D3/D4](DIAGNOSTICO_D3_D4_RRGM_OLA16.md) (barrido de reformas, arancel y art. 2(m)).

## 2. D1 · Texto base de 2011

**Texto:** `RRGM_OLA16_articulado_preliminar.txt`, SHA-256 (LF) `a2c75b4f…`, 28 líneas, una por artículo, desde «Artículo 1. Objeto.» hasta el art. 28. Lo fusionó el PR #188 (`main` `1d39f66`). El generador comprueba la huella antes de leer y normaliza CRLF → LF.

**Cotejo:**
- tres lecturas OCR del escaneo base, votadas y leídas renglón por renglón contra la imagen (167 resoluciones con su motivo);
- **cotejo de doble testigo** contra el escaneo de la CCIT: 6,813 de 6,984 palabras confirmadas literalmente por el OCR del segundo testigo; las 171 restantes, explicadas una por una (49 examinadas en recortes de ambas imágenes); 0 discrepancias abiertas.

El doble testigo corrigió **4 palabras**:
- «específica» en el art. 14(a);
- «fisica», sin tilde, como está impreso, en los arts. 9(b)(ii), 10(d) y 12(a)(vi).

**Reserva R1-RRGM: levantada** (orden del CLO, 2026-11-29; reporte D1 §7).

**Marca no textual.** La «ç» posterior al punto final del art. 9(b)(ii), presente en ambos testigos, queda **fuera del texto canónico** como rebaba tipográfica documentada en el D1 (confirmado por el CLO, 2026-11-29).

## 3. D2 · Presentación del texto

- **Un artículo por fila**, en una sola línea, con su encabezado «Artículo N.» y su **epígrafe** («Artículo 2. Definiciones.»), como en la LGM. El art. 28 se imprime «Artículo 28.-», sin epígrafe, y así se conserva.
- **Literales en línea** («(a)… (b)…»), con su numeración tal como se imprime.
- **Sin estructura:** el Reglamento no tiene títulos ni capítulos, así que no hay encabezados que cortar (a diferencia del D2 de la OLA 15). El articulado empieza en el art. 1 y termina antes de la firma («PORFIRIO LOBO SOSA…»).
- **Fuera del articulado:**
  - el **Anexo A** (formularios registrales, págs. 10–27 del escaneo base) y la reforma de esos formularios por el art. 4 del Acuerdo 001-2020;
  - los arts. 5 a 7 del Acuerdo: instrucciones a la CCIT y a Finanzas, y su vigencia;
  - el arancel (Acuerdo C.D.-IP No. 003-2011, La Gaceta 32,428), instrumento conexo (diagnóstico §3).
- **Erratas de origen** (decisión del CLO del 2026-11-28, fidelidad literal). Se conservan tal como se imprimieron y cada fila afectada lleva una constancia `NOTA` con la lectura probable:

| Art. | Versión | Impreso | Lectura probable |
|---|---|---|---|
| 2(k)(i) | 2011 y 2020 | «la secuencia **de de** la inscripción» | «la secuencia de la inscripción» |
| 2(l) | solo 2011 | «asignado **una** asociación civil» | «asignado a una»; **el Acuerdo 001-2020 la corrige** en el texto vigente |
| 5(b) | **solo 2020 (nueva)** | «…identificado en la Inscripción**,** el Formulario Registral de Modificación para añadir…» | con punto, como en 2011 («Inscripción. El formulario…»); ver §8, decisión D2-b |
| 6(d) | única | «(ICANN). **1252.** El Registro» | sin el «1252.» suelto |
| 8(e) | única | «Artículo **2(h)**» | «Artículo 2(i)» |
| 9(b)(ii), 10(d), 12(a)(vi) | 9: 2011 y 2020; 10 y 12: única | «dirección **fisica**» (ligadura «fi») | «física» |
| 13 | única | literales (a), (b), (c), **(a)**, (d) | (a)–(e) |
| 14(b) | única | «y el nombre **el** propietario» | «del propietario» |
| 19(b) | única | «los **Artículo** 9 al 13» | «los Artículos 9 al 13» |

El generador exige que cada errata esté **exactamente una vez** en las versiones indicadas y en ninguna otra.

## 4. D3 · Consolidación con el Acuerdo 001-2020

**Fuente.** La Gaceta 35,166, págs. 2–4, **capa de texto nativa** del PDF (`d54d0969…`), extraída con `pdftotext -raw` página por página y sin la cabecera de página (el literal 5(b) cruza de la pág. 3 a la 4). Cada texto de 2020 se transcribe sin las comillas de cita del Acuerdo, y el generador exige que aparezca **literalmente** en esa capa: las 10 operaciones pasan.

**Operaciones** (detalle en `literales_reformados_A001-2020.csv`, con el texto de 2011, el de 2020 y la huella de cada literal):

| Art. | Literal | Operación | Acuerdo 001-2020 | Cambio |
|---|---|---|---|---|
| 2 | (a) | Sustitución | art. 1 | «número URSAC**,** y» → «número **DIRRSAC** y»; «(d)(k)(l)» → «(d) (k) (l)», como se imprime en 2020 |
| 2 | (d) | Sustitución | art. 1 | «Dirección Ejecutiva de Ingresos» → «**Administración Tributaria**»; «es» → «Es» |
| 2 | (l) | Sustitución | art. 1 | «Número URSAC… Unidad de Registro y Seguimiento de Asociaciones Civiles (URSAC)» → «Número **DIRRSAC**… **Dirección de Regulación, Registro y Seguimiento de Asociaciones Civiles (DIRRSAC)**»; corrige «asignado una» |
| 5 | (b) | Sustitución (el Acuerdo la llama «reforma por adición») | art. 2 | Añade el **Formulario Registral de Cesión**; «prórroga o cancelación» → «Prórroga o Cancelación de Inscripción por el Acreedor»; mayúsculas en los nombres de formularios |
| 9 | epígrafe | Epígrafe | arts. 1 y 3 | «Comerciante Social o Asociación Civil» → «Comerciante Social**, Asociación Civil u Otro**» (§8, decisión D3-a) |
| 9 | (a)(i) | Sustitución | art. 1 | URSAC → DIRRSAC |
| 9 | (a)(ii) | Sustitución | art. 1 | DEI → Administración Tributaria; URSAC → DIRRSAC; comas fuera de las comillas («“Comerciante Social”,»); sin «;» antes de «o “Asociación Civil”» |
| 9 | (a)(iii) | **Adición** | art. 3 | Personas jurídicas que no son comerciante social ni asociación civil: se identifican por el RTN |
| 11 | (a)(i) | Sustitución | art. 1 | «el número URSAC» → «el **Número DIRRSAC**» |
| 11 | (a)(iii) | Sustitución | art. 1 | DEI → Administración Tributaria; «el número URSAC» → «un número DIRRSAC» |

**Controles del generador:**
- cada tramo de 2011 que se sustituye va del marcador exacto del literal al marcador del literal siguiente, y ambos deben ser únicos;
- ningún texto de 2020 conserva «URSAC» ni «Dirección Ejecutiva de Ingresos».

Ningún otro artículo del Reglamento nombra a la URSAC ni a la DEI, así que la reforma no deja menciones desactualizadas en los 24 artículos no reformados.

**Lo que el Acuerdo no reforma y se conserva de 2011:**
- el resto de cada artículo reformado;
- los epígrafes de los arts. 2, 5 y 11. La transcripción de 2020 de los arts. 5 y 11 difiere solo en lo tipográfico: «para presentar» en minúscula; «Garantizado-» sin espacio y «delAcreedor» pegado.

**Nota doctrinal sobre el art. 9(a)** (aprobada por el CLO, 2026-11-29, sin modificar el texto oficial):

> La oración introductoria del art. 9(a), que el Acuerdo 001-2020 no reformó, sigue refiriéndose al «deudor garante que sea un comerciante social o asociación civil». En cambio, el literal (iii) adicionado por el art. 3 del Acuerdo regula la identificación de cualquier otro tipo de persona jurídica, por su RTN, y el epígrafe pasó a «Comerciante Social, Asociación Civil u Otro». La tensión es de redacción del reformador: el (iii) y el epígrafe muestran la voluntad de extender el art. 9 a otras personas jurídicas. El texto oficial se reproduce tal como se publicó.

**Constancias editoriales de la puntuación de 2020** (aprobadas por el CLO, 2026-11-29; fidelidad literal a La Gaceta 35,166):
- **Art. 2(a):** «literales **(d) (k) (l)**», con espacios, como se imprime en 2020; el texto de 2011 decía «(d)(k)(l)».
- **Art. 9(a)(ii):** cierra con **punto** («…el número DIRRSAC.») antes del (iii) adicionado, como lo imprime el art. 1 del Acuerdo, sin el conector «; y,» que lleva el (i).
- **Art. 5(b):** la coma de «…identificado en la Inscripción**,** el Formulario Registral de Modificación…» (errata de origen de §3). Esta además lleva su constancia en la fila vigente del art. 5 (`constancias.csv`).

*Dónde quedan.* La nota doctrinal y las dos primeras constancias quedan asentadas en este expediente y no en `constancias.csv`, para que las huellas firmadas de la matriz y de las constancias no cambien. Si el CLO quiere que pasen a la metadata de las filas, se añaden en el pliego D5–D8 con nuevas huellas.

**Texto consolidado:** `articulos_consolidados_A001-2020.txt`, 4 líneas: arts. 2, 5, 9 y 11 vigentes.

## 5. D4 · Vigencia

### 5.1 Vigencia propuesta

| Texto | Vigencia | Fundamento |
|---|---|---|
| Acuerdo 2074-2010: arts. 1, 3, 4, 6–8, 10 y 12–28 (24 artículos) | **VIGENTE** desde el **14-mar-2011** | art. 28: «entrará en vigencia a partir de su publicación en el Diario Oficial “La Gaceta”» |
| Arts. 2, 5, 9 y 11, texto consolidado de 2020 | **VIGENTE** desde el **4-feb-2020** | art. 7 del Acuerdo 001-2020: «entrará en vigencia el día de su publicación» (el Acuerdo dice «el presente Decreto») |
| Arts. 2, 5, 9 y 11, texto original de 2011 | **DEROGADO (sustituido en los literales reformados)** desde el 4-feb-2020 | arts. 1–3 del Acuerdo 001-2020 |

### 5.2 Art. 2(m): Registro Mercantil de Francisco Morazán

**Decisión del CLO (2026-11-29):** el art. 2, con su literal (m), es **PRIMARY vigente y citable**. La fila vigente lleva esta **nota aclaratoria** (`constancias.csv`, tipo `NOTA`):

> Desde el 4 de julio de 2016, el Artículo 47 de la Ley de Garantías Mobiliarias, reformado por el Artículo 10 del Decreto No. 50-2016, atribuye la administración del Registro al Instituto de la Propiedad y ordena mantener la relación existente y operativa con el Registro Mercantil de Francisco Morazán, adscrito a la Cámara de Comercio e Industria de Tegucigalpa (CCIT), como centro asociado adscrito al Instituto de la Propiedad. La remisión del literal (m) al «Registro Mercantil de Francisco Morazán» se entiende hecha a ese centro asociado, que opera el Registro.

**Fundamento** (diagnóstico §4):
- la derogación tácita exige incompatibilidad;
- el art. 47 vigente **conserva** expresamente al Registro Mercantil de Francisco Morazán como centro asociado;
- el Acuerdo 001-2020, posterior al D.50-2016, reescribió otros literales del art. 2 y dejó intacto el (m).

### 5.3 Barrido de reformas posteriores al Acuerdo 001-2020

No consta ninguna. Fuentes (diagnóstico §1):
- la CCIT, operadora del Registro, publica como única reforma el Acuerdo 001-2020, byte a byte el mismo archivo;
- búsquedas web 2021–2025 sin resultado;
- el TSC solo tiene el texto base;
- leyes.hn respondió 429 y el IAIP no se intentó.

**Reserva R2-RRGM** (asentada por el CLO, 2026-11-29): el barrido no es exhaustivo. La vigencia de §5.1 es `TRUE_PRESUNTA`, como en las OLA 14 y 15. Si aparece otra reforma, se reabre la D4 antes de cargar.

## 6. Matriz de clasificación propuesta

**Archivos** (generados por `scripts/olas/ola16-rrgm-matriz.ts`; generación determinista, LF por `.gitattributes`):

| Archivo | SHA-256 | Contenido |
|---|---|---|
| `matriz_clasificacion.csv` | `bb25ff37f1c6888d32d02fdc650f205686e762071aaa6dc30abcb7e343b4a291` | 32 filas. Columnas: id propuesto, número, `num_articulo_norm`, versión, rol, vigencia, `es_norma_vigente`, vigente desde y derogado desde, fuente, SHA-256 y largo del texto que debe cargar el paquete, y constancias |
| `constancias.csv` | `4d75138bcc66e218378a08047995d88487885918a3676e0c3830153bdd939d6a` | 21 constancias: 4 `REFORMA`, 4 `SUSTITUCION`, la nota del art. 2(m) y 12 notas de errata de origen |
| `literales_reformados_A001-2020.csv` | `9c67934900420006e34471ca0cb488054a647fa62f6a315ef30fc30c40097bbe` | 10 operaciones del Acuerdo 001-2020, con el texto de 2011 y el de 2020 |
| `articulos_consolidados_A001-2020.txt` | `03926d4140d34fe5306f8db173bdb049b39ffe1d20d1a557bf325c2b8fe25a42` | texto D3: arts. 2, 5, 9 y 11 vigentes |

**Resumen:**

| Filas | Rol | Vigencia | `es_norma_vigente` | Texto | SHA-256 del contenido |
|---|---|---|---|---|---|
| 24 artículos no reformados | PRIMARY | VIGENTE desde 2011-03-14 | `true` | D1 de 2011 | en la matriz |
| Art. 2 (`…:2`) | PRIMARY | VIGENTE desde 2020-02-04 | `true` | consolidado 2020; constancias `REFORMA`, `NOTA 2(m)` y errata | `080dd001…` (4,986 car.) |
| Art. 5 (`…:5`) | PRIMARY | VIGENTE desde 2020-02-04 | `true` | consolidado 2020; `REFORMA` y errata | `e105324f…` (1,818 car.) |
| Art. 9 (`…:9`) | PRIMARY | VIGENTE desde 2020-02-04 | `true` | consolidado 2020; `REFORMA` y errata | `0443485a…` (1,529 car.) |
| Art. 11 (`…:11`) | PRIMARY | VIGENTE desde 2020-02-04 | `true` | consolidado 2020; `REFORMA` | `fbfb85e4…` (1,397 car.) |
| Arts. 2, 5, 9 y 11 históricos (`…:N-TEXTO-2011`) | CONTEXT | DEROGADO desde 2020-02-04 | `false` | D1 de 2011; constancia `SUSTITUCION` | `c87b3a20…`, `4d7ebacc…`, `04d9f935…`, `bc3afba9…` |
| **Total: 32** | 28 PRIMARY · 4 CONTEXT | | | | |

**Identificadores:**
- **Lote:** `OLA16_RRGM_2020_01`. El texto más reciente integrado es de 2020, como `OLA15_LGM_2016_01`.
- **Instrumento:** `REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS`, en la línea de `REGLAMENTO_LEY_MUNICIPALIDADES` y `REGLAMENTO_NOTARIADO`.
- **Id de cada fila:** `OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:<n>`.
- **Filas históricas:** `…:<n>-TEXTO-2011`, con `num_articulo` = «n» y `num_articulo_norm` = **NULL**, como el art. 47 de 2010 en la OLA 15:
  - `paquete-ola.ts` exige que `num_articulo_norm` sea único en el lote;
  - `resolver_articulo_exacto` solo devuelve el texto vigente;
  - si una fila histórica apareciera en una búsqueda sin filtro, el guardián CLO la excluye por `es_norma_vigente = false` (`VIGENCIA_FALSE_EXCLUIDA`). **Falla cerrado.**
- **Enlaces:** el paquete (D5) llevará `version_anterior_id` en cada fila vigente y `version_vigente_id` en cada histórica, como en la OLA 15.

## 7. Reservas

1. ~~**R1-RRGM** · testigo único~~: **levantada** el 2026-11-29 por el cotejo de doble testigo (§2).
2. **R2-RRGM · barrido de reformas no exhaustivo** (§5.3). Se levanta con una constancia formal de La Gaceta, del CEDIJ o de la Secretaría de Finanzas, o con la consulta en leyes.hn y el IAIP.
3. **R3 · Cuatro filas históricas en un lote.** La OLA 15 llevó una (art. 47 de 2010); esta lleva cuatro, todas con `num_articulo_norm` NULL. El ensayo PGlite del pliego D5–D8 debe comprobar, para cada uno de los cuatro números:
   - que la RPC exacta devuelve solo la fila vigente;
   - que el barrido 1–28 devuelve 28 filas distintas;
   - que la búsqueda semántica con solo vigentes nunca devuelve una fila histórica.
4. **R4 · Registro del instrumento en el código** (como el D8 de las OLA 14 y 15). Hasta ese PR, las filas del Reglamento serán CONTEXT (`SIN_INSTRUMENT_ID`) en la aplicación, lo que falla cerrado. Ese PR debe:
   - registrar el instrumento en el catálogo, el detector, el gate y clo-guards;
   - añadir el lote a `verificar-firmadas.ts`;
   - cerrar el hallazgo **B-R7-RGM** de la OLA 15: R7 se activa con preguntas abiertas sobre el Reglamento por la colisión de «regla» con «REGLAS».

**Nota D5 · Materia** (antes figuraba como «R5»; no es una reserva y quedó resuelta). Hay dos precedentes:
- `02_CIVIL`, para acompañar a la LGM y la Ley de Propiedad;
- `10_LEYES_REGLAMENTOS`, como el Reglamento de la Ley de Municipalidades.

**Resuelta por adelanto del CLO (2026-11-29): `02_CIVIL`**, para acompañar a la LGM. Se formaliza en el pliego D5–D8 y no afecta a esta matriz.

**Códigos de reserva de la OLA 16:**
- `R1-RRGM` (levantada);
- `R2-RRGM` (abierta);
- `R3` (filas históricas, a satisfacer en el ensayo D5–D8);
- `R4` (registro del instrumento en el código).

No hay otros códigos.

**Fuera de esta OLA:** el candidato **C3** (art. 42(5) de la LGM, «únicamente . ala verificación»), que se atenderá inmediatamente después de cerrar la OLA 16 (decisión del CLO, 2026-11-29).

## 8. Decisiones para firma

| # | Decisión propuesta | Decisión del CLO |
|---|---|---|
| D1 | Texto base de 2011: `RRGM_OLA16_articulado_preliminar.txt` (`a2c75b4f…`), cotejado con doble testigo; **R1-RRGM levantada**; la «ç» del art. 9(b)(ii) fuera del texto canónico | ☑ **Aprobada** por el CLO (2026-11-29): R1-RRGM levantada por doble testigo (`0af76a20…` y `6ddef96e…`); la «ç» queda fuera como rebaba tipográfica documentada en el D1 |
| D2 | (a) Un artículo por fila, con epígrafe y literales en línea; Anexo A, arts. 4–7 del Acuerdo 001-2020 y arancel fuera del articulado. (b) Las erratas de origen de §3 se conservan con su constancia, **incluida la nueva del art. 5(b) de 2020** («Inscripción**,** el Formulario…») | ☑ **Aprobada** por el CLO (2026-11-29): se conserva literalmente la coma impresa del art. 5(b) de 2020, con su constancia |
| D3 | Consolidación de §4: 10 operaciones del Acuerdo 001-2020 tomadas de la capa nativa (`articulos_consolidados_A001-2020.txt`, `03926d41…`). Sub-decisiones: **(a)** el epígrafe del art. 9 se lee «Comerciante Social, Asociación Civil u Otro», como lo transcriben los arts. 1 y 3 del Acuerdo, aunque ningún artículo lo reforma expresamente (alternativa: conservar el de 2011); **(b)** los epígrafes de los arts. 5 y 11 se conservan de 2011 (la transcripción de 2020 solo difiere en lo tipográfico); **(c)** la puntuación de 2020 se reproduce literalmente: «(d) (k) (l)» con espacios, 9(a)(ii) cerrado con punto antes del (iii) adicionado | ☑ **Aprobada** por el CLO (2026-11-29): (a) epígrafe del art. 9 «Comerciante Social, Asociación Civil u Otro», conforme a los arts. 1 y 3 del Acuerdo 001-2020; (b) epígrafes de los arts. 5 y 11 de 2011; (c) espacios de «(d) (k) (l)» y punto final del 9(a)(ii) conservados literalmente, con su constancia editorial (§4). La observación sobre el art. 9(a) queda como nota doctrinal, sin modificar el texto oficial (§4) |
| D4 | Vigencia de §5.1; art. 2(m) PRIMARY con la nota aclaratoria de §5.2; reserva R2-RRGM | ☑ **Aprobada** por el CLO (2026-11-29): texto base vigente desde el 14-mar-2011; reformas desde el 4-feb-2020; art. 2(m) PRIMARY con la nota sobre la CCIT como centro asociado; **con la reserva expresa R2-RRGM** |
| Matriz | 32 filas (§6, `bb25ff37…`): 28 PRIMARY vigentes; 4 CONTEXT derogados (`…:N-TEXTO-2011`) con `num_articulo_norm` NULL; 21 constancias (`4d75138b…`); reservas R2-RRGM, R3 y R4 y nota de materia para D5 | ☑ **Aprobada** por el CLO (2026-11-29), con las reservas R2-RRGM, R3 (ensayo PGlite de las 4 filas históricas de 2011 en el pliego D5–D8) y R4 (registro de `REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS` en el PR de código posterior a la carga, que cerrará B-R7-RGM). Materia adelantada para D5–D8: `02_CIVIL` |

Firma: **aprobado** · **Abg. y Not. Fredy Omar Pinel Flores**, CLO / Director Maya Lex · Fecha: **2026-11-29** · *Registrada por Claude Code por orden expresa del CLO. Antes de registrar la firma se verificaron las huellas citadas, y ninguna cambió: matriz `bb25ff37…`, constancias `4d75138b…`, literales reformados `9c679349…`, artículos consolidados `03926d41…` y texto D1 `a2c75b4f…`.*

> **Alcance.** Esta firma decide el texto, la vigencia y la clasificación. **No autoriza escrituras.** El paquete V4/V5 y su autorización (D5–D8) requieren el pliego completo con sus propias huellas.

## 9. Reproducir

```powershell
npx tsx scripts/olas/ola16-rrgm-matriz.ts
# filas 32: PRIMARY vigentes 28 (desde 2011: 24; desde 2020: 4), CONTEXT derogados 4; literales reformados 10; constancias 21
# sha256 matriz_clasificacion.csv bb25ff37…
```

Requisitos: el PDF del Acuerdo 001-2020 en `out/ola16-rrgm/fuentes/` (no versionado; se verifica su SHA-256) y `pdftotext` (poppler) en el PATH.

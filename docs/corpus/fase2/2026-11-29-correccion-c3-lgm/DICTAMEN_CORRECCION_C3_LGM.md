# Dictamen · Corrección C3 · Ley de Garantías Mobiliarias: residuos mecánicos de OCR

**Estado:** C3 FIRMADA (2026-11-29, Abg. y Not. Fredy Omar Pinel Flores, CLO) · staging ejecutado y auditado (§8) · producción autorizada expresamente, ejecutada (pasos 01–02) y auditada el 2026-11-29 (§9): **C3 CERRADA EN PRODUCCIÓN** · paso 99 sin autorizar
**Fecha:** 2026-11-29 · **Lote corregido:** `OLA15_LGM_2016_01` (Decreto No. 182-2009, La Gaceta No. 32,125) · **Destinos:** staging `aicakncgtuiiuomflkqj` (V4) y, tras su auditoría, producción `thgrhueckkjdutjvcufp` (V5)
**Generador:** `scripts/olas/correccion-c3-lgm-ocr.ts` (sin conexión a ninguna base) · **Paquete:** esta carpeta (SQL, `manifiesto.json`, `ejecutar_*.ps1`)

> **Alcance.** C3 corrige **13 residuos mecánicos de OCR en 11 artículos** de la LGM: palabras pegadas y signos sueltos que la lectura OCR produjo y que **ninguno de los tres testigos de La Gaceta 32,125 imprime**.
> - No cambia la vigencia, el rol ni la identidad de ninguna fila.
> - No toca la matriz firmada de la OLA 15 (`15bece35…`), el texto D1 aprobado (`84effbdb…`) ni el paquete firmado (`rows.jsonl` `a2e4a11e…`). C3 es un delta sobre ese contenido.
> - Las grafías auténticas de La Gaceta se conservan por fidelidad literal.
>
> Firmado por el CLO el 2026-11-29 (§7). El ejecutor (`scripts/olas/ejecutar-sql.ts`) lee la firma **solo** en esa línea y exige que este dictamen cite el SHA-256 completo de cada SQL que corre (§4). La firma habilita técnicamente al ejecutor en ambos destinos. El alcance inicial de la autorización del CLO fue solo staging (§7, condiciones de ejecución). El 2026-11-29, tras la auditoría limpia de staging (§8), lo amplió a producción, pasos 01–02 (§7, autorización expresa de producción). El paso 99 sigue sin autorizar.

## 1. Origen y barrido

**Origen.** Hallazgo colateral de la OLA 16 (reporte D1 del Reglamento, §6): el art. 42(5) dice «que se limitará únicamente **. ala** verificación». Quedó registrado como candidato C3. En el diagnóstico previo (2026-11-29) aparecieron 8 casos más del mismo tipo.

**Barrido completo de los 86 artículos firmados** (`out/c3_barrido.ts`, `out/c3_pegadas.ts`; no versionados, reproducibles):

1. **Vocabulario independiente.** Se compararon las palabras de la LGM con las de las filas V5 firmadas de las **otras 24 cargas** (20,062 formas; la LGM, excluida). De 74 palabras ausentes, 72 son vocabulario legítimo de la ley («factoraje», «reposesión», «documentarios», «publicitada»…). Las dos «pegadas» aparentes son palabras reales: «queso», «crearla».
2. **Palabras pegadas de función** (independiente del vocabulario, porque los otros corpus contienen los mismos pegados): toda palabra formada por dos palabras de función (a, al, de, del, el, la, los, en, con, si, …). Hallados: «ala» (×3), «enel» (×4), «Enel», «delos», «conla», «Silos» (×2). Las demás coincidencias son palabras reales («una», «sea», «ley», «ellos», «quede», «aun»).
3. **Signos sueltos entre palabras** («palabra . palabra», « : », « ; »): arts. 13, 42 y 43.

**Límite del barrido.** No detecta una letra cambiada que forme otra palabra válida, ni una tilde omitida en una palabra que existe sin ella. Ese riesgo lo cubrió el cotejo triple de la OLA 15 (tres testigos votados), que C3 no reabre.

## 2. Verificación de triple testigo

Cada caso se examinó en recortes del mismo renglón en **los tres testigos de La Gaceta 32,125**:
- base `dc919517…` (100 ppi);
- TSC `66270e8d…`;
- CCIT `94b68701…`.

Las coordenadas se tomaron de las lecturas OCR de cada testigo (`out/ola15-lgm/ocr/` y `out/ola15-lgm/cotejo/{tsc,ccit}/`).

| Art. | Texto cargado (V4/V5) | Impreso en los tres testigos | Página de La Gaceta | Veredicto |
|---|---|---|---|---|
| 5 | «conforme **ala** presente Ley» | «conforme» / «**a la** presente Ley» | 4 (pie de la col. izq. → inicio de la der.) | residuo de OCR |
| 13 | «satisfecho **enel** caso» | «**en el** caso de un mensaje de datos» | 6 izq. | residuo |
| 13 | «acuerdo escrito **:** entre» | «…acuerdo escrito» / «entre las partes.», **sin dos puntos** | 6 izq. | residuo (signo inexistente) |
| 17 | «pero **enel** caso» | «**en el** caso de que éstos sean fungibles» | 7 izq. | residuo |
| 35 | «GARANTE. **Enel** caso» | «GARANTE. **En el** caso de garantías…» | 10 der. | residuo |
| 42 | «únicamente **. ala** verificación» | «únicamente» / «**a la** verificación», **sin punto** (mancha en el margen de la CCIT) | 11 der. | residuo |
| 43 | «autorización **;** del deudor» | «…con la autorización» / «del deudor garante», **sin punto y coma** | 12 izq. | residuo (signo inexistente) |
| 53 | «posterioridad **ala** garantía» | «con posterioridad» / «**a la** garantía anterior.» | 13 der. | residuo |
| 55 | «Fuera **delos** supuestos» | «3) Fuera **de los** supuestos previstos» | 14 der. | residuo |
| 58 | «partes **enel** formulario» | «…de las partes **en el**» / «formulario registral» | 16 izq. | residuo |
| 62 | «1) **Silos** bienes» | «1) **Si los** bienes muebles…» | 16 der. | residuo |
| 62 | «2) **Silos** bienes» | «2) **Si los** bienes muebles…» | 16 der. | residuo |
| 75 | «conformidad **conla** legislación» | «**con la** legislación nacional» | 18 der. | residuo |
| **80** | «entrada en **vigencias** de la» | «entrada en **vigencias** de la», **impreso así en los tres** | 19 izq. | **grafía auténtica: se conserva** |

**Mecanismo.** Casi todos los pegados están al **inicio o al final de un renglón** impreso, o en una composición apretada («a la», «en el», «Si los»). Los signos sueltos de los arts. 13, 42 y 43 coinciden con manchas o motas del escaneo en el margen o al final del renglón. El voto de la OLA 15 los conservó porque dos de las tres lecturas los compartían.

## 3. Corrección y huellas

**Las 11 filas** (texto de partida: el cargado en staging y producción, idéntico al del paquete firmado; lectura MCP de solo lectura del 2026-11-29):

| Fila | Ediciones | SHA-256 anterior | SHA-256 nuevo | Caracteres |
|---|---|---|---|---|
| `…:5` | «conforme ala» → «conforme a la» | `dc97f23ea9eeee141099f017f49a185bb689427f3cf7911f95834ab62b624971` | `6c3aa32ad68c41141f70a66856d700eb62908f951a014695aa4b348ae6112280` | 7,142 → 7,143 |
| `…:13` | «enel caso» → «en el caso»; «escrito : entre» → «escrito entre» | `6cfc821522ad06799d928b63831d9bacab127e90ab335ef9599235fe3061cf41` | `3b0df28e8128fb0fd71252e96e941f7119dfe148b584a535cfdd80be11be09d7` | 533 → 532 |
| `…:17` | «enel caso» → «en el caso» | `ffa970ee85bc8470e7e4ec58f9d7b94b8b6489832678a457ef7099a99bac11ac` | `b32330486e3f1e360f848c6a41e4f74f7902190a318ff928decdaa6b23e990f3` | 1,783 → 1,784 |
| `…:35` | «Enel caso» → «En el caso» | `eefadf21d04cfb5e216b6d59f1a302f3ea3107d9e89e62bc49060b487f276399` | `f0d229095020febdc53093ff85611ec14ad751d5ba462b78c7468e33d94ab35f` | 843 → 844 |
| `…:42` | «únicamente . ala» → «únicamente a la» | `3a61f406cd525c864d0ba8bdb5f344744977939337f097a05e22bca533b7b7f5` | `ef3a3b3c3119b60ce4573393e47387b99a907c2d5871d325f910db385024c817` | 1,944 → 1,943 |
| `…:43` | «autorización ; del» → «autorización del» | `2064d0a216cfb5dd07bf42d43958a59b23237c38a4c351608a967cec3c4e57c4` | `90afecaa8844fe8789899f33909d84aab3011140298a962fc5ef8b87ef23e6f7` | 719 → 717 |
| `…:53` | «posterioridad ala» → «posterioridad a la» | `19bfcb845699e271f7d3465754a3ad11257027606c988321f3e37000e1ac365f` | `ccb143a11f5ee38a50d4bbf3a7a3b5387945fc52ac2d08c8998a6a339f0023ca` | 757 → 758 |
| `…:55` | «Fuera delos» → «Fuera de los» | `f55342df1691cd5c41d61b9433f5608fbbb331274b11c139a094ceb88bb12388` | `fd518dbae351290517abd57eb55fce94a3d90c20ccb3b9cf76a48ed05ef4c0a5` | 3,945 → 3,946 |
| `…:58` | «partes enel» → «partes en el» | `188b83839f89c57298445f898ff29044d3a29651bbb0490f2aef481c043a8682` | `79351258202b7ac1d30c17438634657e35a66244f4d372878a6aa2fee30c07e1` | 1,834 → 1,835 |
| `…:62` | «1) Silos» → «1) Si los»; «2) Silos» → «2) Si los» | `b636d895dbc58ab4df754af606c2065e553af6dfb6d654417ee7d1d192e7f300` | `4384307cc92021ba75312bc978e101da1c70c850e05b617cb5558b12462ee50a` | 2,375 → 2,377 |
| `…:75` | «conformidad conla» → «conformidad con la» | `a0be6efd534bddd246c604d3ddb03d650e9bf15a152d612df60dc661d6af6352` | `80c6f5f06cf95f793c14c8ad5903582a88b2580feb15a2493f4fca2d0dccde52` | 369 → 370 |

(`…:N` = `OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:N`.)

**Huella del lote** (md5 de `id|hash_contenido`, orden «C», 87 filas):
- antes: `e9af934c1bf5c90c42761519f82d95c3`, la de staging y producción hoy;
- después: `5527070f71c6f7962bbcc50ccdc77f93`.

**Qué cambia en cada fila:** solo `contenido`, `hash_contenido`, `embedding` y `metadata`. En `metadata`:
- `article_sha256` pasa a ser la huella nueva;
- se añade a `correcciones_saneamiento` una entrada `C3_RESIDUO_OCR: «de» → «a» (evidencia)` por edición;
- se añade a `correcciones_clo` la entrada `{id: "C3", fecha, dictamen, hash_anterior}`.

Las demás columnas quedan idénticas, y el SQL lo comprueba.

**Embeddings.** Se recalculan con el mismo método del paquete de la OLA 15: `Xenova/multilingual-e5-small`, prefijo «passage: », normalizados, caché `out/c3-lgm/embeddings_cache.jsonl`.
- 10 cambian levemente (coseno 0.9983–0.99996 con el anterior).
- **El del art. 5 queda idéntico.** Es un artículo largo (7,142 caracteres) y su edición cae fuera de los primeros 512 tokens que lee el modelo. El SQL exige el vector recalculado exacto, no que cambie.

## 4. Paquete

| Destino | Paso | Archivo | Bytes | SHA-256 | Firma |
|---|---|---|---|---|---|
| staging | 1 | `staging/01_respaldo_staging.sql` | 6,241 | `3e0bd1b528e0837879dd6c1c1d5a1243a33cfc02193af8a224fb45ab24b2c93c` | **sí** |
| staging | 2 | `staging/02_correccion_staging.sql` | 179,614 | `03a227a3abaa3daa1c977c83afafac0cf0c4e3c7f20d773cee54929240b3f8dc` | **sí** |
| staging | 99 | `staging/99_reversion_staging.sql` (solo por orden expresa) | 22,138 | `b7cbcc974431b6c1421b38b1d170e05829d4c2ca59cd19ecc1c4fe2c6f89dbb6` | **sí** |
| prod | 1 | `prod/01_respaldo_prod.sql` | 6,259 | `f7f3711a72476e7da813cf1d4c06e5213b16771eb192285b46f9e502d1a1b007` | **sí** |
| prod | 2 | `prod/02_correccion_prod.sql` | 179,632 | `cb9b11d59bea6a0c3df81d81de89cc4a2da3f28da8b803d5ea3014e43139da0a` | **sí** |
| prod | 99 | `prod/99_reversion_prod.sql` (solo por orden expresa) | 22,156 | `e3dafa7686352cd44c7d3b1f5affd4ffc643d1083d04ad57abd73a2ecaf201d6` | **sí** |

| Otros archivos | SHA-256 |
|---|---|
| `manifiesto.json` (fórmula de firma «C3 FIRMADA») | `342811c6a4e920c4c2f852269ede8dc6fc36784579bbe0edbdd492d024141317` |
| `ejecutar_staging.ps1` | `48d8b2564fc22b9b884e58eba8f5815fa146dc6a6201b4976b98b5645045ee9e` |
| `ejecutar_prod.ps1` | `858045f9b5ed384aff4a217e3ead959af617494ffe3f984074bea0f05c0dfb7a` |

Dos corridas del generador dan las mismas huellas. `.gitattributes` fija LF para el SQL y el JSON.

**Qué hace cada SQL.** Staging y producción comparten los cuerpos; solo cambia el estado esperado (V4 o V5).

- **01 · respaldo:**
  - comprueba que el lote tiene 87 filas y que las 11 están **exactamente** en el estado auditado: huella previa, `sha256(contenido)`, estado V4/V5, vigentes y visibles;
  - solo entonces crea `public.biblioteca_vectores_c3_lgm_ocr_backup` con esas 11 filas, con RLS y sin privilegios para PUBLIC, anon y authenticated;
  - si el respaldo ya existe, lo verifica (idempotente).
- **02 · corrección:**
  - por fila: si ya está corregida (huella, embedding y metadata esperados), no hace nada;
  - si es **idéntica a su respaldo** (`to_jsonb`), la corrige; cualquier otro estado aborta toda la transacción;
  - postcondiciones:
    - las 11 filas tienen la huella nueva, el embedding exacto y la metadata esperada, y el resto de columnas idéntico al respaldo;
    - el lote tiene 87 filas visibles en su estado;
    - la huella del lote es `5527070f…`.
- **99 · reversión:**
  - devuelve las 11 filas al respaldo, byte a byte, solo si están en el estado corregido por C3;
  - postcondición: las 11 son idénticas al respaldo y la huella del lote vuelve a `e9af934c…`;
  - el ejecutor nunca corre el paso 99.

## 5. Ensayo PGlite (2026-11-29)

**Montaje.** PostgreSQL en memoria con pgvector real; nada persiste. Contiene:
- la tabla con las columnas de producción;
- las **RPC con el cuerpo de producción** (`resolver_articulo_exacto` y `buscar_biblioteca_v3`);
- las **87 filas del lote** sembradas desde el paquete firmado (contenido, embeddings y metadata de la visibilidad V4 o V5);
- dos filas ajenas de control: un art. 42 de otro instrumento y una fila legacy oculta.

Registro en `out/c3-lgm/ensayo_pglite.log`. **25 comprobaciones superadas**, en staging (V4) y en producción (V5):

- 02 antes de 01 aborta («falta el respaldo»).
- **El SQL del otro destino aborta** («0 de 11 filas en el estado auditado (V5)»): no se puede correr el paquete equivocado.
- 01 con el contenido de una fila alterado aborta y no respalda («10 de 11 filas en el estado auditado»).
- Producción: 01 sin el `REVOKE` aborta («anon conserva SELECT sobre el respaldo»).
- 01 ×2: el respaldo tiene 11 filas, RLS y ningún privilegio; la repetición solo verifica.
- 02 con el embedding de una fila alterado después del respaldo aborta sin cambios.
- 02 ×2:
  - las 11 filas quedan con su huella nueva y la repetición no cambia nada;
  - la huella del lote es `5527070f…`;
  - las **76 filas no corregidas del lote y las ajenas quedan idénticas**.
- `resolver_articulo_exacto('LEY_GARANTIAS_MOBILIARIAS', '42')` devuelve el texto corregido («únicamente a la verificación», `ef3a3b3c…`). La búsqueda semántica con su embedding nuevo devuelve el art. 42 primero.
- Guardián CLO sobre el art. 42 corregido: **PRIMARY, sin bloqueos**.
- 99 con una metadata ajena aborta sin cambios.
- 99 ×2: las 11 filas vuelven **byte a byte** al estado auditado (`e9af934c…`) y el resto queda idéntico.
- 02 después de 99 reaplica la corrección.

**Controles del repositorio:**
- `verificar-firmadas.ts`: **16/16** paquetes firmados idénticos; C3 no toca ningún constructor.
- El paquete firmado de la OLA 15 sigue siendo `a2e4a11e…`.

## 6. Decisiones para el CLO

| # | Decisión propuesta |
|---|---|
| C3-a | **Alcance: los 11 artículos y las 13 ediciones de §3**, todos residuos mecánicos verificados en los tres testigos. Alternativa: limitar C3 al art. 42 y abrir otro expediente para el resto (mismo paquete reducido) |
| C3-b | **Art. 80, «entrada en vigencias»: se conserva** como grafía auténtica impresa en los tres testigos (fidelidad literal), sin constancia en la fila. Alternativa: añadirle una constancia de errata de origen, que tocaría una fila más |
| C3-c | **Orden de ejecución, como en la OLA 16:** staging (01–02) → auditoría de solo lectura de Claude Code (§8) → autorización expresa de producción (01–02) → auditoría (§9). El paso 99 queda sin autorizar en ambos destinos |
| C3-d | **Constancia en la metadata** de cada fila corregida (`correcciones_saneamiento` y `correcciones_clo`, §3). Los documentos firmados de la OLA 15 (matriz `15bece35…`, texto D1 `84effbdb…`, paquete `a2e4a11e…`) **no se modifican**: este dictamen es el delta autorizado |
| C3-e | Después de ejecutar C3, un PR menor que añada a `verificar-firmadas.ts` el control «paquete OLA 15 + delta C3 = huellas de §3», para que el verificador coincida con el manifiesto firmado de C3 (`342811c6…`) |

## 7. Firma

| Decisión | Firma |
|---|---|
| C3-a | ☑ **Aprobada** por el CLO (2026-11-29): las 13 correcciones mecánicas de OCR en los 11 artículos (5, 13, 17, 35, 42, 43, 53, 55, 58, 62 y 75), con el manifiesto `342811c6…` y la huella de lote resultante `5527070f…` |
| C3-b | ☑ **Aprobada** por el CLO (2026-11-29): el art. 80 («entrada en vigencias») se conserva literalmente como lo imprimen los tres testigos, sin tocar ni anotar una duodécima fila |
| C3-c | ☑ **Aprobada** por el CLO (2026-11-29). **Alcance inicial:** ejecución solo en staging (`aicakncgtuiiuomflkqj`, pasos 01–02) por el operador, con producción pendiente de la auditoría de solo lectura en staging (§8). **Alcance ampliado el 2026-11-29:** tras la auditoría limpia de §8, el CLO autorizó expresamente producción (`thgrhueckkjdutjvcufp`, pasos 01–02); ver «Autorización expresa de producción» más abajo y §9. **El paso 99 sigue sin autorizar** en ambos destinos |
| C3-d | ☑ **Aprobada** por el CLO (2026-11-29): constancias en la metadata de las 11 filas; los insumos firmados de la OLA 15 (`15bece35…`, `84effbdb…`, `a2e4a11e…`) quedan intactos |
| C3-e | ☑ **Aprobada** por el CLO (2026-11-29): ajuste de `verificar-firmadas.ts` en un PR menor tras el cierre en producción; `B-RRGM-NOMBRE` queda fuera salvo orden expresa del CLO |

**Condiciones de ejecución.** La fórmula «C3 FIRMADA» habilita técnicamente al ejecutor en ambos destinos, porque el ejecutor no distingue destinos. El CLO ordena:

1. ejecutar **solo staging** (pasos 01–02);
2. esperar la auditoría de solo lectura de Claude Code (§8);
3. ejecutar producción (pasos 01–02) solo con su autorización expresa posterior.

El paso 99 no está autorizado en ningún destino.

Firma: **aprobado** · **Abg. y Not. Fredy Omar Pinel Flores**, CLO / Director Maya Lex · Fecha: **2026-11-29** · *Registrada por Claude Code por orden expresa del CLO. Antes de registrarla se verificó que el manifiesto (`342811c6…`) y los 6 SQL de §4 coinciden con el paquete regenerado, y que el ejecutor reconoce la fórmula en modo `--simular` (sin conexión).*

> **Alcance de la firma.** Autoriza los pasos 01–02 en el orden de C3-c, con las huellas de §4. El paso 99 exige una orden expresa aparte. Claude Code no ejecuta SQL en ninguna base: el operador corre los `.ps1` en su terminal.

**Autorización expresa de producción (2026-11-29).** El 2026-11-29, tras la auditoría limpia de staging (§8), el CLO, Abg. y Not. Fredy Omar Pinel Flores, **autorizó expresamente y ejecutó** los pasos **01–02 en producción** (`thgrhueckkjdutjvcufp`). Esa ejecución consta en §9.
- El **paso 99** (reversión) **sigue sin autorizar** en ambos destinos.
- El alias abreviado `B-RRGM-NOMBRE` («Reglamento de Garantías Mobiliarias») queda fuera de C3 y de cualquier PR posterior salvo orden expresa del CLO.

*Registrada por Claude Code por orden expresa del CLO. No cambia ninguna huella firmada: manifiesto `342811c6…` y los 6 SQL de §4.*

## 8. Constancia de ejecución y auditoría en staging

**Ejecución (operador, 2026-11-29).**
- Comando: `ejecutar_staging.ps1 -DesdePaso 1 -HastaPaso 2` (`aicakncgtuiiuomflkqj`), desde la rama `feat/fase2-lgm-correccion-c3`.
- Resultado: «OK: pasos completados.».
- El operador informó el respaldo de 11 filas con RLS verificado y el lote `OLA15_LGM_2016_01` con la huella `5527070f71c6f7962bbcc50ccdc77f93`.
- El paso 99 no se ejecutó.

**Auditoría de solo lectura (Claude Code, 2026-11-29).** Cada consulta se hizo en `begin transaction read only … rollback`, con `SET LOCAL statement_timeout = '60s'`, a través del MCP de Supabase. **No se escribió en ninguna base.**

### 8.1 Lote y filas corregidas (staging, V4)

| Comprobación | Staging | Esperado |
|---|---:|---:|
| Filas del lote / visibles V4 | 87 / 87 | 87 / 87 |
| PRIMARY vigentes / CONTEXT derogadas (art. 47 de 2010) | 86 / 1 | 86 / 1 |
| SHA-256 del contenido correcto | 87 | 87 |
| **Huella del lote** (md5 `id\|hash`, orden «C») | **`5527070f71c6f7962bbcc50ccdc77f93`** | `5527070f…` (§3) |

**Las 11 filas corregidas** (arts. 5, 13, 17, 35, 42, 43, 53, 55, 58, 62 y 75):
- Cada una tiene **exactamente la huella nueva de §3**, con `sha256(contenido)` correcto y `metadata.article_sha256` igual a la huella.
- Siguen en V4, vigentes y visibles.
- **Ninguna conserva un residuo**: ni «ala», «enel», «Enel», «delos», «conla» o «Silos», ni un signo suelto entre palabras.
- **Constancias:** la última entrada de `correcciones_clo` es `C3`, con `hash_anterior` igual a la huella auditada de cada fila. `correcciones_saneamiento` tiene 1 entrada `C3_RESIDUO_OCR` por edición: 2 en los arts. 13 y 62 y 1 en los demás. Son las 13 de §3.
- **Solo cambió lo autorizado.** Frente al respaldo, todas las columnas salvo `contenido`, `hash_contenido`, `embedding` y `metadata` son idénticas. En `metadata` solo cambian `article_sha256`, `correcciones_saneamiento` y `correcciones_clo`.
- **Embeddings:** el primer componente, el último y la suma de los 384 de cada fila coinciden con los recalculados del paquete (`out/c3-lgm/embeddings_cache.jsonl`), con una diferencia máxima de 2·10⁻⁷ (redondeo de `real`). El del art. 5 es el recalculado, idéntico al anterior (§3).

### 8.2 Las 76 filas no corregidas

- Ninguna lleva la constancia C3, y en las 76 `article_sha256` es igual a la huella.
- md5 de `id|hash` (orden por `id`): `3cc74a22b5a0451392786be35230c201`. Es **idéntico al de producción**, que no se ha tocado, y al calculado sobre el paquete firmado (`rows.jsonl` `a2e4a11e…`).
- md5 de `id|md5(embedding)`: `98b75b5c5eaa450e4d0cb8a6efe66ccd`, **idéntico al de producción**.
- C3 no tocó ninguna fila fuera de las 11.

### 8.3 Art. 80 y respaldo

- **Art. 80:** conserva literalmente «entrada en vigencias de la», sin constancia C3 y con su huella original (`c74a5e86…`). Es la decisión C3-b.
- **Respaldo `public.biblioteca_vectores_c3_lgm_ocr_backup`:**
  - 11 filas, las 11 en el estado auditado (V4, SHA correcto);
  - md5 de `id|hash` `28d88c43b33da112589d26736d882188`, el de las huellas anteriores de §3;
  - **RLS activa**, sin políticas;
  - **sin privilegios** para `anon` ni `authenticated` (SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES y TRIGGER).

### 8.4 Producción (solo lectura, misma fecha)

Lote `OLA15_LGM_2016_01` con su huella auditada `e9af934c1bf5c90c42761519f82d95c3`; 0 filas con la constancia C3; el respaldo C3 no existe. Totales: 92,413 filas, 13,181 visibles y 8,209 V5. **Producción sigue intacta.**

### 8.5 Conclusión

La corrección en staging coincide con el dictamen y con el ensayo PGlite:
- 11 filas corregidas con las huellas y los embeddings esperados y sus constancias;
- 76 filas intactas;
- el art. 80 conservado;
- el respaldo blindado.

No hay hallazgos.

**Producción (`thgrhueckkjdutjvcufp`, pasos 01–02) fue autorizada expresamente por el CLO y ejecutada el 2026-11-29, tras esta auditoría**: consta en §7 («Autorización expresa de producción») y en §9. El paso 99 sigue sin autorizar, y el alias `B-RRGM-NOMBRE` queda fuera.

## 9. Constancia de ejecución y auditoría en producción

**Ejecución (operador, 2026-11-29).**
- El CLO **autorizó expresamente** la producción tras la auditoría de staging (§8).
- Comando: `ejecutar_prod.ps1 -DesdePaso 1 -HastaPaso 2` (`thgrhueckkjdutjvcufp`), desde la rama `feat/fase2-lgm-correccion-c3`.
- Resultado: «OK: pasos completados.». El operador informó el respaldo verificado de 11 filas auditadas con RLS y el lote con la huella `5527070f71c6f7962bbcc50ccdc77f93`.
- El paso 99 **no se ejecutó y sigue sin autorizar**.

**Auditoría de solo lectura (Claude Code, 2026-11-29).** Cada consulta se hizo en `begin transaction read only … rollback`, con `SET LOCAL statement_timeout = '60s'`, a través del MCP de Supabase. **No se escribió en ninguna base.**

### 9.1 Totales y lote

| Comprobación | Producción | Esperado |
|---|---:|---:|
| Filas / visibles / V5 de la tabla | 92,413 / 13,181 / 8,209 | 92,413 / 13,181 / 8,209 (sin cambio: C3 no añade filas) |
| Filas del lote / visibles V5 | 87 / 87 | 87 / 87 |
| PRIMARY vigentes / CONTEXT derogadas | 86 / 1 | 86 / 1 |
| SHA-256 del contenido correcto | 87 | 87 |
| **Huella del lote** (md5 `id\|hash`, orden «C») | **`5527070f71c6f7962bbcc50ccdc77f93`** | `5527070f…` (§3), la misma de staging (§8) |

### 9.2 Las 11 filas corregidas

Arts. 5, 13, 17, 35, 42, 43, 53, 55, 58, 62 y 75.
- Cada una tiene **la huella nueva de §3**, con `sha256(contenido)` correcto y `metadata.article_sha256` igual a la huella.
- Siguen en V5, vigentes y visibles.
- **Ningún residuo de OCR**: ni «ala», «enel», «Enel», «delos», «conla» o «Silos», ni un signo suelto entre palabras.
- **Constancias:** la última entrada de `correcciones_clo` es `C3`, con `hash_anterior` igual a la huella del respaldo en las 11 filas. `correcciones_saneamiento` tiene 13 entradas `C3_RESIDUO_OCR` (2 en los arts. 13 y 62 y 1 en los demás).
- **Solo cambió lo autorizado.** Frente al respaldo, todas las columnas salvo `contenido`, `hash_contenido`, `embedding` y `metadata` son idénticas. En `metadata` solo cambian `article_sha256`, `correcciones_saneamiento` y `correcciones_clo`.
- **Embeddings:** el primer componente, el último y la suma de cada fila son los mismos valores que en staging (§8.1), que coinciden con el paquete (diferencia máxima 2·10⁻⁷).
- **Ruta exacta:** `resolver_articulo_exacto('LEY_GARANTIAS_MOBILIARIAS', '42')` devuelve una fila, `…:42`, con la huella `ef3a3b3c…` y el texto «únicamente a la verificación».

### 9.3 Las 76 filas no corregidas, art. 80 y respaldo

- **76 filas no corregidas:**
  - ninguna lleva la constancia C3;
  - md5 de `id|hash` (orden por `id`): `3cc74a22b5a0451392786be35230c201`;
  - md5 de `id|md5(embedding)`: `98b75b5c5eaa450e4d0cb8a6efe66ccd`.

  Ambos son **idénticos a los auditados antes de C3** (§8.2) y a staging: C3 no tocó ninguna fila fuera de las 11.
- **Art. 80:** conserva literalmente «entrada en vigencias de la», sin constancia C3 y con su huella original (`c74a5e86…`). Es la decisión C3-b.
- **Respaldo `public.biblioteca_vectores_c3_lgm_ocr_backup`:**
  - 11 filas en el estado auditado (V5, SHA correcto);
  - md5 de `id|hash` `28d88c43b33da112589d26736d882188`, las huellas anteriores de §3;
  - **RLS activa**, sin políticas;
  - **sin privilegios** para `anon` ni `authenticated` (SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES y TRIGGER).

### 9.4 Conclusión

**C3 queda CERRADA EN PRODUCCIÓN.** Las 13 correcciones de OCR en los 11 artículos están aplicadas en staging (V4) y en producción (V5), con huellas, embeddings y constancias idénticos al dictamen. Además:
- las 76 filas restantes están intactas;
- el art. 80 se conserva;
- los respaldos están blindados;
- los insumos firmados de la OLA 15 (`15bece35…`, `84effbdb…`, `a2e4a11e…`) no cambiaron.

No hay hallazgos.

**Pendientes:**
1. **C3-e:** PR menor que añada a `verificar-firmadas.ts` el control «paquete OLA 15 + delta C3 = huellas de §3», para que el verificador coincida con el manifiesto firmado de C3 (`342811c6…`). `B-RRGM-NOMBRE` queda fuera salvo orden expresa del CLO.
2. Versionar los SQL ejecutados en `docs/corpus/produccion-ejecutada/`, como en las olas, si el CLO lo ordena. Ya están versionados en esta carpeta, con sus huellas en §4.
3. El paso 99 sigue sin autorizar en ambos destinos.

## Anexo · Reproducir

```powershell
npx tsx scripts/olas/correccion-c3-lgm-ocr.ts --ensayar
# ensayo completo: 25 comprobaciones superadas; lote_md5_post 5527070f…; manifiesto 342811c6…
npx tsx scripts/olas/verificar-firmadas.ts   # 16/16 idénticas
```

Requiere el paquete de la OLA 15 en `out/ola15-lgm/` (`rows.jsonl` `a2e4a11e…` y su caché de embeddings), no versionado.

# Pliego D5–D8 · OLA 16 · Reglamento del Registro de Garantías Mobiliarias (Acuerdo No. 2074-2010, reformado por el Acuerdo No. 001-2020)

**Estado:** D1–D8 FIRMADAS (2026-11-29, Abg. y Not. Fredy Omar Pinel Flores, CLO) · staging ejecutado y auditado (§9) · producción autorizada expresamente, ejecutada (pasos 0–3) y auditada el 2026-11-29 (§10): **OLA 16 CERRADA EN PRODUCCIÓN** · código D8 desplegado y verificado en vivo (§11): **CERRADA DEFINITIVAMENTE** · paso 99 sin autorizar

**Lote:** `OLA16_RRGM_2020_01` · **Instrumento:** `HN:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS` · **Fecha de corte:** 2026-11-29
**Generador:** `scripts/olas/ola16-rrgm.ts` (sobre `scripts/olas/paquete-ola.ts`, sin cambios) · **Paquete:** `out/ola16-rrgm/paquete/` (no versionado; se regenera byte a byte)

> **Alcance.** Este pliego autoriza la carga del paquete en staging (V4) y en producción (V5). No cambia ningún texto ni ninguna clasificación ya firmados.
>
> Para firmar, el CLO cambia la línea **Estado** por la fórmula `D1–D8 FIRMADAS (fecha, firmante)` y marca §8. El ejecutor (`scripts/olas/ejecutar-sql.ts`) lee la firma **solo** en esa línea y exige que este pliego cite el SHA-256 completo de cada SQL que corre (§3).
>
> Hasta entonces **no se escribe en ninguna base de datos**. Los pasos 01–03 de staging (filas ocultas, sin firma) tampoco se ejecutan sin orden del CLO.

## 0. Resumen

- **32 filas**, exactamente las de la matriz firmada (`bb25ff37…`):
  - **28 PRIMARY vigentes**: 24 artículos con el texto de 2011 (vigentes desde el **14-mar-2011**, art. 28) y los arts. 2, 5, 9 y 11 con el texto consolidado de 2020 (vigentes desde el **4-feb-2020**, art. 7 del Acuerdo 001-2020);
  - **4 CONTEXT derogadas**: las versiones de 2011 de los arts. 2, 5, 9 y 11 (`…:N-TEXTO-2011`), con `es_norma_vigente = false` y `num_articulo_norm` vacío.
- **Vínculo estricto con lo firmado.** Cada fila lleva exactamente lo que fija la matriz firmada: huella de contenido, largo, número, norma, rol, vigencia y fechas. También lleva las constancias firmadas de su id (`4d75138b…`). La consolidación de 2020 se rehace desde la capa nativa de La Gaceta 35,166 y debe reproducir byte a byte `articulos_consolidados_A001-2020.txt` (`03926d41…`). Si una sola cosa difiere, el generador aborta.
- **Ensayo PGlite: 40 comprobaciones superadas** (§5). **R3 cumplida:**
  - los números 1–28 resuelven 28 filas vigentes distintas;
  - ninguna de las 4 históricas sale por número, por la consulta exacta de la aplicación ni por la búsqueda semántica con solo vigentes, ni siquiera en el peor caso (consultando con el embedding exacto de cada texto de 2011);
  - sin filtro de vigencia, salen marcadas `false` y el guardián CLO las degrada a CONTEXT.
- **Las 15 olas firmadas anteriores siguen idénticas** (`verificar-firmadas.ts`: 15/15). `paquete-ola.ts` no cambia.
- **Producción hoy** (solo lectura, 2026-11-29): 92,381 filas, 13,149 visibles y 8,177 V5. Hay 0 filas del Reglamento (por lote, instrumento o `norm_id`) y el respaldo no existe. No hay legacy: las únicas fuentes «Reglamento…» son el RLMUN y el Reglamento del Notariado. Staging tampoco tiene filas del Reglamento.
- **Estado esperado tras P3:** 92,413 filas, 13,181 visibles y 8,209 V5.
- **Ejecutor en `--simular`** (sin conexión, 2026-11-29), antes de la firma, con este pliego pendiente:
  - staging 1–3 planifica las tres huellas de §3;
  - staging 1–4 y prod 0–3 **abortan** («la línea “**Estado:**” no dice “D1–D8 FIRMADAS”»).

  Falla cerrado.

## 1. Antecedentes firmados (no se reabren)

| Pieza | Huella | Estado |
|---|---|---|
| Texto D1 de doble testigo (`docs/corpus/fase2/ocr/RRGM_OLA16_articulado_preliminar.txt`) | `a2c75b4f6c056432c6e10795720411a23be8f9808c2fbf204e103b1b2c146b52` | FIRMADA 2026-11-29 (R1-RRGM levantada) |
| Matriz (`matriz_clasificacion.csv`) | `bb25ff37f1c6888d32d02fdc650f205686e762071aaa6dc30abcb7e343b4a291` | FIRMADA 2026-11-29 (R2-RRGM, R3, R4) |
| Constancias (`constancias.csv`, 21) | `4d75138bcc66e218378a08047995d88487885918a3676e0c3830153bdd939d6a` | FIRMADA 2026-11-29 |
| Literales reformados (`literales_reformados_A001-2020.csv`) | `9c67934900420006e34471ca0cb488054a647fa62f6a315ef30fc30c40097bbe` | FIRMADA 2026-11-29 |
| Artículos consolidados (`articulos_consolidados_A001-2020.txt`) | `03926d4140d34fe5306f8db173bdb049b39ffe1d20d1a557bf325c2b8fe25a42` | FIRMADA 2026-11-29 |
| La Gaceta 35,166, Acuerdo 001-2020 (PDF nativo) | `d54d09691e8a3503ee7fd89973a9dd0e4307e971a3c567c5693f773c642c4b24` | fuente D3 (el generador verifica su huella) |

**Limpieza del hallazgo BAJO del #190** (en esta rama, sin alterar ninguna huella firmada; el generador de la matriz reproduce las cuatro):
- **Expediente:** se retiró la instrucción residual «sustituye `PENDIENTE DE FIRMA`…», ya firmada. La materia deja de figurar como «R5», porque no es una reserva y quedó resuelta (`02_CIVIL`). §8 cita «R2-RRGM, R3 y R4» en lugar de «R2–R5». Se añadió la lista cerrada de códigos: `R1-RRGM` (levantada), `R2-RRGM`, `R3` y `R4`.
- **Generador de la matriz:** las claves internas de las constancias se llamaban `R2`, `R5`, `R9`, `R11`, `N2M` y `S`, y se confundían con los códigos de reserva. Ahora se llaman `REFORMA_2`…`REFORMA_11`, `NOTA_2M` y `SUSTITUCION_2011`. Son internas: la salida es byte a byte la misma.

## 2. El paquete

**Cada fila** (`rows.jsonl`, `80758f76…`):

| Campo | Valor |
|---|---|
| `id` | `OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:<n>`; las históricas, `…:<n>-TEXTO-2011` |
| `num_articulo` / `num_articulo_norm` | `<n>` / `<n>`; las históricas, `<n>` / **NULL** |
| `fuente` | «Reglamento del Registro de Garantías Mobiliarias de Honduras (Acuerdo No. 2074-2010)» |
| `fuente_tipo` | `codigo`, como todas las filas V5 (también el RLMUN); la ruta exacta de la aplicación solo busca `codigo` |
| `materia` | **`02_CIVIL`** (D5(a), adelantada por el CLO) |
| `coleccion` / `jurisdiccion` | `mayalex_normativos` / `HN` |
| `contenido` | el texto firmado, con su encabezado «Artículo N.» y su epígrafe (D2 firmada) |
| `metadata` | las claves de la OLA 15 (`norm_id`, `instrumento_id`, `ola`, `ordinal`, `decreto` = «Acuerdo 2074-2010», `texto_origen`, `edicion_fuente`, `pdf_sha256`, `article_sha256`, `ubicacion` = `[]` como el RLMUN, `constancias`, `correcciones_saneamiento` = `[]`, `sustituye_id_legacy`, `vigente_desde`, `expediente`, `matriz_sha256`, `texto_d1_sha256`, `reservas`), más `testigos_texto_base` (`0af76a20…`, `6ddef96e…`) |
| `reservas` | `R2-RRGM` en las 32 filas |

**Las dos versiones de los arts. 2, 5, 9 y 11:**

| | `…:N` (vigente) | `…:N-TEXTO-2011` (histórica) |
|---|---|---|
| Rol / `es_norma_vigente` | PRIMARY / `true` | CONTEXT / `false` |
| `num_articulo_norm` | `N` | NULL |
| `vigente_desde` | `2020-02-04` | `2011-03-14`, con `derogado_desde` `2020-02-04` y `derogado_por` «Acuerdo 001-2020» |
| Enlace | `version_anterior_id` → la histórica | `version_vigente_id` → la vigente |
| Testigo (`pdf_sha256`) | La Gaceta 35,166 (`d54d0969…`) | La Gaceta 32,466 (`0af76a20…`) |
| Constancias firmadas | `REFORMA A001-2020` (+ `NOTA 2(m)` en el art. 2; + errata de origen en 2, 5 y 9) | `SUSTITUCION A001-2020` (+ errata de origen en 2 y 9) |

**Constancias editoriales del expediente §4 (propuesta D5(c)).** El CLO las aprobó el 2026-11-29, pero quedaron en el expediente y no en `constancias.csv`, para no cambiar las huellas firmadas. Este paquete las incorpora a `metadata.constancias`, con `nota` = «EXPEDIENTE_D1_D4 §4»:
- art. 2: «(d) (k) (l)» con espacios;
- art. 9: el punto final del (a)(ii) y la nota doctrinal sobre el (a).

Solo afectan a la metadata de dos filas: **no cambian ningún contenido ni ninguna huella de la matriz**. El generador comprueba que las constancias firmadas de cada fila sigan siendo exactamente las de `constancias.csv`.

## 3. Huellas del manifiesto

| Destino | Paso | Archivo | Bytes | SHA-256 | Firma |
|---|---|---|---|---|---|
| staging | 1 | `staging/01_insert_staging.sql` | 133,692 | `714c436bd702243d651c5fb9b872cb2118486c5f526020370de109bf8d083263` | no |
| staging | 2 | `staging/02_embeddings_staging.sql` | 124,381 | `750c87d5b18a2f1a052d30978dcea583edb8c7c376947f1737a001e06230c408` | no |
| staging | 3 | `staging/03_verificacion_staging.sql` | 1,955 | `fecee3032d161e2f55b87dbea0a6b337874e55d78e6bb65aca89c90b862dbc45` | no |
| staging | 4 | `staging/04_visibilidad_v4_staging.sql` | 9,452 | `ce348dd339facee503245dfd948de6ad66ee8698ba6614411400343b69c0322c` | **sí** |
| prod | 0 | `prod/00_precheck_y_respaldo_prod.sql` | 1,543 | `896bbcf82c2654b4d3a16e4ae107f512f9c66817ec33bc0f139d0d5039965f26` | **sí** |
| prod | 1 | `prod/01_datos_prod.sql` | 135,092 | `96632c613770d5df8edc3c6e17eebf5f1e5c93d4a413ede27fded4bcbf2ab458` | **sí** |
| prod | 2 | `prod/02_embeddings_prod.sql` | 126,501 | `a037537d612cf92571bb371654e16028282ef1998afd387c84cff2090c050dbd` | **sí** |
| prod | 3 | `prod/03_activacion_v5_prod.sql` | 9,988 | `a4057567b143170f04b471a990f854bd7eaffb21f14d2acf1cd986ccf25fb553` | **sí** |
| prod | 99 | `prod/99_reversion_prod.sql` (solo por orden del CLO) | 495 | `a9dfa1e223dc80c36f0704928a6a3c59f1acd9e43b2aca94254fa1ac6b2b6f43` | **sí** |

| Otros archivos | SHA-256 |
|---|---|
| `manifiesto_paquete.json` | `13e175f25bd9b777f28cffc12dac9d6327ae92bbcaec6d1b23906e2699eac015` |
| `rows.jsonl` | `80758f76abe8da5da9bc3d5e3cb98d0d4b191cb1f0126a23652ae6608f58df1c` |
| `manifiesto_articulos.json` (versionado en esta carpeta) | `5f77054ef11ea94f1cce3a626284442bde3bacb35a2a92097586e46d8c04925d` |
| Texto del lote (`id` + contenido de las 32 filas) | `b5c138d40d5075194dc001c6326e6d502a84dd30165848b2f0034f4757cf1610` |
| `ejecutar_staging.ps1` | `d4b173e7b935bf7f07dd9d123c4394cec4a6e6db8a64de7b35bdc2e1d0420ab5` |
| `ejecutar_prod.ps1` | `8d4e6d6098c043413fd6466f1f2657847b67a686fe9932de4d355726c29ee991` |

Dos corridas del generador dieron las mismas 14 huellas.

## 4. Carga: orden, precondiciones y postcondiciones

**Ejecución.** El CLO la hace en su terminal, con los envoltorios `.ps1`:
- la URL de la base se teclea oculta y se borra al terminar;
- hay que teclear el project ref;
- en producción, además, la frase `PROMOVER OLA16_RRGM_2020_01 A PROD`.

**Staging** (`aicakncgtuiiuomflkqj`):
1. **01**: inserta 32 filas **ocultas**, con vigencia NULL y sin embedding. Es idempotente.
2. **02**: escribe los embeddings, solo en filas con embedding NULL.
3. **03**: verificación de solo lectura:
   - 32 filas con SHA-256 correcto y embedding;
   - 28 números distintos;
   - 4 filas históricas sin número.
4. **04** (con firma) aplica la V4.
   - *Precondición:* las 32 filas están ocultas, sin vigencia y con embedding.
   - *Postcondiciones:* 32 visibles V4, 28 PRIMARY vigentes, 4 CONTEXT derogadas, 0 derogadas PRIMARY, y las 4 filas sin número siguen siendo CONTEXT con `false`.

**Producción** (`thgrhueckkjdutjvcufp`, todo con firma):
- **00**: crea el respaldo con RLS y sin privilegios para anon/authenticated. Aborta si el respaldo ya existe o si el lote ya está en V5.
- **01**: inserta 32 filas ocultas con vector cero. Aborta si falta el respaldo.
- **02**: sustituye el vector cero por el real.
- **03**: activa la V5 de forma atómica, con las mismas postcondiciones que la V4, más `promocion_fecha` y `promocion_ola`.
- **99**: revierte, borrando el lote. Solo por orden del CLO.

Cualquier fallo revierte la transacción entera. No hay legacy que ocultar.

## 5. Ensayo PGlite (2026-11-29)

**Montaje:**
- PostgreSQL en memoria con pgvector real; nada persiste.
- Tabla con las mismas columnas, la restricción `chk_fuente_tipo` y el índice `(instrumento_id, num_articulo_norm)` de producción.
- Las **dos RPC con el mismo cuerpo que producción** (md5 de `prosrc` `37735385…` / `4392a97a…`, comprobado en el ensayo).
- **Filas ajenas de control con números que colisionan:** los arts. 2 y 9 de la LGM (otro instrumento, vigentes), el art. 28 de la Ley de Propiedad y una fila legacy oculta con número 9.

Registro completo en `out/ola16-rrgm/paquete/ensayo_pglite.log`. **40 comprobaciones superadas:**

**Idempotencia y fallo cerrado:**
- staging 04 antes de 01 y antes de 02 aborta;
- staging 01 y 02 repetidos no cambian nada;
- staging 04 repetido aborta sin cambios;
- prod 01 sin respaldo aborta;
- prod 00 repetido aborta (el respaldo ya existe);
- prod 01 y 02 repetidos no cambian nada;
- prod 03 antes de 02 aborta;
- prod 03 aborta en tres casos más:
  - con el contenido del **art. 9 vigente** alterado («precondición V5: 31 filas»);
  - con el contenido del **art. 2 de 2011** alterado («precondición V5: 31 filas»);
  - con la **histórica del art. 5 numerada «5»** («postcondición filas históricas sin num_articulo_norm = 3 (esperado 4)»);
- prod 03 repetido aborta;
- prod 99 dos veces deja la base como al principio.

Las filas ajenas al lote quedan con huella idéntica en cada fase.

**Postcondiciones**, idénticas en staging V4 y en prod V5:

| Total | Visibles | PRIMARY vigentes | CONTEXT derogadas | Sin número | Números distintos | Con embedding | SHA correcto | Desde 2011 | Desde 2020 | Materia `02_CIVIL` | Enlaces histórica → vigente | Enlaces vigente → histórica |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 32 | 32 | 28 | 4 | 4 | 28 | 32 | 32 | 28 | 4 | 32 | 4 | 4 |

**Respaldo:** 0 filas, RLS activa, sin privilegios para anon/authenticated.

**R3 · aislamiento de las 4 versiones históricas** (en staging V4 y en prod V5):

1. **Barrido 1–28** por `resolver_articulo_exacto('REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS', n)`: cada número devuelve **exactamente una fila vigente**, con la huella firmada; son 28 distintas. Ninguna histórica sale por ningún número. Los arts. 2, 5, 9 y 11 devuelven el texto de 2020 (`080dd001…`, `e105324f…`, `0443485a…`, `fbfb85e4…`). Antes de la V4, con el lote oculto, el art. 9 no devuelve nada.
2. **Consulta exacta de la aplicación** (`lib/rag/search.ts`: `num_articulo = n`, `fuente_tipo = 'codigo'`, `es_norma_vigente = true`), para 2, 5, 9 y 11:
   - del lote solo sale la versión de 2020;
   - la de 2011 solo saldría con `es_norma_vigente = false`, paso que el código eliminó por orden del CLO (28-oct-2026);
   - el art. 2 de la LGM sigue apareciendo aparte, como hoy, porque esa consulta no filtra por instrumento.
3. **Semántica con solo vigentes, peor caso**, consultando con el embedding **exacto** de cada texto de 2011:
   - ninguna de las 4 históricas sale;
   - la versión vigente sale **primera** en los cuatro casos.
4. **Semántica sin filtro de vigencia**: cada histórica sale marcada `false`. El guardián CLO la degrada a CONTEXT con `VIGENCIA_FALSE_EXCLUIDA`, además de `SIN_INSTRUMENT_ID`, `ROL_DECLARADO_CONTEXT` e `IDENTIDAD_PAIS_INCONSISTENTE`. **Falla cerrado.**
5. **Barrido semántico completo**: consultando con el embedding de **cada una de las 32 filas**, con solo vigentes, salen 640 resultados y **ninguna fila histórica**.

**Preguntas en lenguaje natural sobre lo reformado en 2020** (solo vigentes; ninguna histórica sale):

| Pregunta | Artículo esperado | Posición |
|---|---|---|
| «¿Qué es el número DIRRSAC en el Registro de Garantías Mobiliarias?» | 2 | **1** de 20 |
| «¿Quién debe autorizar el formulario registral de cesión?» | 5 | **1** de 20 |
| «¿Cómo se identifica a una persona jurídica que no es comerciante social ni asociación civil como deudor garante?» | 9 | **1** de 20 |

**Guardián CLO hoy (R4).** El art. 9 vigente sale CONTEXT con `SIN_INSTRUMENT_ID` e `IDENTIDAD_PAIS_INCONSISTENTE`, porque el instrumento todavía no está en el catálogo (`INSTRUMENTO_DESCONOCIDO`). Es lo mismo que en las OLA 14 y 15 antes de su D8, y falla cerrado. Se corrige con el PR de código posterior a la carga.

## 6. Decisiones D5–D8 (propuestas)

**D5 · Clasificación y metadatos del paquete.**
- 32 filas según la matriz firmada (§1–§2).
- `vigente_desde` 2011-03-14 / 2020-02-04.
- Las 4 históricas, enlazadas con sus vigentes.
- `R2-RRGM` consta en la metadata de las 32 filas.

Puntos que el CLO decide:
- **(a) Materia `02_CIVIL`**, adelantada por el CLO el 2026-11-29 para acompañar a la LGM.
- **(b) Encabezado y epígrafe** «Artículo N. Epígrafe.», conservados conforme a la matriz firmada. Es la D2 firmada; retirarlos cambiaría las 32 huellas.
- **(c) Constancias editoriales del expediente §4** en `metadata.constancias` de los arts. 2 y 9 vigentes (§2). Alternativa: no incorporarlas, y quedan solo en el expediente. Eso cambia los SQL 01 y 04 de staging y 01 y 03 de prod, y sus huellas, pero no los textos.

**D6 · Embeddings y SQL.**
- Embeddings: 384 dimensiones, `Xenova/multilingual-e5-small` con el prefijo «passage: », normalizados y validados por el generador. Caché en `out/ola16-rrgm/paquete/embeddings_cache.jsonl`.
- El modelo solo lee los primeros 512 tokens de cada artículo, como en todas las olas. Los artículos largos (el art. 2, de 4,986 caracteres) quedan representados por su comienzo.
- SQL: los 9 archivos de §3, con sus huellas. `paquete-ola.ts` no cambia.

**D7 · Ensayo y staging.**
- Se acepta el ensayo de §5, con R3 satisfecha.
- El CLO ejecuta `ejecutar_staging.ps1` (pasos 1–4).
- Después, Claude Code verifica en solo lectura las mismas postcondiciones y las comprobaciones R3 sobre staging, y lo anota como §9 en este pliego.

**D8 · Producción y desbloqueo.**
- Tras §9, el CLO ejecuta `ejecutar_prod.ps1` (pasos 0–3). El paso 99, solo por orden expresa.
- Después: verificación de solo lectura (§10), versionado del SQL ejecutado en `docs/corpus/produccion-ejecutada/` y un PR de código aparte (R4) que:
  - registre `REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS` en el catálogo de identidad, el detector, el gate y los guardianes;
  - añada el lote a `verificar-firmadas.ts` (16 paquetes);
  - cierre el hallazgo **B-R7-RGM** de la OLA 15.

## 7. Reservas

| Reserva | Estado |
|---|---|
| R1-RRGM · Testigo único del texto base | **Levantada** (2026-11-29, doble testigo) |
| R2-RRGM · Barrido de reformas posteriores a febrero de 2020 no exhaustivo | **Abierta.** Consta en la metadata de las 32 filas. Si aparece otra reforma, se detiene la carga y se reabre la D4 |
| R3 · Cuatro filas históricas de 2011 en el lote | **Satisfecha por el ensayo** (§5, comprobaciones R3 1–5, en staging V4 y en prod V5) |
| R4 · Registro del instrumento en el código | **Abierta.** PR de código posterior a la carga (D8); hasta entonces las filas salen CONTEXT en la aplicación (falla cerrado) |

**Fuera de esta OLA:** el candidato **C3** (art. 42(5) de la LGM), que se atenderá inmediatamente después de cerrar la OLA 16.

## 8. Decisiones para firma

| Decisión | Propuesta | Firma |
|---|---|---|
| D5 | Clasificación y metadatos (§6): (a) materia `02_CIVIL`; (b) encabezado y epígrafe conservados; (c) constancias editoriales del expediente §4 en la metadata de los arts. 2 y 9 | ☑ **Aprobada** por el CLO (2026-11-29): (a) materia `02_CIVIL`; (b) encabezado y epígrafe conforme a la matriz firmada; (c) las tres notas del §4 del expediente se conservan en la metadata de los arts. 2 y 9 vigentes, sin cambio de las huellas del manifiesto (`13e175f2…`, `80758f76…`, `5f77054e…`) ni de los 9 SQL |
| D6 | Embeddings y SQL, con las 9 huellas de §3 y el manifiesto `13e175f25bd9b777f28cffc12dac9d6327ae92bbcaec6d1b23906e2699eac015`; `prod/99_reversion_prod.sql` sin autorizar | ☑ **Aprobada** por el CLO (2026-11-29): las 9 huellas de §3 y el manifiesto `13e175f2…`; **`prod/99_reversion_prod.sql` queda sin autorizar** |
| D7 | Ensayo de §5 aceptado (R3 satisfecha); staging 1–4 por el CLO y verificación de solo lectura (§9) | ☑ **Aprobada** por el CLO (2026-11-29): ensayo aceptado (40/40, R3 satisfecha); el operador ejecuta **solo staging** (`aicakncgtuiiuomflkqj`, pasos 1–4) y Claude Code audita en solo lectura (§9) |
| D8 | Producción 0–3 tras §9; 99 solo por orden; verificación §10 y PR de código posterior (R4) | ☑ **Aprobada** por el CLO (2026-11-29) **en su contenido, sin autorización de ejecución**: producción (`thgrhueckkjdutjvcufp`) y el paso 99 quedan **sin autorizar** hasta que se complete y audite en solo lectura la promoción en staging (§9) y el CLO lo autorice expresamente; filas bajo la reserva R4 hasta el PR de código; R2-RRGM se mantiene |

**Condiciones de ejecución.** La fórmula «D1–D8 FIRMADAS» habilita técnicamente al ejecutor para todos los pasos con firma, porque el ejecutor no distingue destinos. Aun así, el CLO ordena:

1. ejecutar **solo staging** (pasos 1–4, `aicakncgtuiiuomflkqj`);
2. esperar la auditoría de solo lectura de §9;
3. ejecutar producción (pasos 0–3) solo con su autorización expresa posterior.

El paso 99 no está autorizado. Claude Code no ejecuta SQL en ninguna base: el operador corre los `.ps1` en su terminal.

Firma: **aprobado** · **Abg. y Not. Fredy Omar Pinel Flores**, CLO / Director Maya Lex · Fecha: **2026-11-29** · *Registrada por Claude Code por orden expresa del CLO. Antes de registrarla se verificó que las 9 huellas de §3, el manifiesto (`13e175f2…`), `rows.jsonl` (`80758f76…`) y `manifiesto_articulos.json` (`5f77054e…`) coinciden con el paquete regenerado, y que el ejecutor reconoce la fórmula en modo `--simular` (sin conexión).*

## 9. Constancia de ejecución y auditoría en staging

**Ejecución (operador, 2026-11-29).**
- Comando: `ejecutar_staging.ps1` (`aicakncgtuiiuomflkqj`), pasos 1–4, desde la rama `feat/fase2-ola16-rrgm-paquete-d5-d8`.
- Resultado: «OK: pasos completados.». El operador informó 32 filas visibles V4, 28 PRIMARY vigentes, 4 CONTEXT históricas, 32 embeddings y 32 huellas SHA-256.

**Auditoría de solo lectura (Claude Code, 2026-11-29).** Cada consulta se hizo en `begin transaction read only … rollback`, con `SET LOCAL statement_timeout = '60s'`, a través del MCP de Supabase. **No se escribió en ninguna base.**

### 9.1 Conteos, huellas y embeddings

| Comprobación | Staging | Esperado |
|---|---:|---:|
| Filas de la tabla (antes 1,172) | 1,204 | 1,204 |
| Filas del lote | 32 | 32 |
| Visibles V4 | 32 | 32 |
| PRIMARY vigentes | 28 | 28 |
| CONTEXT derogadas | 4 | 4 |
| Derogadas PRIMARY (prohibido) | 0 | 0 |
| Sin `num_articulo_norm` (todas CONTEXT con `false`) | 4 (4) | 4 (4) |
| `num_articulo_norm` distintos | 28 | 28 |
| Embeddings presentes y no nulos (≠ vector cero) | 32 | 32 |
| SHA-256 del contenido correcto | 32 | 32 |
| `vigente_desde` 2011-03-14 / 2020-02-04 | 28 / 4 | 28 / 4 |
| Materia `02_CIVIL` / `fuente_tipo` `codigo` | 32 / 32 | 32 / 32 |
| `adjudicacion` = este pliego / `matriz_sha256` = `bb25ff37…` | 32 / 32 | 32 / 32 |
| Reserva `R2-RRGM` en la metadata | 32 | 32 |
| Enlaces histórica → vigente / vigente → histórica | 4 / 4 | 4 / 4 |
| Constancias del expediente §4 (D5(c)) | 3 | 3 |
| Filas del instrumento fuera del lote | 0 | 0 |

- **Huellas de contenido:** md5 de las 32 parejas `id|hash_contenido` en staging = `98d1c21331457e1c08cc526cef3848db`. Es idéntico al calculado sobre `rows.jsonl` del paquete firmado (`80758f76…`), así que las **32 huellas SHA-256 son las firmadas**.
- **Manifiesto:** `manifiesto_paquete.json` local = `13e175f25bd9b777f28cffc12dac9d6327ae92bbcaec6d1b23906e2699eac015`, el citado en §3. El ejecutor exigió además la huella de cada SQL antes de correrlo.
- **Embeddings:** para cada una de las 32 filas, el primer componente, el último y la suma de los 384 coinciden con el paquete (diferencia máxima 3·10⁻⁷, redondeo de `real`). La norma está entre 0.999999 y 1.000001 en todas.
- **RPC de staging:** mismo cuerpo que producción y que el ensayo (md5 de `prosrc` `3773538539da7da81472ab8f9fd9cee5` / `4392a97aebc5ae90860a8ed2caa8124e`).

### 9.2 Reserva R3 sobre staging real

1. **Barrido 1–28** por `resolver_articulo_exacto('REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS', n, 20)`:
   - 28 filas, una por número, ninguna nula, 28 ids distintos, todas vigentes;
   - cada número devuelve su id esperado (`…:n`) y **ninguna histórica** sale por ningún número;
   - md5 de los `id|hash` devueltos = `910bdc8ca53aa1857147d2ca274ffa3e`, idéntico al de las 28 filas vigentes del paquete firmado;
   - los arts. 2, 5, 9 y 11 devuelven el texto consolidado de 2020: `080dd001…`, `e105324f…`, `0443485a…`, `fbfb85e4…`.
2. **Consulta exacta de la aplicación** (`num_articulo = n`, `fuente_tipo = 'codigo'`, visibles), para 2, 5, 9 y 11:
   - con `es_norma_vigente = true`, del lote solo la versión vigente (`…:2`, `…:5`, `…:9`, `…:11`);
   - con `false`, solo la histórica (`…:N-TEXTO-2011`), paso que la aplicación ya no ejecuta.
3. **Semántica con solo vigentes, peor caso** (`buscar_biblioteca_v3` con el embedding real de cada fila de 2011, `k = 20`): en los 4 casos, 20 resultados, **0 históricas**, y la versión vigente de 2020 sale en la **posición 1**.
4. **Semántica sin filtro de vigencia** (`k = 40`): cada histórica sale en la posición 1, marcada `es_norma_vigente = false`. El guardián CLO la degrada a CONTEXT (`VIGENCIA_FALSE_EXCLUIDA`), como en el ensayo.
5. **Barrido semántico completo:** 32 consultas con solo vigentes, una con el embedding de cada fila del lote: **640 resultados, 0 filas históricas**.

### 9.3 Producción (solo lectura, misma fecha)

92,381 filas, 13,149 visibles, 8,177 V5; 0 filas del lote o del instrumento; el respaldo `biblioteca_vectores_ola16_rrgm_2020_01_backup` no existe. **Producción sigue intacta.**

### 9.4 Conclusión

La promoción en staging coincide con lo firmado y con el ensayo PGlite: conteos, huellas, embeddings y R3, en las tres rutas. No hay hallazgos.

**Producción (`thgrhueckkjdutjvcufp`, pasos 0–3) queda en condiciones de ejecutarse cuando el CLO lo autorice expresamente.** El paso 99 sigue sin autorizar.

## 10. Constancia de ejecución y auditoría en producción

**Ejecución (operador, 2026-11-29).**
- El CLO **autorizó expresamente** la producción tras la auditoría de staging (§9).
- Comando: `ejecutar_prod.ps1 -DesdePaso 0 -HastaPaso 3` (`thgrhueckkjdutjvcufp`), desde la rama `feat/fase2-ola16-rrgm-paquete-d5-d8`.
- Resultado: «OK: pasos completados.».
- El paso 99 (reversión) **no se ejecutó y sigue sin autorizar**.

**Auditoría de solo lectura (Claude Code, 2026-11-29).** Cada consulta se hizo en `begin transaction read only … rollback`, con `SET LOCAL statement_timeout = '60s'`, a través del MCP de Supabase. **No se escribió en ninguna base.**

### 10.1 Totales de producción

| | Antes (§0, §9.3) | Después | Esperado | Diferencia |
|---|---:|---:|---:|---:|
| Filas | 92,381 | **92,413** | 92,413 | +32 |
| Visibles | 13,149 | **13,181** | 13,181 | +32 |
| V5 | 8,177 | **8,209** | 8,209 | +32 |

### 10.2 Lote `OLA16_RRGM_2020_01`

| Comprobación | Producción | Esperado |
|---|---:|---:|
| Filas / visibles V5 | 32 / 32 | 32 / 32 |
| PRIMARY vigentes (todas con materia `02_CIVIL`) | 28 (28) | 28 (28) |
| CONTEXT derogadas (las 4 de 2011, sin `num_articulo_norm`, `false`) | 4 (4) | 4 (4) |
| Derogadas PRIMARY (prohibido) | 0 | 0 |
| `num_articulo_norm` distintos | 28 | 28 |
| Embeddings reales (≠ vector cero) | 32 | 32 |
| SHA-256 del contenido correcto | 32 | 32 |
| `vigente_desde` 2011-03-14 / 2020-02-04 | 28 / 4 | 28 / 4 |
| `fuente_tipo` `codigo` / `adjudicacion` = este pliego / `matriz_sha256` `bb25ff37…` | 32 / 32 / 32 | 32 / 32 / 32 |
| `promocion_fecha` / `promocion_ola` | 2026-11-29 / OLA16 | 2026-11-29 / OLA16 |
| Reserva `R2-RRGM` en la metadata | 32 | 32 |
| Enlaces histórica → vigente / vigente → histórica | 4 / 4 | 4 / 4 |
| Constancias del expediente §4 (D5(c)) | 3 | 3 |
| Filas del instrumento fuera del lote | 0 | 0 |

- **Huellas:** el md5 de las 32 parejas `id|hash_contenido` es `98d1c21331457e1c08cc526cef3848db`, idéntico al del paquete firmado (`rows.jsonl` `80758f76…`) y al de staging (§9). Las 32 huellas SHA-256 son las firmadas.
- **Embeddings:** para las 32 filas, el primer componente, el último y la suma coinciden con el paquete (diferencia máxima 3·10⁻⁷).
- **Respaldo** `biblioteca_vectores_ola16_rrgm_2020_01_backup`:
  - existe, con **0 filas** (no había filas previas del Reglamento);
  - **RLS activa** y sin políticas;
  - **sin privilegios** para `anon` ni `authenticated` (SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES y TRIGGER).
- **Sin daños colaterales:** el lote de la LGM (`OLA15_LGM_2016_01`) sigue con 87 filas y md5 `id|hash` `e9af934c1bf5c90c42761519f82d95c3`, el mismo de su cierre. Las RPC de producción no cambiaron (`37735385…` / `4392a97a…`).

### 10.3 Reserva R3 en producción

1. **Barrido 1–28** por `resolver_articulo_exacto`:
   - 28 filas, una por número, 28 ids distintos, todas vigentes y cada una con su id esperado;
   - **ninguna histórica**;
   - md5 `id|hash` = `910bdc8ca53aa1857147d2ca274ffa3e`, el de las 28 vigentes del paquete;
   - los arts. 2, 5, 9 y 11 devuelven el texto de 2020: `080dd001…`, `e105324f…`, `0443485a…`, `fbfb85e4…`.
2. **Consulta exacta de la aplicación** para 2, 5, 9 y 11: con `es_norma_vigente = true`, del lote solo la versión vigente; con `false`, solo la histórica (paso que la aplicación ya no ejecuta). Como hoy, la consulta por número sin instrumento también trae artículos homónimos de otras normas (21–22 por número); la aplicación los separa por instrumento.
3. **Semántica con solo vigentes, peor caso** (embedding de cada fila de 2011): en los 4 casos, 20 resultados, **0 históricas**, y la versión de 2020 en la **posición 1**.
4. **Semántica sin filtro de vigencia:** cada histórica sale en la posición 1, marcada `false`, y el guardián CLO la excluye (`VIGENCIA_FALSE_EXCLUIDA`).
   - *Nota:* en el caso del art. 2, esta búsqueda sin filtro devolvió 15 resultados en lugar de 20. Es el recorte del pool por el filtro posterior al índice HNSW, ya medido como **M-HNSW** (`docs/retrieval/MEDICION_M_HNSW_2026-11-29.md`). No afecta al aislamiento.
5. **Barrido semántico completo:** 32 consultas con solo vigentes, una con el embedding de cada fila del lote: **640 resultados (20 por consulta), 0 filas históricas**.

### 10.4 Conclusión

La OLA 16 queda **cerrada en producción**:
- 32 filas V5, con las huellas firmadas y los embeddings del paquete;
- las 4 versiones históricas de 2011 quedan aisladas por todas las rutas (R3);
- el respaldo está blindado, y ninguna fila ajena ni ninguna RPC cambió.

No hay hallazgos nuevos.

**Pendientes:**
1. **PR documental:** versionar los 4 SQL ejecutados en producción (00–03) en `docs/corpus/produccion-ejecutada/ola16-rrgm/`, como en la OLA 15.
2. **PR de código D8 (R4):**
   - registrar `REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS` como fundamento citable (catálogo, detector, gate, guardianes);
   - añadir el lote a `verificar-firmadas.ts` (16 paquetes);
   - cerrar de raíz el hallazgo **B-R7-RGM**.

   Hasta entonces, las filas salen CONTEXT en la aplicación (`SIN_INSTRUMENT_ID`), que falla cerrado.
3. **Reservas abiertas:**
   - `R2-RRGM` (barrido de reformas posteriores a febrero de 2020);
   - `R4` (cierra con el PR D8);
   - el paso 99 sigue sin autorizar.
4. **Fuera de esta OLA:** el candidato **C3** (art. 42(5) de la LGM), que se atenderá a continuación por decisión del CLO.

## 11. Cierre definitivo: verificación en vivo tras el despliegue del código D8

**Fecha:** 2026-11-29. Lo hizo Claude Code **sin escribir en ninguna base de datos**.

**Despliegue.** Vercel `dpl_Bg3S3jkuf3AkB1cFTfb9WXLa3vmP`, estado `READY`, en producción, commit `5942107` (#194, fusionado a las 14:32 HN con CI en verde, 3,795 pruebas). `mayalexhn.com` es alias de ese despliegue, sin `aliasError`.

**Método** (el mismo de la §11 de la OLA 15). No se consultó la búsqueda a través de `mayalexhn.com`:
- `/api/rag` responde 410 por orden del CLO;
- `/api/chat` exige sesión y **escribe** en `consultas` y en el conteo de uso.

En su lugar se reprodujo la búsqueda con:
- **los datos y las funciones reales de producción**, en transacciones `read only` con `statement_timeout` de 60 s: la consulta exacta de la aplicación para los números 1–28, `buscar_biblioteca_v2` con sus dos pools (general y vigente) y las filas del Reglamento y de la LGM;
- **el código desplegado** (`main` = `5942107`): detector, gate, `resolverArticuloExacto`, filtros de `buscarEnSupabase` y complemento R7.

El embedding de la consulta se calculó localmente con el mismo modelo y prefijo que `lib/rag/embed.ts` (`multilingual-e5-small`, «query: »). El corte final reproducido es el de `flag_rerank` apagado, el de todos los usuarios salvo el CLO: k = 5.

**Estado de producción al verificar:**
- 92,413 filas, 13,181 visibles y 8,209 V5;
- md5 `id|hash` del Reglamento `98d1c213…` y de la LGM `e9af934c…`, los firmados.

### 11.1 Ruta exacta: números 1–28

- La consulta exacta de la aplicación (`num_articulo = n`, `fuente_tipo = 'codigo'`, vigentes y visibles) trae de producción **611 candidatos** para los números 1–28 (20–23 por número), de **24 fuentes**. Entre ellas están la LGM, el RLMUN y el Reglamento del Notariado, que comparten números con el Reglamento.
- De esos candidatos, **28 son del Reglamento, uno por número, y ninguno es histórico**.
- Con el código desplegado, consultas de la forma «artículo n del Reglamento del Registro de Garantías Mobiliarias» y «artículo n del Reglamento de la Ley de Garantías Mobiliarias» resuelven **28/28** a su fila vigente del Reglamento, **PRIMARY**, y descartan las filas de las otras 23 fuentes.
- Los arts. 2, 5, 9 y 11 devuelven el texto de 2020: «DIRRSAC…», «Formulario Registral de Cesión», «… u Otro», «Número DIRRSAC». Las 4 filas de 2011 no salen por ninguna consulta.

### 11.2 Identidad por acuerdo y alias

| Consulta | Gate desplegado |
|---|---|
| «artículo 26 del Acuerdo 2074-2010» / «… del Acuerdo No. 2074-2010» | `SPECIFIC_RESOLVED` → Reglamento |
| «artículo 5 del Reglamento de la Ley de Garantías Mobiliarias» | `SPECIFIC_RESOLVED` → Reglamento |
| «artículo 5 del Reglamento General de la Ley de Garantías Mobiliarias» | `SPECIFIC_RESOLVED` → Reglamento |
| «artículo 2 del Reglamento del Registro de Garantías Mobiliarias, reformado por el Acuerdo 001-2020» | `SPECIFIC_RESOLVED` → Reglamento |
| «artículo 2 del Acuerdo 001-2020» / «… No. 001-2020» | **`SPECIFIC_UNRESOLVED`, sin identidad (falla cerrado)** |
| «artículo 47 de la Ley de Garantías Mobiliarias» | `SPECIFIC_RESOLVED` → Ley (sin cambio) |
| «artículo 9 del Reglamento del Registro de Garantías Mobiliarias de Guatemala» | `SPECIFIC_UNRESOLVED` (falla cerrado) |

**Visto bueno expreso del CLO (2026-11-29)** al alias «Reglamento (General) de la Ley de Garantías Mobiliarias» → `REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS`, decisión del #194. Nunca resuelve a la Ley.

### 11.3 Preguntas abiertas: B-R7-RGM y no regresión de la LGM

| # | Pregunta | Gate | Top 5 de la búsqueda real (k = 5) | Complemento R7 |
|---|---|---|---|---|
| P1 | «¿Qué establece el reglamento sobre las tasas del registro de garantías mobiliarias?» | NONE | Regl. 1, Ley 15, Ley 14, Regl. 15, **Ley 54** | tema del Reglamento → ninguno |
| P2 | «¿Cuánto cuesta inscribir en el Registro de Garantías Mobiliarias según su reglamento?» | NONE | Regl. 1, Ley 39, Ley 15, Ley 81, Ley 8 | tema del Reglamento → ninguno |
| P3 | «¿Qué dice el reglamento de garantías mobiliarias sobre el formulario registral de cesión?» | **SPECIFIC_UNRESOLVED** | — (falla cerrado) | ninguno (el gate bloquea también el complemento) |
| P4 | «¿Quién administra el Registro de Garantías Mobiliarias?» (LGM) | NONE | Regl. 1, Ley 41, Regl. 15, Ley 43, Ley 14 | tema de la Ley → **Ley 47** en el 5.º lugar |
| P5 | «¿Qué reglas de prelación tienen las garantías mobiliarias?» (LGM) | NONE | Ley 15, Ley 50, Ley 54, Ley 23, Ley 51 | tema de la Ley → Ley 54, ya presente |

**Conclusiones:**
- **B-R7-RGM queda cerrado en su mecanismo.** El complemento R7 ya no añade artículos de la Ley a las preguntas sobre el Reglamento: P1–P3 toman el tema del Reglamento, y en `main` anterior al #194 tomaban el de la Ley.
- **Observación sobre P1 (no es del complemento).** El art. 54 de la Ley figura en el 5.º lugar **por similitud semántica pura** (0.869). El código D8 no lo añade ni lo puede quitar: es el orden del modelo de embeddings, que la ruta semántica no controla por instrumento cuando la pregunta no nombra formalmente el Reglamento. Ya no lo añade el complemento; el resto corresponde a la evaluación de recuperación general, con la misma reserva que R7 en la OLA 15.
- **Exclusión de la histórica en vivo.** En P2, el pool general de producción trae la fila histórica `…:2-TEXTO-2011` en el puesto 12. El filtro `esRegistroNoVigenteExcluido` del código desplegado la excluye antes del corte.
- **No regresión de la LGM.** P4 sigue recibiendo el art. 47 por el complemento, como en la batería R7 de la OLA 15. P5 sigue recibiendo el art. 54.

### 11.4 Hallazgo nuevo

| Hallazgo | Nivel | Descripción | Propuesta |
|---|---|---|---|
| **B-RRGM-NOMBRE** | **BAJO** | El nombre abreviado «Reglamento de Garantías Mobiliarias», sin «del Registro» ni «de la Ley», no está entre los alias. El gate lo trata como referencia específica no resuelta: en P3 **no devuelve nada**, ni el complemento. Falla cerrado, sin riesgo de cita errónea, pero sin respuesta | Si el CLO lo aprueba, añadirlo como alias del Reglamento en el próximo PR de código, con las mismas exclusiones extranjeras. Es el único reglamento hondureño con ese nombre |

**Reservas abiertas:**
- `R2-RRGM`: barrido de reformas posteriores a febrero de 2020;
- el paso 99 sigue sin autorizar.

`R1-RRGM`, `R3` y `R4` están cerradas: R4 con el #194, verificado en esta §11.

### 11.5 Conclusión

La OLA 16 queda **CERRADA DEFINITIVAMENTE**. El código D8 está desplegado y verificado en vivo con datos de producción:
- el Reglamento es fundamento citable en sus 28 artículos vigentes, con los textos de 2020;
- las 4 versiones de 2011 quedan aisladas;
- el Acuerdo 001-2020 solo nunca identifica el Reglamento;
- el complemento R7 ya no mezcla la Ley con el Reglamento.

Queda abierto el hallazgo B-RRGM-NOMBRE (BAJO). El expediente **C3** (LGM) es el siguiente frente.

## Anexo · Reproducir

```powershell
npx tsx scripts/olas/ola16-rrgm.ts --ensayar
# conteos: total 32, primary 28, contextDerogado 4; manifiesto_paquete 13e175f2…
# ensayo completo: 40 comprobaciones superadas
npx tsx scripts/olas/verificar-firmadas.ts   # 15/15 idénticas
```

Requisitos: el PDF del Acuerdo 001-2020 en `out/ola16-rrgm/fuentes/` (se verifica su SHA-256) y `pdftotext` (poppler) en el PATH.

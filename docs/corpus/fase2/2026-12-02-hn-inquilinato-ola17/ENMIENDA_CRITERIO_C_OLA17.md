# Enmienda al criterio (c) · OLA 17 · Ley de Inquilinato · VERSIÓN 3 DEFINITIVA

Escrito para: el Auditor DevOps y el archivo del expediente de OLA 17 (instrumento de dispensa expresa y acotada, y de reglas previas a OLA 18).

## 0. Control de versiones

| Versión | Commit | Fecha y hora de commit | Estado |
|---|---|---|---|
| v1 | `3368005` | 2026-12-09 19:41:15 (UTC-6) = 2026-12-10 01:41:15 UTC | Reemplazada por v3. |
| v2 | `28277a7` | 2026-12-09 19:54:08 (UTC-6) = 2026-12-10 01:54:08 UTC | Revisión intermedia realizada 13 minutos después de v1 (12 min 53 s) que introdujo erróneamente el término «preexistentes» bajo la misma firma sin hora. Reemplazada por v3. |
| **v3** | el commit que contiene este archivo | firma de §8 | **Definitiva. Reemplaza a v1 y a v2**; solo esta versión rige. |

## 0. Fe de erratas

Dos correcciones editoriales, sin efecto jurídico ni sobre la firma de §8, aplicadas en el commit `da086fc` (`da086fcf944e785afec20b5fd99e29ed080adaf1`) sobre el texto de esta enmienda v3 (firmada el 2026-12-10T02:11:16Z; esa firma no se modifica):

1. **Conciliación en §3 y §4 de dos cifras que miden cosas distintas.** Son **8 citas primarias** (6 IDs distintos: `CON:204`, `CC:76`, `CC:1421`, `CPC:821`, `CPC:882` y `LOAT:78`) perdidas en **6 combinaciones** de consulta y función: es la pérdida *bruta* frente a la línea base. La reducción *efectiva* de **1 cita primaria en 4 combinaciones** tras el clasificador es otra medida, y esas 4 combinaciones son un subconjunto de las 6 (no cambia en v2 `CC:1879` ni en v2 `CT:780`). Donde el texto decía «siete de los ocho IDs» debe leerse «siete de las ocho citas primarias perdidas» (`CON:204`, `CC:76`, `CPC:821` en v2 y v3, `CPC:882`, `LOAT:78` en v2 y v3, con rango exacto sin lote entre 20 y 24).
2. **Corrección de §7.** La huella SHA-256 de `EVIDENCIA_OPCION3_OLA17_PROD.json` decía `678b9ae8…`, valor que no corresponde al archivo. El valor real, verificado desde disco, es `633361b5417650489a7faa111ff1b09bbfebd54f23db7f6d84afd741048c9e18`. La nota de verificación que descartaba el prefijo `633361b5…` era errónea y quedó sustituida.

Las secciones §1 a §8 conservan su contenido sustantivo y la firma de §8 queda como estaba.

**FE DE ERRATAS FIRMADA POR CLO (2026-12-10T19:36:34Z, Abg. y Not. Fredy Omar Pinel Flores, CLO)**

## 1. Objeto y referencias

| Referencia | Valor |
|---|---|
| Lote | `OLA17_LI_1966_01` · Ley de Inquilinato, Decreto No. 50-1966 |
| Manifiesto | `d6cd6dd651cca65106684bc7706466ea344f966b451346edb88750cf7b533daf` |
| Filas del lote en producción (`thgrhueckkjdutjvcufp`) | 100 |
| Total de filas de `biblioteca_vectores` en producción | 92,513 (confirmado en la lectura del 2026-12-10 02:08–02:09 UTC) |
| Pasos ejecutados | 0–3; el paso 99 no se ejecutó |
| Evidencia | commit `b107272` (`EVIDENCIA_OPCION3_OLA17_PROD.md` y `.json`); `DIAGNOSTICO_INDICE_EFSEARCH_OLA17.md` y `.sql` |

## 2. Definiciones formales

- **Línea Base Oficial:** `BATERIA_30_ANTES_PROD_OLA17.json` (SHA-256 `a20e9f9f92147503b3538252280876cbc5b956db6d40fb0fbae6fadc589dcc2b`), tomada en producción antes del paso 0. Sus listas `primary_ids` están ordenadas por texto de `num_articulo` y no por rango (errata del alias `ord`, documentada en los `.md` de las baterías ANTES y DESPUÉS); los conjuntos de ids no se ven afectados.
- **Norma primaria relevante:** artículo vigente (`es_norma_vigente = true`, `revision_pendiente = false`) cuyo rol efectivo es `PRIMARY` según los metadatos verificados y el clasificador de tiempo de ejecución de `main` (`clasificarFragmentoClo`, fail-closed), y que figura entre los resultados de la consulta testigo en la línea base.
- **Procedimiento de Auditoría:** (1) lectura de la línea base antes de la carga; (2) lectura posterior con los mismos scripts; (3) comparación por conjuntos de ids, por función (v2 y v3) y por consulta; (4) para cada id diferente, rango y similitud en búsqueda exacta sin índice, con y sin el lote, y en la réplica sin el lote; (5) clasificación con el clasificador real sobre los atributos que devuelve la RPC; (6) atribución de cada diferencia (entrada de una fila del lote con mayor similitud coseno verificada, o variación de la aproximación HNSW de v2).
- **Aclaración metodológica:** los scripts de `b107272` emplearon bloques `DO` que terminan en excepción deliberada (rollback), con `SET LOCAL`/`set_config(..., true)` transaccionales y sin escrituras. A partir de OLA 18 es **obligatorio** `BEGIN READ ONLY;` con solo `SET LOCAL` y `SELECT`, cero bloques `DO`, cerrando con `COMMIT;`. El diagnóstico de esta enmienda ya se ejecutó así.

## 3. Hechos medidos contra la Línea Base Oficial

Las 8 citas primarias afectadas (6 IDs distintos: `CON:204`, `CC:76`, `CC:1421`, `CPC:821`, `CPC:882` y `LOAT:78`; `CPC:821` y `LOAT:78` se pierden en dos combinaciones cada uno) **sí estaban presentes** en la línea base (`primary_ids` de `BATERIA_30_ANTES_PROD_OLA17.json`; verificado por código). La pérdida total frente a esa línea base es de **8 citas primarias (6 IDs distintos) en 6 combinaciones** de consulta y función. Esta cifra es la pérdida **bruta** frente a la línea base; la reducción **efectiva** medida con el clasificador (1 cita primaria en 4 de estas mismas 6 combinaciones) es otra medida, viñeta correspondiente más abajo:

| Combinación | IDs ausentes tras la carga | Entradas del lote | Rango exacto sin lote (similitud) |
|---|---|---|---|
| v2 `CON:14` | `CON:204`, `CC:76` | `LI:52` (rango 19, 0.87393), `LI:5` (rango 20, 0.87309) | `CON:204` 24 (0.87274); `CC:76` 23 (0.87307) |
| v2 `CC:1879` | `CC:1421` | ninguna | 10 (0.87819) |
| v2 `CT:780` | `CPC:821`, `CPC:882` | `LI:80` (rango 19, 0.89291) | `CPC:821` 20 (0.89242); `CPC:882` 21 (0.89241) |
| v3 `CT:780` | `CPC:821` | `LI:80` (rango 20, 0.89291) | 20 (0.89242) |
| v2 `LOAT:38` | `LOAT:78` | `LI:58` (rango 20, 0.88845) | 20 (0.88843) |
| v3 `LOAT:38` | `LOAT:78` | `LI:58` (rango 20, 0.88845) | 20 (0.88843) |

- En v2 `CON:14` hay 2 entradas del lote y 2 salidas. En v2 `CC:1879` la omisión de `CC:1421` ocurre tras la inserción de las 100 filas en el índice HNSW, sin que ninguna fila del lote figure en los resultados ni en el top-25 exacto; v3 conserva `CC:1421` en el rango exacto 10.
- **v3 devuelve 20/20 resultados en las 30 consultas**, con y sin el lote en la réplica; en v3 los dos únicos ids ausentes (`CPC:821`, `LOAT:78`) estaban en el rango 20, sin pérdidas en el top-15.
- Con el clasificador de `main`, las filas de `LEY_INQUILINATO` operan como `CONTEXT` (`SIN_INSTRUMENT_ID`, condición C8, hasta el PR R4). De las 6 combinaciones de la tabla (8 citas primarias perdidas en bruto), la cita primaria efectiva se reduce en 1 solo en 4 de ellas, en los rangos 19–20 (v2 `CON:14`, v3 `CT:780`, v2 y v3 `LOAT:38`); no cambia en las otras 2, v2 `CC:1879` y v2 `CT:780`. Las 4 combinaciones son un subconjunto de las 6; ambas cifras son compatibles y miden cosas distintas (pérdida bruta de citas vs. reducción efectiva tras clasificar). Cada cuerpo normativo afectado conserva cobertura primaria en el top-20 tras la carga (medido con el clasificador: `CODIGO_CIVIL` 6 y 9, `CODIGO_PROCESAL_CIVIL` 7 y 8, `CONSTITUCION_REPUBLICA` 11 y 10, `LEY_ORGANIZACION_TRIBUNALES` 8, en v2 y v3 según el caso). No se midió la ruta completa de la aplicación (fusión, rerank, `k` final).
- Nota metodológica de `LOAT:38`: la salida de ese caso se truncó en el canal de error; los rangos 18–23 sin lote se verificaron en una consulta complementaria de solo lectura (sin `ts_servidor` propio): 18 `LJC:11`, 19 `LOAT:46`, 20 `LOAT:78` (0.88843), 21 `LOAT:222`, 22 `LOAT:228`, 23 `LOAT:169`. Las listas A y B de ese caso se transcribieron de la salida visible.
- El escenario «sin lote» de la Opción 3 es un post-filtro sobre un índice que contiene los nodos del lote; no es el estado bit a bit previo a la carga.

### Diagnóstico de índice y `hnsw.ef_search` (solo lectura, `BEGIN READ ONLY`)

- Alrededor de la ventana 2026-12-09 23:13–23:58 UTC no hay `VACUUM` ni `ANALYZE` de `biblioteca_vectores` (último autovacuum 2026-11-25, último autoanalyze 2026-11-26). Los contadores acumulados no permiten aislar actividad dentro de la ventana.
- v2 para `CC:1879`: con `ef_search` 40 devuelve 9 filas sin `CC:1421`; con 100 y con 200 devuelve 20 filas con `CC:1421` en el rango 10 (0.87819).
- El detalle y las salidas crudas están en `DIAGNOSTICO_INDICE_EFSEARCH_OLA17.md`.

## 4. Criterio (c) reformado

Para OLA 17 y olas sucesivas:

> *«Ninguna consulta testigo pierde, por causa atribuible a la incorporación del lote evaluado, una norma primaria relevante ubicada en los primeros 15 rangos exactos (top-15), ni sufre reducción superior a 1 cita primaria efectiva en los rangos 16–20 cuando dicha sustitución obedezca a la entrada de normas vigentes recién incorporadas con mayor similitud coseno verificada en búsqueda exacta. Las diferencias de `buscar_biblioteca_v2` que no dependen de la entrada de filas del lote en los resultados y que desaparecen al ampliar `hnsw.ef_search` (como `CC:1421` en `v2 CC:1879`, que reaparece en el rango 10 con `ef_search` 100 y 200 y que `v3` devuelve en el rango 10) se registran como variabilidad de la aproximación HNSW de `v2` conforme a la regla de §6.»*

Constancia de aplicación a OLA 17: las 4 combinaciones (de las 6 de §3) con reducción de 1 cita primaria efectiva se dan en los rangos 19–20 y obedecen a la entrada de una fila del lote con mayor similitud coseno verificada en búsqueda exacta (cumplen la segunda cláusula); siete de las ocho citas primarias perdidas (`CON:204`, `CC:76`, `CPC:821` en v2 y v3, `CPC:882`, `LOAT:78` en v2 y v3) tienen rango exacto sin lote entre 20 y 24, fuera del top-15; `CC:1421` tiene rango exacto 10 y su ausencia en v2 se registra como variabilidad de v2 (§3, diagnóstico). Esta enmienda **no** afirma que dicha ausencia sea anterior a la carga: la línea base sí la devolvía.

## 5. Disposición resolutiva sobre OLA 17

Se aprueba una **dispensa expresa y acotada para OLA 17 (`OLA17_LI_1966_01`)**, que acepta las 8 variaciones documentadas en las 6 combinaciones de §3 **sin ejecutar el paso 99**, sustentada en que:

1. `v3` conserva 20/20 resultados en las 30 consultas, sin pérdidas en el top-15;
2. en tiempo de ejecución (`clasificarFragmentoClo`), `LEY_INQUILINATO` opera como `CONTEXT` (`SIN_INSTRUMENT_ID`, hasta el PR R4); y
3. cada cuerpo normativo afectado mantiene cobertura primaria en el top-20.

La dispensa no modifica el texto de la línea base ni borra ninguna de las 8 variaciones: las acepta tal como están registradas.

## 6. Regla de variabilidad de `v2` y condiciones vinculantes previas a OLA 18

Regla de variabilidad de `v2`: toda diferencia de `buscar_biblioteca_v2` se registra con id, rango exacto y similitud, se prueba con `SET LOCAL hnsw.ef_search` en 100 y 200 dentro de `BEGIN READ ONLY`, y se clasifica por separado de las diferencias atribuibles a la entrada de filas del lote. El criterio por ID se fija por escrito antes de la carga y no se revisa después.

Condiciones **vinculantes previas a OLA 18**:

1. Pre-chequeo y batería «antes» en `BEGIN READ ONLY`, con rangos reales `1..25` e IDs completos archivados en todas las pasadas.
2. Top-25 exacto sin índice, con y sin el lote, tomado **antes** de cargar.
3. Criterio por ID fijado por escrito antes de la carga, sin revisión posterior.
4. Regla explícita sobre la variabilidad de `v2` (esta sección).
5. Respaldo C9 propio de OLA 18.
6. Orden literal separada del CLO, con el paso 99 excluido.

## 7. Tabla verificada de SHA-256 (recalculados desde disco)

Calculados con código (`hashlib.sha256` sobre los bytes del archivo) el 2026-12-10T02:11:16Z, sobre el contenido de esta rama antes de este commit. Esta tabla no incluye el SHA-256 de este mismo archivo, que se informa fuera de él.

| Archivo | SHA-256 |
|---|---|
| `EVIDENCIA_OPCION3_OLA17_PROD.json` | `633361b5417650489a7faa111ff1b09bbfebd54f23db7f6d84afd741048c9e18` |
| `EVIDENCIA_OPCION3_OLA17_PROD.md` | `b7247176331b75beacce9d0fae221fa0588693316ff48cdf557cec23abb7b136` |
| `BATERIA_30_ANTES_PROD_OLA17.json` | `a20e9f9f92147503b3538252280876cbc5b956db6d40fb0fbae6fadc589dcc2b` |
| `BATERIA_30_DESPUES_PROD_OLA17.json` | `9dfa70eaafc5f78101429a16360d9c1d4dfe4a56799dea08f651776fc97e611b` |
| `BATERIA_30_OPCION3_TOP20_SIMILITUD.sql` | `be57b84008c9fcfc14702a8deffddab1dfd5c91f242b90204342409050a8b2b0` |
| `BATERIA_30_OPCION3_CASO_1_CON14.sql` | `f1d7b442e74db7c1636f263bca404ba9467e03a8eb28be4ca7b9aa68d96ca2bf` |
| `BATERIA_30_OPCION3_CASO_2_CC1879.sql` | `199295a08dcc13f195842b83de3f4e3b438dd2ad0d9037babcce30699d94227e` |
| `BATERIA_30_OPCION3_CASO_3_CT780.sql` | `fa37e4ee11c6f7f6f00fa37cd34be63dfef5dc13541be46d0458e84b72075018` |
| `BATERIA_30_OPCION3_CASO_4_LOAT38.sql` | `0c4e4d82b17503bcf1cbb171acb151806608da28074da86e24755507815a7d43` |
| `SOLICITUD_PRODUCCION_OLA17_BORRADOR.md` | `63e495805454370cf9354905e4e2d6653124ac048b50fb7052883af5e3015f9e` |
| `DIAGNOSTICO_INDICE_EFSEARCH_OLA17.md` | `0b5337d7602c61bc5c7ab10890bd858b6db329e62cf10747d864b4173234d2e5` |
| `DIAGNOSTICO_INDICE_EFSEARCH_OLA17.sql` | `e7c94aa57725281887bc4bb2f6c306d0951f2ba01ffc855d45ca8c692ebd7f23` |
| `BATERIA_30_ANTES_PROD_OLA17.md` | `2e044312959b8c28ac6620850528ed06bd88136e37b487e6b5c5db639b6b7c1f` |
| `BATERIA_30_DESPUES_PROD_OLA17.md` | `001ea1e7d44638d3ee573832d51505df8ab3971bf48e95eef7bb2a9d98c845b9` |

Nota de verificación (fe de erratas): la fila de `EVIDENCIA_OPCION3_OLA17_PROD.json` decía `678b9ae8…`, valor que no corresponde al archivo; el SHA-256 recalculado desde disco (commit `b107272`, sin modificaciones posteriores) es `633361b5…`, y así queda en la tabla. Las demás 13 huellas se recalcularon de nuevo y coinciden. La nota anterior, que sostenía que `633361b5…` carecía de respaldo en el archivo, era errónea y queda sustituida por esta.

## 8. Firma y condiciones

Con esta firma el CLO declara aceptada la carga de OLA 17 en producción (pasos 0–3), con el paso 99 excluido, acepta la desviación del criterio (c) en su redacción estricta con la redefinición de §4 y la dispensa de §5.

La apertura de OLA 18 (`OLA18_JCA_1987_01`, manifiesto `958d01232b62b2cb75b1a5203b5475443381f2295251a09df1684fbfac65a379`) queda sujeta a la conformidad previa del Auditor DevOps, a las condiciones de §6 y a una orden literal separada del CLO. OLA 18 continúa detenida.

Esta enmienda no ejecuta ni autoriza escrituras en staging o producción, cambios en `feature_flags`, el paso 99 ni acciones de merge o cierre sobre el PR #200.

**ENMIENDA v3 FIRMADA POR CLO (2026-12-10T02:11:16Z, Abg. y Not. Fredy Omar Pinel Flores, CLO)**

*Redactada por Claude Code a partir de la instrucción literal del CLO.*

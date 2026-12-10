# Enmienda al criterio (c) · OLA 17 · Ley de Inquilinato · FIRMADA POR EL CLO (2026-12-09)

Escrito para: el Auditor DevOps y el archivo del expediente de OLA 17 (instrumento de aceptación de la desviación del criterio (c)).

## 1. Objeto y referencias

Esta enmienda acepta por escrito la desviación observada en la batería «DESPUÉS» de OLA 17 frente al criterio (c) en su redacción estricta («ninguna consulta testigo pierde una norma PRIMARY que antes devolvía dentro de sus 20 resultados») y fija la definición del criterio (c) para OLA 17 y las olas sucesivas.

| Referencia | Valor |
|---|---|
| Lote | `OLA17_LI_1966_01` · Ley de Inquilinato, Decreto No. 50-1966 |
| Manifiesto | `d6cd6dd651cca65106684bc7706466ea344f966b451346edb88750cf7b533daf` |
| Filas del lote en producción (`thgrhueckkjdutjvcufp`) | 100 |
| Total de filas de `biblioteca_vectores` en producción | 92,513 |
| Pasos ejecutados | 0–3; el paso 99 no se ejecutó |
| Evidencia | commit `b107272` · `EVIDENCIA_OPCION3_OLA17_PROD.md` y `.json`, con los SQL `BATERIA_30_OPCION3_*.sql` (SHA-256 en esos archivos) |
| Baterías previas | `BATERIA_30_ANTES_PROD_OLA17.*` y `BATERIA_30_DESPUES_PROD_OLA17.*` (con la errata del alias `ord`: conjuntos y criterio por conjuntos no afectados) |

## 2. Los 8 IDs afectados

Rangos y similitudes «exacto» provienen de la búsqueda exacta sin índice (`ORDER BY (distancia)+0`, top-25), con y sin el lote. «B» es la réplica de la función con el lote excluido por post-filtro sobre el índice HNSW (que sí contiene los nodos del lote; no es el estado bit a bit previo a la carga).

| ID | Combinación | Exacto sin lote (rango / similitud) | Exacto con lote | En B (sin lote) | En A (con lote) | Fila del lote que entra |
|---|---|---|---|---|---|---|
| `LOAT:78` | v2 y v3 · `LOAT:38` | 20 / 0.88843 | 21 | 20 / 0.88843 | ausente | `LI:58` rango 20, 0.88845 |
| `CPC:821` | v3 · `CT:780` | 20 / 0.89242 | 21 | 20 / 0.89242 | ausente | `LI:80` rango 20, 0.89291 |
| `CPC:821` | v2 · `CT:780` | 20 / 0.89242 | 21 | ausente (B devuelve 18 filas) | ausente | `LI:80` rango 19, 0.89291 |
| `CPC:882` | v2 · `CT:780` | 21 / 0.89241 | 22 | ausente | ausente | `LI:80` rango 19, 0.89291 |
| `CC:76` | v2 · `CON:14` | 23 / 0.87307 | 25 | 19 / 0.87307 | ausente | `LI:52` rango 19, 0.87393; `LI:5` rango 20, 0.87309 |
| `CON:204` | v2 · `CON:14` | 24 / 0.87274 | fuera del top-25 | ausente | ausente | (la misma entrada de `LI:52` y `LI:5`) |
| `CC:1421` | v2 · `CC:1879` | 10 / 0.87819 | 10 | ausente (9 filas) | ausente (9 filas) | ninguna: A = B; sin filas del lote en el top-25 exacto |

Lectura de los hechos medidos:

1. En 4 combinaciones (v2 `CON:14`, v3 `CT:780`, v2 y v3 `LOAT:38`) la entrada de una fila del lote con mayor similitud coseno desplaza una fila vigente de los rangos 19–20: `LI:52` (0.87393) sobre `CC:76` (0.87307); `LI:80` (0.89291) sobre `CPC:821` (0.89242); `LI:58` (0.88845) sobre `LOAT:78` (0.88843). Los IDs desplazados están en los rangos exactos 20 a 23 sin lote, es decir, fuera de los primeros 15.
2. `CON:204` (rango exacto 24), `CPC:882` (rango exacto 21) y `CPC:821` en v2 (rango exacto 20) no estuvieron en el top-20 exacto con el lote; en v2 no aparecen ni siquiera en la réplica B, porque el pool vigente aproximado de v2 ya es menor de 20 sin el lote (comportamiento aproximado de HNSW, defecto M-HNSW).
3. `v2 CC:1879` es idéntico con y sin el lote (9 filas en ambos escenarios): la ausencia de `CC:1421` en v2 no depende de la entrada de filas de OLA 17. `CC:1421` ocupa el rango exacto 10 y v3 sí lo devuelve.

### Comportamiento bajo `clasificarFragmentoClo` en `main`

Con `clasificarFragmentoClo` en `main`, `LEY_INQUILINATO` no figura entre los instrumentos registrados: toda fila del lote opera como `CONTEXT` con bloqueo `SIN_INSTRUMENT_ID` hasta el PR R4 (condición C8), sin PRIMARY efectiva. Resultado medido con la función real sobre los atributos que devuelve la RPC:

- La cita primaria efectiva se reduce en 1 solo en 4 combinaciones, en los rangos 19–20: v2 `CON:14` (19 → 18, sale `CC:76`), v3 `CT:780` (20 → 19, sale `CPC:821`), v2 y v3 `LOAT:38` (20 → 19, sale `LOAT:78`).
- No cambia en v2 `CT:780` (18 → 18) ni en v2 `CC:1879` (9 → 9), que es idéntico con y sin el lote.
- No se midió cuántas filas de los rangos 19–20 llegan al usuario final (fusión, rerank y `k` final de la aplicación).

### Nota metodológica del caso `LOAT:38`

La salida de ese caso se truncó en el canal de error del servidor. Los rangos 18–23 sin lote se verificaron en una consulta complementaria de solo lectura (sin `ts_servidor` propio): 18 `LJC:11`, 19 `LOAT:46`, 20 `LOAT:78` (0.88843), 21 `LOAT:222`, 22 `LOAT:228`, 23 `LOAT:169`. Las listas A y B de ese caso se transcribieron de la salida visible. Los datos crudos de los demás casos se recuperaron del registro de la sesión.

## 3. Nueva definición del criterio (c)

Para OLA 17 y olas sucesivas:

> *«Ninguna consulta testigo pierde, por causa atribuible a la incorporación del lote evaluado, una norma primaria relevante ubicada en los primeros 15 rangos exactos (top-15), ni sufre reducción superior a 1 cita primaria efectiva en los rangos 16–20 cuando dicha sustitución obedezca a la entrada de normas vigentes recién incorporadas con mayor similitud coseno verificada en búsqueda exacta. Las diferencias preexistentes e invariantes con y sin el lote derivadas de la aproximación del índice HNSW en `buscar_biblioteca_v2` (como `CC:1421` en `v2 CC:1879`, donde `v3` devuelve el rango 10 intacto) no constituyen desviación imputable al lote.»*

### Constancia de aplicación a los datos de OLA 17 (conforme a la redacción definitiva)

- Las 4 combinaciones con reducción de 1 cita primaria efectiva (v2 `CON:14`, v3 `CT:780`, v2 y v3 `LOAT:38`) se dan en los rangos 19–20 y obedecen a la entrada de una fila del lote con mayor similitud coseno verificada en búsqueda exacta (§2, punto 1): cumplen la segunda cláusula.
- Siete de los ocho IDs tienen rango exacto sin lote entre 20 y 24, fuera del top-15, por lo que la primera cláusula no los alcanza.
- `CC:1421` (v2 `CC:1879`) tiene rango exacto 10, dentro del top-15, pero su ausencia en v2 es preexistente e invariante con y sin el lote (A = B, 9 filas en ambos escenarios, sin filas del lote en el top-25 exacto) y deriva de la aproximación del índice HNSW de `buscar_biblioteca_v2` (M-HNSW); `v3` lo devuelve en el rango 10. Conforme a la última oración del criterio, no constituye desviación imputable al lote.
- Quedan fuera de esa última oración, por no ser invariantes con y sin el lote, las 4 combinaciones del primer punto, que se rigen por la segunda cláusula.

## 4. Firma y condiciones

**ENMIENDA FIRMADA POR CLO (2026-12-09, Abg. y Not. Fredy Omar Pinel Flores, CLO).**

Con esta firma el CLO declara aceptada la carga de OLA 17 en producción (pasos 0–3), con el paso 99 excluido, y acepta la desviación del criterio (c) en su redacción estricta con la redefinición de §3.

La apertura de OLA 18 (`OLA18_JCA_1987_01`, manifiesto `958d01232b62b2cb75b1a5203b5475443381f2295251a09df1684fbfac65a379`) queda sujeta a la conformidad previa del Auditor DevOps y a una orden literal separada del CLO. OLA 18 continúa detenida.

Esta enmienda no ejecuta ni autoriza escrituras en staging o producción, cambios en `feature_flags`, el paso 99 ni acciones de merge o cierre sobre el PR #200.

*Redactada por Claude Code el 2026-12-09 a partir de la instrucción literal del CLO; firmada por el CLO el mismo día.*

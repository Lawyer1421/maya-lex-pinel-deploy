# Batería «ANTES» de 30 consultas en producción — OLA 17 / OLA 18 (solo lectura)

**Proyecto:** `maya-lex-ia-pinel-hn` (ref `thgrhueckkjdutjvcufp`), PG 17.6. **Operación:** SOLO LECTURA (SELECT y un bloque DO que no escribe). Cero escrituras, cero cambios en `feature_flags`, `ejecutar_prod.ps1` NO ejecutado.

> **ERRATA (2026-12-10):** los scripts `…_Q2_v2.sql` / `…_Q2_v3.sql` declaran `WITH ORDINALITY AS r(id, similarity, ord)` sobre una función de 8 columnas; por eso `ord` era en realidad `num_articulo`. Las listas `primary_ids` y su `md5_primary` están ordenadas por texto de `num_articulo`, **no** por rango de retorno, y las frases de este documento que hablan de «orden de retorno» son inexactas. Los CONJUNTOS de ids, `nV/nG/nP` y el criterio (c) por conjuntos no se afectan. Rango real y similitud: [EVIDENCIA_OPCION3_OLA17_PROD.md](EVIDENCIA_OPCION3_OLA17_PROD.md).

**Propósito:** línea base previa al paso 0 de OLA 17 para el criterio (c) del Auditor DevOps: ninguna consulta testigo pierde una norma PRIMARY que antes devolvía dentro de sus 20 resultados.

## 1. Sellos

| Elemento | Valor |
|---|---|
| `now()` servidor, selección de las 30 consultas (Q1) | `2026-12-09 23:12:53.924942+00` |
| `now()` servidor, resultados `buscar_biblioteca_v2` (Q2-v2) | `2026-12-09 23:13:55.151761+00` |
| `now()` servidor, resultados `buscar_biblioteca_v3` (Q2-v3) | `2026-12-09 23:14:31.309484+00` |
| `now()` servidor, latencia (Q3) | `2026-12-09T23:15:32.666101+00:00` |
| `total_filas` en `biblioteca_vectores` | 92413 |
| md5 de los 30 ids (orden del servidor) | `4dd18033fb0b9977112dd1596a68217e` |
| **SHA-256 de la batería (30 ids, orden del servidor)** | `7b722cb7c9fda8b9cb4ef5759e8ac903dde2b589337c7457086681b018ac2f48` |
| SHA-256 del respaldo JSON `BATERIA_30_ANTES_PROD_OLA17.json` | `a20e9f9f92147503b3538252280876cbc5b956db6d40fb0fbae6fadc589dcc2b` |
| SHA-256 `BATERIA_30_ANTES_PROD_Q2_v2.sql` | `a7ab23171cfde0496a30c1b824cceab14976022ebb9b41ff33afefdc20df7472` |
| SHA-256 `BATERIA_30_ANTES_PROD_Q2_v3.sql` | `f1b6a47d049a84bd3e258002b68fb5fe372bbfbe39c5c4b291a430688b468744` |
| SHA-256 `BATERIA_30_ANTES_PROD_Q3_latencia.sql` | `4d83480d2891546f96831ece6cfd6c4dbb9705c29dd1813c91a348a0211865c8` |
| md5(prosrc) v2 / v3 al momento de la batería | `ad99a36b16681b09dc5a4a9f054422d6` / `014170b079719e734134dee986f7b28b` (ver `PRECHEQUEO_PROD_OLA17.md`) |

Advertencia de reproducibilidad: el SHA-256 de los 30 ids se calculó en el servidor ordenando con su collation; un cálculo local con orden por punto de código da otro valor (`b392af9c…`). Para verificar, ordene con el mismo collation del servidor o compare la lista de ids de la sección 3 (el JSON conserva el orden de la selección, por materia).

## 2. Método

- Réplica del método de `scripts/retrieval/remedir-m-hnsw.ts` (origin/main): 3 consultas por materia visible de `mayalex_normativos` (`revision_pendiente = false`, `embedding IS NOT NULL`, `materia IS NOT NULL`), elegidas con `row_number() OVER (PARTITION BY materia ORDER BY md5(id || 'mhnsw'))`; el vector de consulta es el embedding de la propia fila. 10 materias × 3 = 30.
- **Fijación:** los 30 ids quedan FIJADOS con esta corrida. Tras la carga de OLA 17 la selección dinámica cambiaría (02_CIVIL recibe filas nuevas); la auditoría posterior debe usar exactamente estos ids, no volver a seleccionar.
- Llamadas: `buscar_biblioteca_v2(emb,'mayalex_normativos',NULL,n,bool)` y `buscar_biblioteca_v3(emb,'mayalex_normativos',NULL,n,bool,'HN')`. Pool vigente: n=20, `solo_vigente=true`. Pool general: n=25, false (se reportan hasta 20).
- **Definición de PRIMARY (limitación):** `es_norma_vigente IS TRUE AND coalesce(metadata->>'rol','PRIMARY')='PRIMARY'` sobre `biblioteca_vectores`. No replica `clasificarFragmentoClo` completo de la aplicación (que además exige instrumento registrado). Las filas de OLA 17/OLA 18 se contarán PRIMARY en esta batería aunque la aplicación las trate como CONTEXT hasta el PR R4 (condición C8).
- El orden devuelto por las funciones no se interpreta como ranking: se registra cada lista PRIMARY **en el orden de retorno de la función** (`ORDER BY ord` de `WITH ORDINALITY`; es lo que ejecutan los `.sql` archivados) y su md5 (`md5(string_agg(id, ',' ORDER BY ord))`) como huella. Ese orden no es estable entre corridas aun con el mismo conjunto. Para la auditoría tómese como conjunto.
- Abreviaturas de ids en la sección 3: ver el JSON (ids completos).

## 3. Resultados por consulta

`nV` = resultados en el pool vigente (0..20); `nG` = pool general (0..20); `nP` = PRIMARY dentro del pool vigente; md5 = huella de la lista PRIMARY ordenada. Las listas completas y ordenadas de ids están en el JSON (`primary_ids`).

| # | Consulta (id) | v2 nV/nG/nP | v2 md5 PRIMARY | v3 nV/nG/nP | v3 md5 PRIMARY |
|---|---|---|---|---|---|
| 1 | `OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:15` | 14/18/14 | `5abc178830a8ceb9cb4ad82665fd653a` | 20/20/19 | `fd0bb4046df2bc493c7dbc3dc2b15d86` |
| 2 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:101` | 20/20/20 | `86ab87e33326f7eb33dd063d756f4797` | 20/20/20 | `8d186ae4bdb294680cb9b4be0a2cc254` |
| 3 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:14` | 20/20/20 | `1513422f68367c94c8cf60ade58c1b0a` | 20/20/20 | `cc529f906339c73ddbd50fb86f81083b` |
| 4 | `mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a` | 0/20/0 | — | 20/20/20 | `f4cb6b4525d6b4b2904d2a6f5a6b2479` |
| 5 | `mayalex_normativos:01_PENAL_7a02f00a_0174_doc_a290f50e` | 1/20/1 | `5f48fcfde503df138b91082e5f289a51` | 20/20/20 | `5ce022b075693d6a68c1bed6c79cacc8` |
| 6 | `mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2` | 0/20/0 | — | 20/20/20 | `25a8fcca592b6265cb5d06b4f3637bf0` |
| 7 | `mayalex_normativos:cpc_comentado_art0196_comentario_c3` | 1/20/1 | `e83b9ba99126ba293bb87d1c87d32488` | 20/20/20 | `f10d26af96a8237f4d93bb0c5db89f5d` |
| 8 | `mayalex_normativos:cpc_comentado_art0256_comentario_c0` | 1/20/1 | `c833917e66dcffb3870ffaab29ca6d41` | 20/20/20 | `1a842548ddd80d2cf95487cf19660078` |
| 9 | `OLA4_CC_2014_01:CODIGO_CIVIL:1879` | 10/10/10 | `414c547aafbcc282e559896cdec8b582` | 20/20/20 | `20b7eacfbe1733c0dcfb8e36348f72b4` |
| 10 | `OLA5_CF_2023_01:CODIGO_FAMILIA:120-A` | 0/20/0 | — | 20/20/20 | `80ce0a6f36060ab5ddeadef218cacc0e` |
| 11 | `OLA5_CF_2023_01:CODIGO_FAMILIA:175` | 0/20/0 | — | 20/20/20 | `80ce0a6f36060ab5ddeadef218cacc0e` |
| 12 | `OLA5_CF_2023_01:CODIGO_FAMILIA:196` | 20/20/20 | `9ff1857a94f55b3300387e773b3f77f5` | 20/20/20 | `987d5ff6e1aa85c085b4df772c0af956` |
| 13 | `mayalex_normativos:reglamento_notariado_2012_a17` | 14/14/14 | `ffa408d51da416a79ca3de66d32506d3` | 20/20/20 | `2ab0816ac201e9e7799717d455b993ac` |
| 14 | `OLA10_NOT_2006_01:LEY_NOTARIADO:28` | 16/20/15 | `c7c4a0f58a7b27e2df58473463b290a1` | 20/20/19 | `8e0989b05b282d82db46fa9bee2e2378` |
| 15 | `OLA10_NOT_2006_01:LEY_NOTARIADO:45` | 20/20/20 | `4c2be74bf79e4fe6eb8634a12e63c3c8` | 20/20/20 | `4c2be74bf79e4fe6eb8634a12e63c3c8` |
| 16 | `OLA7_CT_2023_01:CODIGO_TRABAJO:218` | 20/20/20 | `400be2ed16f1db45e90c14e6174c3dca` | 20/20/20 | `400be2ed16f1db45e90c14e6174c3dca` |
| 17 | `OLA7_CT_2023_01:CODIGO_TRABAJO:654` | 20/20/19 | `f6a1a05f0eb7272656e6b4c6921b6343` | 20/20/19 | `f6a1a05f0eb7272656e6b4c6921b6343` |
| 18 | `OLA7_CT_2023_01:CODIGO_TRABAJO:780` | 20/20/20 | `6a7ac8344559e05086a960b90898dee0` | 20/20/20 | `77500ef09d9255a4f3ceef4881c98f9a` |
| 19 | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:14` | 19/19/19 | `36025d91a75a9ed3fe504fc708db900d` | 20/20/20 | `60b1e37bb362dc40230ce80082eeb9be` |
| 20 | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:55` | 9/18/9 | `2fa16b5af7fcd64f597079d6c5e365e7` | 20/20/19 | `d3965c2630d699586fc5abdc9d60bd0d` |
| 21 | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:62` | 14/15/14 | `71591118d3b04c7779034217a7f4aad5` | 20/20/19 | `098906e7d16a5a171236ccbbba5a17ff` |
| 22 | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:116` | 20/20/20 | `13110beaacb2791ec1cd415d853b2349` | 20/20/20 | `13110beaacb2791ec1cd415d853b2349` |
| 23 | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:155` | 6/20/6 | `00a2d695013ff993448fa7fc9895fee8` | 20/20/20 | `2a5da738a5ebef9091d30111aae8f5c1` |
| 24 | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:66` | 8/9/8 | `f50fc8d21e19ba6d76d0045dcccacc83` | 20/20/20 | `b64d05e0f3989dab29a6a078139b1125` |
| 25 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202` | 0/20/0 | — | 20/20/20 | `25a832da9ceeb97f4fc13b2538290ee2` |
| 26 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38` | 20/20/19 | `038d47b31f4f267c5d58d5e4d3585b0e` | 20/20/19 | `038d47b31f4f267c5d58d5e4d3585b0e` |
| 27 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78` | 15/15/14 | `d2c71d223ef45956713c08f9648389cf` | 20/20/19 | `4e02ca74e9b8a3e6955a4d2c2f65ee1c` |
| 28 | `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37` | 20/20/16 | `8e2d5b0e6e3b8ac9fb32af20bc1c54b5` | 20/20/16 | `8e2d5b0e6e3b8ac9fb32af20bc1c54b5` |
| 29 | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:193` | 20/20/19 | `39391cd21aa41585524cd7d67bdabcf3` | 20/20/19 | `39391cd21aa41585524cd7d67bdabcf3` |
| 30 | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:21` | 20/20/20 | `d7074db89fb3d3685140e0701b0c4a24` | 20/20/20 | `d7074db89fb3d3685140e0701b0c4a24` |

Resumen: v2 devuelve 20 en el pool vigente en 12/30 consultas y 0 en 5/30; v3 devuelve 20 en 30/30 (todas con nG=20).

## 4. Listas PRIMARY en orden de retorno (por consulta y función)

Se publican completas en `BATERIA_30_ANTES_PROD_OLA17.json` (claves `consultas[].v2.primary_ids` y `consultas[].v3.primary_ids`; 30 consultas × 2 funciones). Transcripción verificada: para cada una de las 60 listas se recalculó `md5(ids unidos con coma)` y coincide con el `md5_primary` entregado por el servidor.

## 5. Latencia (Q3)

Método: reloj del servidor (`clock_timestamp`) alrededor de cada llamada, dentro de un bloque DO; por consulta y función 2 ejecuciones de calentamiento descartadas + 5 válidas (150 muestras por función), alternando v2/v3 en orden fijo. Incluye planificación y no es comparable al milisegundo con `EXPLAIN ANALYZE` ni con `remedir-m-hnsw.ts --rpc` (p. ej. el v2 p95 de 14.6 ms de `docs/retrieval/aplicacion-v3-exitosa-2026-12-08` se midió con otro método). Sirve para comparar ANTES vs DESPUÉS con este mismo script.

| Función (pool vigente, n=20) | p50 | p95 | máx |
|---|---|---|---|
| `buscar_biblioteca_v2` | 1.5 ms | 1.8 ms | 1.9 ms |
| `buscar_biblioteca_v3` | 96.6 ms | 100.3 ms | 156.6 ms |

Por consulta: v2 p50 entre 0.8 y 1.8 ms, máx ≤ 1.9 ms en las 30. v3 p50 ≈ 96–97 ms en la mayoría; excepciones: `LEY_JUSTICIA_CONSTITUCIONAL:15` p50 60.2 / máx 156.6; `01_PENAL_7a02…` p50 64.3 / máx 68.6; `LEY_ORGANIZACION_TRIBUNALES:202` p50 64.2 / máx 64.3; `01_PENAL_6a52…` p50 102.4 / máx 108.5; `LEY_NOTARIADO:45` máx 105.4. (Detalle por consulta: salida cruda del bloque DO, no archivada en JSON por no ser determinista.)

Observación: en el pool vigente v2 devuelve 20 solo en 12/30 consultas (5 con 0), consistente con M-HNSW; v3 devuelve 20 en 30/30. Es el comportamiento vigente en producción, no un defecto de OLA 17.

## 6. Procedimiento de auditoría posterior a la carga (criterio c)

1. Ejecutar de nuevo, solo lectura, `BATERIA_30_ANTES_PROD_Q2_v2.sql` y `…_Q2_v3.sql` (ids fijados) tras los pasos 0–3.
2. Para cada una de las 30 consultas y cada función: toda id de `primary_ids` ANTES debe seguir presente en `primary_ids` DESPUÉS. Pueden entrar ids nuevas (p. ej. del lote OLA 17); no se admite que salga alguna. Si una sale, se reporta qué fila la desplaza y quién entra.
3. Verificar también `n_vigente` DESPUÉS ≥ `n_vigente` ANTES en v3 (20) y revisar que v2 no empeore.
4. Repetir Q3 para la comparación de latencia (p95 v3 esperado cercano a 100 ms).
5. Esta batería queda fija también para OLA 18, que solo se ejecuta tras la auditoría posterior y la batería viva de OLA 17.


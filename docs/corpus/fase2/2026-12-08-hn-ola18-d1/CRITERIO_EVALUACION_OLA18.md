# CRITERIO DE EVALUACIÓN OLA 18 — documento normativo previo a la carga

Lote `OLA18_JCA_1987_01` · Ley de la Jurisdicción de lo Contencioso Administrativo (Decreto 189-87). Este documento fija, **antes de la carga**, el criterio de aceptación inmutable por ID. La carga de OLA 18 sigue **estrictamente detenida**; nada de lo aquí dispuesto autoriza su ejecución.

## 1. Identificación y alcance del lote

| Concepto | Valor |
|---|---|
| Lote | `OLA18_JCA_1987_01` |
| Instrumento | Ley de la Jurisdicción de lo Contencioso Administrativo, Decreto 189-87 (`LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO`) |
| Manifiesto del paquete (SHA-256) | `958d01232b62b2cb75b1a5203b5475443381f2295251a09df1684fbfac65a379` |
| Filas totales | 145 |
| Vigentes indexables (`es_norma_vigente = true`, `revision_pendiente = false`) | 133 |
| Derogadas, excluidas del pool activo (`es_norma_vigente = false`, CONTEXT) | 12 |
| Conteo en producción (proyección) | 92,513 → 92,658 filas (+145) |

Las 12 derogadas se cargan pero no entran al pool vigente; solo las 133 vigentes pueden alterar resultados de búsqueda.

## 2. Línea Base Oficial y definiciones (inmutables tras la carga)

**Línea Base Oficial de Producción** (capturada en `BEGIN READ ONLY` el 2026-12-10; estado: 92,513 filas, 100 OLA17, 0 OLA18; md5 v2 `ad99a36b16681b09dc5a4a9f054422d6`, md5 v3 `014170b079719e734134dee986f7b28b`; 9 filas en `feature_flags`, huella `d3ac8ca216813840e9ef9ed7f440a806`; commit `f8e158681281695c5dcbe1903533f3a690c1d097`):

- `PRECHEQUEO_Y_BATERIA_30_ANTES_PROD_OLA18.json` — SHA-256 `dd7cd830787e25577626cb0350a08401c0ae6c4952844258889a1766a06ef21e`
- `TOP25_EXACTO_PRECARGA_OLA18.json` — SHA-256 `b07d3269abd080719aaab68a5469bbce7f9d36d01c22df2253bdb82c9080805d`

**Límites de rango.** `buscar_biblioteca_v2` y `buscar_biblioteca_v3` aplican `least(limite, 20)`: rangos efectivos `1..20`. El Top-25 exacto sin índice (`enable_indexscan = off`, `enable_bitmapscan = off`, orden `(embedding <=> q) + 0, id`) cubre los rangos `1..25`. La proyección «con lote» se calculó por fusión exacta fuera de la base (133 vectores vigentes del paquete + top-25 exacto sin lote), con error numérico máximo verificado de `1.5e-7` frente a pgvector y un margen mínimo decisivo de `2.1e-6` entre posiciones vecinas.

**Hecho verificado para este criterio.** En la línea base, `buscar_biblioteca_v3` coincide exactamente (mismos 20 ids, mismo orden, mismas similitudes) con los rangos 1..20 del Top-25 exacto sin lote en las 30 consultas. Por eso la proyección del Top-20 de v3 tras la carga equivale a los rangos 1..20 de la proyección exacta «con lote».

**Pool y consultas.** Pool vigente: `coleccion = 'mayalex_normativos' AND es_norma_vigente = true AND revision_pendiente = false`. Las 30 consultas testigo son los embeddings de las filas fijadas por id en la propia biblioteca (lista en el `.json`, campo `q`).

## 3. Criterio de aceptación inmutable por ID (post-carga)

### 3.1 `buscar_biblioteca_v3` (rangos 1..20, límite efectivo 20)

- **(a) 23 consultas sin cambio en el Top-25 exacto** (todas salvo 10, 11, 12, 25, 26, 28, 30): el conjunto **y el orden** de los 20 ids devueltos deben coincidir exactamente con los de `PRECHEQUEO_Y_BATERIA_30_ANTES_PROD_OLA18.json` (20/20 filas en las 30 consultas). Ninguna fila OLA 18 puede aparecer en esas listas.
- **(b) 7 consultas con desplazamiento verificado (10, 11, 12, 25, 26, 28, 30):** el Top-20 devuelto debe coincidir exactamente (ids y orden) con los rangos 1..20 de la proyección «con lote» de `TOP25_EXACTO_PRECARGA_OLA18.json` (§4). Se ratifica como mejora sustantiva la entrada de: `JCA 7` (rango 6, consulta 26); `JCA 131` (rango 13, consultas 10 y 11; rango 18, consulta 25); `JCA 26` (rango 13, consulta 28); `JCA 118` (rango 16, consulta 12); `JCA 130` (rango 19, consulta 30), con los desplazamientos correspondientes en el borde inferior (rangos 20 y siguientes). `JCA 111`, `JCA 84` y `JCA 73` (rangos 22–23) caen fuera del límite efectivo 20 de v3 y se verifican solo en el Top-25 exacto.

### 3.2 Top-25 exacto sin índice (rangos 1..25)

- Reproducción **exacta 1:1** en las 30 consultas de la proyección «con lote» de `TOP25_EXACTO_PRECARGA_OLA18.json` (ids y rangos), incluyendo `JCA 111` en rango 23 de las consultas 10 y 11, y `JCA 84` en rango 22 y `JCA 73` en rango 23 de la consulta 12.
- Las similitudes deben coincidir con la proyección dentro de `1.5e-7`; el orden no depende de esa tolerancia (margen mínimo entre vecinos `2.1e-6`).
- Cualquier id OLA 18 fuera de los listados en §4 dentro del Top-25 de las 30 consultas es una **no conformidad**.

### 3.3 Regla sobre la variabilidad de `buscar_biblioteca_v2`

Se deja constancia pre-carga de que `v2` devuelve menos de 20 filas en 19 de 30 consultas y 0 filas en 5 (consultas 4, 6, 10, 11 y 25) bajo `hnsw.ef_search = 40` con post-filtrado, idéntico en las 3 pasadas de la línea base. Cualquier diferencia en `v2` que no provenga de la inserción de filas de OLA 18 y obedezca al recorrido del grafo HNSW con `ef_search = 40` se registrará como variabilidad de `v2`, verificable mediante prueba `READ ONLY` ampliando `ef_search`, y no invalida el resultado de `v3` ni del Top-25 exacto.

## 4. Tabla de IDs esperados post-carga (7 consultas con movimiento)

Prefijo `JCA:` = `OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:`. Las demás ids se muestran completos. Similitud = coseno (1 − distancia). Cubos: top-15 · 16-20 · 21-25 (v3 solo observa ≤ 20).

### Consulta 10 · `OLA5_CF_2023_01:CODIGO_FAMILIA:120-A`

**Entran:**

| id | rango antes | rango después | cubo | similitud |
|---|---|---|---|---|
| `JCA:131` | >25 | 13 | top-15 | 0.8583456446974972 |
| `JCA:111` | >25 | 23 | 21-25 | 0.8526620075264068 |

**Salen:**

| id | rango antes | rango después | cubo antes | similitud |
|---|---|---|---|---|
| `A04_D35_2013_01:DECRETO_35_2013:14` | 24 | >25 | 21-25 | 0.851840189208997 |
| `OLA14_LGAP_2014_01:LEY_GENERAL_ADMINISTRACION_PUBLICA:42` | 25 | >25 | 21-25 | 0.851104502948638 |

**Top-25 esperado «con lote» (completo; v3 debe devolver los rangos 1..20):**

| rango | id | rango antes | similitud |
|---|---|---|---|
| 1 | `OLA4_CC_2014_01:CODIGO_CIVIL:553` | 1 | 0.888433171697483 |
| 2 | `OLA14_LGAP_2014_01:LEY_GENERAL_ADMINISTRACION_PUBLICA:125` | 2 | 0.87472513311511 |
| 3 | `A04_D35_2013_01:DECRETO_35_2013:15` | 3 | 0.872911349187935 |
| 4 | `OLA5_CF_2023_01:CODIGO_FAMILIA:337` | 4 | 0.868843244727937 |
| 5 | `OLA4_CC_2014_01:CODIGO_CIVIL:687` | 5 | 0.86731206946473 |
| 6 | `OLA4_CC_2014_01:CODIGO_CIVIL:1231` | 6 | 0.86571207863999 |
| 7 | `OLA2_CP_2017_01:CODIGO_PENAL:4` | 7 | 0.865592376519164 |
| 8 | `mayalex_normativos:decreto_77_2006_a1` | 8 | 0.865409688304706 |
| 9 | `A04_D35_2013_01:DECRETO_35_2013:13` | 9 | 0.862146003502137 |
| 10 | `OLA4_CC_2014_01:CODIGO_CIVIL:2096` | 10 | 0.861197617339544 |
| 11 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:66` | 11 | 0.860444886737458 |
| 12 | `PILOTO_D284_2013_01:DECRETO_284_2013:37` | 12 | 0.859659559889147 |
| 13 | `JCA:131` | >25 | 0.8583456446974972 |
| 14 | `OLA4_CC_2014_01:CODIGO_CIVIL:81` | 13 | 0.856302984822919 |
| 15 | `OLA4_CC_2014_01:CODIGO_CIVIL:445` | 14 | 0.855806962829067 |
| 16 | `OLA12_LP_2007_01:LEY_PROPIEDAD:122` | 15 | 0.855398526381841 |
| 17 | `OLA4_CC_2014_01:CODIGO_CIVIL:1936` | 16 | 0.854936633396752 |
| 18 | `OLA4_CC_2014_01:CODIGO_CIVIL:874` | 17 | 0.854262216609094 |
| 19 | `OLA4_CC_2014_01:CODIGO_CIVIL:77` | 18 | 0.854139257198249 |
| 20 | `PILOTO_D284_2013_01:DECRETO_284_2013:38` | 19 | 0.853590277677761 |
| 21 | `OLA4_CC_2014_01:CODIGO_CIVIL:598` | 20 | 0.853197372843741 |
| 22 | `mayalex_normativos:reglamento_notariado_2012_a106` | 21 | 0.852777193652634 |
| 23 | `JCA:111` | >25 | 0.8526620075264068 |
| 24 | `OLA4_CC_2014_01:CODIGO_CIVIL:1943` | 22 | 0.852490295167207 |
| 25 | `OLA5_CF_2023_01:CODIGO_FAMILIA:237` | 23 | 0.852032866710521 |

### Consulta 11 · `OLA5_CF_2023_01:CODIGO_FAMILIA:175`

**Entran:**

| id | rango antes | rango después | cubo | similitud |
|---|---|---|---|---|
| `JCA:131` | >25 | 13 | top-15 | 0.8583456446974972 |
| `JCA:111` | >25 | 23 | 21-25 | 0.8526620075264068 |

**Salen:**

| id | rango antes | rango después | cubo antes | similitud |
|---|---|---|---|---|
| `A04_D35_2013_01:DECRETO_35_2013:14` | 24 | >25 | 21-25 | 0.851840189208997 |
| `OLA14_LGAP_2014_01:LEY_GENERAL_ADMINISTRACION_PUBLICA:42` | 25 | >25 | 21-25 | 0.851104502948638 |

**Top-25 esperado «con lote» (completo; v3 debe devolver los rangos 1..20):**

| rango | id | rango antes | similitud |
|---|---|---|---|
| 1 | `OLA4_CC_2014_01:CODIGO_CIVIL:553` | 1 | 0.888433171697483 |
| 2 | `OLA14_LGAP_2014_01:LEY_GENERAL_ADMINISTRACION_PUBLICA:125` | 2 | 0.87472513311511 |
| 3 | `A04_D35_2013_01:DECRETO_35_2013:15` | 3 | 0.872911349187935 |
| 4 | `OLA5_CF_2023_01:CODIGO_FAMILIA:337` | 4 | 0.868843244727937 |
| 5 | `OLA4_CC_2014_01:CODIGO_CIVIL:687` | 5 | 0.86731206946473 |
| 6 | `OLA4_CC_2014_01:CODIGO_CIVIL:1231` | 6 | 0.86571207863999 |
| 7 | `OLA2_CP_2017_01:CODIGO_PENAL:4` | 7 | 0.865592376519164 |
| 8 | `mayalex_normativos:decreto_77_2006_a1` | 8 | 0.865409688304706 |
| 9 | `A04_D35_2013_01:DECRETO_35_2013:13` | 9 | 0.862146003502137 |
| 10 | `OLA4_CC_2014_01:CODIGO_CIVIL:2096` | 10 | 0.861197617339544 |
| 11 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:66` | 11 | 0.860444886737458 |
| 12 | `PILOTO_D284_2013_01:DECRETO_284_2013:37` | 12 | 0.859659559889147 |
| 13 | `JCA:131` | >25 | 0.8583456446974972 |
| 14 | `OLA4_CC_2014_01:CODIGO_CIVIL:81` | 13 | 0.856302984822919 |
| 15 | `OLA4_CC_2014_01:CODIGO_CIVIL:445` | 14 | 0.855806962829067 |
| 16 | `OLA12_LP_2007_01:LEY_PROPIEDAD:122` | 15 | 0.855398526381841 |
| 17 | `OLA4_CC_2014_01:CODIGO_CIVIL:1936` | 16 | 0.854936633396752 |
| 18 | `OLA4_CC_2014_01:CODIGO_CIVIL:874` | 17 | 0.854262216609094 |
| 19 | `OLA4_CC_2014_01:CODIGO_CIVIL:77` | 18 | 0.854139257198249 |
| 20 | `PILOTO_D284_2013_01:DECRETO_284_2013:38` | 19 | 0.853590277677761 |
| 21 | `OLA4_CC_2014_01:CODIGO_CIVIL:598` | 20 | 0.853197372843741 |
| 22 | `mayalex_normativos:reglamento_notariado_2012_a106` | 21 | 0.852777193652634 |
| 23 | `JCA:111` | >25 | 0.8526620075264068 |
| 24 | `OLA4_CC_2014_01:CODIGO_CIVIL:1943` | 22 | 0.852490295167207 |
| 25 | `OLA5_CF_2023_01:CODIGO_FAMILIA:237` | 23 | 0.852032866710521 |

### Consulta 12 · `OLA5_CF_2023_01:CODIGO_FAMILIA:196`

**Entran:**

| id | rango antes | rango después | cubo | similitud |
|---|---|---|---|---|
| `JCA:118` | >25 | 16 | 16-20 | 0.884313941166512 |
| `JCA:84` | >25 | 22 | 21-25 | 0.8831665953250248 |
| `JCA:73` | >25 | 23 | 21-25 | 0.8827804748424926 |

**Salen:**

| id | rango antes | rango después | cubo antes | similitud |
|---|---|---|---|---|
| `OLA7_CT_2023_01:CODIGO_TRABAJO:832` | 23 | >25 | 21-25 | 0.882544019870796 |
| `OLA1_CPP_2024_01:CODIGO_PROCESAL_PENAL:352` | 24 | >25 | 21-25 | 0.882125561681047 |
| `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:124` | 25 | >25 | 21-25 | 0.882066977332411 |

**Top-25 esperado «con lote» (completo; v3 debe devolver los rangos 1..20):**

| rango | id | rango antes | similitud |
|---|---|---|---|
| 1 | `OLA5_CF_2023_01:CODIGO_FAMILIA:196` | 1 | 1 |
| 2 | `OLA13_LPA_2014_01:LEY_PROCEDIMIENTO_ADMINISTRATIVO:128` | 2 | 0.896307453852303 |
| 3 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:14` | 3 | 0.894356647638926 |
| 4 | `OLA7_CT_2023_01:CODIGO_TRABAJO:456` | 4 | 0.892495721277019 |
| 5 | `OLA5_CF_2023_01:CODIGO_FAMILIA:220` | 5 | 0.892069341458426 |
| 6 | `OLA1_CPP_2024_01:CODIGO_PROCESAL_PENAL:238` | 6 | 0.891052531709932 |
| 7 | `OLA4_CC_2014_01:CODIGO_CIVIL:1419` | 7 | 0.889861710266585 |
| 8 | `OLA7_CT_2023_01:CODIGO_TRABAJO:742` | 8 | 0.889077564249251 |
| 9 | `OLA13_LPA_2014_01:LEY_PROCEDIMIENTO_ADMINISTRATIVO:13` | 9 | 0.88749513215809 |
| 10 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:241` | 10 | 0.887451867391542 |
| 11 | `OLA6_CPC_2024_01:CODIGO_PROCESAL_CIVIL:394` | 11 | 0.887214368895001 |
| 12 | `OLA4_CC_2014_01:CODIGO_CIVIL:1617` | 12 | 0.88685285316075 |
| 13 | `OLA4_CC_2014_01:CODIGO_CIVIL:578` | 13 | 0.886503682272246 |
| 14 | `OLA6_CPC_2024_01:CODIGO_PROCESAL_CIVIL:664` | 14 | 0.885933558410925 |
| 15 | `OLA13_LPA_2014_01:LEY_PROCEDIMIENTO_ADMINISTRATIVO:123` | 15 | 0.885902085558654 |
| 16 | `JCA:118` | >25 | 0.884313941166512 |
| 17 | `OLA7_CT_2023_01:CODIGO_TRABAJO:431` | 16 | 0.884127309398316 |
| 18 | `OLA13_LPA_2014_01:LEY_PROCEDIMIENTO_ADMINISTRATIVO:25` | 17 | 0.883985620843004 |
| 19 | `OLA5_CF_2023_01:CODIGO_FAMILIA:195` | 18 | 0.883802061874391 |
| 20 | `OLA6_CPC_2024_01:CODIGO_PROCESAL_CIVIL:357` | 19 | 0.883413235836575 |
| 21 | `OLA5_CF_2023_01:CODIGO_FAMILIA:256` | 20 | 0.883264667208552 |
| 22 | `JCA:84` | >25 | 0.8831665953250248 |
| 23 | `JCA:73` | >25 | 0.8827804748424926 |
| 24 | `OLA6_CPC_2024_01:CODIGO_PROCESAL_CIVIL:931` | 21 | 0.882688443420907 |
| 25 | `OLA13_LPA_2014_01:LEY_PROCEDIMIENTO_ADMINISTRATIVO:124` | 22 | 0.882560584469304 |

### Consulta 25 · `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202`

**Entran:**

| id | rango antes | rango después | cubo | similitud |
|---|---|---|---|---|
| `JCA:131` | >25 | 18 | 16-20 | 0.8544972237007556 |

**Salen:**

| id | rango antes | rango después | cubo antes | similitud |
|---|---|---|---|---|
| `OLA4_CC_2014_01:CODIGO_CIVIL:1943` | 25 | >25 | 21-25 | 0.851835119492077 |

**Top-25 esperado «con lote» (completo; v3 debe devolver los rangos 1..20):**

| rango | id | rango antes | similitud |
|---|---|---|---|
| 1 | `OLA4_CC_2014_01:CODIGO_CIVIL:687` | 1 | 0.885632151382588 |
| 2 | `OLA4_CC_2014_01:CODIGO_CIVIL:553` | 2 | 0.873944837505701 |
| 3 | `OLA4_CC_2014_01:CODIGO_CIVIL:81` | 3 | 0.87200369143696 |
| 4 | `OLA14_LGAP_2014_01:LEY_GENERAL_ADMINISTRACION_PUBLICA:125` | 4 | 0.870160193812934 |
| 5 | `OLA4_CC_2014_01:CODIGO_CIVIL:598` | 5 | 0.867217629901958 |
| 6 | `A04_D35_2013_01:DECRETO_35_2013:15` | 6 | 0.867208081532294 |
| 7 | `OLA4_CC_2014_01:CODIGO_CIVIL:726` | 7 | 0.864438979821942 |
| 8 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:66` | 8 | 0.864303752998751 |
| 9 | `OLA5_CF_2023_01:CODIGO_FAMILIA:337` | 9 | 0.861400595098783 |
| 10 | `OLA4_CC_2014_01:CODIGO_CIVIL:2075` | 10 | 0.861053133199174 |
| 11 | `OLA4_CC_2014_01:CODIGO_CIVIL:1231` | 11 | 0.8598603946013 |
| 12 | `OLA4_CC_2014_01:CODIGO_CIVIL:874` | 12 | 0.859039229836643 |
| 13 | `OLA2_CP_2017_01:CODIGO_PENAL:4` | 13 | 0.857950466092019 |
| 14 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:20` | 14 | 0.856224068436664 |
| 15 | `OLA4_CC_2014_01:CODIGO_CIVIL:268` | 15 | 0.856056289462955 |
| 16 | `OLA4_CC_2014_01:CODIGO_CIVIL:445` | 16 | 0.855775014431153 |
| 17 | `OLA4_CC_2014_01:CODIGO_CIVIL:1095` | 17 | 0.855320930100892 |
| 18 | `JCA:131` | >25 | 0.8544972237007556 |
| 19 | `OLA4_CC_2014_01:CODIGO_CIVIL:728` | 18 | 0.854059448436956 |
| 20 | `OLA4_CC_2014_01:CODIGO_CIVIL:1936` | 19 | 0.853902551553642 |
| 21 | `A04_D35_2013_01:DECRETO_35_2013:13` | 20 | 0.853632133899736 |
| 22 | `OLA4_CC_2014_01:CODIGO_CIVIL:77` | 21 | 0.852609263257666 |
| 23 | `OLA4_CC_2014_01:CODIGO_CIVIL:2096` | 22 | 0.852196061102776 |
| 24 | `OLA14_LGAP_2014_01:LEY_GENERAL_ADMINISTRACION_PUBLICA:42` | 23 | 0.852134826933866 |
| 25 | `PILOTO_D284_2013_01:DECRETO_284_2013:37` | 24 | 0.85203642641541 |

### Consulta 26 · `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38`

**Entran:**

| id | rango antes | rango después | cubo | similitud |
|---|---|---|---|---|
| `JCA:7` | >25 | 6 | top-15 | 0.89829419881025 |

**Salen:**

| id | rango antes | rango después | cubo antes | similitud |
|---|---|---|---|---|
| `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:169` | 25 | >25 | 21-25 | 0.887038866844392 |

**Top-25 esperado «con lote» (completo; v3 debe devolver los rangos 1..20):**

| rango | id | rango antes | similitud |
|---|---|---|---|
| 1 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38` | 1 | 1 |
| 2 | `OLA7_CT_2023_01:CODIGO_TRABAJO:872` | 2 | 0.904375987462602 |
| 3 | `OLA7_CT_2023_01:CODIGO_TRABAJO:674` | 3 | 0.902560405549787 |
| 4 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:313` | 4 | 0.900643798689873 |
| 5 | `OLA1_CPP_2024_01:CODIGO_PROCESAL_PENAL:440-N` | 5 | 0.899746680320158 |
| 6 | `JCA:7` | >25 | 0.89829419881025 |
| 7 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:59` | 6 | 0.896029559110796 |
| 8 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:86` | 7 | 0.895821727816466 |
| 9 | `OLA7_CT_2023_01:CODIGO_TRABAJO:632` | 8 | 0.894688822738379 |
| 10 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:113` | 9 | 0.894294685465543 |
| 11 | `OLA1_CPP_2024_01:CODIGO_PROCESAL_PENAL:58` | 10 | 0.893967638394594 |
| 12 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:184` | 11 | 0.893332993984565 |
| 13 | `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:278` | 12 | 0.893313552543327 |
| 14 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:219` | 13 | 0.893248768672754 |
| 15 | `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:210` | 14 | 0.89105494836485 |
| 16 | `OLA7_CT_2023_01:CODIGO_TRABAJO:675` | 15 | 0.890230814856108 |
| 17 | `OLA7_CT_2023_01:CODIGO_TRABAJO:687` | 16 | 0.890181553840812 |
| 18 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:85` | 17 | 0.890036636305325 |
| 19 | `OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:11` | 18 | 0.88940186626899 |
| 20 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:46` | 19 | 0.888984613851479 |
| 21 | `OLA17_LI_1966_01:LEY_INQUILINATO:58` | 20 | 0.888454649545868 |
| 22 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78` | 21 | 0.88843372131704 |
| 23 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:222` | 22 | 0.888271782317266 |
| 24 | `OLA17_LI_1966_01:LEY_INQUILINATO:84` | 23 | 0.887627523278464 |
| 25 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:228` | 24 | 0.887133565632504 |

### Consulta 28 · `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37`

**Entran:**

| id | rango antes | rango después | cubo | similitud |
|---|---|---|---|---|
| `JCA:26` | >25 | 13 | top-15 | 0.8939093308843127 |

**Salen:**

| id | rango antes | rango después | cubo antes | similitud |
|---|---|---|---|---|
| `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:369` | 25 | >25 | 21-25 | 0.889354501116224 |

**Top-25 esperado «con lote» (completo; v3 debe devolver los rangos 1..20):**

| rango | id | rango antes | similitud |
|---|---|---|---|
| 1 | `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37` | 1 | 1 |
| 2 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:169` | 2 | 0.925117998665222 |
| 3 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:140` | 3 | 0.911862634601774 |
| 4 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:170` | 4 | 0.908542757178145 |
| 5 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:171` | 5 | 0.90434499978837 |
| 6 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:155` | 6 | 0.904327324147797 |
| 7 | `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:41` | 7 | 0.903470266504874 |
| 8 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:177` | 8 | 0.896537100443556 |
| 9 | `OLA14_LGAP_2014_01:LEY_GENERAL_ADMINISTRACION_PUBLICA:121` | 9 | 0.895392666050504 |
| 10 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:157` | 10 | 0.895266498863587 |
| 11 | `OLA13_LPA_2014_01:LEY_PROCEDIMIENTO_ADMINISTRATIVO:64` | 11 | 0.8947038963947 |
| 12 | `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:117` | 12 | 0.894265721936406 |
| 13 | `JCA:26` | >25 | 0.8939093308843127 |
| 14 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:372` | 13 | 0.893632488058539 |
| 15 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:270` | 14 | 0.893181389977357 |
| 16 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:118` | 15 | 0.892838424871761 |
| 17 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:111` | 16 | 0.892117436002315 |
| 18 | `OLA7_CT_2023_01:CODIGO_TRABAJO:187` | 17 | 0.891754329205193 |
| 19 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:152` | 18 | 0.891286256501241 |
| 20 | `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:8` | 19 | 0.891125078879388 |
| 21 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:174` | 20 | 0.890529342390196 |
| 22 | `OLA14_LGAP_2014_01:LEY_GENERAL_ADMINISTRACION_PUBLICA:109` | 21 | 0.890097578151303 |
| 23 | `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:91` | 22 | 0.889754851969141 |
| 24 | `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:38` | 23 | 0.889731712213607 |
| 25 | `OLA14_LGAP_2014_01:LEY_GENERAL_ADMINISTRACION_PUBLICA:122` | 24 | 0.889662498449534 |

### Consulta 30 · `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:21`

**Entran:**

| id | rango antes | rango después | cubo | similitud |
|---|---|---|---|---|
| `JCA:130` | >25 | 19 | 16-20 | 0.8653376074542377 |

**Salen:**

| id | rango antes | rango después | cubo antes | similitud |
|---|---|---|---|---|
| `OLA13_LMUN_2009_01:LEY_MUNICIPALIDADES:32` | 25 | >25 | 21-25 | 0.86368531398169 |

**Top-25 esperado «con lote» (completo; v3 debe devolver los rangos 1..20):**

| rango | id | rango antes | similitud |
|---|---|---|---|
| 1 | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:21` | 1 | 1 |
| 2 | `OLA13_LMUN_2009_01:LEY_MUNICIPALIDADES:28` | 2 | 0.892630578091034 |
| 3 | `OLA13_LMUN_2009_01:LEY_MUNICIPALIDADES:115` | 3 | 0.887108961422868 |
| 4 | `OLA13_LMUN_2009_01:LEY_MUNICIPALIDADES:35` | 4 | 0.885151200601532 |
| 5 | `OLA14_LGAP_2014_01:LEY_GENERAL_ADMINISTRACION_PUBLICA:60` | 5 | 0.881905226253242 |
| 6 | `OLA13_LMUN_2009_01:LEY_MUNICIPALIDADES:61` | 6 | 0.876345832021165 |
| 7 | `OLA13_LMUN_2009_01:LEY_MUNICIPALIDADES:34` | 7 | 0.875834115197664 |
| 8 | `OLA7_CT_2023_01:CODIGO_TRABAJO:286` | 8 | 0.870562649469863 |
| 9 | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:181` | 9 | 0.870156912841086 |
| 10 | `OLA13_LMUN_2009_01:LEY_MUNICIPALIDADES:104` | 10 | 0.870086322737692 |
| 11 | `OLA13_LMUN_2009_01:LEY_MUNICIPALIDADES:45` | 11 | 0.869929738644975 |
| 12 | `OLA13_LMUN_2009_01:LEY_MUNICIPALIDADES:31-C` | 12 | 0.867158262052146 |
| 13 | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:105` | 13 | 0.866455487397642 |
| 14 | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:137` | 14 | 0.866305106781334 |
| 15 | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:47` | 15 | 0.866069207499813 |
| 16 | `OLA13_LMUN_2009_01:LEY_MUNICIPALIDADES:121` | 16 | 0.866054702024026 |
| 17 | `OLA13_LMUN_2009_01:LEY_MUNICIPALIDADES:51` | 17 | 0.866014003753662 |
| 18 | `OLA13_LMUN_2009_01:LEY_MUNICIPALIDADES:37` | 18 | 0.865944762809542 |
| 19 | `JCA:130` | >25 | 0.8653376074542377 |
| 20 | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:192` | 19 | 0.865019028177823 |
| 21 | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:167` | 20 | 0.864995734096088 |
| 22 | `OLA13_LMUN_2009_01:LEY_MUNICIPALIDADES:86` | 21 | 0.864968427123523 |
| 23 | `OLA13_LMUN_2009_01:LEY_MUNICIPALIDADES:59` | 22 | 0.864599553251185 |
| 24 | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:103` | 23 | 0.86448364335889 |
| 25 | `OLA5_CF_2023_01:CODIGO_FAMILIA:219` | 24 | 0.864149222396208 |

Para las 23 consultas sin cambio, el resultado esperado es el de la línea base (`TOP25_EXACTO_PRECARGA_OLA18.json`, campo `sin_lote` = `con_lote`).

### Huellas SHA-256 (calculadas desde disco)

| Archivo | SHA-256 |
|---|---|
| manifiesto del paquete `manifiesto_paquete.json` | `958d01232b62b2cb75b1a5203b5475443381f2295251a09df1684fbfac65a379` |
| `PRECHEQUEO_Y_BATERIA_30_ANTES_PROD_OLA18.sql` | `f871444c9683edb145cea9fe37e12d5a816dcb51f28e182ee1888ee673042381` |
| `PRECHEQUEO_Y_BATERIA_30_ANTES_PROD_OLA18.json` | `dd7cd830787e25577626cb0350a08401c0ae6c4952844258889a1766a06ef21e` |
| `PRECHEQUEO_Y_BATERIA_30_ANTES_PROD_OLA18.md` | `a5fb24a7c52f56839f79f121220ab4e190fa54878a7a5e147d76657cc70cfa3b` |
| `TOP25_EXACTO_PRECARGA_OLA18.sql` | `f8f97f396d769f26328926f7e8162475457aa59b9e6ad01e09b0b0d3efb676c3` |
| `TOP25_EXACTO_PRECARGA_OLA18.json` | `b07d3269abd080719aaab68a5469bbce7f9d36d01c22df2253bdb82c9080805d` |
| `TOP25_EXACTO_PRECARGA_OLA18.md` | `3c6589a11a01c3b58f4ca9b4b15260c145f2889fd9f79d928677768ade4db27e` |
| `TOP25_EXACTO_PRECARGA_OLA18_FUSION_LOCAL.py` | `129db18b79c7c6f0bf0f08b2481997223f11764528860ba5ae5049a7b9529cbd` |

La huella de este documento firmado se informa en el commit y en el reporte de entrega (un archivo no puede contener su propia huella).

## 5. Firma y requisitos previos a la ejecución

**CRITERIO OLA 18 FIRMADO POR CLO (2026-12-10T14:45:35Z, Abg. y Not. Fredy Omar Pinel Flores, CLO)**

La carga de OLA 18 requiere, como condiciones previas y acumulativas:

1. (a) Cierre conforme de OLA 17 por el Auditor DevOps.
2. (b) Respaldo C9 propio de `biblioteca_vectores` (92,513 filas).
3. (c) Orden literal separada del CLO, sin paso 99.

Este criterio no se modifica tras la carga; toda enmienda exige acto escrito del CLO previo a la carga. Regla de gobernanza vigente: los PRs y merges los ejecuta exclusivamente el Auditor DevOps.

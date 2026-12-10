# Top-25 exacto pre-carga — OLA 18 (OLA18_JCA_1987_01): sin lote vs. con lote

Solo lectura. **No se insertó nada**; la carga de OLA 18 sigue detenida.

- SQL (sin lote, en producción): `TOP25_EXACTO_PRECARGA_OLA18.sql` — SHA-256 `f8f97f396d769f26328926f7e8162475457aa59b9e6ad01e09b0b0d3efb676c3`.
- Fusión «con lote»: `TOP25_EXACTO_PRECARGA_OLA18_FUSION_LOCAL.py` — SHA-256 `129db18b79c7c6f0bf0f08b2481997223f11764528860ba5ae5049a7b9529cbd`.
- Paquete OLA 18: manifiesto `958d01232b62b2cb75b1a5203b5475443381f2295251a09df1684fbfac65a379` (verificado en disco).
- Transacción: `transaction_read_only` = on, `enable_indexscan` = off, `enable_bitmapscan` = off; `now()` = 2026-12-10T13:38:26.504524+00:00.
- Estado: 92513 filas, 100 OLA17, 0 OLA18, pool vigente 7806; md5 v2/v3 y huella de `feature_flags` iguales a la batería «ANTES».

## 1. Desviación declarada respecto de lo solicitado

Se pidió calcular «con lote» en la base mediante un CTE `UNION ALL` en memoria. Los 133 vectores vigentes de 384 dimensiones (más 12 derogados) suman ~460 KB de literales y no caben en una llamada manejable por este canal, así que **«con lote» se calcula fuera de la base**, sin escribir nada:

1. En la base (solo lectura, índices desactivados) se obtuvo el top-25 exacto **sin lote** de cada consulta, más la matriz de similitudes entre las 30 consultas.
2. Fuera de la base se calculó el coseno de cada una de las 133 filas OLA 18 vigentes (vectores tal como los cargaría `02_embeddings_prod.sql`, 6 decimales) contra cada consulta y se fusionó con ese top-25. Es **exacto**: toda fila del top-25 con lote está o en el top-25 sin lote o entre las 133 nuevas.
3. **Validación numérica:** el coseno local entre las 30 consultas se contrastó con el de pgvector en 435 pares: diferencia absoluta máxima 1.47e-07, media 4.05e-08. Cualquier posición cuya separación con su vecina sea menor que ~1e-6 se marcaría como frágil (ninguna lo es; ver §4).
4. **Las 12 filas derogadas (CONTEXT, `es_norma_vigente = false`) no entran** al pool: el filtro vigente las excluye, igual que `buscar_biblioteca_v2/v3` con `solo_norma_vigente = true`. Quedan 133 filas elegibles.
5. Consultas testigo = embedding de la fila fijada por id en la propia biblioteca (como en las baterías de OLA 17). Las 30 consultas son filas ya existentes; ninguna es del lote.

## 2. Resumen

**7 de 30 consultas cambian** su Top-25 exacto al cargar el lote; **23 no cambian** (ninguna fila OLA 18 supera el rango 25).
Entradas totales de ids OLA 18: 11; salidas totales de ids preexistentes: 11.

| n | consulta | entran (id, rango después) | salen (id, rango antes) | ids con rango desplazado |
|---|---|---|---|---|
| 10 | `OLA5_CF_2023_01:CODIGO_FAMILIA:120-A` | `JCA:131` → 13; `JCA:111` → 23 | `A04_D35_2013_01:DECRETO_35_2013:14` (24); `OLA14_LGAP_2014_01:LEY_GENERAL_ADMINISTRACION_PUBLICA:42` (25) | 11 |
| 11 | `OLA5_CF_2023_01:CODIGO_FAMILIA:175` | `JCA:131` → 13; `JCA:111` → 23 | `A04_D35_2013_01:DECRETO_35_2013:14` (24); `OLA14_LGAP_2014_01:LEY_GENERAL_ADMINISTRACION_PUBLICA:42` (25) | 11 |
| 12 | `OLA5_CF_2023_01:CODIGO_FAMILIA:196` | `JCA:118` → 16; `JCA:84` → 22; `JCA:73` → 23 | `OLA7_CT_2023_01:CODIGO_TRABAJO:832` (23); `OLA1_CPP_2024_01:CODIGO_PROCESAL_PENAL:352` (24); `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:124` (25) | 7 |
| 25 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202` | `JCA:131` → 18 | `OLA4_CC_2014_01:CODIGO_CIVIL:1943` (25) | 7 |
| 26 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38` | `JCA:7` → 6 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:169` (25) | 19 |
| 28 | `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37` | `JCA:26` → 13 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:369` (25) | 12 |
| 30 | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:21` | `JCA:130` → 19 | `OLA13_LMUN_2009_01:LEY_MUNICIPALIDADES:32` (25) | 6 |

## 3. Detalle por consulta que cambia (ids exactos, rangos antes/después, similitud coseno)

Cubo: top-15 · 16-20 · 21-25 (los rangos 21-25 no son observables por v2/v3, que devuelven ≤ 20).

### Consulta 10 · `OLA5_CF_2023_01:CODIGO_FAMILIA:120-A`

Similitud en el rango 25: sin lote 0.851104502948638 → con lote 0.852032866710521.

**Entran (OLA 18):**

| id | rango antes | rango después | cubo después | similitud |
|---|---|---|---|---|
| `OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:131` | — (>25) | 13 | top-15 | 0.8583456446974972 |
| `OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:111` | — (>25) | 23 | 21-25 | 0.8526620075264068 |

**Salen (preexistentes, por rango 25 → fuera):**

| id | rango antes | cubo antes | rango después | similitud |
|---|---|---|---|---|
| `A04_D35_2013_01:DECRETO_35_2013:14` | 24 | 21-25 | >25 | 0.851840189208997 |
| `OLA14_LGAP_2014_01:LEY_GENERAL_ADMINISTRACION_PUBLICA:42` | 25 | 21-25 | >25 | 0.851104502948638 |

**Desplazados (preexistentes que siguen dentro, un puesto abajo por cada entrada por encima):**

| id | rango antes | cubo antes | rango después | cubo después | similitud |
|---|---|---|---|---|---|
| `OLA4_CC_2014_01:CODIGO_CIVIL:81` | 13 | top-15 | 14 | top-15 | 0.856302984822919 |
| `OLA4_CC_2014_01:CODIGO_CIVIL:445` | 14 | top-15 | 15 | top-15 | 0.855806962829067 |
| `OLA12_LP_2007_01:LEY_PROPIEDAD:122` | 15 | top-15 | 16 | 16-20 | 0.855398526381841 |
| `OLA4_CC_2014_01:CODIGO_CIVIL:1936` | 16 | 16-20 | 17 | 16-20 | 0.854936633396752 |
| `OLA4_CC_2014_01:CODIGO_CIVIL:874` | 17 | 16-20 | 18 | 16-20 | 0.854262216609094 |
| `OLA4_CC_2014_01:CODIGO_CIVIL:77` | 18 | 16-20 | 19 | 16-20 | 0.854139257198249 |
| `PILOTO_D284_2013_01:DECRETO_284_2013:38` | 19 | 16-20 | 20 | 16-20 | 0.853590277677761 |
| `OLA4_CC_2014_01:CODIGO_CIVIL:598` | 20 | 16-20 | 21 | 21-25 | 0.853197372843741 |
| `mayalex_normativos:reglamento_notariado_2012_a106` | 21 | 21-25 | 22 | 21-25 | 0.852777193652634 |
| `OLA4_CC_2014_01:CODIGO_CIVIL:1943` | 22 | 21-25 | 24 | 21-25 | 0.852490295167207 |
| `OLA5_CF_2023_01:CODIGO_FAMILIA:237` | 23 | 21-25 | 25 | 21-25 | 0.852032866710521 |

### Consulta 11 · `OLA5_CF_2023_01:CODIGO_FAMILIA:175`

Similitud en el rango 25: sin lote 0.851104502948638 → con lote 0.852032866710521.

**Entran (OLA 18):**

| id | rango antes | rango después | cubo después | similitud |
|---|---|---|---|---|
| `OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:131` | — (>25) | 13 | top-15 | 0.8583456446974972 |
| `OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:111` | — (>25) | 23 | 21-25 | 0.8526620075264068 |

**Salen (preexistentes, por rango 25 → fuera):**

| id | rango antes | cubo antes | rango después | similitud |
|---|---|---|---|---|
| `A04_D35_2013_01:DECRETO_35_2013:14` | 24 | 21-25 | >25 | 0.851840189208997 |
| `OLA14_LGAP_2014_01:LEY_GENERAL_ADMINISTRACION_PUBLICA:42` | 25 | 21-25 | >25 | 0.851104502948638 |

**Desplazados (preexistentes que siguen dentro, un puesto abajo por cada entrada por encima):**

| id | rango antes | cubo antes | rango después | cubo después | similitud |
|---|---|---|---|---|---|
| `OLA4_CC_2014_01:CODIGO_CIVIL:81` | 13 | top-15 | 14 | top-15 | 0.856302984822919 |
| `OLA4_CC_2014_01:CODIGO_CIVIL:445` | 14 | top-15 | 15 | top-15 | 0.855806962829067 |
| `OLA12_LP_2007_01:LEY_PROPIEDAD:122` | 15 | top-15 | 16 | 16-20 | 0.855398526381841 |
| `OLA4_CC_2014_01:CODIGO_CIVIL:1936` | 16 | 16-20 | 17 | 16-20 | 0.854936633396752 |
| `OLA4_CC_2014_01:CODIGO_CIVIL:874` | 17 | 16-20 | 18 | 16-20 | 0.854262216609094 |
| `OLA4_CC_2014_01:CODIGO_CIVIL:77` | 18 | 16-20 | 19 | 16-20 | 0.854139257198249 |
| `PILOTO_D284_2013_01:DECRETO_284_2013:38` | 19 | 16-20 | 20 | 16-20 | 0.853590277677761 |
| `OLA4_CC_2014_01:CODIGO_CIVIL:598` | 20 | 16-20 | 21 | 21-25 | 0.853197372843741 |
| `mayalex_normativos:reglamento_notariado_2012_a106` | 21 | 21-25 | 22 | 21-25 | 0.852777193652634 |
| `OLA4_CC_2014_01:CODIGO_CIVIL:1943` | 22 | 21-25 | 24 | 21-25 | 0.852490295167207 |
| `OLA5_CF_2023_01:CODIGO_FAMILIA:237` | 23 | 21-25 | 25 | 21-25 | 0.852032866710521 |

### Consulta 12 · `OLA5_CF_2023_01:CODIGO_FAMILIA:196`

Similitud en el rango 25: sin lote 0.882066977332411 → con lote 0.882560584469304.

**Entran (OLA 18):**

| id | rango antes | rango después | cubo después | similitud |
|---|---|---|---|---|
| `OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:118` | — (>25) | 16 | 16-20 | 0.884313941166512 |
| `OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:84` | — (>25) | 22 | 21-25 | 0.8831665953250248 |
| `OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:73` | — (>25) | 23 | 21-25 | 0.8827804748424926 |

**Salen (preexistentes, por rango 25 → fuera):**

| id | rango antes | cubo antes | rango después | similitud |
|---|---|---|---|---|
| `OLA7_CT_2023_01:CODIGO_TRABAJO:832` | 23 | 21-25 | >25 | 0.882544019870796 |
| `OLA1_CPP_2024_01:CODIGO_PROCESAL_PENAL:352` | 24 | 21-25 | >25 | 0.882125561681047 |
| `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:124` | 25 | 21-25 | >25 | 0.882066977332411 |

**Desplazados (preexistentes que siguen dentro, un puesto abajo por cada entrada por encima):**

| id | rango antes | cubo antes | rango después | cubo después | similitud |
|---|---|---|---|---|---|
| `OLA7_CT_2023_01:CODIGO_TRABAJO:431` | 16 | 16-20 | 17 | 16-20 | 0.884127309398316 |
| `OLA13_LPA_2014_01:LEY_PROCEDIMIENTO_ADMINISTRATIVO:25` | 17 | 16-20 | 18 | 16-20 | 0.883985620843004 |
| `OLA5_CF_2023_01:CODIGO_FAMILIA:195` | 18 | 16-20 | 19 | 16-20 | 0.883802061874391 |
| `OLA6_CPC_2024_01:CODIGO_PROCESAL_CIVIL:357` | 19 | 16-20 | 20 | 16-20 | 0.883413235836575 |
| `OLA5_CF_2023_01:CODIGO_FAMILIA:256` | 20 | 16-20 | 21 | 21-25 | 0.883264667208552 |
| `OLA6_CPC_2024_01:CODIGO_PROCESAL_CIVIL:931` | 21 | 21-25 | 24 | 21-25 | 0.882688443420907 |
| `OLA13_LPA_2014_01:LEY_PROCEDIMIENTO_ADMINISTRATIVO:124` | 22 | 21-25 | 25 | 21-25 | 0.882560584469304 |

### Consulta 25 · `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202`

Similitud en el rango 25: sin lote 0.851835119492077 → con lote 0.85203642641541.

**Entran (OLA 18):**

| id | rango antes | rango después | cubo después | similitud |
|---|---|---|---|---|
| `OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:131` | — (>25) | 18 | 16-20 | 0.8544972237007556 |

**Salen (preexistentes, por rango 25 → fuera):**

| id | rango antes | cubo antes | rango después | similitud |
|---|---|---|---|---|
| `OLA4_CC_2014_01:CODIGO_CIVIL:1943` | 25 | 21-25 | >25 | 0.851835119492077 |

**Desplazados (preexistentes que siguen dentro, un puesto abajo por cada entrada por encima):**

| id | rango antes | cubo antes | rango después | cubo después | similitud |
|---|---|---|---|---|---|
| `OLA4_CC_2014_01:CODIGO_CIVIL:728` | 18 | 16-20 | 19 | 16-20 | 0.854059448436956 |
| `OLA4_CC_2014_01:CODIGO_CIVIL:1936` | 19 | 16-20 | 20 | 16-20 | 0.853902551553642 |
| `A04_D35_2013_01:DECRETO_35_2013:13` | 20 | 16-20 | 21 | 21-25 | 0.853632133899736 |
| `OLA4_CC_2014_01:CODIGO_CIVIL:77` | 21 | 21-25 | 22 | 21-25 | 0.852609263257666 |
| `OLA4_CC_2014_01:CODIGO_CIVIL:2096` | 22 | 21-25 | 23 | 21-25 | 0.852196061102776 |
| `OLA14_LGAP_2014_01:LEY_GENERAL_ADMINISTRACION_PUBLICA:42` | 23 | 21-25 | 24 | 21-25 | 0.852134826933866 |
| `PILOTO_D284_2013_01:DECRETO_284_2013:37` | 24 | 21-25 | 25 | 21-25 | 0.85203642641541 |

### Consulta 26 · `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38`

Similitud en el rango 25: sin lote 0.887038866844392 → con lote 0.887133565632504.

**Entran (OLA 18):**

| id | rango antes | rango después | cubo después | similitud |
|---|---|---|---|---|
| `OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:7` | — (>25) | 6 | top-15 | 0.89829419881025 |

**Salen (preexistentes, por rango 25 → fuera):**

| id | rango antes | cubo antes | rango después | similitud |
|---|---|---|---|---|
| `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:169` | 25 | 21-25 | >25 | 0.887038866844392 |

**Desplazados (preexistentes que siguen dentro, un puesto abajo por cada entrada por encima):**

| id | rango antes | cubo antes | rango después | cubo después | similitud |
|---|---|---|---|---|---|
| `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:59` | 6 | top-15 | 7 | top-15 | 0.896029559110796 |
| `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:86` | 7 | top-15 | 8 | top-15 | 0.895821727816466 |
| `OLA7_CT_2023_01:CODIGO_TRABAJO:632` | 8 | top-15 | 9 | top-15 | 0.894688822738379 |
| `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:113` | 9 | top-15 | 10 | top-15 | 0.894294685465543 |
| `OLA1_CPP_2024_01:CODIGO_PROCESAL_PENAL:58` | 10 | top-15 | 11 | top-15 | 0.893967638394594 |
| `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:184` | 11 | top-15 | 12 | top-15 | 0.893332993984565 |
| `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:278` | 12 | top-15 | 13 | top-15 | 0.893313552543327 |
| `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:219` | 13 | top-15 | 14 | top-15 | 0.893248768672754 |
| `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:210` | 14 | top-15 | 15 | top-15 | 0.89105494836485 |
| `OLA7_CT_2023_01:CODIGO_TRABAJO:675` | 15 | top-15 | 16 | 16-20 | 0.890230814856108 |
| `OLA7_CT_2023_01:CODIGO_TRABAJO:687` | 16 | 16-20 | 17 | 16-20 | 0.890181553840812 |
| `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:85` | 17 | 16-20 | 18 | 16-20 | 0.890036636305325 |
| `OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:11` | 18 | 16-20 | 19 | 16-20 | 0.88940186626899 |
| `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:46` | 19 | 16-20 | 20 | 16-20 | 0.888984613851479 |
| `OLA17_LI_1966_01:LEY_INQUILINATO:58` | 20 | 16-20 | 21 | 21-25 | 0.888454649545868 |
| `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78` | 21 | 21-25 | 22 | 21-25 | 0.88843372131704 |
| `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:222` | 22 | 21-25 | 23 | 21-25 | 0.888271782317266 |
| `OLA17_LI_1966_01:LEY_INQUILINATO:84` | 23 | 21-25 | 24 | 21-25 | 0.887627523278464 |
| `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:228` | 24 | 21-25 | 25 | 21-25 | 0.887133565632504 |

### Consulta 28 · `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37`

Similitud en el rango 25: sin lote 0.889354501116224 → con lote 0.889662498449534.

**Entran (OLA 18):**

| id | rango antes | rango después | cubo después | similitud |
|---|---|---|---|---|
| `OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:26` | — (>25) | 13 | top-15 | 0.8939093308843127 |

**Salen (preexistentes, por rango 25 → fuera):**

| id | rango antes | cubo antes | rango después | similitud |
|---|---|---|---|---|
| `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:369` | 25 | 21-25 | >25 | 0.889354501116224 |

**Desplazados (preexistentes que siguen dentro, un puesto abajo por cada entrada por encima):**

| id | rango antes | cubo antes | rango después | cubo después | similitud |
|---|---|---|---|---|---|
| `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:372` | 13 | top-15 | 14 | top-15 | 0.893632488058539 |
| `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:270` | 14 | top-15 | 15 | top-15 | 0.893181389977357 |
| `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:118` | 15 | top-15 | 16 | 16-20 | 0.892838424871761 |
| `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:111` | 16 | 16-20 | 17 | 16-20 | 0.892117436002315 |
| `OLA7_CT_2023_01:CODIGO_TRABAJO:187` | 17 | 16-20 | 18 | 16-20 | 0.891754329205193 |
| `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:152` | 18 | 16-20 | 19 | 16-20 | 0.891286256501241 |
| `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:8` | 19 | 16-20 | 20 | 16-20 | 0.891125078879388 |
| `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:174` | 20 | 16-20 | 21 | 21-25 | 0.890529342390196 |
| `OLA14_LGAP_2014_01:LEY_GENERAL_ADMINISTRACION_PUBLICA:109` | 21 | 21-25 | 22 | 21-25 | 0.890097578151303 |
| `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:91` | 22 | 21-25 | 23 | 21-25 | 0.889754851969141 |
| `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:38` | 23 | 21-25 | 24 | 21-25 | 0.889731712213607 |
| `OLA14_LGAP_2014_01:LEY_GENERAL_ADMINISTRACION_PUBLICA:122` | 24 | 21-25 | 25 | 21-25 | 0.889662498449534 |

### Consulta 30 · `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:21`

Similitud en el rango 25: sin lote 0.86368531398169 → con lote 0.864149222396208.

**Entran (OLA 18):**

| id | rango antes | rango después | cubo después | similitud |
|---|---|---|---|---|
| `OLA18_JCA_1987_01:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO:130` | — (>25) | 19 | 16-20 | 0.8653376074542377 |

**Salen (preexistentes, por rango 25 → fuera):**

| id | rango antes | cubo antes | rango después | similitud |
|---|---|---|---|---|
| `OLA13_LMUN_2009_01:LEY_MUNICIPALIDADES:32` | 25 | 21-25 | >25 | 0.86368531398169 |

**Desplazados (preexistentes que siguen dentro, un puesto abajo por cada entrada por encima):**

| id | rango antes | cubo antes | rango después | cubo después | similitud |
|---|---|---|---|---|---|
| `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:192` | 19 | 16-20 | 20 | 16-20 | 0.865019028177823 |
| `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:167` | 20 | 16-20 | 21 | 21-25 | 0.864995734096088 |
| `OLA13_LMUN_2009_01:LEY_MUNICIPALIDADES:86` | 21 | 21-25 | 22 | 21-25 | 0.864968427123523 |
| `OLA13_LMUN_2009_01:LEY_MUNICIPALIDADES:59` | 22 | 21-25 | 23 | 21-25 | 0.864599553251185 |
| `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:103` | 23 | 21-25 | 24 | 21-25 | 0.86448364335889 |
| `OLA5_CF_2023_01:CODIGO_FAMILIA:219` | 24 | 21-25 | 25 | 21-25 | 0.864149222396208 |

## 4. Consultas sin cambio (margen del mejor candidato del lote frente al rango 25)

| n | consulta | mejor fila OLA 18 | sim | sim rango 25 sin lote | margen |
|---|---|---|---|---|---|
| 1 | `OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:15` | `JCA:21` | 0.863214 | 0.871043 | 0.007829 |
| 2 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:101` | `JCA:67` | 0.844647 | 0.868858 | 0.024212 |
| 3 | `OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:14` | `JCA:67` | 0.856179 | 0.873068 | 0.016889 |
| 4 | `mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a` | `JCA:71` | 0.876872 | 0.893160 | 0.016288 |
| 5 | `mayalex_normativos:01_PENAL_7a02f00a_0174_doc_a290f50e` | `JCA:71` | 0.894357 | 0.903276 | 0.008919 |
| 6 | `mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2` | `JCA:74` | 0.856156 | 0.875363 | 0.019207 |
| 7 | `mayalex_normativos:cpc_comentado_art0196_comentario_c3` | `JCA:47` | 0.872458 | 0.880052 | 0.007594 |
| 8 | `mayalex_normativos:cpc_comentado_art0256_comentario_c0` | `JCA:71` | 0.867667 | 0.875396 | 0.007728 |
| 9 | `OLA4_CC_2014_01:CODIGO_CIVIL:1879` | `JCA:121` | 0.844986 | 0.869697 | 0.024711 |
| 13 | `mayalex_normativos:reglamento_notariado_2012_a17` | `JCA:8` | 0.862372 | 0.880701 | 0.018329 |
| 14 | `OLA10_NOT_2006_01:LEY_NOTARIADO:28` | `JCA:128` | 0.865443 | 0.884095 | 0.018652 |
| 15 | `OLA10_NOT_2006_01:LEY_NOTARIADO:45` | `JCA:128` | 0.857897 | 0.872136 | 0.014239 |
| 16 | `OLA7_CT_2023_01:CODIGO_TRABAJO:218` | `JCA:121` | 0.869493 | 0.887914 | 0.018421 |
| 17 | `OLA7_CT_2023_01:CODIGO_TRABAJO:654` | `JCA:8` | 0.851611 | 0.878984 | 0.027374 |
| 18 | `OLA7_CT_2023_01:CODIGO_TRABAJO:780` | `JCA:121` | 0.884017 | 0.891156 | 0.007139 |
| 19 | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:14` | `JCA:49` | 0.842747 | 0.887475 | 0.044728 |
| 20 | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:55` | `JCA:47` | 0.854495 | 0.895616 | 0.041121 |
| 21 | `OLA11_ADOP_2019_01:LEY_ADOPCIONES:62` | `JCA:47` | 0.870738 | 0.906407 | 0.035669 |
| 22 | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:116` | `JCA:106` | 0.877380 | 0.893657 | 0.016278 |
| 23 | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:155` | `JCA:101` | 0.869970 | 0.884716 | 0.014746 |
| 24 | `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:66` | `JCA:47` | 0.840928 | 0.883637 | 0.042710 |
| 27 | `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78` | `JCA:8` | 0.882432 | 0.894872 | 0.012440 |
| 29 | `OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:193` | `JCA:114` | 0.865062 | 0.880799 | 0.015737 |

Margen mínimo entre consultas sin cambio: 0.007139 (≫ 1.5e-7 de error numérico validado).

## 5. Insumo para el criterio inmutable por ID (decisión del CLO; no se fija aquí)

- IDs OLA 18 que entran al Top-25 de alguna consulta testigo: ['JCA:111', 'JCA:118', 'JCA:130', 'JCA:131', 'JCA:26', 'JCA:7', 'JCA:73', 'JCA:84'].
- Consultas afectadas: [10, 11, 12, 25, 26, 28, 30]. Para esas consultas todo cambio de composición o de rango en el Top-25 es atribuible al lote por construcción (la comparación es exacta, sin variabilidad HNSW).
- Los ids preexistentes que salen lo hacen únicamente por el rango 25, y los que bajan de rango lo hacen únicamente por entradas del lote por encima de ellos.
- v2 (HNSW aproximado, `ef_search` 40) puede además variar por sí misma (ver «ANTES»: 0 filas en 5 consultas); esa variación es preexistente y no es imputable al lote.
- Cualquier divergencia observada tras una carga futura fuera de los ids de §2/§3 sería no imputable a la fusión exacta y deberá evaluarse con la regla de variabilidad de v2.

## 6. Listas completas

Los 30 top-25 «sin lote» y «con lote» (rango, id completo, similitud) están en `TOP25_EXACTO_PRECARGA_OLA18.json`.


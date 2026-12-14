# Inventario real del corpus cargado · corte 2026-12-08

**Método:** consultas agregadas de solo lectura (`SELECT`, sin escrituras) por `ingest_batch`, `instrumento_id` y `fuente`, sobre producción (`thgrhueckkjdutjvcufp`) y staging (`aicakncgtuiiuomflkqj`), tabla `public.biblioteca_vectores`. No se leyó `auth.users` ni `subscriptions`. Actualiza el [inventario del 2026-11-24](INVENTARIO_OLAS_V5_2026-11-24.md), que conserva su valor como plan.

## 1. Totales

| Base | Filas | Visibles (todas las colecciones) | Visibles en `mayalex_normativos` | Con lote V5 | Sin lote (legacy) |
|---|---:|---:|---:|---:|---:|
| Producción | **92,413** | 13,181 | **13,149** | **8,209** (22 lotes, todos visibles) | 84,204 |
| Staging | 1,295 | 1,204 | 1,204 | 1,245 (9 lotes V5 + OLA 17 en borrador) | 50 |

Conciliación de cifras: los pliegos citan «13,181 visibles» (todas las colecciones) y la medición M-HNSW del 2026-12-08 cita 13,149 (colección `mayalex_normativos`, la que consulta el RPC). Son la misma base con distinto criterio; la diferencia (32 filas) está fuera de `mayalex_normativos`. De las 13,149 visibles normativas, 8,209 son V5 y 4,940 son legacy visibles.

## 2. Producción: 22 lotes V5 (8,209 filas)

| Lote | Instrumento | Filas | Vigentes | Cargado |
|---|---|---:|---:|---|
| `A03_CODIGO_NINEZ_01` | Código de la Niñez | 302 | 277 | 2026-11-21/24 |
| `A04_D35_2013_01` | Decreto 35-2013 | 19 | 19 | 2026-11-24 |
| `PILOTO_D284_2013_01` | Decreto 284-2013 | 39 | 39 | 2026-11-24 |
| `OLA1_CPP_2024_01` | Código Procesal Penal | 480 | 469 | 2026-11-24 |
| `OLA2_CP_2017_01` | Código Penal | 638 | 608 | 2026-11-24 |
| `OLA3_CON_2021_01` | Constitución | 381 | 378 | 2026-11-25 |
| `OLA4_CC_2014_01` | Código Civil | 2,372 | 1,992 | 2026-11-25 |
| `OLA5_CF_2023_01` | Código de Familia | 379 | 299 | 2026-11-25 |
| `OLA6_CPC_2024_01` | Código Procesal Civil | 932 | 932 | 2026-11-25 |
| `OLA7_CT_2023_01` | Código del Trabajo | 877 | 866 | 2026-11-25 |
| `OLA9_CTRIB_2024_01` | Código Tributario | 215 | 215 | 2026-11-25 |
| `OLA10_NOT_2006_01` | Ley del Notariado | 94 | 90 | 2026-11-25 |
| `OLA11_ADOP_2019_01` | Ley de Adopciones | 64 | 64 | 2026-11-25 |
| `OLA12_LJC_2007_01` | Ley de Justicia Constitucional | 124 | 124 | 2026-11-25 |
| `OLA12_LOAT_2007_01` | Ley de Organización de los Tribunales | 264 | 240 | 2026-11-25 |
| `OLA12_LP_2007_01` | Ley de Propiedad | 142 | 142 | 2026-11-25 |
| `OLA12_LA_2015_01` | Ley contra el Lavado de Activos | 93 | 93 | 2026-11-25 |
| `OLA13_LPA_2014_01` | Ley de Procedimiento Administrativo | 156 | 156 | 2026-11-26 |
| `OLA13_LMUN_2009_01` | Ley de Municipalidades | 162 | 159 | 2026-11-26 |
| `OLA13_RLMUN_1993_01` | Reglamento de la Ley de Municipalidades | 226 | 226 | 2026-11-26 |
| `OLA14_LGAP_2014_01` | Ley General de la Administración Pública | 131 | 105 | 2026-11-27 |
| `OLA15_LGM_2016_01` | Ley de Garantías Mobiliarias | 87 | 86 | 2026-11-28 |
| `OLA16_RRGM_2020_01` | Reglamento del Registro de Garantías Mobiliarias | 32 | 28 | 2026-11-29 |
| **Total** | | **8,209** | | |

Ninguna fila de lote queda oculta (`revision_pendiente = true`: 0) ni fuera de `mayalex_normativos`. La OLA 8 (Comercio) no tiene lote: sigue pausada. **La OLA 17 no está en producción.**

## 3. Staging (9 lotes V5 + 1 borrador)

Staging repite 9 lotes que también están en producción, con las mismas filas: `PILOTO_D284_2013_01` 39, `A04_D35_2013_01` 19, `A03_CODIGO_NINEZ_01` 302, `OLA13_LPA_2014_01` 156, `OLA13_LMUN_2009_01` 162, `OLA13_RLMUN_1993_01` 226, `OLA14_LGAP_2014_01` 131, `OLA15_LGM_2016_01` 87 y `OLA16_RRGM_2020_01` 32 (total 1,154). Staging no tiene las OLA 1 a 12 (no se cargaron allí).

Solo existe en staging: **`OLA17_INQUILINATO_2026_12_02`**, 91 filas, `instrumento_id = LEY_INQUILINATO`, **todas ocultas** (`revision_pendiente = true`, `es_norma_vigente` NULL). Hay además 50 filas sin lote (18 vigentes).

## 4. Estado actual por norma (respecto a la tabla del 2026-11-24)

| Norma | Estado al 2026-12-08 |
|---|---|
| Niñez, D.35-2013, D.284-2013, CPP, Penal, Constitución, Civil, Familia, CPC, Trabajo, Tributario, Notariado, Adopciones, LJC, LOAT, Propiedad, Lavado | **En producción V5** (OLA 1 a 7, 9 a 12) |
| Procedimiento Administrativo, Municipalidades, Reglamento de Municipalidades (OLA 13), LGAP (OLA 14), LGM (OLA 15, con C3), Reglamento del Registro de Garantías Mobiliarias (OLA 16) | **En producción V5** (no figuraban en el inventario del 24-nov) |
| **Ley de Inquilinato (OLA 17)** | **Solo staging, en borrador y oculta.** Producción sin autorizar. Ver [pliego D5–D8 borrador](fase2/2026-12-02-hn-inquilinato-ola17/PLIEGO_D5_D8_INQUILINATO_OLA17_BORRADOR.md) |
| Código de Comercio (D.73-50) | **OLA 8 pausada por el CLO**; 0 filas (ninguna `fuente` con «comercio» en producción) |
| Ley de la Jurisdicción de lo Contencioso Administrativo | **Pendiente**, 0 filas con esa `fuente`. Candidata a OLA 18 ([D1](fase2/2026-12-08-hn-ola18-d1/DIAGNOSTICO_D1_FUENTES_OLA18.md)) |
| Ley de Conciliación y Arbitraje (D.161-2000) | **Pendiente**, 0 filas. Candidata a OLA 18 (mismo D1) |
| Ley de Transparencia, Propiedad Industrial, Ley Electoral, CAUCA | **Pendientes**, 0 filas con esa `fuente` |
| Reglamentos sectoriales (27 archivos) | **Pendientes**. En producción solo constan tres reglamentos: de Municipalidades (V5), del Registro de Garantías Mobiliarias (V5) y del Código del Notariado (111 filas legacy, sin lote) |
| Código Penal de 1983 | Pendiente, solo histórico |

## 5. Hallazgo para el CLO (a decidir en la OLA 18)

**LOAT arts. 116 a 119 figuran vigentes en producción** (`OLA12_LOAT_2007_01`, `es_norma_vigente = true`: «Se llaman Árbitros…», «Deberán resolverse por Árbitros…», etc.). La copia de la Ley de Conciliación y Arbitraje (D.161-2000) que se inspeccionó contiene una derogatoria que deroga «el Título IX de los jueces y árbitros contenidos en los Artículos 116 al 119 de la Ley de Organización y Atribuciones de los Tribunales», y también los arts. 2019 y 2020 del Código Civil (en producción ya figuran derogados) y el Título XX del Código de Procedimientos Civiles. Es una fuente sin testigo oficial (ver D1), así que **no se corrige nada**: queda registrado como candidato a corrección separada (tipo C3) cuando la OLA 18 tenga cotejo.

## 6. Límites

- Las consultas por `fuente` solo ven filas con ese campo informado. Las ~74 mil filas legacy sin identidad (`doc_<hash>`, sin `fuente`) no se pueden atribuir a una norma por este método; no se descarta que contengan texto de normas «pendientes».
- No se midió calidad de contenido, solo conteos.
- Las cifras de staging son de hoy; las de producción coinciden con las del cierre de la OLA 16 (92,413 filas, 8,209 V5).

# Pliego D5–D8 · OLA 18 · Ley de la Jurisdicción de lo Contencioso Administrativo (Decreto No. 189-87) · BORRADOR

**Estado:** BORRADOR · PENDIENTE DE DECISIONES DEL CLO Y DE TEXTO · no autoriza ninguna escritura · **sin huellas definitivas** (no se genera paquete hasta revisar el [barrido R3-JCA](R3_JCA_BARRIDO.md))
**Fecha:** 2026-12-08 · **Instrumento propuesto:** `HN:LEY_JCA` · **Lote propuesto:** `OLA18_JCA_1987_01`
**Antecedentes:** [pliego D1–D4 (firmadas)](PLIEGO_D1_D4_JCA_OLA18_BORRADOR.md) · [cotejo](REPORTE_COTEJO_D1_JCA_OLA18.md) · [R3-JCA](R3_JCA_BARRIDO.md)

> Este documento no contiene la fórmula de firma que lee el ejecutor. Solo lectura: no se ha escrito nada en ninguna base.

## 1. Materia (consulta READ ONLY a producción, 2026-12-08)

Valores distintos de `materia` en `mayalex_normativos`: `10_LEYES_REGLAMENTOS`, `02_CIVIL`, `01_PENAL`, `03_NOTARIAL`, `06_FAMILIA`, `07_CONSTITUCIONAL`, `05_LABORAL`, `00_CONSTITUCIONAL`, `09_AGRARIO`, `08_TRIBUTARIO`, `03_FAMILIA`, `09_JUDICIAL`. **No existe `04_ADMINISTRATIVO`** (la propuesta provisional del pliego D1–D4 queda sustituida).

Precedente de los lotes V5 de derecho administrativo: LPA (D.152-87), LMUN, RLMUN y LGAP usan **`10_LEYES_REGLAMENTOS`**; los de justicia usan `00_CONSTITUCIONAL` (LJC) y `09_JUDICIAL` (LOAT). **Propuesta: `10_LEYES_REGLAMENTOS`**, igual que la LPA, a la que la JCA es complementaria. Alternativa: `09_JUDICIAL`. Resto del esquema: `coleccion mayalex_normativos`, `jurisdiccion HN`, `fuente_tipo codigo`, fuente «Ley de la Jurisdicción de lo Contencioso Administrativo de Honduras (Decreto No. 189-87)».

## 2. Hallazgo que cambia el paquete (H1-JCA)

La copia de 2003 trae el texto original de 1987. El barrido R3-JCA encontró **13 artículos superados**: reformados por el D.266-2013 (arts. 1, 34, 39, 45, 47, 76, 82, 100, 124), por el Código Tributario (39 de nuevo, 50, 66), por el D.161-2000 (4(a)), y el art. 94 **derogado** por la Ley sobre Justicia Constitucional (art. 123). Cargar los 136 artículos como «vigentes» con la redacción de 1987 sería un error jurídico del mismo tipo que el H1 de la OLA 17.

## 3. Estructura propuesta (decisión D5)

| Grupo | Artículos | Tratamiento | Filas |
|---|---|---|---:|
| Sin cambios conocidos | los 123 restantes | PRIMARY vigente `TRUE_PRESUNTA` | 123 |
| Reformados con texto disponible | 1, 34, 45, 47, 76, 82, 100, 124 (D.266-2013) y 66 (Cód. Tributario) | PRIMARY con la redacción reformada **+** histórica `…-TEXTO-1987` (CONTEXT, `es_norma_vigente = false`, `num_articulo_norm` vacío) | 9 + 9 |
| Art. 4(a) | 4 | PRIMARY con la redacción original y la constancia `REFORMA_PENDIENTE_D161_2000` (**ya firmado en D2**) | 1 |
| Reformados sin texto vigente completo | 39, 50 | **CONTEXT** con el texto de 1987 y constancia «superado; texto vigente no disponible» (falla cerrado: no se sirve como vigente) | 2 |
| Derogado | 94 | CONTEXT derogado (LJC art. 123), texto íntegro | 1 |
| **Total** | | PRIMARY **133** + CONTEXT **12** | **145** |

Las **redacciones del D.266-2013** deben componerse a partir del escaneo de La Gaceta 33,336 (págs. 11–13) con **proofreading contra la imagen**, no desde el OCR. El art. 66 sale del corpus (Código Tributario art. 211, completo). **Opciones del CLO:**
- **(a) Recomendada:** la estructura de arriba. Condición: obtener la imagen de La Gaceta 33,336 y cotejar las 8 redacciones antes de generar huellas.
- **(b)** Esperar un consolidado oficial o las Gacetas pendientes y cargar entonces con 39, 50 y 4(a) completos.
- **(c) No recomendada:** cargar los 136 con el texto de 1987.

## 4. Reservas propuestas

R1-JCA (art. 4(a)), R2-JCA (**abierta**: copia de la Corte con nota a La Gaceta 25,416, sin edición oficial; `vigente_desde = 1988-07-01` aprobado), R3-JCA (barrido parcial, sin Gaceta del Cód. Tributario ni del D.161-2000), R4 (registro en el código, PR posterior), R5-JCA (supletoriedad, dictamen del art. 134), **R6-JCA** nueva: arts. 39 y 50 sin texto vigente.

## 5. D5–D8 (propuestas)

| Decisión | Propuesta | Firma |
|---|---|---|
| D5 | Estructura de §3 (opción a), materia `10_LEYES_REGLAMENTOS`, constancias del dictamen de D1–D4, reservas de §4 | ☐ |
| D6 | Embeddings recalculados; SQL con huellas completas (generador `scripts/olas/ola18-jca.ts`, sin escrituras) | ☐ |
| D7 | Ensayo PGlite (mismas comprobaciones de la OLA 17) y staging por la opción de carga limpia | ☐ |
| D8 | Producción solo tras la auditoría de staging y autorización expresa; PR de código R4 | ☐ |

## 6. Siguiente paso

Sin huellas ni generador hasta que el CLO decida §3 y aporte, si puede, La Gaceta 33,336 (imagen), el consolidado de la JCA o las Gacetas del Código Tributario y del D.161-2000. Ninguna escritura.

*Borrador preparado por Claude Code el 2026-12-08.*

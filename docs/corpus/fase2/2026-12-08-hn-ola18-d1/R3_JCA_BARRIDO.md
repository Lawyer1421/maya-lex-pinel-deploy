# R3-JCA · Barrido documental de reformas y derogaciones posteriores a 1987 · Ley de la Jurisdicción de lo Contencioso Administrativo (D.189-87) · 2026-12-08

**Alcance:** solo lectura. Fuentes: (1) el corpus en producción (`SELECT` sobre `biblioteca_vectores`: CPC, Ley de Justicia Constitucional, Código Tributario, LPA, LGAP, Ley de Propiedad, etc.); (2) el texto de La Gaceta No. 33,336 (23-ene-2014) que publica el Decreto 266-2013, obtenido de FAOLEX (`hon219001.pdf`, SHA-256 `ed9f0d9cd7da6f648a04abc7d021f067d81cc0efe8819ebef52066ca6ee4d5ea`, 16 págs., escaneo con OCR; el art. 4 del decreto está en la pág. 12); (3) búsqueda web abierta. Sin escrituras. La copia de la JCA que se está cotejando es la de la Corte (2003).

## 1. Resultado: la copia de 2003 está superada en al menos 13 artículos

| Art. JCA | Norma que lo toca | Efecto | Fuente en el equipo | Texto disponible |
|---|---|---|---|---|
| **1** | D.266-2013, art. 4 (Gaceta 33,336, 23-ene-2014) | Reforma: añade un párrafo que excluye de la ley a los entes, órganos o unidades de la Administración cuyos procesos estén sujetos a medios alternativos de resolución de disputas | Gaceta (OCR) | Sí, citado completo; **OCR por proofreading** |
| **34** | D.266-2013, art. 4 | Reforma: «daños reales efectivamente causados» | Gaceta (OCR) | Sí; proofreading |
| **39** | D.266-2013, art. 4; **de nuevo** Código Tributario, art. 211 | Reforma (cuantía y caución del 20 %); segunda reforma tributaria | Gaceta (OCR) + corpus (abreviado con «...») | **Incompleto** |
| **45** | D.266-2013, art. 4 | Reforma: actos de Secretarías de Estado solo declarables lesivos por Decreto del «Consejo de Secretarios de Estado» | Gaceta (OCR) | Sí; proofreading |
| **47** | D.266-2013, art. 4 | Reforma: añade el literal d) (constancia de solvencia tributaria de 5 años para reclamar daño real); art. 9 del decreto, transitoria | Gaceta (OCR) | Sí; proofreading |
| **50** | Código Tributario, art. 211 | Añade un párrafo segundo (comunicación a la Superintendencia Tributaria Aduanera / Finanzas) | corpus, abreviado | **Primer párrafo elidido** |
| **66** | Código Tributario, art. 211 | Reforma: las defensas previas no suspenden el plazo para contestar, **pero** la pieza principal se suspende hasta resolverlas | corpus | Sí, completo |
| **76** | D.266-2013, art. 4 | Reforma: «daños reales efectivamente causados» | Gaceta (OCR) | Sí; proofreading |
| **82** | D.266-2013, art. 4 | Reforma (literal c) | Gaceta (OCR) | Sí; proofreading |
| **100** | D.266-2013, art. 4 | Reforma: intereses legales (civil o mercantil, según la materia) hasta 12 meses, en lugar de «intereses comerciales … seis meses» | Gaceta (OCR) | Sí; proofreading |
| **124** | D.266-2013, art. 4 | Reforma: «daños reales efectivamente causados» | Gaceta (OCR) | Sí; proofreading |
| **4(a)** | D.161-2000, art. 95 | Reforma: añade «…o las cuestiones arbitrales a la que se haya sometido el estado» | copia de arbitraje (sin Gaceta) | Solo la frase añadida; **no se sabe dónde va** |
| **94** | Ley sobre Justicia Constitucional (D.244-2003), art. 123, en producción | **Derogación expresa** («el artículo 94 del Decreto Nº 189-87») | corpus (`OLA12_LJC_2007_01`, vigente) | Sí |

**Hallazgos laterales:**
- El CPC (D.211-2006) art. 921: **no** deroga artículos de la JCA (su lista no la incluye); su numeral 8 deroga lo incompatible con el CPC (CC art. 43 párr. 3), sin precisar artículos. Los artículos de la JCA que remiten al «Código de Procedimientos (Civiles)» (arts. 39, 55, 94, 107 y 134 por su nombre; y los que remiten a la «legislación procesal civil») deben leerse con el CPC vigente: constancia del dictamen del CLO para el art. 134; el resto, sin metadata nueva.
- El D.266-2013 art. 10 deroga arts. 4A, 15A, 82, 104, 105, 124-A y 124-B de la LGAP; en producción esos artículos ya figuran `es_norma_vigente = false` (OLA 14): **sin acción**. Una búsqueda web atribuyó a la JCA un «art. 4-A derogado»: es de la LGAP, no de esta ley.
- Referencias adicionales que **no** son reforma: Ley de Propiedad art. 82 y Código Tributario art. 161 (remiten a la JCA); D.284-2013 art. 29 (interpreta que cierto decreto excluye la aplicación de la JCA a contratos).
- Una nota de la copia de la IAIP señala que una reforma constitucional (D.262-2000) retiró la mención de esta jurisdicción en el art. 318; es la base constitucional citada en los considerandos de la copia. No se verificó.

## 2. Límites

- **Sin acceso** a La Gaceta del Código Tributario (D.170-2016, arts. 39, 50 y 66), a La Gaceta del D.161-2000 ni a un texto consolidado de la JCA: el portal de la IAIP que ofrece un consolidado responde 403 a descargas automatizadas. **No se descartan** más reformas (Ley de Contratación del Estado D.74-2001, Ley de Simplificación Administrativa, otras): ninguna de esas leyes está en el corpus (0 coincidencias de «simplificación administrativa» en el corpus visible).
- El texto del D.266-2013 es un escaneo con OCR de baja calidad: sirve para localizar y resumir las reformas, **no** para componer el texto; requiere proofreading contra la imagen de las págs. 11–13 (lección de la OLA 16).
- El art. 39 pasó por dos reformas; el texto vigente no se puede componer con las fuentes disponibles.

## 3. Recomendaciones al CLO

1. **Conseguir un texto consolidado oficial** de la JCA (CEDIJ/IAIP, descarga manual) o las Gacetas del Código Tributario (arts. 39, 50, 66) y del D.161-2000.
2. Con lo disponible, el pliego D5–D8 borrador propone: los arts. 1, 34, 45, 47, 76, 82, 100, 124 (D.266-2013) y 66 (Código Tributario) con su redacción reformada como PRIMARY y su versión de 1987 como histórica; los arts. 39 y 50 como CONTEXT (texto de 1987, superado) hasta tener el texto vigente; el art. 94 como CONTEXT derogado; el art. 4(a) como ya firmado.
3. R3-JCA **no se cierra**: queda con el alcance de este informe (reformas halladas; sin Gaceta posterior a 2014).

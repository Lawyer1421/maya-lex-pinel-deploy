# Pliego D1–D4 · OLA 18 · Ley de la Jurisdicción de lo Contencioso Administrativo (Decreto 189-87) · BORRADOR

**Estado:** BORRADOR · PENDIENTE DE REVISIÓN Y FIRMA DEL CLO · no autoriza ninguna escritura
**Fecha:** 2026-12-08 · **Instrumento propuesto:** `HN:LEY_JCA` (identificador por confirmar) · **Lote propuesto:** `OLA18_JCA_1987_01`
**Antecedente:** [Diagnóstico D1 de fuentes](DIAGNOSTICO_D1_FUENTES_OLA18.md). Solo lectura: nada se ha escrito en ninguna base.

> Este pliego no contiene la fórmula de firma que lee el ejecutor. Es una propuesta.

## 1. Fuente y texto preliminar

| Dato | Valor |
|---|---|
| Archivo | `LEY DE JURISDICCIÓN DE LO CONTENCIOSO Y ADMINISTRATIVO.pdf` |
| SHA-256 del PDF | `10ab9ac8310b8db9a4e71cdf488071ac297d155f13c981515dd76ba13cfd1379` |
| Testigo | **Único**, copia de la Corte Suprema de Justicia (2003), sin firmas; su nota al pie del art. 136 cita La Gaceta **25416, 31-dic-1987** (dato de la copia, no edición oficial) |
| Texto preliminar | [`JCA_D189-87_articulado_preliminar.txt`](JCA_D189-87_articulado_preliminar.txt) · SHA-256 `01670c68ec00c0a6c5ec563036428ca029e2554912c7c2db9e4b8d91122c7d57` · 61,005 bytes |
| Huella por artículo | [`JCA_D189-87_articulos_sha256.csv`](JCA_D189-87_articulos_sha256.csv) (136 filas) |
| Método | Capa de texto nativa; marcador `Artículo N.` consecutivo 1–136; se descartaron 65 líneas de encabezado de Título/Capítulo/Sección (solo encabezados; verificado) |

## 2. D1 · Cotejo (estado)

- **Estructura:** 136 artículos, consecutivos, sin faltantes ni duplicados; 5 títulos; 0 caracteres de reemplazo.
- **Cotejo ejecutado 2026-12-08:** [informe](REPORTE_COTEJO_D1_JCA_OLA18.md). 0 diferencias de palabras entre dos extractores del PDF y el texto preliminar, sin cortes ni anexos, comprobación visual de dos páginas. **Limitación:** no se comparó cada una de las 33 páginas contra su imagen.
- **Incidencias:** (1) el D1 erró al decir que no había número de Gaceta: la nota del art. 136 existe en la imagen (corregido); (2) art. 101 remite al art. 349 del Código Penal de la época; (3) erratas del original conservadas («lo daños», «defensa previas»); (4) art. 134, supletoriedad, para dictamen.

## 3. Reserva del art. 4(a), acotada

El texto de la copia es el **original de 1987**:

> «a) Las cuestiones de orden civil, mercantil, laboral y penal y aquellas otras que, aunque relacionadas con actos de la Administración Pública, se atribuyan por una Ley a otra jurisdicción o correspondan al Derecho Agrario; y,»

El art. 95 del D.161-2000 (Ley de Conciliación y Arbitraje) lo reforma con el añadido «…o las cuestiones arbitrales a la que se haya sometido el estado». Esa redacción **no está incorporada** en la copia. Se propone:

- **R1-JCA (art. 4(a)):** se carga la redacción de la copia (original), con constancia `REFORMA_PENDIENTE_D161_2000` en la metadata del art. 4; **no se compone** una redacción reformada propia. Se levantará cuando el CLO aporte la Gaceta del D.161-2000 (OLA 19) y se incorpore la reforma como redacción PRIMARY + histórica, según el patrón de la OLA 17.
- Alcance: **solo el art. 4(a)**. Los demás 135 artículos no dependen de esa reforma.
- Alternativa: diferir el art. 4 hasta la OLA 19 (135 artículos ahora). No recomendada: falta un artículo que se cita por número.

## 4. Otras reservas propuestas

| Reserva | Texto |
|---|---|
| R2-JCA | Sin testigo oficial (sin Gaceta ni firmas); copia de 2003 de la Corte Suprema. |
| R3-JCA | **Reformas posteriores no barridas** (equivalente a R5-INQ / R2-RRGM). Barrido pendiente; por ahora solo se conoce la del D.161-2000. |
| R4 | Registro del instrumento en el código (PR posterior a la carga; mientras tanto las filas salen CONTEXT). |
| R5-JCA | Relación con el CPC (D.211-2006, ya en producción) y con la LPA (OLA 13): el art. 134 declara supletorios el Código de Procedimientos Civiles y la LOAT. Se carga el texto tal cual; la lectura de supletoriedad queda en dictamen del CLO, sin metadata que la resuelva. Verificar si el CPC 921 deroga algún artículo de esta ley (en el barrido de R3-JCA). |

## 5. D2–D4 propuestas (para firma)

| Decisión | Propuesta | Firma |
|---|---|---|
| D1 | Aceptar el D1 de fuentes (corregido) y el texto preliminar cotejado en el informe | ☐ |
| D2 | Texto de trabajo = texto preliminar tras cotejo; art. 4(a) con redacción original y R1-JCA | ☐ |
| D3 | Clasificación: 136 PRIMARY, `TRUE_PRESUNTA`, `fuente_tipo = codigo`, `materia` por confirmar (propuesta `04_ADMINISTRATIVO` o la vigente en el catálogo), `revision_pendiente = false`; vigencia no oficial; `vigente_desde = 1988-07-01` solo si el CLO acepta el art. 136 como fuente (no consta fecha de Gaceta) | ☐ |
| D4 | Reservas R1-JCA, R2-JCA, R3-JCA, R4, R5-JCA; barrido de reformas posteriores antes de generar huellas finales | ☐ |

**Fórmula de firma (para que el CLO la copie en la línea Estado cuando decida; Claude no la escribe):**

```
**Estado D1:** FIRMADA (<fecha>, Abg. y Not. Fredy Omar Pinel Flores, CLO)
**Estado D2:** FIRMADA (<fecha>, …, CLO) · con la reserva R1-JCA (art. 4(a))
**Estado D3:** FIRMADA (<fecha>, …, CLO)
**Estado D4:** FIRMADA (<fecha>, …, CLO) · con las reservas R1-JCA, R2-JCA, R3-JCA, R4 y R5-JCA
```

D5–D8 (generador V5, ensayo PGlite, staging, producción) se redactan después de la firma de D1–D4, con el mismo flujo de la OLA 17. Ninguna escritura sin autorización expresa.

*Borrador preparado por Claude Code el 2026-12-08.*

# EXPEDIENTE · OLA 17 · Ley de Inquilinato (Decreto Legislativo 50, 24-ago-1966)

**Situación (2026-12-02):** firmado por el CLO y cargado en staging (`aicakncgtuiiuomflkqj`) con autorización expresa del CLO. Producción y paso 99: sin autorizar.
Fecha: 2026-12-02.

## 1. Identificación

- Instrumento: Ley de Inquilinato, Decreto Legislativo 50 de 24-ago-1966 (sanción; refrendo 6-sep-1966 en la copia B).
- Materia: arrendamiento urbano (viviendas, locales y mesones). Propuesta de materia para el catálogo: a confirmar por el CLO.
- Artículos: 91 (arts. 1 a 91, consecutivos y sin duplicados).
- Reformas documentadas: Decreto 866 (18-dic-1979; arts. 21, 27, 28, 58, 59, 60, 68, 71 y 74), y Decreto 131-98 (30-abr-1998; La Gaceta 28,566; art. 26, párrafo tercero).

## 2. Fuentes

| Papel | Archivo | SHA-256 |
|---|---|---|
| Base (A) | Ley del Inquilinato Corregida.pdf (29 p.) | 5044510fee75b6f5622cef47e8ac5e0fe93c4aabc8a8ee2d40311c039b3aabf6 |
| Contraste (B) | Ley de Inquilinato.pdf (11 p.) | f70c537b1ba455acc00f65309e64ff61b0dd753868d742b7a1622cef50545c92 |
| Descartada (C) | Ley de Inquilinato.doc (WordPerfect 5.1) | a946bf42f05f3a17e825c64386f7054517b71dc255082ecd7dd5a25898b007c9 |

Ninguna fuente es testigo oficial. La copia C se descarta por residuos de conversión.

## 3. Método

Cotejo palabra por palabra de los 91 artículos entre A y B (alineación LCS). Clasificación: sin divergencia (10), forma (57), estructura (3) y contenido (21). Las 21 de contenido tienen incidencia registrada. Detalle en `05_COTEJO_91_ARTICULOS`.

## 4. Decisiones del CLO (2026-12-02)

- I-1 (art. 51, nums. 13–14): texto de B.
- I-21 (art. 51, num. 9): texto de B.
- I-11 (art. 51, encabezado): texto de A.
- I-12 (art. 62): disyunción «o» de B.
- I-2 (art. 90 frente al art. 22 del D.866): documentada.
- I-7 (art. 26, párrafo tercero): documentada.

## 5. Incidencias que siguen abiertas en el catálogo

I-1, I-11, I-12, I-2, I-21, I-27, I-28, I-7. Las de la lista de decisiones quedan resueltas. Las demás (diferencias de palabra menores y de estructura) quedan registradas en `04_INCIDENCIAS_COTEJO` sin cambio de texto.

## 6. Reserva

El lote se consolida sobre las copias locales A y B por autorización expresa del CLO (2026-12-02). No hay testigo oficial en el equipo. **Ningún artículo se declara vigente.** Los artefactos de la copia B en I-1 (`seren`, `articulo`, `desearen`) se conservan sin corrección.

## 7. Paquete

- Archivo: `PAQUETE_OLA17_INQUILINATO.jsonl`, 91 filas (una por artículo).
- Huella del paquete: 17f03cc0ec4864769e359fe7115ac8057ade48a6d5f8f21b949b22539dd5377f
- Cada fila incluye: texto de trabajo, texto original de 1966, texto vigente por reforma cuando lo hay, reformas, derogaciones, páginas en A y B, incidencias, decisión del CLO y huella del texto de trabajo. El campo `estado` de cada fila fija el estado al momento de empaquetar (`BORRADOR_NO_CARGADO`). El estado de carga está en la sección 9.

## 8. Validaciones

- 91 filas; artículos 1 a 91 sin duplicados.
- Ninguna fila con guion inicial de encabezado.
- Art. 51 con el texto de trabajo de `09_TEXTO_TRABAJO_ART51`.
- Art. 62 con la disyunción «o» de B.
- Sin caracteres de reemplazo en el texto de A.

## 9. Estado de las condiciones previas a staging

1. Revisión del CLO del expediente y del paquete: **cumplida** (2026-12-02).
2. Ensayo de ingesta en PGlite, sin tocar staging: **cumplido**, 22/22 controles (`17_ENSAYO_PGLITE.md`).
3. Expediente de firma con las condiciones del CLO: **cumplido**, firmado por el CLO el 2026-12-02.
4. Autorización de staging: **concedida** por el CLO el 2026-12-02, solo para staging. Carga ejecutada por el operador en `aicakncgtuiiuomflkqj` y auditada en solo lectura (`AUDITORIA_STAGING_OLA17.md`).

Sin autorizar: producción y paso 99 (reversión).

## 10. Firma

**Estado:** OLA17 FIRMADA · firmado por el CLO el 2026-12-02 · Condiciones de ejecución: solo staging, hasta nueva orden del CLO.

Registrada por Claude Code por orden expresa del CLO.

Reservas que se conservan íntegras:
- Copias A y B, sin testigo oficial. El lote se consolida sobre copias locales cotejadas.
- Artefactos literales de B marcados en el art. 51 (`seren`, `articulo`, `desearen`), sin corrección.
- Incidencias I-1, I-2, I-7, I-11, I-12 e I-21: resueltas según la decisión del CLO, con su reserva documental.
- Ningún artículo declara vigencia oficial.
- Producción y reversión (paso 99): sin autorizar.

## 11. Enmienda de 2026-12-02: cita del SQL de staging

Autorizada por el CLO el 2026-12-02. Se cita la huella completa del único SQL de carga en staging, que el ejecutor exige en el pliego:

- Archivo: `01_staging_carga.sql` (orden 1, destino staging)
- SHA-256: 9e8c0d6bdd7b41397ecbb1de77369fa635a25242b89648d00c5881066fcd48c6

La línea de estado oficial es la de la sección 10. Producción y paso 99: sin autorizar.

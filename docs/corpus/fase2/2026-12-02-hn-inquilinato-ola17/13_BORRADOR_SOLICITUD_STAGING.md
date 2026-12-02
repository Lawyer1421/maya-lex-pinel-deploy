# Solicitud de staging · OLA 17 · Ley de Inquilinato (2026-12-02)

**ESTADO: AUTORIZADA Y EJECUTADA EN STAGING (2026-12-02).** Autorización expresa del CLO solo para staging. Producción y paso 99: sin autorizar.

## 1. Objeto

Solicitar la autorización para preparar en staging la OLA 17, Ley de Inquilinato (Decreto Legislativo 50, 24-ago-1966), con el paquete de `14_PAQUETE_BORRADOR_OLA17.jsonl`, el expediente de `16_EXPEDIENTE_BORRADOR_OLA17.md` y el manifiesto de `15_MANIFIESTO_BORRADOR_OLA17.json`.

## 2. Alcance propuesto

- Un instrumento: Ley de Inquilinato, 91 artículos.
- Texto de trabajo: A, con el art. 51 según I-1 e I-21 (texto de B) y el art. 62 con la disyunción «o» de B (I-12).
- Reformas documentadas: Decreto 866 (arts. 21, 27, 28, 58, 59, 60, 68, 71, 74) y Decreto 131-98 (art. 26, párrafo tercero).
- Vigencia no declarada para ningún artículo.

## 3. Condiciones

| # | Condición | Estado |
|---|---|---|
| C1 | Decisión del CLO sobre I-1 e I-21 | **Cumplida** (2026-12-02) |
| C2 | Decisión del CLO sobre I-11 | **Cumplida** (2026-12-02) |
| C3 | Decisión del CLO sobre I-12 | **Cumplida** (2026-12-02) |
| C4 | Confirmación de I-2 e I-7 | **Cumplida** (2026-12-02) |
| C5 | Fuente oficial (La Gaceta 1966/1979/1998, CEDIJ) | **Reserva registrada.** El CLO autoriza consolidar sobre copias locales A y B. No declara vigencia |
| C6 | Ensayo de ingesta en PGlite sin tocar staging | **Cumplida.** 22/22 controles (`17_ENSAYO_PGLITE.md`). La búsqueda vectorial se auditó después en staging |
| C7 | Revisión previa del CLO del expediente y paquete | **Cumplida** (2026-12-02) |
| C8 | Expediente de firma con las condiciones del CLO | **Cumplida.** Firmado con la fórmula «OLA17 FIRMADA» |
| C9 | Autorización escrita de staging | **Cumplida.** Concedida por el CLO el 2026-12-02, solo staging |

## 4. Lo que se escribiría (solo cuando se autorice)

Descripción, sin SQL:
1. Un lote de 91 filas para la Ley de Inquilinato, con estado de borrador y sin vigencia declarada.
2. Campos de trazabilidad: huella de la copia base A, huella de la copia de contraste B y huella por artículo.
3. Sin cambios en otros instrumentos ni en filas existentes.

## 5. Verificación previa a cualquier escritura

- Recalcular las huellas de A y B y compararlas con `07_TRAZABILIDAD.json`.
- Recalcular la huella del paquete y compararla con `15_MANIFIESTO_BORRADOR_OLA17.json`.
- Contar 91 filas y confirmar que no hay duplicados.

## 6. Reversión

Borrar únicamente las filas del lote, por identificador. **El paso 99 no está autorizado** salvo orden expresa del CLO.

## 7. Qué no hace esta solicitud

- No escribe en producción.
- No hace commit, push ni PR.
- No declara ningún artículo vigente.
- No usa `/api/chat` ni `/api/rag`.
- No conoce ni usa `DATABASE_URL`. Las operaciones las ejecuta el operador con sus `.ps1`.

## 8. Decisión del CLO

Autorizada la carga en staging. Resultado en `AUDITORIA_STAGING_OLA17.md`.

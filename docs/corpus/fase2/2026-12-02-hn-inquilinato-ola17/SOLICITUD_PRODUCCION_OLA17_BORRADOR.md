# Solicitud de paso a producción · OLA 17 · Ley de Inquilinato · LISTA PARA FIRMA DEL CLO (2026-12-09)

**ESTADO: BORRADOR. NO ES UNA AUTORIZACIÓN. NO SE PUEDE EJECUTAR.** Producción (`thgrhueckkjdutjvcufp`) y paso 99: **sin autorizar**. Este borrador solo queda listo para tu firma cuando se cumplan las condiciones de §3; a 2026-12-09 **C2, C3, C4, C5, C6 y C7 están cumplidas** (C5 y C6 con evidencia cruda en [INFORME_AUDITORIA_C6_STAGING_OLA17.md](INFORME_AUDITORIA_C6_STAGING_OLA17.md)); **C8 y C9 siguen pendientes** (C8: el PR de código R4 no está hecho; mientras tanto las filas operan como CONTEXT, ver §3) y la autorización de §8 está **sin firmar**.

## 1. Objeto

Solicitar la autorización expresa del CLO para cargar en producción, como V5, el lote de la Ley de Inquilinato (Decreto Legislativo No. 50, 1966) definido en el [pliego D5–D8 (firmado)](PLIEGO_D5_D8_INQUILINATO_OLA17_BORRADOR.md): **100 filas** (82 PRIMARY vigentes, 9 PRIMARY derogados por el CPC 921(5) como CONTEXT y 9 históricas CONTEXT de los artículos reformados por el Decreto 866), lote `OLA17_LI_1966_01`, con `revision_pendiente = false`, de modo que, una vez registrado el instrumento en el código (R4), las búsquedas en producción recuperen los artículos vigentes.

## 2. Alcance y reservas

- Un instrumento, 91 artículos (1 a 91) + 9 históricas, `materia 02_CIVIL`, `mayalex_normativos`, `HN`.
- Texto: el firmado en el expediente (decisiones I-1, I-21, I-11, I-12), con la redacción del D.866 en los 9 artículos reformados.
- **Vigencia:** presunción `TRUE_PRESUNTA` acotada en metadatos; **ningún artículo se declara vigente oficialmente**.
- Reservas en la metadata de las 100 filas: **R1-INQ** (copias A y B sin testigo oficial), **R2-INQ** (Gaceta del D.866 y texto del D.131-98 no disponibles), **R3-INQ** (artefactos del art. 51), **R5-INQ** (sin barrido posterior a 1998). R4 (registro en el código) queda abierta hasta el PR de código.
- Constancias de derogación sin borrar texto: art. 26 (párrafo tercero, D.131-98) y art. 90 (frente al art. 22 del D.866).

## 3. Condiciones previas

| # | Condición | Estado a 2026-12-08 |
|---|---|---|
| C1 | Expediente firmado y carga de borrador en staging | **Cumplida** (2026-12-02; auditoría de solo lectura) |
| C2 | Decisión del CLO sobre D5 a D8 del pliego (firma en la línea **Estado**) | **Cumplida** (2026-12-08, fórmula «D1–D8 FIRMADAS» en el pliego) |
| C3 | Generación del paquete V5 con huellas completas | **Cumplida** (`scripts/olas/ola17-linq.ts`; paquete regenerado desde exportación LF limpia; huellas definitivas en pliego §4; cambian solo si cambia una decisión) |
| C4 | Ensayo PGlite superado | **Superado: 43 comprobaciones**, repetido sobre la exportación LF (2026-12-08). La no regresión 17/17 de `verificar-firmadas.ts` se verifica tras la carga y el PR R4 |
| C5 | Staging V4 limpio: reversión por lote del borrador (por orden del CLO) y carga del paquete V5, ejecutada por el operador | **Cumplida** (2026-12-09: pasos 0–4 con `OK: pasos completados`, paso 99 excluido; registro del operador y su contraste con el servidor en el informe C6, §8) |
| C6 | Auditoría de solo lectura de staging (§9 del pliego) | **Cumplida** (2026-12-09 ~22:13 UTC): 1,304 filas al cierre de OLA 17 (1,449 con OLA 18), lote de 100 filas en `V4` (82 + 9 + 9, `sha_ok` y embedding 100/100), borrador retirado (0 residuales), 1,204 ajenas con huella `50bb426151885f366c3a0ea492b8ed71`; salida cruda con marca de tiempo, `md5(prosrc)` de v2/v3 y línea base de `feature_flags` en [el informe](INFORME_AUDITORIA_C6_STAGING_OLA17.md); SQL exacto en [C6_AUDITORIA_STAGING_SOLO_LECTURA.sql](C6_AUDITORIA_STAGING_SOLO_LECTURA.sql) |
| C7 | Decisión sobre la reserva R5-INQ | Barrido hecho ([informe](R5_INQ_BARRIDO_POSTERIOR_1998.md)): 9 artículos derogados expresamente por el CPC 921(5). **Cumplida:** el CLO aceptó el límite restante (sin archivo completo de La Gaceta posterior a 1998) el 2026-12-08 |
| C8 | PR de código R4 (registro del instrumento) preparado para desplegar justo después de la carga; mientras tanto las filas salen CONTEXT (falla cerrado) | **Pendiente.** Inspección de solo lectura (2026-12-09): `LEY_INQUILINATO` **no está registrada** en `lib/legal-retrieval/`; hace falta un PR de código posterior (R4) y su alta en `verificar-firmadas.ts` (17/17). **Mientras ese registro no se complete, `clasificarFragmentoClo` falla cerrado (`SIN_INSTRUMENT_ID`): las 100 filas ingresadas operan solo como `CONTEXT`, no pueden ser fundamento (PRIMARY) y no alteran la clasificación de los demás instrumentos.** No se midió aquí el posible desplazamiento de candidatos de otros instrumentos en la búsqueda semántica; se confirma con la batería en vivo tras el despliegue (precedente OLA 15–16). Detalle en el informe C6 §9 |
| C9 | Respaldo de seguridad en producción antes del paso 1 (paso 0 del paquete) | **Pendiente** (parte del paquete) |

## 4. Qué se escribiría (solo cuando se autorice; descripción, sin SQL)

1. **Paso 0:** verificación previa (el lote no existe, conteos de partida de producción: 92,413 filas, 13,149 visibles normativas, 8,209 V5) y respaldo.
2. **Paso 1:** 100 filas del lote nuevo, con el esquema de metadata de las OLA 13 a 16.
3. **Paso 2:** sus embeddings (384 dimensiones).
4. **Paso 3:** activación V5 y verificación de postcondiciones. **Estado esperado:** 92,513 filas (+100), 23 lotes V5 y 8,309 filas V5; los conteos de visibles los fija `03_activacion_v5_prod.sql` (las 100 filas quedan visibles, 82 vigentes). Cualquier otra cifra aborta.
5. Sin cambios en otros instrumentos ni en filas existentes.

## 5. Verificación posterior (solo lectura)

- Conteos y huellas fila a fila contra el manifiesto; embeddings; las 9 históricas no salen por número ni por la búsqueda de vigentes.
- Los 82 artículos vigentes se recuperan por la ruta exacta y por la semántica **después** del PR de código R4.
- Las demás OLA no cambian (`verificar-firmadas.ts` 17/17).
- Efecto en latencia: ya medido el 2026-12-08 con la migración M-HNSW (v3 p95 99,7 ms; v2 p95 14,6 ms con 20/20 en las 30 consultas de la batería); el lote suma ≈ 0,1 % de filas al índice (100 de 92,413) y no cambia esas funciones.

## 6. Reversión

**Paso 99** (borrar únicamente las filas del lote, por identificador): **sin autorizar**, solo por orden expresa del CLO.

## 7. Qué no hace esta solicitud

No escribe en ninguna base de datos; no usa `/api/chat` ni `/api/rag`; no toca `feature_flags` ni `flag_multi_jurisdiccion_v3`; no declara vigente ningún artículo; no conoce `DATABASE_URL` (el operador ejecuta sus `.ps1`); no incluye el merge del PR #199.

## 8. Decisión del CLO

☐ Autorizo el paso a producción (pasos 0 a 3) de la OLA 17 **una sola vez**, con el manifiesto `d6cd6dd651cca65106684bc7706466ea344f966b451346edb88750cf7b533daf`, después de la auditoría de staging (C5 y C6 cumplidas, evidencia cruda en el informe C6). Excluye el paso 99 y cualquier escritura en `feature_flags`. Entiendo que C8 sigue pendiente y que las filas operan como `CONTEXT` hasta el PR de código R4.
☐ No autorizo.

Firma: ______________________ · Fecha: ____________

*Preparada por Claude Code el 2026-12-09. Sin firmar; no es una autorización. Los pasos de producción además exigen la auditoría DevOps de C3/C4 y la orden expresa posterior del CLO.*

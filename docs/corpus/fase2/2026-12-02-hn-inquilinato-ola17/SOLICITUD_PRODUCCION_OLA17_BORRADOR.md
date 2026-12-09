# Solicitud de paso a producción · OLA 17 · Ley de Inquilinato · BORRADOR (2026-12-08)

**ESTADO: BORRADOR. NO ES UNA AUTORIZACIÓN. NO SE PUEDE EJECUTAR.** Producción (`thgrhueckkjdutjvcufp`) y paso 99: **sin autorizar**. Este borrador solo queda listo para tu firma cuando se cumplan las condiciones de §3; hoy **C2 a C9 están pendientes**.

## 1. Objeto

Solicitar la autorización expresa del CLO para cargar en producción, como V5, el lote de la Ley de Inquilinato (Decreto Legislativo No. 50, 1966) definido en el [pliego D5–D8 (borrador)](PLIEGO_D5_D8_INQUILINATO_OLA17_BORRADOR.md): **100 filas** (91 PRIMARY vigentes y 9 históricas CONTEXT de los artículos reformados por el Decreto 866), con `revision_pendiente = false`, de modo que las búsquedas en producción recuperen los artículos vigentes.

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
| C2 | Decisión del CLO sobre D5 a D8 del pliego (firma en la línea **Estado**) | **Pendiente** |
| C3 | Generación del paquete V5 con huellas completas (rows, manifiesto, 9 SQL, `.ps1`) | **Pendiente** (no existe) |
| C4 | Ensayo PGlite superado (conteos, R3-INQ de las históricas, recuperación con `revision_pendiente = false`, texto de los 9 reformados, no regresión 17/17) | **Pendiente** |
| C5 | Staging V4 limpio: reversión por lote del borrador (por orden del CLO) y carga del paquete V5, ejecutada por el operador | **Pendiente** |
| C6 | Auditoría de solo lectura de staging (§9 del pliego) | **Pendiente** |
| C7 | Decisión sobre la reserva R5-INQ (barrido de reformas posteriores a 1998): cerrarla o aceptarla expresamente | **Pendiente** |
| C8 | PR de código R4 (registro del instrumento) preparado para desplegar justo después de la carga; mientras tanto las filas salen CONTEXT (falla cerrado) | **Pendiente** |
| C9 | Respaldo de seguridad en producción antes del paso 1 (paso 0 del paquete) | **Pendiente** (parte del paquete) |

## 4. Qué se escribiría (solo cuando se autorice; descripción, sin SQL)

1. **Paso 0:** verificación previa (el lote no existe, conteos de partida de producción: 92,413 filas, 13,149 visibles normativas, 8,209 V5) y respaldo.
2. **Paso 1:** 100 filas del lote nuevo, con el esquema de metadata de las OLA 13 a 16.
3. **Paso 2:** sus embeddings (384 dimensiones).
4. **Paso 3:** activación V5 y verificación de postcondiciones. **Estado esperado:** 92,513 filas, 13,281 visibles (todas las colecciones), 13,249 en `mayalex_normativos`, 8,309 V5 y 23 lotes. Cualquier otra cifra aborta.
5. Sin cambios en otros instrumentos ni en filas existentes.

## 5. Verificación posterior (solo lectura)

- Conteos y huellas fila a fila contra el manifiesto; embeddings; las 9 históricas no salen por número ni por la búsqueda de vigentes.
- Los 91 artículos se recuperan por la ruta exacta y por la semántica **después** del PR de código R4.
- Las demás OLA no cambian (`verificar-firmadas.ts` 17/17).
- Efecto en latencia: ya medido el 2026-12-08 con la migración M-HNSW (v3 p95 99,7 ms; v2 p95 14,6 ms con 20/20 en las 30 consultas de la batería); el lote suma ≈ 0,1 % de filas al índice (100 de 92,413) y no cambia esas funciones.

## 6. Reversión

**Paso 99** (borrar únicamente las filas del lote, por identificador): **sin autorizar**, solo por orden expresa del CLO.

## 7. Qué no hace esta solicitud

No escribe en ninguna base de datos; no usa `/api/chat` ni `/api/rag`; no toca `feature_flags` ni `flag_multi_jurisdiccion_v3`; no declara vigente ningún artículo; no conoce `DATABASE_URL` (el operador ejecuta sus `.ps1`); no incluye el merge del PR #199.

## 8. Decisión del CLO

☐ Autorizo el paso a producción (pasos 0 a 3) de la OLA 17 **una sola vez**, con el paquete de huella `________` y el manifiesto `________`, después de la auditoría de staging.
☐ No autorizo.

Firma: ______________________ · Fecha: ____________

*Borrador preparado por Claude Code el 2026-12-08. No contiene la fórmula de firma del ejecutor.*

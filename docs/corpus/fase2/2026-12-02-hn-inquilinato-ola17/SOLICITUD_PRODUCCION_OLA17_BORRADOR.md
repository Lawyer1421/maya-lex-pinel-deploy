# Solicitud de paso a producción · OLA 17 · Ley de Inquilinato · FIRMADA POR EL CLO (2026-12-09), SIN AUTORIZAR EJECUCIÓN

**ESTADO: SOLICITUD FIRMADA POR EL CLO EL 2026-12-09. NO AUTORIZA EJECUCIÓN EN PRODUCCIÓN (ver §8).** Producción (`thgrhueckkjdutjvcufp`) y paso 99: **sin autorizar**. Este borrador solo queda listo para tu firma cuando se cumplan las condiciones de §3; a 2026-12-09 **C2, C3, C4, C5, C6 y C7 están cumplidas** (C5 y C6 con evidencia cruda en [INFORME_AUDITORIA_C6_STAGING_OLA17.md](INFORME_AUDITORIA_C6_STAGING_OLA17.md)); **C8 y C9 siguen pendientes** (C8: el PR de código R4 no está hecho; mientras tanto las filas operan como CONTEXT, ver §3) y la firma de §8 **no autoriza la ejecución**.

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
| C8 | PR de código R4 (registro del instrumento) preparado para desplegar justo después de la carga; mientras tanto las filas salen CONTEXT (falla cerrado) | **Pendiente (CLO 2026-12-09: ambos instrumentos (`LEY_INQUILINATO` y `LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO`) quedan **pendientes de registro** en `lib/legal-retrieval/` (PR R4); mientras tanto operan en modo fail-closed (`SIN_INSTRUMENT_ID`) como `CONTEXT`, y el impacto de desplazamiento en la búsqueda semántica se medirá en la batería en vivo posterior al despliegue.).** Inspección de solo lectura (2026-12-09): `LEY_INQUILINATO` **no está registrada** en `lib/legal-retrieval/`; hace falta un PR de código posterior (R4) y su alta en `verificar-firmadas.ts` (17/17). **Mientras ese registro no se complete, `clasificarFragmentoClo` falla cerrado (`SIN_INSTRUMENT_ID`): las 100 filas ingresadas operan solo como `CONTEXT`, no pueden ser fundamento (PRIMARY) y no alteran la clasificación de los demás instrumentos.** No se midió aquí el posible desplazamiento de candidatos de otros instrumentos en la búsqueda semántica; se confirma con la batería en vivo tras el despliegue (precedente OLA 15–16). Detalle en el informe C6 §9 |
| C9 | Respaldo de seguridad en producción antes del paso 1 (paso 0 del paquete) | **Pendiente** (parte del paquete) |

## 4. Qué se escribiría (solo cuando se autorice; descripción, sin SQL)

0. **Pre-chequeo de solo lectura (fuera del paquete, justo antes de ejecutar):** total de producción 92,413 filas, 0 filas de OLA 17 y de OLA 18, `md5(prosrc)` de v2 y v3, `feature_flags` 9 filas y su huella; archivado en [PRECHEQUEO_PROD_OLA17.md](PRECHEQUEO_PROD_OLA17.md) (hecho el 2026-12-09, a repetir si pasa tiempo).
1. **Paso 0 (respaldo C9):** acotado al lote `OLA17_LI_1966_01` y al instrumento `LEY_INQUILINATO`: aborta si la tabla de respaldo ya existe o si el lote ya tiene filas V5; copia a una tabla de respaldo solo las filas del lote/instrumento. **No** verifica ni condiciona nada al total global de filas.
2. **Paso 1:** 100 filas del lote nuevo, con el esquema de metadata de las OLA 13 a 16.
3. **Paso 2:** sus embeddings (384 dimensiones).
4. **Paso 3:** activación V5 y verificación de postcondiciones. Los pasos 1–3 están igualmente acotados al lote: el paso 3 aborta si las postcondiciones **del lote** no cumplen (100 filas visibles V5, 82 PRIMARY vigentes, 18 CONTEXT no vigentes —9 derogadas y 9 históricas—, 0 CONTEXT vigentes, 9 sin `num_articulo_norm`). **Referencia informativa, no verificada por el SQL:** el total esperado tras la carga es 92,513 filas (+100); se confirma en la verificación posterior de solo lectura (§5).
5. Sin cambios en otros instrumentos ni en filas existentes.

## 5. Verificación posterior (solo lectura)

- Conteos y huellas fila a fila contra el manifiesto; embeddings; las 9 históricas no salen por número ni por la búsqueda de vigentes.
- Los 82 artículos vigentes se recuperan por la ruta exacta y por la semántica **después** del PR de código R4.
- Las demás OLA no cambian (`verificar-firmadas.ts` 17/17).
- Efecto en latencia: el lote suma ≈ 0,1 % de filas al índice (100 de 92,413) y no cambia las funciones. Mediciones del 2026-12-08, separadas por versión (batería de 30 consultas, pool vigente):
  - **`buscar_biblioteca_v2` vigente** (`ad99a36b16681b09dc5a4a9f054422d6`, sin cambios): p95 ≈ 14,6 ms (`docs/retrieval/aplicacion-v3-exitosa-2026-12-08/`). Su recall es el conocido: solo 12/30 consultas devuelven 20 resultados y 5 devuelven 0.
  - **`buscar_biblioteca_v3`** (`014170b079719e734134dee986f7b28b`, tras C.3.1): p95 ≈ 99,7 ms y 30/30 consultas con 20 resultados (misma medición).
  - **Variante de `v2` con M-HNSW (`d03fce83812c848e030f54525e938e59`), aplicada en producción y revertida el mismo día:** recall 30/30 con 20 resultados, pero p95 ≈ 752,6 ms (`docs/retrieval/aplicacion-2026-12-08/`). Ese recall **no** pertenece a la `v2` vigente y su latencia no es la de 14,6 ms.

**Orden secuencial obligatorio.** OLA 17 va primero: pre-chequeo, orden literal, pasos 0–3, auditoría post-carga de solo lectura y batería en vivo. **Solo después** de esas verificaciones puede el CLO emitir una orden para OLA 18, que permanece en espera.

## 6. Reversión

**Paso 99** (borrar únicamente las filas del lote, por identificador): **sin autorizar**, solo por orden expresa del CLO.

## 7. Qué no hace esta solicitud

No escribe en ninguna base de datos; no usa `/api/chat` ni `/api/rag`; no toca `feature_flags` ni `flag_multi_jurisdiccion_v3`; no declara vigente ningún artículo; no conoce `DATABASE_URL` (el operador ejecuta sus `.ps1`); no incluye el merge del PR #199.

## 8. Decisión del CLO

Manifiesto `d6cd6dd651cca65106684bc7706466ea344f966b451346edb88750cf7b533daf` · 100 filas V5 (82 PRIMARY vigentes, 9 derogadas por CPC art. 921(5), 9 históricas `-TEXTO-1966`) · pasos 0–3 solamente; paso 99 y cualquier escritura en `feature_flags` excluidos.

**Resolución formal del CLO (2026-12-09) sobre el hallazgo `md5(prosrc)` de `buscar_biblioteca_v2`:**
- Producción (`thgrhueckkjdutjvcufp`) conserva intacto el hash histórico de `buscar_biblioteca_v2` (`ad99a36b16681b09dc5a4a9f054422d6`) y el hash vigente de `buscar_biblioteca_v3` tras C.3.1 (`014170b079719e734134dee986f7b28b`).
- El hash `d03fce83812c848e030f54525e938e59` de `buscar_biblioteca_v2` en staging (`aicakncgtuiiuomflkqj`) no fue provocado por OLA 17 ni por OLA 18 (cuyos SQL no alteran funciones en `pg_proc`): corresponde a la variante previa de la migración M-HNSW aplicada en staging sobre `v2` y `v3`. Queda **fijado como línea base documentada de staging**, con la salvedad de inferencia documental por ausencia de una lectura anterior a las olas.

**SOLICITUD FIRMADA POR CLO (2026-12-09, Abg. y Not. Fredy Omar Pinel Flores, CLO).**

Esta firma **no autoriza ejecución inmediata en producción**. La ejecución exige, además: (i) el dictamen favorable del Auditor DevOps sobre los 6 entregables de evidencia; (ii) el respaldo previo C9 (paso 0 del paquete); y (iii) una **orden literal separada por ola** del CLO, limitada a los pasos 0–3 y con exclusión expresa del paso 99. Hasta entonces: producción sin escrituras y `feature_flags` sin cambios.

**Referencia cruzada (2026-12-09):** la desviación del criterio (c) observada tras la carga de OLA 17 en producción (pasos 0–3, paso 99 excluido) fue aceptada y el criterio redefinido en [ENMIENDA_CRITERIO_C_OLA17.md](ENMIENDA_CRITERIO_C_OLA17.md), instrumento de aceptación de esa desviación (evidencia: commit `b107272`, `EVIDENCIA_OPCION3_OLA17_PROD.md`).

*Preparada por Claude Code el 2026-12-09; firmada por el CLO el mismo día. No contiene la fórmula de firma del ejecutor.*

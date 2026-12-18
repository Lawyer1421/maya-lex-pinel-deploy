# OLA 17 / OLA 18 — diagnóstico y propuesta de registro R4 (SOLO PROPUESTA; sin implementación)

Implementación reservada a una orden posterior del CLO.

## Diagnóstico
| Lote | norm_id almacenado | Filas | Estado en CLO hoy |
|---|---|---|---|
| OLA17_LI_1966_01 | `HN:LEY_INQUILINATO` | 100 (82 PRIMARY-elegibles + 18 contexto/derogadas) | CONTEXT: `SIN_INSTRUMENT_ID`, `IDENTIDAD_INSTRUMENTO_DESCONOCIDO` |
| OLA18_JCA_1987_01 | `HN:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO` | 145 (133 + 12) | ídem |

- Documentalmente: OLA17 D1–D8 firmadas 2026-12-08, cargada 2026-12-09; OLA18 D1–D8 firmadas 2026-12-09, cargada 2026-12-10. Los pliegos (H7) reservan el registro en código (R4/D8) a un PR posterior. **No es un defecto: es la fase técnica pendiente.**
- Con este PR el diagnóstico queda diferenciado (`IDENTIDAD_INSTRUMENTO_DESCONOCIDO`) y el lote figura en `tests/fixtures/lotes-identidad-pendientes.ts` como SOLO-CONTEXT.

## Propuesta de registro (futuro PR R4)
1. `InstrumentoNormalizado`: `LEY_INQUILINATO`, `LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO` (claves iguales al sufijo almacenado → sin alias).
2. `RE_FUENTE_POR_INSTRUMENTO`: patrones sobre la `fuente` real de cada lote (verificar con el SQL archivado).
3. `RE_INSTRUMENTO` (detector), etiquetas, y evaluación de `INSTRUMENTOS_SIN_ENCABEZADO_TEXTUAL` (los V5 no llevan encabezado).
4. Retirar ambos lotes de `lotes-identidad-pendientes.ts`; el contrato exigirá entonces PRIMARY con la fuente real.
5. Mantener derogadas/indeterminadas en CONTEXT; materia y rol sin relajar.
6. Verificación previa en solo lectura de `fuente`/`materia` en producción antes de activar (no ejecutada aquí).

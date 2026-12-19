# Procedimiento obligatorio: registro de un instrumento nuevo en el catálogo canónico

**Alcance.** Todo instrumento que se cargue a `biblioteca_vectores` con `metadata.norm_id` (cualquier país: HN hoy; GT, SV, NI, CR, PA, BZ como país-calificados `XX:INSTRUMENTO`).
**Causa que previene.** Un lote cargado con un `norm_id` que el código no conoce queda degradado a CONTEXT y la consulta se abstiene (incidente P1 de la Constitución art. 351: ids `HN:CONSTITUCION_REPUBLICA`, `HN:LEY_NOTARIADO`, `HN:LEY_ADOPCIONES`).

## 1. Dos estados de un lote (no se confunden)

| Estado | Significado | Qué exige |
|---|---|---|
| **SOLO-CONTEXT (pendiente)** | Lote firmado y cargado, pero su instrumento aún no está registrado en código. Nunca produce PRIMARY (`SIN_INSTRUMENT_ID` + `IDENTIDAD_INSTRUMENTO_DESCONOCIDO`). | Declararlo en `tests/fixtures/lotes-identidad-pendientes.ts` con motivo y referencia a su documento. No bloquea el CI. |
| **Habilitado para PRIMARY** | Instrumento registrado (catálogo o alias) y `fuente` verificable. | Cumplir los pasos 2–5. El contrato de pruebas lo exige. |

## 2. Registro en código (PR de código, separado del PR de datos)

1. **Clave canónica** en `InstrumentoNormalizado` (`lib/legal-retrieval/instrument-identity.ts`) y su patrón de `fuente` en `RE_FUENTE_POR_INSTRUMENTO` (con `fuenteV5(...)`; debe aceptar el nombre oficial real impreso en la columna `fuente`).
2. **Detector de consulta exacta** en `RE_INSTRUMENTO` (`lib/legal-retrieval/exact-resolver.ts`), con `NO_EXTRANJERA` para no capturar leyes de otros países.
3. **Etiqueta** en los `Record<InstrumentoNormalizado, string>` que existan (p. ej. la página de lecciones de Exequatur); `tsc` lo señala.
4. **Alias** (`ALIAS_NORM_ID` en `lib/legal-retrieval/instrument-alias.ts`) **solo** si el id ya está almacenado en producción y no se puede renombrar; requiere orden escrita del CLO. El alias es siempre país-calificado, cerrado, y no concede PRIMARY por sí mismo: se contrasta con la `fuente` documental.
5. **Jurisdicción**: el prefijo del `norm_id` debe coincidir con la jurisdicción de la fila y con la de la consulta, y pertenecer al conjunto v3.
6. **Encabezado**: si el `contenido` V5 no lleva «Artículo N.», la ruta exacta no lo devuelve salvo que el instrumento esté en `INSTRUMENTOS_SIN_ENCABEZADO_TEXTUAL`. Esa lista es decisión expresa del CLO (hoy fuera: Notariado, Adopciones, Civil, CPP); no se amplía como parte de un registro de identidad.
6 bis. **Rótulo de cita de Luna**: la etiqueta es la `fuente` real; R4 solo acepta menciones con número («Decreto No. 131») si figuran en la `fuente` de un fragmento elegible. Un nombre de instrumento que R4 no conozca (tabla `ALIAS_INSTRUMENTO` de `clo-guards.ts`) cierra la respuesta de Luna (fail-closed); registrar el alias de R4 es parte del PR de código del instrumento.
7. **Forma del id**: `<ISO2>:<NOMBRE>` en mayúsculas, sin blancos. Minúsculas, espacios o prefijo inválido se rechazan (ID_MAL_FORMADO / PAIS_INCONSISTENTE); nunca se ignoran.
8. **Materia/rol**: confirmar que `materia` y `fuente_tipo` del lote pasan los guardias de `clo-guards.ts` (sin relajarlos).

## 3. Pruebas obligatorias
- Añadir el lote a `tests/fixtures/identidad-filas-produccion.json` (filas reales archivadas en `docs/corpus/produccion-ejecutada/…`).
- Ejecutar `tests/identidad-canonica-corpus.test.ts`: el contrato detecta todo `norm_id` de un SQL archivado que no esté registrado ni declarado pendiente.
- Al registrar un lote pendiente, **retirarlo** de `lotes-identidad-pendientes.ts` (el contrato falla si queda obsoleto).

## 4. Qué NO hacer
- No actualizar `norm_id` en la base para «arreglar» el código (cualquier escritura requiere orden aparte).
- No derivar la identidad desde `norm_id` solo: siempre contrastar con `fuente`/`documento_origen`.
- No registrar instrumentos de otro país bajo claves hondureñas: usar clave y prefijo propios.

## 5. Países
Cada país nuevo añade su prefijo al conjunto v3 (`instrument-ref.ts`) y sus claves con prefijo propio; los alias de un país nunca resuelven ids de otro (igualdad exacta de prefijo con la fila y con el objetivo).

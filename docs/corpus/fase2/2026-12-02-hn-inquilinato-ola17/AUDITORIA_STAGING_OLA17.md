# AUDITORÍA DE STAGING · OLA 17 · Ley de Inquilinato (2026-12-02)

**Tipo:** auditoría en solo lectura. Sin escrituras en bases de datos. Sin commit, push ni PR.
**Destino auditado:** staging `aicakncgtuiiuomflkqj`. Producción (`thgrhueckkjdutjvcufp`) no se consultó.
**Lote:** `OLA17_INQUILINATO_2026_12_02`. Carga ejecutada por el operador con `ejecutar_staging_ola17.ps1` y `01_staging_carga.sql` (sha256 `9e8c0d6bdd7b41397ecbb1de77369fa635a25242b89648d00c5881066fcd48c6`).

## Método

Cada consulta se ejecutó como `begin transaction read only; set local statement_timeout = '60s'; … ; rollback;`.

## Resultados

| # | Control | Resultado | Estado |
|---|---|---|---|
| 1 | Filas del lote | 91 | OK |
| 1 | Artículos distintos (1 a 91) | 91 | OK |
| 1 | Materia `02_CIVIL` | 91 | OK |
| 1 | `revision_pendiente = true` | 91 | OK |
| 1 | `es_norma_vigente IS NULL` | 91 | OK |
| 1 | Identificadores `OLA17_INQUILINATO_2026_12_02:LEY_INQUILINATO:<n>` | 91 | OK |
| 1 | Fuente tipo `ley`, jurisdicción `HN` | 91 | OK |
| 2 | `hash_contenido` = sha256 del contenido (calculado en el servidor) | 91 de 91 | OK |
| 2 | Embeddings nulos | 0 | OK |
| 2 | Embeddings de 384 dimensiones | 91 de 91 | OK |
| 2 | Embeddings frente al cálculo local (md5 del vector, formato pgvector) | 91 de 91 | OK |
| 3 | Filas visibles en la búsqueda pública | 0 de 91 | OK |
| 3 | Filas ocultas (`revision_pendiente = true`) | 91 | OK |

## Búsqueda pública

Las funciones `buscar_biblioteca_v2`, `buscar_biblioteca_v3` y `resolver_articulo_exacto` filtran `b.revision_pendiente = false`. Con esa condición, el lote no devuelve ninguna fila. Para referencia, el resto de staging tiene 1,154 filas visibles, y no cambiaron.

## Límites de esta auditoría

- No se ejecutó una búsqueda semántica con un vector de consulta. El filtro de visibilidad se verificó por el texto de las funciones y por el recuento.
- Los embeddings se compararon por md5 del vector completo, no número a número para las 91 filas. El cálculo local usa el mismo modelo sin cuantizar que los de producción.
- No se comprobó la fila de la tabla de control de la búsqueda pública con un vector real.

## Estado

- Producción: **sin consultar y sin autorizar**.
- Paso 99 (reversión): **sin autorizar**.
- Commit y push: hechos en `feat/ola17-inquilinato` (`bfca96b`). PR #198 abierto contra `main`. No fusionado.

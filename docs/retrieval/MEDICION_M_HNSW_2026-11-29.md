# Medición M-HNSW · recorte del pool semántico por el filtro posterior al índice

**Fecha:** 2026-11-29 · **Origen:** hallazgo M-HNSW (MEDIO) de la §11 del pliego de la OLA 15 · **Producción:** `thgrhueckkjdutjvcufp`, pgvector **0.8.0**

**Método:**
- Solo lectura: cada consulta en `begin transaction read only … rollback`, con `SET LOCAL statement_timeout = '60s'`.
- **No se modificó ninguna función, índice ni configuración persistente.** Los parámetros `hnsw.*` se cambiaron con `SET LOCAL`, solo dentro de la transacción de lectura.

## 1. Causa

`buscar_biblioteca_v2` y `v3` ordenan por `embedding <=> query` con `LIMIT 20`. El planificador usa el índice HNSW `idx_biblio_hnsw`, que abarca **toda la tabla**: 92,381 filas. Los filtros de la RPC (`coleccion`, `revision_pendiente = false` y, en el pool vigente, `es_norma_vigente = true`) se aplican **después** de recorrer el índice, que por omisión entrega unos 40 vecinos (`ef_search` = 40).

| Pool | Filas que pasan el filtro | Proporción de la tabla |
|---|---:|---:|
| General (`mayalex_normativos`, visibles) | 13,117 | 14.2 % |
| Vigente (además `es_norma_vigente`) | 7,696 | 8.3 % |
| `mayalex_instrumentos` (todas ocultas) | 0 de 42,378 | — |

Si los vecinos de una consulta son filas ocultas o no vigentes, el pool sale con menos de 20 filas, y a veces vacío, **aunque existan filas vigentes relevantes**.

## 2. Batería

- 30 consultas: 3 por materia visible de `mayalex_normativos`, elegidas de forma determinista con `md5(id || 'mhnsw')`.
- Como vector de consulta se usó el embedding de esas mismas filas, así que es reproducible sin enviar vectores.
- Por consulta se cuentan las filas que devuelven los dos pools de la ruta semántica real: general `(…, 25, false)` y vigente `(…, 20, true)`. Ambos tienen tope 20.

| Configuración de la sesión | Pool general: promedio | Consultas con < 20 | Pool vigente: promedio | Consultas con < 20 | **Consultas con < 5** | Mínimo |
|---|---:|---:|---:|---:|---:|---:|
| **Actual** (`ef_search` 40) | 18.5 | 8/30 | **12.2** | **18/30** | **8/30** | **0** |
| `hnsw.ef_search = 200` | 20.0 | 0/30 | 15.1 | 10/30 | 6/30 | 0 |
| `hnsw.iterative_scan = relaxed_order` | 20.0 | 0/30 | **20.0** | 0/30 | 0/30 | 20 |
| `hnsw.iterative_scan = strict_order` | 20.0 | 0/30 | **20.0** | 0/30 | 0/30 | 20 |

**Pools vigentes vacíos o casi vacíos con la configuración actual** (general / vigente):
- 01_PENAL: 20/0, 20/0 y 20/1;
- 02_CIVIL: 20/1 y 20/1;
- 03_FAMILIA: 20/0 y 20/0;
- 09_JUDICIAL: 20/0;
- 08_TRIBUTARIO: 20/6 y 5/5.

Con 7,696 filas vigentes visibles, una búsqueda exacta devolvería siempre 20.

**Costo, una sola muestra indicativa con `EXPLAIN ANALYZE`.** Peor caso: una consulta penal con el pool vigente vacío.

| Configuración | Tiempo de la RPC | Filas |
|---|---:|---:|
| Actual | ≈ 70 ms | 0 |
| `strict_order` | ≈ 1,000 ms | 20 |

El recorrido iterativo tiene que atravesar muchos vecinos ocultos. No hay medición de latencia de la batería completa: el cronómetro dentro de una sola sentencia no es válido.

## 3. Efecto en la aplicación

El pool vigente existe para garantizar que normas vigentes lleguen al reranker o al corte final (`semantic-retriever.ts`). Con la configuración actual:
- en **más de la mitad** de las consultas de la batería ese pool no se llena;
- en **un 27 %** aporta menos de 5 filas.

En la verificación en vivo de la OLA 15, una pregunta (B4) recibió 2 candidatos en total.

## 4. Conclusión

**Amerita un dictamen separado.** El defecto es real, afecta a todas las materias y lo corrige un parámetro de pgvector 0.8.0 que ya está en producción.

**Opciones para el dictamen**, que exigirá pliego firmado, ensayo en staging y medición de latencia:
1. `SET hnsw.iterative_scan = relaxed_order` dentro de las RPC, como configuración de la función o con `SET LOCAL`. Es el mismo resultado que `strict_order` en la batería; el orden final lo fija el `ORDER BY` de la función, que habría que verificar.
2. Opción 1 más un tope `hnsw.max_scan_tuples` para acotar el peor caso (≈ 1 s en la muestra).
3. Índice parcial o filtrado sobre las filas visibles de `mayalex_normativos`, que reduce la tabla indexada del 100 % al 14 %. Es un cambio de índice, de mayor alcance.

**No se tocó nada:** ninguna RPC, ningún índice, ninguna configuración persistente. Un `CREATE TEMPORARY TABLE` que se coló por error en una consulta fue **rechazado por la transacción de solo lectura** y no se ejecutó.

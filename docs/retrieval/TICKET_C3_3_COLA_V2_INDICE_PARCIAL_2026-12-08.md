# TICKET C.3.3 — Cola de latencia de `buscar_biblioteca_v2`: índice HNSW parcial (`WHERE es_norma_vigente = true`) o depuración del corpus · 2026-12-08

**Estado: ABIERTO, SIN IMPLEMENTAR.** Requiere su propia auditoría del Auditor DevOps y una autorización expresa y separada del CLO. Este ticket no autoriza ninguna migración, índice ni cambio de datos; no tiene relación de dependencia con C.3.1 (que no toca v2) ni con C.3.2.

## Problema

Al aplicar la migración M-HNSW completa en producción el 8-dic-2026 (commit `b08a2a2`, con rollback automático), `buscar_biblioteca_v2` pasó de recall incompleto a **20/20 en 30 de 30** consultas, pero con una cola de latencia inaceptable en el pool vigente (límite 20): mediana 20,8 ms, **p95 752,6 ms, máximo 2119,8 ms** (antes: p95 1,8 ms con 12,3 resultados de promedio y 5 consultas en cero). Evidencia: `docs/retrieval/aplicacion-2026-12-08/` (`MEDICION_RPC_antes.md`, `MEDICION_RPC_despues.md`, `C2_EXPLAIN_V2_COLA_2026-12-08.md`).

## Causa observada (C.2)

El plan de las 8 consultas más lentas es siempre `Index Scan using idx_biblio_hnsw` con **filtro posterior** (`es_norma_vigente AND NOT revision_pendiente AND coleccion = 'mayalex_normativos'`). Con `relaxed_order`, el índice sigue entregando vecinos hasta juntar 20 que pasen el filtro. Las consultas cuya vecindad está llena de filas no vigentes visitan miles de tuplas: `Rows Removed by Filter` 3 748 (`01_PENAL_f7ca6d06`) y 10 694 (`01_PENAL_6a527236`, ≈ el tope de 10 000), con 16 557 y 22 748 buffers; las consultas con vecindad vigente descartan 10–600 filas y bajan a 4–140 ms en caliente. **No hubo ninguna lectura de disco** (`shared read` ausente en las 16 ejecuciones); la diferencia entre la primera y la segunda pasada con buffers idénticos queda sin explicar del todo (hipótesis: caché por debajo de PostgreSQL y/o concurrencia de la conexión; no verificada).

Datos del corpus relevantes: 92 413 filas en `biblioteca_vectores`; 13 149 visibles en la colección `mayalex_normativos` y **7 724 vigentes**. El índice `idx_biblio_hnsw` (`hnsw (embedding vector_cosine_ops)`, `m=16`, `ef_construction=64`) cubre las 92 413 filas, de modo que el pool vigente es ≈ 8 % del índice. El propio código lo reconoce (`semantic-retriever.ts`): el RPC «NO excluye la basura heredada (fuente NULL, doc_*, artefactos de anonimización: ~32k de 40k filas de mayalex_normativos)».

## Alcance — dos caminos (no excluyentes), a decidir tras la auditoría

### Opción A — Índice HNSW parcial para el pool vigente
Un índice `USING hnsw (embedding vector_cosine_ops) WHERE es_norma_vigente = true AND revision_pendiente = false` (y, si procede, `coleccion = 'mayalex_normativos'`) construido sobre ≈ 7 724 filas en lugar de 92 413: el recorrido ya no atraviesa filas no vigentes.
- **Punto técnico crítico:** PostgreSQL solo usa un índice parcial si puede demostrar que la consulta implica su predicado. Hoy v2 escribe `(NOT solo_norma_vigente OR b.es_norma_vigente = true)` con un parámetro: el planificador no puede probarlo. Habría que **bifurcar la consulta por rama** (una rama con `es_norma_vigente = true` literal para `solo_norma_vigente = true`, otra para el pool general) dentro de la función, lo que cambia el cuerpo de v2 y su md5. Se validaría con `EXPLAIN` que la rama vigente usa el índice parcial.
- Con el índice parcial la rama vigente probablemente no necesita `iterative_scan` (el índice ya solo contiene filas vigentes); el pool general seguiría con el índice completo.
- **Riesgos:** `CREATE INDEX CONCURRENTLY` (no bloquea escrituras, pero consume CPU/memoria y no puede ir dentro de una transacción de migración); espacio en disco; tiempo de construcción; comportamiento ante las olas que cambian `es_norma_vigente` (filas que entran o salen del índice parcial); `maintenance_work_mem` en Supabase; coherencia de recall del grafo pequeño.

### Opción B — Depuración del corpus
Sacar de la ruta de búsqueda las ≈ 32 000 filas de baja calidad (fuente NULL, `doc_*`, artefactos) para que el índice completo deje de estar dominado por ellas. Es un cambio de **datos**, no de esquema: pasa por el proceso de olas del CLO (inventario, dictamen, autorización de escritura, rollback por respaldo). Es la solución de fondo, pero la más lenta y la más sujeta a decisión jurídica (qué se descarta y por qué).

### Alternativas descartadas con su motivo (para no repetirlas)
- `max_scan_tuples = 5000`: falló el umbral de recall (RECALL_M_HNSW_2026-12-04).
- Subir `ef_search`: insuficiente, ya medido en M-HNSW (ver DICTAMEN).
- Aplicar `relaxed_order` a v2 sin más cambio: aplicado y revertido el 8-dic-2026 por p95 de 752,6 ms.

## Criterios de aceptación (declarados antes de medir)

Sobre las mismas 30 consultas de la batería, con las funciones tal como quedarían desplegadas:
1. v2 pool vigente: **20/20 en todas** y ninguna consulta con menos resultados que la línea base del 8-dic-2026.
2. Latencia v2 pool vigente: **mediana ≤ 150 ms y p95 ≤ 500 ms** (umbral de la autorización del 4-dic-2026); máximo reportado sin ocultarlo.
3. Recall@20 contra búsqueda exacta: **promedio ≥ 0,95 y ninguna consulta < 0,80** (umbral del Auditor DevOps).
4. `EXPLAIN (ANALYZE, BUFFERS)` de las 8 consultas más lentas del 8-dic-2026, con evidencia de que el plan usa el índice/camino previsto y de cuántas tuplas descarta.
5. v3 no empeora respecto de C.3.1.

## Plan de trabajo propuesto (cada paso con su autorización)

1. **Diseño y dictamen** (solo documentos): elegir A, B o ambos; definir el cuerpo exacto de v2, el DDL del índice y el rollback.
2. **Ensayo local** con pgvector real (PGlite o contenedor): plan, recall y rollback automatizados en pruebas, como en `tests/sql/m-hnsw-*.test.ts`.
3. **Ensayo en staging** (solo permisos, hashes y plan; staging no tiene el índice ni los datos de producción).
4. **Aplicación en producción** con el mismo esquema que `aplicar-m-hnsw-prod.ps1` (guardas de md5/proconfig, medición antes/después, rollback solo por causas objetivas), por orden expresa y aparte.

## Gobernanza

No se escribe ninguna migración ni se toca ninguna base hasta que el Auditor DevOps audite este ticket y el CLO emita autorización expresa. No se mezcla con C.3.1 (v3) ni con C.3.2 (flag).

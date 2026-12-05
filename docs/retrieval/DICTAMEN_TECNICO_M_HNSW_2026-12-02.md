# Dictamen técnico M-HNSW · corrección del recorte del pool semántico

**Fecha:** 2026-12-02 · **Encargo:** brief A del CLO, mensaje t958u (solo código, documentación y diagnóstico en solo lectura) · **Base:** main `4f51040` · **Sucede a:** [MEDICION_M_HNSW_2026-11-29.md](MEDICION_M_HNSW_2026-11-29.md)

**Estado:** PROPUESTA, revisada el 2026-12-04 por orden del CLO (tope `hnsw.max_scan_tuples` de 20 000 a 10 000). La migración solo se versiona. **No se aplicó en staging (`aicakncgtuiiuomflkqj`) ni en producción (`thgrhueckkjdutjvcufp`)**. Las únicas consultas contra esas bases son las mediciones de solo lectura que el CLO autorizó por escrito (una muestra el 2026-12-04 bajo t960u; la medición de latencia con varias muestras exige autorización nueva). Aplicar la migración exige autorización escrita del CLO posterior a la auditoría.

## 1. Diagnóstico (contra el código del repo, sin tocar bases)

| Pieza | Dónde | Hallazgo |
|---|---|---|
| `buscar_biblioteca_v2` | `supabase/migrations/20260925055249_revision_pendiente_instrumentos.sql`, función en las líneas 90-111 | `LANGUAGE sql STABLE`. Filtros en el `WHERE` (`coleccion`, `materia`, vigencia, `revision_pendiente = false`), `ORDER BY b.embedding <=> query_embedding`, `LIMIT least(limite, 20)`. Ningún parámetro `hnsw.*`. |
| `buscar_biblioteca_v3` | `20261115000000_multi_jurisdiction_v3.sql` (25-58) y cuerpo sincronizado R1 en `20261125000000_sincronizar_rpc_prod.sql` (77-110) | `LANGUAGE plpgsql STABLE`, mismo patrón más `jurisdiccion`. Ningún parámetro `hnsw.*`. md5 de `prosrc` en el repo: `4392a97a…` (LF), igual a la postcondición R1. |
| Índice | `scripts/seed_vectores.py` 209-214; `supabase/schema.sql` 157-160 | `idx_biblio_hnsw` = `hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64)` sobre **toda** la tabla. **Ninguna migración de `supabase/migrations/` lo crea**: `20261107000000_biblioteca_vectores_extension.sql` (49-53) deja constancia de que no se creó por este mismo defecto («devolvió 0 filas donde antes devolvía 20»). Existe en producción por el seeder. En staging: **POR CONFIRMAR** (el script lo lista; ver §5). |
| Consumidor | `lib/legal-retrieval/semantic-retriever.ts` 192-219 | Dos llamadas por consulta: pool general `limite = max(k, 25)` y pool vigente `limite = 20, solo_norma_vigente = true`. Con país, v3; sin país, v2. El tope de 20 lo pone la RPC. |
| `resolver_articulo_exacto` | `20261107010000_resolver_articulo_exacto.sql` 4-16; cuerpo R1 en `20261125000000` 64-74 | Igualdad sobre `instrumento_id` y `num_articulo_norm`, `ORDER BY b.id`. **No usa vectores ni el índice HNSW: no se toca.** |
| pgvector | Encabezado de la medición del 29-nov | Producción 0.8.0. Staging: **POR CONFIRMAR** (no consta en el repo). La migración falla cerrada si la versión es menor que 0.8.0. |

**Mecanismo del defecto.** Con `ORDER BY embedding <=> q LIMIT n`, PostgreSQL usa `idx_biblio_hnsw`. El índice recorre el grafo de toda la tabla y entrega como mucho `hnsw.ef_search` (40) candidatos. Los filtros se aplican después sobre esos 40. El pool general (14.2 % de la tabla) y, sobre todo, el vigente (8.3 %) se quedan cortos cuando los vecinos son filas ocultas o no vigentes: en la medición, 18 de 30 pools vigentes con menos de 20 filas y 8 de 30 con menos de 5. No es un fallo de la lógica de la función. Es el contrato del recorrido aproximado con post-filtro, que pgvector 0.8.0 corrige con el recorrido iterativo.

## 2. Cuadro de opciones

| | Opción | Alcance | Efecto sobre el ORDER BY final | Latencia | Riesgo de planificador | ¿Recrear índice en prod? | Evidencia |
|---|---|---|---|---|---|---|---|
| **a** | `hnsw.iterative_scan = relaxed_order` en las RPC | 2 funciones, sin DDL de tablas o índices | `relaxed_order` puede emitir los vecinos levemente desordenados; se corrige reordenando sobre un CTE `MATERIALIZED` (§3) | Peor caso ≈ 1 s en una muestra (contra ≈ 70 ms hoy) | Bajo: mismo plan (Index Scan HNSW), solo cambia cuándo para el recorrido | No | 20/20 en las 30 consultas (29-nov) |
| **b** | a + tope `hnsw.max_scan_tuples` | Igual que a | Igual que a | Acotada por el tope. Un tope bajo puede volver a dejar pools cortos | Bajo | No | El ≈ 1 s se midió con el valor por omisión de 0.8.0 (20 000). En la re-medición del 2026-12-04 (una muestra) la peor consulta tardó 1 793 ms con 20 000, 50 ms con 10 000 y 18 ms con 5 000 |
| c | Subir `hnsw.ef_search` | 2 funciones o configuración global | Ninguno | Crece con ef_search en todas las consultas | Bajo | No | **Descartada como solución única:** con 200 seguía 10/30 con menos de 20 y 6/30 con menos de 5 |
| d | Índice parcial `WHERE coleccion = 'mayalex_normativos' AND revision_pendiente = false` (y otro para vigentes) | DDL en producción; `CREATE INDEX CONCURRENTLY` (sin transacción, sin bloquear escrituras, minutos de CPU y E/S) | Ninguno | Mejor que a: el grafo solo tiene filas candidatas | Medio: el planificador solo lo usa si el `WHERE` de la consulta implica el del índice (constantes: `coleccion_filtro` es parámetro, así que en plpgsql con plan genérico puede no usarlo) | **Sí**, y otro por cada combinación de filtros. Cada ola que cambie `revision_pendiente` o vigencia mueve filas entre índices | Reduce la tabla indexada del 100 % al 14 % (8 % el vigente) |
| e | CTE o subconsulta que prefiltre antes del ordenamiento | 2 funciones | Exacto | Barrido exacto de 7-13 mil filas × 384 dimensiones por llamada: decenas a cientos de ms, sin índice | Alto: para prefiltrar, el planificador abandona el índice HNSW (o lo usa igual y post-filtra, según el plan). Con pgvector 0.8 no hay forma de forzar «filtrar dentro del índice» desde SQL | No | Sin medición. Es lo que hacía staging sin índice (resultados exactos) |
| f | Colección o tabla separada solo para normas visibles | Esquema, ingesta y RPC | Ninguno | La mejor | Bajo | Sí (tabla e índice nuevos) | Sin medición. Toca la ingesta de olas (fuera del alcance de t958u) |

## 3. Recomendación e implementación: a + b

**Se implementa a+b** en `supabase/migrations/20261202000000_m_hnsw_iterative_scan.sql`. Es el cambio de menor alcance, el único ya medido 20/20, no requiere DDL en producción y es reversible en una transacción. d queda como mejora posterior (PR aparte, con su propia medición) si la latencia de a+b no satisface al Auditor; e y f quedan documentadas y no se recomiendan ahora.

**Detalle de la implementación:**
1. **Cláusula `SET` de la función, no `SET LOCAL` en el cuerpo.** `SET hnsw.iterative_scan = 'relaxed_order'` y `SET hnsw.max_scan_tuples = '10000'` van en la definición. PostgreSQL los fija al entrar en la función y los restaura al salir. Un `SET LOCAL` dentro del cuerpo duraría hasta el final de la transacción del llamador. Por eso **v2 no necesita pasar a plpgsql**: una función `LANGUAGE sql` admite cláusulas `SET`. El único efecto es que deja de poder inlinarse, lo que no cambia el plan de una consulta de una sola tabla.
2. **ORDER BY final por distancia, demostrado.** `relaxed_order` puede devolver los vecinos ligeramente fuera de orden. La consulta queda así:
   - un CTE `candidatos AS MATERIALIZED` con los mismos filtros, `ORDER BY b.embedding <=> query_embedding` y `LIMIT least(limite, 20)`;
   - fuera, `ORDER BY c.distancia + 0, c.id`. El `+ 0` impide que PostgreSQL 17+ omita el Sort heredando el orden del CTE (patrón de la documentación de pgvector 0.8.0). `c.id` da un desempate estable que antes no existía.
   - **Pruebas:** `tests/sql/m-hnsw-iterative-scan.sql.test.ts` inserta las filas en orden no monótono y exige el orden exacto por distancia y similitud no creciente.
   - **Plan:** el script de re-medición registra el nodo superior del plan «después», que debe ser `Sort`.
3. **`relaxed_order` y no `strict_order`.** En la batería ambos dieron 20/20. `strict_order` obliga al índice a emitir en orden exacto, lo que cuesta más, y el reordenamiento del punto 2 ya da el orden exacto sobre las 20 filas.
4. **Tope `hnsw.max_scan_tuples = 10000`.** Decisión del CLO del 2026-12-04. El valor por omisión de pgvector 0.8.0 es 20 000, con el que se midieron el 20/20 y el ≈ 1 s; en la re-medición del 2026-12-04 (una sola muestra, informe `REMEDICION_M_HNSW_2026-12-04.md`, versionado en este mismo PR) la peor consulta (01_PENAL) tardó 1 793 ms con 20 000, y el CLO no lo acepta para producción. Con 10 000 la misma consulta tardó 50 ms y con 5 000, 18 ms, también en una muestra; el llenado fue 20/20 en las 30 consultas con los tres topes. Una muestra no es una distribución: el script mide ahora al menos 5 muestras por configuración (§5). Fijarlo en la función hace que el tope no dependa de la configuración del servidor y que cambiarlo sea un cambio de una línea, auditado. El Auditor fija el umbral: 20/20 en las 30 consultas, mediana ≤ 150 ms y peor caso ≤ 500 ms. **Este dictamen no declara cumplido ese umbral:** lo declara el informe de latencia. `hnsw.scan_mem_multiplier` queda en su valor por omisión.
5. **Sin cambios:**
   - filtros (`coleccion`, `materia`, vigencia, `revision_pendiente = false` y, en v3, `jurisdiccion`);
   - `LIMIT least(limite, 20)`, una sola vez por función;
   - firma, tipo de retorno, `STABLE`, `SECURITY INVOKER`, `search_path` de v3 y permisos;
   - ningún DDL de tablas ni de índices, ninguna escritura de datos;
   - `resolver_articulo_exacto` intacto.
6. **Falla cerrada.** Antes de cambiar nada, aborta si:
   - pgvector es menor que 0.8.0;
   - el md5 de `prosrc` de v2 o v3 no es una variante conocida (main en LF/CRLF, o esta misma migración: es idempotente).

   Después comprueba el md5 nuevo, `proconfig` y que `anon` no pueda ejecutar v3.

**Riesgo abierto (POR CONFIRMAR antes de aplicar):** el md5 de `prosrc` de v2 en producción no consta en el repo. v2 se aplicó con `apply_migration` en septiembre, y si su texto difiere en espacios o saltos de línea del archivo, la migración abortará sin cambiar nada. El script de re-medición lee ese md5 en solo lectura (campo `v2_md5`) y permite comprobarlo antes de pedir la autorización de aplicación.

### md5 de `prosrc`

| Función | main (LF / CRLF) | Tras esta migración (LF / CRLF) |
|---|---|---|
| `buscar_biblioteca_v2` | `ad99a36b16681b09dc5a4a9f054422d6` / `e95fd1648ac74a0ad16b63b6b803dcf1` | **`d03fce83812c848e030f54525e938e59`** / `25df1faa180e8f2f25826acef69fb99f` |
| `buscar_biblioteca_v3` | `4392a97aebc5ae90860a8ed2caa8124e` / `df4381e86356e59ab2b52a61d5ff5a60` | **`014170b079719e734134dee986f7b28b`** / `c7a49ac5cb5981bec105c6aed4e283cb` |
| `resolver_articulo_exacto` | `3773538539da7da81472ab8f9fd9cee5` (R1) | sin cambio |

`proconfig` nuevo:
- v2: `{hnsw.iterative_scan=relaxed_order,hnsw.max_scan_tuples=10000}`;
- v3: `{"search_path=public, pg_temp",hnsw.iterative_scan=relaxed_order,hnsw.max_scan_tuples=10000}`.

## 4. Reversión

`supabase/rollbacks/20261202000000_m_hnsw_iterative_scan_rollback.sql` restituye los cuerpos de main byte a byte y elimina los parámetros `hnsw.*`, porque `CREATE OR REPLACE` reemplaza `proconfig` entero:
- v2 vuelve al md5 `ad99a36b…` (20260925055249);
- v3 vuelve a `4392a97a…` (R1).

Verifica ambos md5 y que no queden parámetros. Es la reversión de las funciones, **distinta del paso 99 de las olas**, que no se toca. Las pruebas aplican la migración, el rollback y de nuevo la migración, y comprueban cada huella.

## 5. Cómo re-medir

`scripts/retrieval/remedir-m-hnsw.ts` reproduce el método del 29-nov:
- 30 consultas, 3 por materia visible de `mayalex_normativos`, elegidas con `md5(id || 'mhnsw')`;
- vector de consulta = embedding de la misma fila, como subconsulta escalar, para que el planificador pueda usar el índice igual que con el vector de la aplicación;
- pools general `(…, 25, false)` y vigente `(…, 20, true)`;
- cada medición en `BEGIN TRANSACTION READ ONLY` + `SET LOCAL statement_timeout = '60s'` … `ROLLBACK`, con la conexión abierta en `default_transaction_read_only = on`.

Mide tres cosas sin aplicar la migración:
- **rpc:** la función tal como está desplegada;
- **antes:** el cuerpo de main en línea, con `iterative_scan = off`;
- **después:** el cuerpo nuevo en línea, para cada tope candidato.

Escribe `docs/retrieval/REMEDICION_M_HNSW_<fecha>.md` con:
- el estado de la base: pgvector, md5 y `proconfig` de v2 y v3, filas por pool, índices HNSW existentes;
- promedio, menos de 20, menos de 5, vacías y mínimo por pool y configuración;
- la latencia: al menos 5 muestras por configuración (el «antes» como referencia y cada tope, por omisión 10 000 y 5 000) con `EXPLAIN (ANALYZE, FORMAT JSON)` sobre las 5 peores consultas del «antes», en orden aleatorio con semilla registrada, con mediana y peor caso por consulta y global, y el nodo superior del plan;
- el veredicto frente al umbral del Auditor (20/20 en las 30 consultas, mediana ≤ 150 ms, peor caso ≤ 500 ms), dicho con claridad: cumple o no cumple;
- el detalle por consulta.

Salvaguardas: `DATABASE_URL` solo del entorno y nunca impresa; `--ref` contrastado con la URL; `--destino staging|prod` exige `--autorizacion "<referencia del mensaje del CLO>"`, que queda en el informe. No hace llamadas HTTP, así que no aplica reintento con espera creciente.

```powershell
npx tsx scripts/retrieval/remedir-m-hnsw.ts --destino prod --ref thgrhueckkjdutjvcufp --autorizacion "<mensaje del CLO>" --topes 10000,5000 --muestras 5
```

**Dónde re-medir.** Si staging no tiene `idx_biblio_hnsw` (no hay migración que lo cree), allí PostgreSQL hace un barrido exacto y los pools siempre se llenan: el defecto no se reproduce y la medición no prueba nada. El campo `indices_hnsw` del informe lo dice. La re-medición con valor probatorio es la de producción, en solo lectura, o la de un volcado que conserve el índice.

## 6. Pruebas

Locales: `npx vitest run --pool=vmThreads tests/sql/m-hnsw-iterative-scan.sql.test.ts tests/remedir-m-hnsw.test.ts`.

| Archivo | Cubre |
|---|---|
| `tests/sql/m-hnsw-iterative-scan.sql.test.ts` | PGlite en memoria, con la migración real sobre los cuerpos de main. Fallan si se pierde el filtro `revision_pendiente`, el de vigencia, el de colección, materia o jurisdicción, el tope de 20 o el orden por distancia. También comprueban: parámetros `hnsw` acotados a la función, sin fuga a la sesión; huellas md5 y `proconfig`; falla cerrada con pgvector 0.7.4 y con un v2 desconocido; idempotencia; rollback exacto; ninguna fila de `biblioteca_vectores` alterada; ningún DDL ni DML en el texto de la migración. |
| `tests/remedir-m-hnsw.test.ts` | Salvaguardas de destino y autorización. Ninguna sentencia de escritura. Fidelidad al método y a los filtros de las funciones. Ejecución completa contra PGlite: cada transacción abre `READ ONLY` y cierra con `ROLLBACK`, y la tabla queda intacta. Medición de latencia: mínimo de muestras, las 5 peores consultas, orden aleatorio reproducible con semilla, mediana y peor caso, y veredicto contra el umbral. |

PGlite no trae pgvector, así que el `vector` de las pruebas es un dominio mínimo con `<=>` coseno. Las pruebas demuestran el contrato, no la mejora del llenado: esa la demuestra la re-medición.

## 7. Lo que queda fuera de este PR

- Aplicar la migración en cualquier destino, re-medir contra staging o producción, fusionar y el paso 99: todo requiere autorización escrita nueva.
- Las opciones d, e y f (§2).
- El veredicto de latencia, que da el informe de latencia contra el umbral del Auditor (no este dictamen).
- Promover olas: siguen bloqueadas hasta APPROVED del Auditor y re-medición en el repo (decisión del CLO, t958u).

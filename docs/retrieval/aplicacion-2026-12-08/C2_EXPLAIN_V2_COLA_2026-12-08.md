# C.2 — `EXPLAIN (ANALYZE, BUFFERS)` de las 8 consultas más lentas de `buscar_biblioteca_v2` (producción, solo lectura) · 2026-12-08

**Destino:** producción (`thgrhueckkjdutjvcufp`), vía el conector Supabase MCP (`execute_sql`), solo lectura. No se escribió nada.
**Origen de las 8 consultas:** las de mayor máximo en `MEDICION_RPC_despues.md` (pool vigente, límite 20).
**Cada ejecución** fue una llamada independiente con este esquema (cuerpo de v2 en línea, igual que `SQL_DESPUES` del script de medición; `<ID>` = id de la fila consulta):

```sql
BEGIN READ ONLY;
SET LOCAL statement_timeout = '60s';
SET LOCAL hnsw.iterative_scan = 'relaxed_order';
SET LOCAL hnsw.max_scan_tuples = 10000;
EXPLAIN (ANALYZE, BUFFERS)
  WITH candidatos AS MATERIALIZED (
    SELECT b.id, b.embedding <=> (SELECT embedding FROM public.biblioteca_vectores WHERE id = '<ID>') AS distancia
    FROM public.biblioteca_vectores b
    WHERE b.coleccion = 'mayalex_normativos' AND b.es_norma_vigente = true AND b.revision_pendiente = false
    ORDER BY b.embedding <=> (SELECT embedding FROM public.biblioteca_vectores WHERE id = '<ID>')
    LIMIT 20
  )
  SELECT c.id, 1 - c.distancia AS similarity FROM candidatos c ORDER BY c.distancia + 0, c.id;
ROLLBACK;
```

(La primera ejecución, `f7ca6d06` pasada 1, usó `(NOT true OR b.es_norma_vigente = true)` y `LIMIT least(20, 20)`, equivalentes a lo anterior; el plan es el mismo.)

## ¿Sesión nueva o misma conexión?

**No se puede afirmar desde el lado del cliente.** Cada pasada fue una llamada distinta a `execute_sql`; el conector no expone ni el PID del backend ni si reutiliza conexiones, y no se consultó `pg_backend_pid()` (no se pidió ni se hizo). Lo que sí se observa en los planes:

- `Planning: Buffers: shared hit=249` solo en la primera ejecución de todas (`f7ca6d06`, pasada 1) y `216` en las otras 15: compatible con un backend recién abierto (cachés de catálogo vacías) en esa primera llamada, y con backends ya calientes en las demás.
- `Planning Time` alto aislado: 37,646 ms (primera ejecución) y 24,373 ms (`LEY_ORGANIZACION_TRIBUNALES:78`, pasada 2): compatibles con un backend con cachés de catálogo frías en esas dos llamadas. El resto, 1,5–4,3 ms.
- Orden real de las llamadas: pasada 1 = `f7ca6d06` sola; luego `6a527236` y `cpc_art0196` juntas; luego las otras cinco juntas. Pasada 2 = cuatro juntas (`f7ca6d06`, `6a527236`, `cpc_art0196`, `NINEZ:37`) y después otras cuatro juntas. Las llamadas de un mismo lote se ejecutaron simultáneamente, por lo que no pudieron compartir una conexión entre sí, y compitieron por CPU y memoria: los milisegundos absolutos de cada lote están afectados por ello.

Es una inferencia, no una medición. La atribución del tiempo de ejecución a una capa inferior a PostgreSQL (caché del sistema operativo / de CPU) sigue siendo una hipótesis, no un hecho verificado.

## Planning Time y JIT de las 16 ejecuciones

| Consulta | Planning pasada 1 (ms) | Planning pasada 2 (ms) | Buffers de planificación (p1 / p2) | JIT |
|---|---:|---:|---|---|
| `01_PENAL_f7ca6d06…` | 37,646 | 1,771 | 249 / 216 | no hubo |
| `01_PENAL_6a527236…` | 3,261 | 2,274 | 216 / 216 | no hubo |
| `cpc_comentado_art0196_comentario_c3` | 3,056 | 1,641 | 216 / 216 | no hubo |
| `CODIGO_NINEZ:37` | 4,324 | 1,589 | 216 / 216 | no hubo |
| `LEY_ORGANIZACION_TRIBUNALES:78` | 1,658 | 24,373 | 216 / 216 | no hubo |
| `reglamento_notariado_2012_a17` | 1,659 | 1,724 | 216 / 216 | no hubo |
| `LEY_ADOPCIONES:55` | 1,635 | 1,684 | 216 / 216 | no hubo |
| `CODIGO_TRIBUTARIO:66` | 1,603 | 1,566 | 216 / 216 | no hubo |

**JIT:** ninguna de las 16 salidas contiene la sección `JIT:`; el costo estimado del plan (≈931) está muy por debajo del umbral por omisión de JIT (`jit_above_cost = 100000`). No se consultó la configuración `jit` del servidor, así que «no hubo» se apoya en la ausencia de la sección en la salida.

**Qué explica y qué no:** la planificación suma como máximo 37,6 ms (una vez) y normalmente 1,5–4,3 ms. No explica diferencias de cientos o miles de ms entre pasadas. Las diferencias de latencia con buffers idénticos y sin `shared read` quedan en el nodo `Index Scan using idx_biblio_hnsw` (ver los planes literales abajo), sin que estos datos permitan distinguir entre caché inferior a PostgreSQL y ruido de conexión/concurrencia.

## Planes literales

Cada bloque es la columna `QUERY PLAN` tal como la devolvió la herramienta, una línea por fila.

### 1. `mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2` — pasada 1

```
Sort  (cost=930.95..931.00 rows=20 width=48) (actual time=7029.095..7029.107 rows=20 loops=1)
  Sort Key: ((c.distancia + '0'::double precision)), c.id
  Sort Method: quicksort  Memory: 26kB
  Buffers: shared hit=16560
  CTE candidatos
    ->  Limit  (cost=137.08..930.02 rows=20 width=50) (actual time=3681.008..7028.932 rows=20 loops=1)
          Buffers: shared hit=16557
          InitPlan 1
            ->  Index Scan using biblioteca_vectores_pkey on biblioteca_vectores  (cost=0.42..2.64 rows=1 width=105) (actual time=6.224..6.227 rows=1 loops=1)
                  Index Cond: (id = 'mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2'::text)
                  Buffers: shared hit=4
          ->  Index Scan using idx_biblio_hnsw on biblioteca_vectores b  (cost=134.44..46640.39 rows=1173 width=50) (actual time=3681.007..7028.908 rows=20 loops=1)
                Order By: (embedding <=> (InitPlan 1).col1)
                Filter: (es_norma_vigente AND (NOT revision_pendiente) AND (coleccion = 'mayalex_normativos'::text))
                Rows Removed by Filter: 3748
                Buffers: shared hit=16557
  ->  CTE Scan on candidatos c  (cost=0.00..0.50 rows=20 width=48) (actual time=3681.014..7029.016 rows=20 loops=1)
        Buffers: shared hit=16557
Planning:
  Buffers: shared hit=249
Planning Time: 37.646 ms
Execution Time: 7030.312 ms
```

### 1. `mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2` — pasada 2

```
Sort  (cost=930.95..931.00 rows=20 width=48) (actual time=778.503..778.513 rows=20 loops=1)
  Sort Key: ((c.distancia + '0'::double precision)), c.id
  Sort Method: quicksort  Memory: 26kB
  Buffers: shared hit=16560
  CTE candidatos
    ->  Limit  (cost=137.08..930.02 rows=20 width=50) (actual time=309.880..778.380 rows=20 loops=1)
          Buffers: shared hit=16557
          InitPlan 1
            ->  Index Scan using biblioteca_vectores_pkey on biblioteca_vectores  (cost=0.42..2.64 rows=1 width=105) (actual time=1.682..1.684 rows=1 loops=1)
                  Index Cond: (id = 'mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2'::text)
                  Buffers: shared hit=4
          ->  Index Scan using idx_biblio_hnsw on biblioteca_vectores b  (cost=134.44..46640.39 rows=1173 width=50) (actual time=309.879..778.360 rows=20 loops=1)
                Order By: (embedding <=> (InitPlan 1).col1)
                Filter: (es_norma_vigente AND (NOT revision_pendiente) AND (coleccion = 'mayalex_normativos'::text))
                Rows Removed by Filter: 3748
                Buffers: shared hit=16557
  ->  CTE Scan on candidatos c  (cost=0.00..0.50 rows=20 width=48) (actual time=309.887..778.443 rows=20 loops=1)
        Buffers: shared hit=16557
Planning:
  Buffers: shared hit=216
Planning Time: 1.771 ms
Execution Time: 779.025 ms
```

### 2. `mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a` — pasada 1

```
Sort  (cost=930.95..931.00 rows=20 width=48) (actual time=4744.857..4745.522 rows=20 loops=1)
  Sort Key: ((c.distancia + '0'::double precision)), c.id
  Sort Method: quicksort  Memory: 26kB
  Buffers: shared hit=22751
  CTE candidatos
    ->  Limit  (cost=137.08..930.02 rows=20 width=50) (actual time=2529.559..4744.696 rows=20 loops=1)
          Buffers: shared hit=22748
          InitPlan 1
            ->  Index Scan using biblioteca_vectores_pkey on biblioteca_vectores  (cost=0.42..2.64 rows=1 width=105) (actual time=1.414..1.415 rows=1 loops=1)
                  Index Cond: (id = 'mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a'::text)
                  Buffers: shared hit=4
          ->  Index Scan using idx_biblio_hnsw on biblioteca_vectores b  (cost=134.44..46640.39 rows=1173 width=50) (actual time=2529.557..4744.664 rows=20 loops=1)
                Order By: (embedding <=> (InitPlan 1).col1)
                Filter: (es_norma_vigente AND (NOT revision_pendiente) AND (coleccion = 'mayalex_normativos'::text))
                Rows Removed by Filter: 10694
                Buffers: shared hit=22748
  ->  CTE Scan on candidatos c  (cost=0.00..0.50 rows=20 width=48) (actual time=2529.566..4744.783 rows=20 loops=1)
        Buffers: shared hit=22748
Planning:
  Buffers: shared hit=216
Planning Time: 3.261 ms
Execution Time: 4746.790 ms
```

### 2. `mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a` — pasada 2

```
Sort  (cost=930.95..931.00 rows=20 width=48) (actual time=686.719..686.727 rows=20 loops=1)
  Sort Key: ((c.distancia + '0'::double precision)), c.id
  Sort Method: quicksort  Memory: 26kB
  Buffers: shared hit=22751
  CTE candidatos
    ->  Limit  (cost=137.08..930.02 rows=20 width=50) (actual time=496.825..686.599 rows=20 loops=1)
          Buffers: shared hit=22748
          InitPlan 1
            ->  Index Scan using biblioteca_vectores_pkey on biblioteca_vectores  (cost=0.42..2.64 rows=1 width=105) (actual time=0.046..0.047 rows=1 loops=1)
                  Index Cond: (id = 'mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a'::text)
                  Buffers: shared hit=4
          ->  Index Scan using idx_biblio_hnsw on biblioteca_vectores b  (cost=134.44..46640.39 rows=1173 width=50) (actual time=496.823..686.577 rows=20 loops=1)
                Order By: (embedding <=> (InitPlan 1).col1)
                Filter: (es_norma_vigente AND (NOT revision_pendiente) AND (coleccion = 'mayalex_normativos'::text))
                Rows Removed by Filter: 10694
                Buffers: shared hit=22748
  ->  CTE Scan on candidatos c  (cost=0.00..0.50 rows=20 width=48) (actual time=496.830..686.656 rows=20 loops=1)
        Buffers: shared hit=22748
Planning:
  Buffers: shared hit=216
Planning Time: 2.274 ms
Execution Time: 687.314 ms
```

### 3. `mayalex_normativos:cpc_comentado_art0196_comentario_c3` — pasada 1

```
Sort  (cost=930.95..931.00 rows=20 width=48) (actual time=1378.900..1378.912 rows=20 loops=1)
  Sort Key: ((c.distancia + '0'::double precision)), c.id
  Sort Method: quicksort  Memory: 26kB
  Buffers: shared hit=10698
  CTE candidatos
    ->  Limit  (cost=137.08..930.02 rows=20 width=50) (actual time=206.274..1378.753 rows=20 loops=1)
          Buffers: shared hit=10695
          InitPlan 1
            ->  Index Scan using biblioteca_vectores_pkey on biblioteca_vectores  (cost=0.42..2.64 rows=1 width=105) (actual time=2.539..2.541 rows=1 loops=1)
                  Index Cond: (id = 'mayalex_normativos:cpc_comentado_art0196_comentario_c3'::text)
                  Buffers: shared hit=4
          ->  Index Scan using idx_biblio_hnsw on biblioteca_vectores b  (cost=134.44..46640.39 rows=1173 width=50) (actual time=206.272..1378.730 rows=20 loops=1)
                Order By: (embedding <=> (InitPlan 1).col1)
                Filter: (es_norma_vigente AND (NOT revision_pendiente) AND (coleccion = 'mayalex_normativos'::text))
                Rows Removed by Filter: 1513
                Buffers: shared hit=10695
  ->  CTE Scan on candidatos c  (cost=0.00..0.50 rows=20 width=48) (actual time=206.279..1378.834 rows=20 loops=1)
        Buffers: shared hit=10695
Planning:
  Buffers: shared hit=216
Planning Time: 3.056 ms
Execution Time: 1380.030 ms
```

### 3. `mayalex_normativos:cpc_comentado_art0196_comentario_c3` — pasada 2

```
Sort  (cost=930.95..931.00 rows=20 width=48) (actual time=316.872..316.879 rows=20 loops=1)
  Sort Key: ((c.distancia + '0'::double precision)), c.id
  Sort Method: quicksort  Memory: 26kB
  Buffers: shared hit=10698
  CTE candidatos
    ->  Limit  (cost=137.08..930.02 rows=20 width=50) (actual time=20.996..316.752 rows=20 loops=1)
          Buffers: shared hit=10695
          InitPlan 1
            ->  Index Scan using biblioteca_vectores_pkey on biblioteca_vectores  (cost=0.42..2.64 rows=1 width=105) (actual time=0.077..0.078 rows=1 loops=1)
                  Index Cond: (id = 'mayalex_normativos:cpc_comentado_art0196_comentario_c3'::text)
                  Buffers: shared hit=4
          ->  Index Scan using idx_biblio_hnsw on biblioteca_vectores b  (cost=134.44..46640.39 rows=1173 width=50) (actual time=20.994..316.734 rows=20 loops=1)
                Order By: (embedding <=> (InitPlan 1).col1)
                Filter: (es_norma_vigente AND (NOT revision_pendiente) AND (coleccion = 'mayalex_normativos'::text))
                Rows Removed by Filter: 1513
                Buffers: shared hit=10695
  ->  CTE Scan on candidatos c  (cost=0.00..0.50 rows=20 width=48) (actual time=21.001..316.812 rows=20 loops=1)
        Buffers: shared hit=10695
Planning:
  Buffers: shared hit=216
Planning Time: 1.641 ms
Execution Time: 317.372 ms
```

### 4. `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37` — pasada 1

```
Sort  (cost=930.95..931.00 rows=20 width=48) (actual time=395.306..395.315 rows=20 loops=1)
  Sort Key: ((c.distancia + '0'::double precision)), c.id
  Sort Method: quicksort  Memory: 26kB
  Buffers: shared hit=947
  CTE candidatos
    ->  Limit  (cost=137.08..930.02 rows=20 width=50) (actual time=340.005..395.213 rows=20 loops=1)
          Buffers: shared hit=944
          InitPlan 1
            ->  Index Scan using biblioteca_vectores_pkey on biblioteca_vectores  (cost=0.42..2.64 rows=1 width=105) (actual time=3.771..3.773 rows=1 loops=1)
                  Index Cond: (id = 'A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37'::text)
                  Buffers: shared hit=4
          ->  Index Scan using idx_biblio_hnsw on biblioteca_vectores b  (cost=134.44..46640.39 rows=1173 width=50) (actual time=340.004..395.200 rows=20 loops=1)
                Order By: (embedding <=> (InitPlan 1).col1)
                Filter: (es_norma_vigente AND (NOT revision_pendiente) AND (coleccion = 'mayalex_normativos'::text))
                Rows Removed by Filter: 10
                Buffers: shared hit=944
  ->  CTE Scan on candidatos c  (cost=0.00..0.50 rows=20 width=48) (actual time=340.010..395.258 rows=20 loops=1)
        Buffers: shared hit=944
Planning:
  Buffers: shared hit=216
Planning Time: 4.324 ms
Execution Time: 396.182 ms
```

### 4. `A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37` — pasada 2

```
Sort  (cost=930.95..931.00 rows=20 width=48) (actual time=4.094..4.100 rows=20 loops=1)
  Sort Key: ((c.distancia + '0'::double precision)), c.id
  Sort Method: quicksort  Memory: 26kB
  Buffers: shared hit=947
  CTE candidatos
    ->  Limit  (cost=137.08..930.02 rows=20 width=50) (actual time=3.625..4.042 rows=20 loops=1)
          Buffers: shared hit=944
          InitPlan 1
            ->  Index Scan using biblioteca_vectores_pkey on biblioteca_vectores  (cost=0.42..2.64 rows=1 width=105) (actual time=0.052..0.053 rows=1 loops=1)
                  Index Cond: (id = 'A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37'::text)
                  Buffers: shared hit=4
          ->  Index Scan using idx_biblio_hnsw on biblioteca_vectores b  (cost=134.44..46640.39 rows=1173 width=50) (actual time=3.624..4.037 rows=20 loops=1)
                Order By: (embedding <=> (InitPlan 1).col1)
                Filter: (es_norma_vigente AND (NOT revision_pendiente) AND (coleccion = 'mayalex_normativos'::text))
                Rows Removed by Filter: 10
                Buffers: shared hit=944
  ->  CTE Scan on candidatos c  (cost=0.00..0.50 rows=20 width=48) (actual time=3.629..4.058 rows=20 loops=1)
        Buffers: shared hit=944
Planning:
  Buffers: shared hit=216
Planning Time: 1.589 ms
Execution Time: 4.271 ms
```

### 5. `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78` — pasada 1

```
Sort  (cost=930.95..931.00 rows=20 width=48) (actual time=464.443..464.451 rows=20 loops=1)
  Sort Key: ((c.distancia + '0'::double precision)), c.id
  Sort Method: quicksort  Memory: 26kB
  Buffers: shared hit=2357
  CTE candidatos
    ->  Limit  (cost=137.08..930.02 rows=20 width=50) (actual time=180.689..464.333 rows=20 loops=1)
          Buffers: shared hit=2354
          InitPlan 1
            ->  Index Scan using biblioteca_vectores_pkey on biblioteca_vectores  (cost=0.42..2.64 rows=1 width=105) (actual time=3.917..3.919 rows=1 loops=1)
                  Index Cond: (id = 'OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78'::text)
                  Buffers: shared hit=4
          ->  Index Scan using idx_biblio_hnsw on biblioteca_vectores b  (cost=134.44..46640.39 rows=1173 width=50) (actual time=180.687..464.313 rows=20 loops=1)
                Order By: (embedding <=> (InitPlan 1).col1)
                Filter: (es_norma_vigente AND (NOT revision_pendiente) AND (coleccion = 'mayalex_normativos'::text))
                Rows Removed by Filter: 160
                Buffers: shared hit=2354
  ->  CTE Scan on candidatos c  (cost=0.00..0.50 rows=20 width=48) (actual time=180.694..464.387 rows=20 loops=1)
        Buffers: shared hit=2354
Planning:
  Buffers: shared hit=216
Planning Time: 1.658 ms
Execution Time: 464.700 ms
```

### 5. `OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78` — pasada 2

```
Sort  (cost=930.95..931.00 rows=20 width=48) (actual time=75.224..76.330 rows=20 loops=1)
  Sort Key: ((c.distancia + '0'::double precision)), c.id
  Sort Method: quicksort  Memory: 26kB
  Buffers: shared hit=2357
  CTE candidatos
    ->  Limit  (cost=137.08..930.02 rows=20 width=50) (actual time=26.159..75.138 rows=20 loops=1)
          Buffers: shared hit=2354
          InitPlan 1
            ->  Index Scan using biblioteca_vectores_pkey on biblioteca_vectores  (cost=0.42..2.64 rows=1 width=105) (actual time=0.171..0.173 rows=1 loops=1)
                  Index Cond: (id = 'OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78'::text)
                  Buffers: shared hit=4
          ->  Index Scan using idx_biblio_hnsw on biblioteca_vectores b  (cost=134.44..46640.39 rows=1173 width=50) (actual time=26.158..75.128 rows=20 loops=1)
                Order By: (embedding <=> (InitPlan 1).col1)
                Filter: (es_norma_vigente AND (NOT revision_pendiente) AND (coleccion = 'mayalex_normativos'::text))
                Rows Removed by Filter: 160
                Buffers: shared hit=2354
  ->  CTE Scan on candidatos c  (cost=0.00..0.50 rows=20 width=48) (actual time=26.164..75.171 rows=20 loops=1)
        Buffers: shared hit=2354
Planning:
  Buffers: shared hit=216
Planning Time: 24.373 ms
Execution Time: 82.332 ms
```

### 6. `mayalex_normativos:reglamento_notariado_2012_a17` — pasada 1

```
Sort  (cost=930.95..931.00 rows=20 width=48) (actual time=405.650..405.658 rows=20 loops=1)
  Sort Key: ((c.distancia + '0'::double precision)), c.id
  Sort Method: quicksort  Memory: 26kB
  Buffers: shared hit=1570
  CTE candidatos
    ->  Limit  (cost=137.08..930.02 rows=20 width=50) (actual time=208.857..405.550 rows=20 loops=1)
          Buffers: shared hit=1567
          InitPlan 1
            ->  Index Scan using biblioteca_vectores_pkey on biblioteca_vectores  (cost=0.42..2.64 rows=1 width=105) (actual time=2.544..2.546 rows=1 loops=1)
                  Index Cond: (id = 'mayalex_normativos:reglamento_notariado_2012_a17'::text)
                  Buffers: shared hit=4
          ->  Index Scan using idx_biblio_hnsw on biblioteca_vectores b  (cost=134.44..46640.39 rows=1173 width=50) (actual time=208.855..405.534 rows=20 loops=1)
                Order By: (embedding <=> (InitPlan 1).col1)
                Filter: (es_norma_vigente AND (NOT revision_pendiente) AND (coleccion = 'mayalex_normativos'::text))
                Rows Removed by Filter: 68
                Buffers: shared hit=1567
  ->  CTE Scan on candidatos c  (cost=0.00..0.50 rows=20 width=48) (actual time=208.862..405.598 rows=20 loops=1)
        Buffers: shared hit=1567
Planning:
  Buffers: shared hit=216
Planning Time: 1.659 ms
Execution Time: 405.832 ms
```

### 6. `mayalex_normativos:reglamento_notariado_2012_a17` — pasada 2

```
Sort  (cost=930.95..931.00 rows=20 width=48) (actual time=49.693..49.706 rows=20 loops=1)
  Sort Key: ((c.distancia + '0'::double precision)), c.id
  Sort Method: quicksort  Memory: 26kB
  Buffers: shared hit=1570
  CTE candidatos
    ->  Limit  (cost=137.08..930.02 rows=20 width=50) (actual time=31.063..49.622 rows=20 loops=1)
          Buffers: shared hit=1567
          InitPlan 1
            ->  Index Scan using biblioteca_vectores_pkey on biblioteca_vectores  (cost=0.42..2.64 rows=1 width=105) (actual time=0.045..0.046 rows=1 loops=1)
                  Index Cond: (id = 'mayalex_normativos:reglamento_notariado_2012_a17'::text)
                  Buffers: shared hit=4
          ->  Index Scan using idx_biblio_hnsw on biblioteca_vectores b  (cost=134.44..46640.39 rows=1173 width=50) (actual time=31.061..49.614 rows=20 loops=1)
                Order By: (embedding <=> (InitPlan 1).col1)
                Filter: (es_norma_vigente AND (NOT revision_pendiente) AND (coleccion = 'mayalex_normativos'::text))
                Rows Removed by Filter: 68
                Buffers: shared hit=1567
  ->  CTE Scan on candidatos c  (cost=0.00..0.50 rows=20 width=48) (actual time=31.068..49.647 rows=20 loops=1)
        Buffers: shared hit=1567
Planning:
  Buffers: shared hit=216
Planning Time: 1.724 ms
Execution Time: 49.879 ms
```

### 7. `OLA11_ADOP_2019_01:LEY_ADOPCIONES:55` — pasada 1

```
Sort  (cost=930.95..931.00 rows=20 width=48) (actual time=1051.976..1051.984 rows=20 loops=1)
  Sort Key: ((c.distancia + '0'::double precision)), c.id
  Sort Method: quicksort  Memory: 26kB
  Buffers: shared hit=4429
  CTE candidatos
    ->  Limit  (cost=137.08..930.02 rows=20 width=50) (actual time=171.135..1051.848 rows=20 loops=1)
          Buffers: shared hit=4426
          InitPlan 1
            ->  Index Scan using biblioteca_vectores_pkey on biblioteca_vectores  (cost=0.42..2.64 rows=1 width=105) (actual time=2.009..2.010 rows=1 loops=1)
                  Index Cond: (id = 'OLA11_ADOP_2019_01:LEY_ADOPCIONES:55'::text)
                  Buffers: shared hit=4
          ->  Index Scan using idx_biblio_hnsw on biblioteca_vectores b  (cost=134.44..46640.39 rows=1173 width=50) (actual time=171.134..1051.829 rows=20 loops=1)
                Order By: (embedding <=> (InitPlan 1).col1)
                Filter: (es_norma_vigente AND (NOT revision_pendiente) AND (coleccion = 'mayalex_normativos'::text))
                Rows Removed by Filter: 621
                Buffers: shared hit=4426
  ->  CTE Scan on candidatos c  (cost=0.00..0.50 rows=20 width=48) (actual time=171.140..1051.915 rows=20 loops=1)
        Buffers: shared hit=4426
Planning:
  Buffers: shared hit=216
Planning Time: 1.635 ms
Execution Time: 1052.253 ms
```

### 7. `OLA11_ADOP_2019_01:LEY_ADOPCIONES:55` — pasada 2

```
Sort  (cost=930.95..931.00 rows=20 width=48) (actual time=137.287..137.298 rows=20 loops=1)
  Sort Key: ((c.distancia + '0'::double precision)), c.id
  Sort Method: quicksort  Memory: 26kB
  Buffers: shared hit=4429
  CTE candidatos
    ->  Limit  (cost=137.08..930.02 rows=20 width=50) (actual time=24.147..137.166 rows=20 loops=1)
          Buffers: shared hit=4426
          InitPlan 1
            ->  Index Scan using biblioteca_vectores_pkey on biblioteca_vectores  (cost=0.42..2.64 rows=1 width=105) (actual time=1.408..1.409 rows=1 loops=1)
                  Index Cond: (id = 'OLA11_ADOP_2019_01:LEY_ADOPCIONES:55'::text)
                  Buffers: shared hit=4
          ->  Index Scan using idx_biblio_hnsw on biblioteca_vectores b  (cost=134.44..46640.39 rows=1173 width=50) (actual time=24.145..137.153 rows=20 loops=1)
                Order By: (embedding <=> (InitPlan 1).col1)
                Filter: (es_norma_vigente AND (NOT revision_pendiente) AND (coleccion = 'mayalex_normativos'::text))
                Rows Removed by Filter: 621
                Buffers: shared hit=4426
  ->  CTE Scan on candidatos c  (cost=0.00..0.50 rows=20 width=48) (actual time=24.152..137.238 rows=20 loops=1)
        Buffers: shared hit=4426
Planning:
  Buffers: shared hit=216
Planning Time: 1.684 ms
Execution Time: 137.556 ms
```

### 8. `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:66` — pasada 1

```
Sort  (cost=930.95..931.00 rows=20 width=48) (actual time=462.878..462.887 rows=20 loops=1)
  Sort Key: ((c.distancia + '0'::double precision)), c.id
  Sort Method: quicksort  Memory: 26kB
  Buffers: shared hit=2469
  CTE candidatos
    ->  Limit  (cost=137.08..930.02 rows=20 width=50) (actual time=136.410..462.711 rows=20 loops=1)
          Buffers: shared hit=2466
          InitPlan 1
            ->  Index Scan using biblioteca_vectores_pkey on biblioteca_vectores  (cost=0.42..2.64 rows=1 width=105) (actual time=2.729..2.730 rows=1 loops=1)
                  Index Cond: (id = 'OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:66'::text)
                  Buffers: shared hit=4
          ->  Index Scan using idx_biblio_hnsw on biblioteca_vectores b  (cost=134.44..46640.39 rows=1173 width=50) (actual time=136.408..462.690 rows=20 loops=1)
                Order By: (embedding <=> (InitPlan 1).col1)
                Filter: (es_norma_vigente AND (NOT revision_pendiente) AND (coleccion = 'mayalex_normativos'::text))
                Rows Removed by Filter: 219
                Buffers: shared hit=2466
  ->  CTE Scan on candidatos c  (cost=0.00..0.50 rows=20 width=48) (actual time=136.451..462.813 rows=20 loops=1)
        Buffers: shared hit=2466
Planning:
  Buffers: shared hit=216
Planning Time: 1.603 ms
Execution Time: 463.106 ms
```

### 8. `OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:66` — pasada 2

```
Sort  (cost=930.95..931.00 rows=20 width=48) (actual time=73.651..73.663 rows=20 loops=1)
  Sort Key: ((c.distancia + '0'::double precision)), c.id
  Sort Method: quicksort  Memory: 26kB
  Buffers: shared hit=2469
  CTE candidatos
    ->  Limit  (cost=137.08..930.02 rows=20 width=50) (actual time=26.090..73.561 rows=20 loops=1)
          Buffers: shared hit=2466
          InitPlan 1
            ->  Index Scan using biblioteca_vectores_pkey on biblioteca_vectores  (cost=0.42..2.64 rows=1 width=105) (actual time=1.201..1.203 rows=1 loops=1)
                  Index Cond: (id = 'OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:66'::text)
                  Buffers: shared hit=4
          ->  Index Scan using idx_biblio_hnsw on biblioteca_vectores b  (cost=134.44..46640.39 rows=1173 width=50) (actual time=26.088..73.550 rows=20 loops=1)
                Order By: (embedding <=> (InitPlan 1).col1)
                Filter: (es_norma_vigente AND (NOT revision_pendiente) AND (coleccion = 'mayalex_normativos'::text))
                Rows Removed by Filter: 219
                Buffers: shared hit=2466
  ->  CTE Scan on candidatos c  (cost=0.00..0.50 rows=20 width=48) (actual time=26.095..73.598 rows=20 loops=1)
        Buffers: shared hit=2466
Planning:
  Buffers: shared hit=216
Planning Time: 1.566 ms
Execution Time: 73.939 ms
```

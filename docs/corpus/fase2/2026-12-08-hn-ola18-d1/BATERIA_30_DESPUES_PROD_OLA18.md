# BATERÍA «DESPUÉS» DE 30 CONSULTAS — OLA 18 (`OLA18_JCA_1987_01`)

Producción (`thgrhueckkjdutjvcufp`), posterior a la ejecución local de `ejecutar_prod.ps1 -DesdePaso 0 -HastaPaso 3`. Tres pasadas independientes en `BEGIN READ ONLY` (`BATERIA_30_DESPUES_PROD_OLA18.sql`); salidas crudas íntegras en `BATERIA_30_DESPUES_PROD_OLA18_CRUDA.txt` y estructuradas en `.json`. `limite = 25` (las funciones devuelven a lo más 20 por `least(limite, 20)`). Consultas testigo: el embedding almacenado de la fila fijada por id, byte a byte el de `VECTORES_30_CONSULTAS_OLA18.json` (verificado 30/30 antes de la carga; la carga no modifica filas preexistentes, ver integridad).

| Pasada | `now()` | read only |
|---|---|---|
| 1 | `2026-12-11T03:56:21.420915+00:00` | `on` |
| 2 | `2026-12-11T03:56:55.401311+00:00` | `on` |
| 3 | `2026-12-11T03:57:14.75749+00:00` | `on` |

Estado en las 3 pasadas: total 92,658; OLA 17 100; OLA 18 145; `md5(v2)` `ad99a36b16681b09dc5a4a9f054422d6`; `md5(v3)` `014170b079719e734134dee986f7b28b`; `feature_flags` 9 filas, huella `d3ac8ca216813840e9ef9ed7f440a806`; `hnsw.ef_search` 40.

**Listas idénticas en las 3 pasadas: 60/60.**

## `buscar_biblioteca_v3`: 20/20 y comparación 1:1 con la proyección del Criterio

Proyección = Top-20 «con lote» de `TOP25_EXACTO_PRECARGA_OLA18.json` (en las 23 consultas sin cambio coincide además con la línea base ANTES). Comparación de ids y orden exacta; similitudes con tolerancia 1e-6 (la proyección se calculó fuera de la base).

| n | grupo | filas v3 | ids+orden = proyección | máx. dif. similitud | = línea base | entradas JCA en v3 (rango) |
|---|---|---|---|---|---|---|
| 1 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 2 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 3 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 4 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 5 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 6 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 7 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 8 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 9 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 10 | CON_MOVIMIENTO | 20 | sí | 1.67e-08 | — | JCA 131 (#13) |
| 11 | CON_MOVIMIENTO | 20 | sí | 1.67e-08 | — | JCA 131 (#13) |
| 12 | CON_MOVIMIENTO | 20 | sí | 9.94e-09 | — | JCA 118 (#16) |
| 13 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 14 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 15 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 16 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 17 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 18 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 19 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 20 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 21 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 22 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 23 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 24 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 25 | CON_MOVIMIENTO | 20 | sí | 2.91e-08 | — | JCA 131 (#18) |
| 26 | CON_MOVIMIENTO | 20 | sí | 4.80e-08 | — | JCA 7 (#6) |
| 27 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 28 | CON_MOVIMIENTO | 20 | sí | 1.69e-08 | — | JCA 26 (#13) |
| 29 | SIN_CAMBIO | 20 | sí | 0.00e+00 | sí | — |
| 30 | CON_MOVIMIENTO | 20 | sí | 1.09e-07 | — | JCA 130 (#19) |

**Resultado v3: 20/20 en las 30 consultas, coincidencia 1:1 en ids y orden (23 sin cambio + 7 con movimiento).** Siete consultas con movimiento: 10, 11 (JCA 131 #13), 12 (JCA 118 #16), 25 (JCA 131 #18), 26 (JCA 7 #6), 28 (JCA 26 #13), 30 (JCA 130 #19); JCA 111, 84 y 73 quedan fuera del Top-20 (rangos 22–23, ver Top-25).

## `buscar_biblioteca_v2` (HNSW, `ef_search = 40`) — conforme a §3 de la Adenda

| n | filas antes → después | ids = línea base | JCA que entran | salen |
|---|---|---|---|---|
| 12 | 20 → 20 | NO | JCA 84 (#20) | #20 931 |
| 26 | 20 → 20 | NO | JCA 7 (#6) | #20 58 |
| 28 | 20 → 20 | NO | JCA 26 (#13) | #20 174 |
| 30 | 20 → 20 | NO | JCA 130 (#19) | #20 167 |

v2: 4 consultas cambian de ids (12, 26, 28, 30); todas las demás son idénticas a la línea base ANTES. El número de filas es igual al de la línea base en 30/30 consultas (se mantienen las 0 filas de las consultas 4, 6, 10, 11 y 25). En las cuatro que cambian, una fila de JCA entra y expulsa la fila #20 de la línea base (26: JCA 7 #6; 28: JCA 26 #13; 30: JCA 130 #19; las tres coinciden con el rango de v3). En la consulta 12, con `ef_search = 40`, v2 muestra JCA 84 en #20 (en el orden exacto está en #22) y no muestra JCA 118 (#16 exacto): variación HNSW, ver abajo.

### Verificación con `hnsw.ef_search` ampliado (solo lectura, `SET LOCAL`)

| n | v3 (JCA en Top-20) | v2 ef=40 | v2 ef=100 | v2 ef=200 |
|---|---|---|---|---|
| 10 | JCA 131 #13 | 0 filas | 0 filas | 0 filas |
| 11 | JCA 131 #13 | 0 filas | 0 filas | 0 filas |
| 12 | JCA 118 #16 | JCA 84 #20 (20 filas) | JCA 118 #16 (20 filas) | JCA 118 #16 (20 filas) |
| 25 | JCA 131 #18 | 0 filas | 0 filas | 0 filas |
| 26 | JCA 7 #6 | JCA 7 #6 (20 filas) | JCA 7 #6 (20 filas) | JCA 7 #6 (20 filas) |
| 28 | JCA 26 #13 | JCA 26 #13 (20 filas) | JCA 26 #13 (20 filas) | JCA 26 #13 (20 filas) |
| 30 | JCA 130 #19 | JCA 130 #19 (20 filas) | JCA 130 #19 (20 filas) | JCA 130 #19 (20 filas) |

Lectura: con `ef_search = 40` la consulta 12 no muestra JCA 118 en v2 (sí en v3, #16) y muestra JCA 84 en #20; con 100 y 200 v2 muestra JCA 118 en #16, igual que v3, y ya no JCA 84. Es la variación HNSW prevista en §3 de la Adenda, no un efecto del lote. Las consultas 10, 11 y 25 siguen devolviendo 0 filas en v2 con cualquier `ef_search` (comportamiento ya presente en la línea base ANTES; el post-filtro vigente deja el pool vacío); v3 las resuelve 20/20. Esto **no invalida** v3 ni el Top-25 exacto (Adenda §3).

# TOP-25 EXACTO POST-CARGA SIN ÍNDICE — OLA 18 (`OLA18_JCA_1987_01`)

Producción (`thgrhueckkjdutjvcufp`), `BEGIN READ ONLY` con `SET LOCAL enable_indexscan = off; SET LOCAL enable_bitmapscan = off;` (confirmados en la salida: `off`/`off`, `transaction_read_only` = `on`), `now()` = `2026-12-11T03:57:34.269499+00:00`. Script `TOP25_EXACTO_POSTCARGA_OLA18.sql`; salida cruda `TOP25_EXACTO_POSTCARGA_OLA18_CRUDA.txt`; datos `TOP25_EXACTO_POSTCARGA_OLA18.json`.

Estado: total 92,658 filas; OLA 17 100; OLA 18 145; pool vigente (`mayalex_normativos`, vigente, no pendiente) 7,939; `md5(v2)` `ad99a36b16681b09dc5a4a9f054422d6`; `md5(v3)` `014170b079719e734134dee986f7b28b`; `feature_flags` 9 filas `d3ac8ca216813840e9ef9ed7f440a806`.

**Comparación con la proyección «con lote» de `TOP25_EXACTO_PRECARGA_OLA18.json`: 30/30 coinciden 1:1 en ids, orden y rangos 1..25** (diferencia máxima de similitud 1.09e-07; la proyección se calculó fuera de la base con aritmética float64 y la validación contra pgvector dio ≤ 1.5e-7).

| n | cambia según Criterio | filas | ids+orden = proyección | máx. dif. | entradas JCA observadas (rango) | proyectadas |
|---|---|---|---|---|---|---|
| 1 | no | 25 | sí | 0.00e+00 | — | — |
| 2 | no | 25 | sí | 0.00e+00 | — | — |
| 3 | no | 25 | sí | 0.00e+00 | — | — |
| 4 | no | 25 | sí | 0.00e+00 | — | — |
| 5 | no | 25 | sí | 0.00e+00 | — | — |
| 6 | no | 25 | sí | 0.00e+00 | — | — |
| 7 | no | 25 | sí | 0.00e+00 | — | — |
| 8 | no | 25 | sí | 0.00e+00 | — | — |
| 9 | no | 25 | sí | 0.00e+00 | — | — |
| 10 | sí | 25 | sí | 8.23e-08 | JCA 131 #13, JCA 111 #23 | JCA 131 #13, JCA 111 #23 |
| 11 | sí | 25 | sí | 8.23e-08 | JCA 131 #13, JCA 111 #23 | JCA 131 #13, JCA 111 #23 |
| 12 | sí | 25 | sí | 5.82e-08 | JCA 118 #16, JCA 84 #22, JCA 73 #23 | JCA 118 #16, JCA 84 #22, JCA 73 #23 |
| 13 | no | 25 | sí | 0.00e+00 | — | — |
| 14 | no | 25 | sí | 0.00e+00 | — | — |
| 15 | no | 25 | sí | 0.00e+00 | — | — |
| 16 | no | 25 | sí | 0.00e+00 | — | — |
| 17 | no | 25 | sí | 0.00e+00 | — | — |
| 18 | no | 25 | sí | 0.00e+00 | — | — |
| 19 | no | 25 | sí | 0.00e+00 | — | — |
| 20 | no | 25 | sí | 0.00e+00 | — | — |
| 21 | no | 25 | sí | 0.00e+00 | — | — |
| 22 | no | 25 | sí | 0.00e+00 | — | — |
| 23 | no | 25 | sí | 0.00e+00 | — | — |
| 24 | no | 25 | sí | 0.00e+00 | — | — |
| 25 | sí | 25 | sí | 2.91e-08 | JCA 131 #18 | JCA 131 #18 |
| 26 | sí | 25 | sí | 4.80e-08 | JCA 7 #6 | JCA 7 #6 |
| 27 | no | 25 | sí | 0.00e+00 | — | — |
| 28 | sí | 25 | sí | 1.69e-08 | JCA 26 #13 | JCA 26 #13 |
| 29 | no | 25 | sí | 0.00e+00 | — | — |
| 30 | sí | 25 | sí | 1.09e-07 | JCA 130 #19 | JCA 130 #19 |

Rangos 22–23 verificados: consulta 10 y 11 → JCA 111 en #23; consulta 12 → JCA 84 en #22 y JCA 73 en #23 (según el Criterio y la proyección).

# OLA 17 · Ensayo de ingesta en PGlite (2026-12-02)

Motor: PGlite 0.5.4 **en memoria**. No se conecta a ninguna base de datos. Staging y producción no se tocan.

Resultado: **22 de 22 controles pasan**, 0 fallan.

| Control | Resultado | Detalle |
|---|---|---|
| huella JSONL = manifiesto | OK | 17f03cc0ec4864769e359fe7115ac8057ade48a6d5f8f21b949b22539dd5377f |
| 91 filas cargadas | OK | 91 |
| sin duplicados por artículo | OK | 0 |
| artículos 1 a 91 completos | OK |  |
| huella por artículo recalculada = guardada | OK | ok |
| huella de lote = recálculo independiente en JS | OK | 7e1fbf014a863fc9b4b941977e0428ea / 7e1fbf014a863fc9b4b941977e0428ea |
| ningún artículo declara vigencia | OK | 91 |
| 9 artículos con texto vigente por Decreto 866 | OK | 9 |
| arts. reformados = 21,27,28,58,59,60,68,71,74 | OK | [21,27,28,58,59,60,68,71,74] |
| sin guion inicial en el texto de trabajo | OK | 0 |
| art. 26: derogación del párrafo tercero documentada | OK | párrafo tercero: Decreto 131-98 art. 30 (La Gaceta 28566, 20-may-1998), declarado en nota |
| art. 51: numeral 9 de B | OK |  |
| art. 51: numerales 13 y 14 de B con el numeral 14 | OK |  |
| art. 51: encabezado de A | OK |  |
| art. 51: artefactos de B conservados (seren) | OK |  |
| art. 62: disyunción o de B | OK |  |
| art. 90: incidencia I-2 documentada | OK | art. 90 frente a art. 22 del Decreto 866 (D.11/1965) |
| rechaza fila duplicada | OK | duplicate key value violates unique constraint "ensayo_ola17_pkey" |
| rechaza declarar vigencia | OK | new row for relation "ensayo_ola17" violates check constraint "ensayo_ola17_vigencia_check" |
| rechaza estado de carga real | OK | new row for relation "ensayo_ola17" violates check constraint "ensayo_ola17_estado_check" |
| rechaza fila sin texto original | OK | null value in column "texto_original_1966" of relation "ensayo_ola17" violates not-null constraint |
| tras los intentos fallidos siguen 91 filas | OK | 91 |

## Huellas

- Paquete (`14_PAQUETE_BORRADOR_OLA17.jsonl`): 17f03cc0ec4864769e359fe7115ac8057ade48a6d5f8f21b949b22539dd5377f
- Huella de lote en PGlite (md5 de id|huella ordenados): 7e1fbf014a863fc9b4b941977e0428ea. No es la huella del paquete; la del paquete es la de arriba.

## Qué no prueba este ensayo

- La búsqueda vectorial: no hay embeddings. El modelo `multilingual-e5-small` se usa por inferencia remota y no hay copia local en caché.
- Las RPC de producción: no aplican a este lote hasta que se genere el embedding.
- Staging y producción: no se tocan.

## Relación con C6

C6 (ensayo de ingesta en PGlite sin tocar staging) queda cubierto en lo estructural. La parte vectorial queda abierta y debe tratarse antes del staging.

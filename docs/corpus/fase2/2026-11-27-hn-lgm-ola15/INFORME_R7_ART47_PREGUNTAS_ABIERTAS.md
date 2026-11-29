# Informe R7 · OLA 15 · Art. 47 de la LGM en preguntas abiertas

**Fecha:** 2026-11-28 · **Reserva:** R7 del [pliego D5–D8](PLIEGO_D5_D8_LGM_OLA15.md) (aprobada por el CLO: «evaluar y ajustar en el PR de código posterior a la carga») · **Rama:** `feat/fase2-desbloquear-lgm-d8`

> **Alcance.** Ajuste **solo de código**: no cambia embeddings, filas ni funciones de la base. Las mediciones en producción fueron consultas de solo lectura (`begin transaction read only` … `rollback`). El ajuste se apaga con `RAG_COMPLEMENTO_LEXICO=off`.

## 1. El problema

El art. 47 vigente (D.50-2016, «ADMINISTRADOR DEL REGISTRO») responde quién administra el Registro de Garantías Mobiliarias. La ruta exacta lo encuentra siempre que se pide «el art. 47». Pero ante una **pregunta abierta, sin número**, la ruta semántica no lo trae.

**Medición en producción** (solo lectura, 2026-11-28). Consultas calculadas con el mismo modelo y prefijo que `lib/rag/embed.ts` (`intfloat/multilingual-e5-small`, «query: »), sobre las 13,149 filas visibles de `mayalex_normativos`. La RPC devuelve como máximo 20 filas por pool.

| # | Pregunta | Pool general | Pool vigente | Con `02_CIVIL` (vigente) | Dentro de la LGM | ¿Entra al top 5? |
|---|---|---:|---:|---:|---:|---|
| 1 | ¿Quién administra el Registro de Garantías Mobiliarias? | 64 | 63 | 56 | 46 | no |
| 2 | ¿Qué institución administra el Registro… en Honduras? | 95 | 79 | 34 | 26 | no |
| 3 | ¿El Instituto de la Propiedad administra el Registro…? | 4 | 4 | 4 | 2 | **sí** |
| 4 | ¿Puede el Registro… autorizar centros asociados? | 6 | 6 | 6 | 5 | no |
| 5 | ¿Quién determina las tasas registrales… y en qué se invierten? | 18 | 18 | 18 | 18 | no |
| 6 | ¿Qué relación tiene el Registro Mercantil de Francisco Morazán con el Registro…? | 3 | 2 | 2 | 2 | **sí** |
| 7 | ¿Debe existir una base de datos común nacional para las inscripciones…? | 39 | 38 | 32 | 31 | no |
| 8 | Según la Ley de Garantías Mobiliarias, ¿quién administra el Registro? | 33 | 32 | 32 | 27 | no |

**Hallazgos:**
- Solo **2 de 8** preguntas traen el art. 47 entre los 5 finales. En 4 de 8 queda fuera de los 20 candidatos que devuelve la RPC, así que ningún reordenamiento posterior (tampoco el reranker de Cohere) puede rescatarlo.
- El filtro de materia apenas ayuda.
- **La competencia está dentro de la propia ley:** los 5 primeros del pool vigente son casi siempre artículos de la LGM (41 «El Registro», 42, 43, 15…), con similitudes casi iguales (0.83–0.85). Restringir la búsqueda al instrumento no lo resolvería.
- El texto del art. 47 trata de varias cosas (Instituto de la Propiedad, tasas, base de datos, Registro Mercantil), y eso diluye su embedding. Su epígrafe y su texto, en cambio, nombran exactamente lo que se pregunta.

## 2. El ajuste: complemento léxico por instrumento

**Dónde está:** `lib/legal-retrieval/complemento-lexico.ts`, integrado al final de `buscarEnSupabase` (`lib/legal-retrieval/semantic-retriever.ts`).

**Cómo funciona:**
1. **Cuándo se activa.** Solo si la consulta trata del tema de un instrumento habilitado. Hoy solo la LGM: «garantía(s) mobiliaria(s)».
2. **Qué filas se puntúan.** Las filas **vigentes** y visibles del instrumento en la misma colección. Antes pasan exactamente los filtros de los candidatos semánticos: anonimización, fuente, fuente documental, intención instrumental (`elegibleFuente`), país y materia. La fila de 2010 (`false`) nunca entra.
3. **Cómo se puntúan.** Epígrafe ×3 más el texto (log de la frecuencia), ponderado por idf dentro del instrumento. Se usan raíces de 5 letras, sin tildes, sin palabras vacías y sin las palabras del tema, que están en todas sus filas.
4. **Dónde entra.** Si la mejor fila comparte **al menos 2 raíces** con la consulta y no está ya entre los finales, ocupa el **último lugar** (el 5.º).
   - Los 4 primeros de la búsqueda semántica o del reranker no se tocan nunca.
   - Con menos de 5 resultados, ocupa un lugar libre.
5. **Salvaguardas.** El complemento pasa después por las mismas salvaguardas CLO que cualquier fragmento. No da identidad ni rol: es PRIMARY solo si lo sería por sí mismo.

**Cómo se revierte:**
- `RAG_COMPLEMENTO_LEXICO=off`, sin desplegar código nuevo;
- quitar el instrumento de `COMPLEMENTO_LEXICO`;
- o revertir el PR.

Ante cualquier error al leer las filas, el resultado queda **igual** que sin el complemento.

**Costo:** una lectura de las 86 filas vigentes de la LGM (sin embeddings), solo en las consultas que mencionan el tema.

## 3. Comparativa antes / después

`scripts/olas/medir-r7-lgm.ts` (resultado en [`r7_medicion.json`](r7_medicion.json)). Simulación sin conexión del corte final a k = 5 con el reranker apagado (valor por omisión), entre las filas vigentes de la LGM. Usa los mismos vectores cargados (caché del paquete, idéntica a producción según §9–§10 del pliego) y consultas con el modelo de `embed.ts`. Para estas preguntas, el top 5 real de producción es casi todo de la LGM (§1), así que la simulación se aproxima al corte real.

| | Antes | Después |
|---|---:|---:|
| Batería R7: el art. 47 en el top 5 | **3/8** (producción: 2/8) | **8/8** |
| Controles: el artículo esperado en el top 5 | 5/8 | **5/8** (sin daño) |
| Controles en los que se insertó el art. 47 sin corresponder | — | **0/8** |

*La simulación da 3/8 en vez de 2/8 porque en la pregunta 4 el art. 47 queda 5.º dentro de la ley y 6.º en el corpus completo.*

**Controles.** Son preguntas sobre la misma ley cuya respuesta no es el art. 47:
- duración de la inscripción → 45;
- garantía específica para compra → 19/46/53;
- protección del comprador → 52;
- cancelación → 71;
- elementos del contrato → 11;
- entrada en vigencia → 86;
- mandato irrevocable → 72/73;
- acceso al Registro → 48.

En los 5 que ya acertaban, el complemento coincidió con el artículo esperado o con uno que ya estaba, y no cambió nada. Los 3 que fallan antes y después (45, 86 y 48) son un límite de la búsqueda semántica ajeno a R7. Se dejan anotados para una evaluación general del buscador.

**Detalle de la batería** (top 5 antes → después):

| # | Antes | Después |
|---|---|---|
| 1 | 41, 43, 14, 15, 39 | 41, 43, 14, 15, **47** |
| 2 | 42, 80, 12, 39, 43 | 42, 80, 12, 39, **47** |
| 3 | 83, **47**, 39, 43, 15 | sin cambio |
| 4 | 52, 43, 55, 15, **47** | sin cambio |
| 5 | 15, 8, 83, 42, 30 | 15, 8, 83, 42, **47** |
| 6 | 15, **47**, 14, 54, 35 | sin cambio |
| 7 | 8, 43, 44, 39, 15 | 8, 43, 44, 39, **47** |
| 8 | 41, 8, 43, 39, 14 | 41, 8, 43, 39, **47** |

## 4. Límites y riesgos

- **Sesgo de la batería.** Las 8 preguntas se escribieron sabiendo que la respuesta es el art. 47, y comparten vocabulario con su texto. Los 8 controles miden el daño, pero no reemplazan una evaluación con preguntas reales de usuarios.
- **Alcance.** El complemento solo actúa con el tema de la LGM y solo agrega un fragmento, en el último lugar. No es una búsqueda híbrida general. Si se quiere extender a otros instrumentos, cada uno se agrega a `COMPLEMENTO_LEXICO` con su propia medición.
- **Raíces de 5 letras.** Pueden fallar ante variantes («invierten» / «invertirse») o confundir palabras («mercantil» / «mercaderías»). El umbral de 2 raíces y el idf atenúan ambos efectos.
- **Producción.** Lo medido en §3 es una simulación. Tras el despliegue conviene repetir la batería contra la búsqueda real (consultas de solo lectura y, si existe, la telemetría de recuperación).

## 5. Pruebas

- `tests/complemento-lexico-r7.test.ts` (12):
  - funciones puras sobre las 87 filas firmadas;
  - integración en `buscarRAG` con un cliente falso: el art. 47 en 5.º lugar como PRIMARY, la fila de 2010 ausente, el interruptor `off`, la degradación ante un error de lectura y que una consulta ajena al tema no lea las filas.
- `tests/lgm-d8.test.ts`: la reserva R6 (identidad, 86 filas citables, la fila de 2010 excluida, el detector y el gate).

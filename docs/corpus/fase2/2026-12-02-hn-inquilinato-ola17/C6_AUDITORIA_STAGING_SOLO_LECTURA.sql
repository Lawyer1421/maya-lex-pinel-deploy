-- C6 · OLA17 · HN:LEY_INQUILINATO · auditoría de STAGING (aicakncgtuiiuomflkqj) · SOLO LECTURA (SELECT). Cada consulta Q# se ejecuta por separado (el MCP devuelve solo el último resultado de un lote).
-- Línea base previa a la ejecución de OLA17 (2026-12-09): total 1,295; borrador 91; lote nuevo 0; ajenas 1,204; huella 50bb426151885f366c3a0ea492b8ed71.
-- La salida cruda con marca de tiempo está en INFORME_AUDITORIA_C6_STAGING_OLA17.md.

-- Q1 · Totales por lote y huella determinista de las filas AJENAS (excluye expresamente los tres lotes de estas olas).
-- Fórmula: md5( string_agg( id::text || coalesce(hash_contenido,''), ',' ORDER BY id ) ) sobre las filas con ingest_batch NULL o fuera de los tres lotes. Esperado: 1,204 filas y md5 50bb426151885f366c3a0ea492b8ed71.
SELECT now() AS ts_servidor, current_database() AS base, count(*) AS total,
  count(*) FILTER (WHERE ingest_batch = 'OLA17_LI_1966_01') AS lote_ola17,
  count(*) FILTER (WHERE ingest_batch = 'OLA17_INQUILINATO_2026_12_02') AS borrador_ola17_retirado,
  count(*) FILTER (WHERE ingest_batch = 'OLA18_JCA_1987_01') AS lote_ola18,
  count(*) FILTER (WHERE ingest_batch IS NULL OR ingest_batch NOT IN ('OLA17_LI_1966_01','OLA17_INQUILINATO_2026_12_02','OLA18_JCA_1987_01')) AS ajenas,
  md5(string_agg(id::text || coalesce(hash_contenido,''), ',' ORDER BY id) FILTER (WHERE ingest_batch IS NULL OR ingest_batch NOT IN ('OLA17_LI_1966_01','OLA17_INQUILINATO_2026_12_02','OLA18_JCA_1987_01'))) AS huella_ajenas_md5,
  encode(sha256(convert_to(string_agg(id::text || coalesce(hash_contenido,''), ',' ORDER BY id) FILTER (WHERE ingest_batch IS NULL OR ingest_batch NOT IN ('OLA17_LI_1966_01','OLA17_INQUILINATO_2026_12_02','OLA18_JCA_1987_01')), 'UTF8')), 'hex') AS huella_ajenas_sha256
FROM public.biblioteca_vectores;

-- Q2 · Lote OLA17_LI_1966_01 por estado_v (esperado: una fila estado_v = V4; 100 filas = 82 PRIMARY vigentes + 9 derogadas CPC 921(5) + 9 históricas -TEXTO-1966).
SELECT now() AS ts_servidor, metadata->>'estado_v' AS estado_v, count(*) AS filas,
  count(*) FILTER (WHERE es_norma_vigente = true AND NOT (metadata ? 'rol')) AS primary_vigentes,
  count(*) FILTER (WHERE metadata->>'rol' = 'CONTEXT') AS context_total,
  count(*) FILTER (WHERE metadata->>'rol' = 'CONTEXT' AND id NOT LIKE '%-TEXTO-1966') AS derogadas_cpc_921_5,
  count(*) FILTER (WHERE id LIKE '%-TEXTO-1966') AS historicas_1966,
  count(*) FILTER (WHERE es_norma_vigente = true) AS es_vigente_true,
  count(*) FILTER (WHERE es_norma_vigente = false) AS es_vigente_false,
  count(*) FILTER (WHERE revision_pendiente = false) AS revision_pendiente_false,
  count(*) FILTER (WHERE revision_pendiente = true) AS revision_pendiente_true,
  count(*) FILTER (WHERE embedding IS NOT NULL) AS con_embedding,
  count(*) FILTER (WHERE encode(sha256(convert_to(contenido,'UTF8')),'hex') = hash_contenido) AS sha_ok,
  count(DISTINCT num_articulo_norm) AS num_articulo_distintos,
  count(*) FILTER (WHERE num_articulo_norm IS NULL) AS sin_num_articulo
FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA17_LI_1966_01' GROUP BY metadata->>'estado_v';

-- C6 · OLA17 · HN:LEY_INQUILINATO · auditoría de STAGING (aicakncgtuiiuomflkqj) · SOLO LECTURA (SELECT).
-- Ejecutar DESPUÉS de los pasos 0–4. Esperado: lote 100 filas = 82 PRIMARY vigentes + 9 derogadas CPC 921(5) + 9 históricas -TEXTO-1966.
-- Línea base previa (2026-12-09, antes de ejecutar): total 1,295; borrador OLA17_INQUILINATO_2026_12_02 = 91; lote nuevo = 0; ajenas = 1,204; huella_ajenas = 50bb426151885f366c3a0ea492b8ed71.
-- Esperado después: total 1,304; borrador = 0; lote nuevo = 100; ajenas = 1,204 con la MISMA huella.
SELECT count(*) AS total,
  count(*) FILTER (WHERE ingest_batch='OLA17_INQUILINATO_2026_12_02') AS borrador,
  count(*) FILTER (WHERE ingest_batch='OLA17_LI_1966_01') AS lote_nuevo,
  count(*) FILTER (WHERE ingest_batch NOT IN ('OLA17_INQUILINATO_2026_12_02','OLA17_LI_1966_01') OR ingest_batch IS NULL) AS ajenas,
  md5(string_agg(id::text||coalesce(hash_contenido,''), ',' ORDER BY id) FILTER (WHERE ingest_batch NOT IN ('OLA17_INQUILINATO_2026_12_02','OLA17_LI_1966_01') OR ingest_batch IS NULL)) AS huella_ajenas
FROM public.biblioteca_vectores;
SELECT count(*) AS filas,
  count(*) FILTER (WHERE es_norma_vigente = true AND NOT (metadata ? 'rol')) AS primary_vigentes,
  count(*) FILTER (WHERE metadata->>'rol'='CONTEXT' AND id NOT LIKE '%-TEXTO-1966') AS derogadas_cpc,
  count(*) FILTER (WHERE id LIKE '%-TEXTO-1966') AS historicas,
  count(*) FILTER (WHERE revision_pendiente = false) AS revision_pendiente_false,
  count(*) FILTER (WHERE revision_pendiente = true) AS revision_pendiente_true,
  count(*) FILTER (WHERE es_norma_vigente = true) AS es_vigente_true,
  count(*) FILTER (WHERE es_norma_vigente = false) AS es_vigente_false,
  count(*) FILTER (WHERE embedding IS NOT NULL) AS con_embedding,
  count(*) FILTER (WHERE encode(sha256(convert_to(contenido,'UTF8')),'hex') = hash_contenido) AS sha_ok,
  count(DISTINCT num_articulo_norm) AS num_distintos,
  count(*) FILTER (WHERE num_articulo_norm IS NULL) AS sin_numero
FROM public.biblioteca_vectores WHERE ingest_batch='OLA17_LI_1966_01';

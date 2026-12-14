-- C6 · OLA18 · HN:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO · auditoría de STAGING (aicakncgtuiiuomflkqj) · SOLO LECTURA (SELECT). Cada consulta Q# se ejecuta por separado.
-- Esperado tras los pasos 1–4: total 1,449 = 145 (OLA18) + 100 (OLA17) + 1,204 ajenas; huella de las ajenas 50bb426151885f366c3a0ea492b8ed71.
-- La salida cruda con marca de tiempo está en INFORME_AUDITORIA_C6_STAGING_OLA18.md.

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

-- Q2 · Lote OLA18_JCA_1987_01 por estado_v (esperado: una fila estado_v = V4; 145 filas = 133 PRIMARY vigentes + 12 CONTEXT no vigentes: arts. 39, 50, 94 y 9 históricas -TEXTO-1987).
SELECT now() AS ts_servidor, metadata->>'estado_v' AS estado_v, count(*) AS filas,
  count(*) FILTER (WHERE es_norma_vigente = true AND NOT (metadata ? 'rol')) AS primary_vigentes,
  count(*) FILTER (WHERE metadata->>'rol' = 'CONTEXT') AS context_total,
  count(*) FILTER (WHERE metadata->>'rol' = 'CONTEXT' AND id NOT LIKE '%-TEXTO-1987') AS context_arts_39_50_94,
  count(*) FILTER (WHERE id LIKE '%-TEXTO-1987') AS historicas_1987,
  count(*) FILTER (WHERE es_norma_vigente = true) AS es_vigente_true,
  count(*) FILTER (WHERE es_norma_vigente = false) AS es_vigente_false,
  count(*) FILTER (WHERE revision_pendiente = false) AS revision_pendiente_false,
  count(*) FILTER (WHERE revision_pendiente = true) AS revision_pendiente_true,
  count(*) FILTER (WHERE embedding IS NOT NULL) AS con_embedding,
  count(*) FILTER (WHERE encode(sha256(convert_to(contenido,'UTF8')),'hex') = hash_contenido) AS sha_ok,
  count(DISTINCT num_articulo_norm) AS num_articulo_distintos,
  count(*) FILTER (WHERE num_articulo_norm IS NULL) AS sin_num_articulo,
  min(materia) AS materia_min, max(materia) AS materia_max
FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA18_JCA_1987_01' GROUP BY metadata->>'estado_v';

-- Q3 · Los 13 artículos superados (R3-JCA) y sus históricas: estado exacto.
SELECT now() AS ts_servidor, coalesce(num_articulo_norm, split_part(split_part(id,':',3),'-',1)) AS art, id, es_norma_vigente, revision_pendiente, metadata->>'rol' AS rol, metadata->'constancias'->0->>'tipo' AS constancia, length(contenido) AS largo
FROM public.biblioteca_vectores
WHERE ingest_batch = 'OLA18_JCA_1987_01' AND (num_articulo_norm IN ('1','4','34','39','45','47','50','66','76','82','94','100','124') OR id LIKE '%-TEXTO-1987')
ORDER BY split_part(split_part(id,':',3),'-',1)::int, id;

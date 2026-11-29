-- OLA16 · HN:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS · lote OLA16_RRGM_2020_01 · 2026-11-29
-- DESTINO EXCLUSIVO: mayalex-ia-pinel-hn (producción) (thgrhueckkjdutjvcufp). El ejecutor verifica el project ref y la huella SHA-256 de este archivo antes de correrlo.
-- Activa V5 atómicamente (32 filas: 28 PRIMARY, 4 CONTEXT).

BEGIN;
DO $do$ DECLARE n int; BEGIN
  SELECT count(*) INTO n FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA16_RRGM_2020_01' AND metadata->>'norm_id' = 'HN:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS'
    AND instrumento_id = 'REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS' AND jurisdiccion = 'HN' AND encode(sha256(convert_to(contenido, 'UTF8')), 'hex') = hash_contenido AND revision_pendiente = true AND es_norma_vigente IS NULL AND embedding IS NOT NULL AND embedding <> array_fill(0::real, ARRAY[384])::vector;
  IF n <> 32 THEN RAISE EXCEPTION 'precondición V5: % filas (esperadas 32)', n; END IF;
  SELECT count(*) INTO n FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA16_RRGM_2020_01';
  IF n <> 32 THEN RAISE EXCEPTION 'filas extra en el lote: % (esperadas 32)', n; END IF;
  UPDATE public.biblioteca_vectores SET revision_pendiente = false, es_norma_vigente = true,
    metadata = (metadata - 'rol' - 'clasificacion_propuesta') || jsonb_build_object('estado_v', 'V5', 'vigencia', 'TRUE_PRESUNTA', 'revision_pendiente', false, 'motivo_rol', 'PRIMARY: texto de 2011 cotejado con doble testigo de La Gaceta 32,466 (D1), vigente desde el 14-mar-2011 (art. 28); D1–D4 y matriz firmados el 2026-11-29 (reserva R2-RRGM)', 'adjudicacion', 'PLIEGO_D5_D8_RRGM_OLA16.md (D1–D8)', 'promocion_fecha', '2026-11-29', 'promocion_ola', 'OLA16')
  WHERE ingest_batch = 'OLA16_RRGM_2020_01' AND id IN ('OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:1', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:3', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:4', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:6', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:7', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:8', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:10', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:12', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:13', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:14', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:15', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:16', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:17', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:18', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:19', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:20', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:21', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:22', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:23', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:24', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:25', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:26', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:27', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:28');
  UPDATE public.biblioteca_vectores SET revision_pendiente = false, es_norma_vigente = true,
    metadata = (metadata - 'rol' - 'clasificacion_propuesta') || jsonb_build_object('estado_v', 'V5', 'vigencia', 'TRUE_PRESUNTA', 'revision_pendiente', false, 'motivo_rol', 'PRIMARY: art. 2 vigente según el Acuerdo No. 001-2020 (La Gaceta 35,166, vigente desde el 4-feb-2020), consolidado con el texto D1 de doble testigo; D1–D4 y matriz firmados el 2026-11-29 (reserva R2-RRGM)', 'adjudicacion', 'PLIEGO_D5_D8_RRGM_OLA16.md (D1–D8)', 'promocion_fecha', '2026-11-29', 'promocion_ola', 'OLA16')
  WHERE ingest_batch = 'OLA16_RRGM_2020_01' AND id IN ('OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:2');
  UPDATE public.biblioteca_vectores SET revision_pendiente = false, es_norma_vigente = false,
    metadata = (metadata - 'rol' - 'clasificacion_propuesta') || jsonb_build_object('estado_v', 'V5', 'vigencia', 'DEROGADO', 'revision_pendiente', false, 'motivo_rol', 'DEROGADO (sustituido en sus literales reformados) por el Acuerdo No. 001-2020 desde el 4-feb-2020: texto original de 2011 conservado como antecedente, sin num_articulo_norm para que ningún resolvedor por número lo alcance', 'adjudicacion', 'PLIEGO_D5_D8_RRGM_OLA16.md (D1–D8)', 'rol', 'CONTEXT', 'promocion_fecha', '2026-11-29', 'promocion_ola', 'OLA16')
  WHERE ingest_batch = 'OLA16_RRGM_2020_01' AND id IN ('OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:2-TEXTO-2011', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:5-TEXTO-2011', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:9-TEXTO-2011', 'OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:11-TEXTO-2011');
  UPDATE public.biblioteca_vectores SET revision_pendiente = false, es_norma_vigente = true,
    metadata = (metadata - 'rol' - 'clasificacion_propuesta') || jsonb_build_object('estado_v', 'V5', 'vigencia', 'TRUE_PRESUNTA', 'revision_pendiente', false, 'motivo_rol', 'PRIMARY: art. 5 vigente según el Acuerdo No. 001-2020 (La Gaceta 35,166, vigente desde el 4-feb-2020), consolidado con el texto D1 de doble testigo; D1–D4 y matriz firmados el 2026-11-29 (reserva R2-RRGM)', 'adjudicacion', 'PLIEGO_D5_D8_RRGM_OLA16.md (D1–D8)', 'promocion_fecha', '2026-11-29', 'promocion_ola', 'OLA16')
  WHERE ingest_batch = 'OLA16_RRGM_2020_01' AND id IN ('OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:5');
  UPDATE public.biblioteca_vectores SET revision_pendiente = false, es_norma_vigente = true,
    metadata = (metadata - 'rol' - 'clasificacion_propuesta') || jsonb_build_object('estado_v', 'V5', 'vigencia', 'TRUE_PRESUNTA', 'revision_pendiente', false, 'motivo_rol', 'PRIMARY: art. 9 vigente según el Acuerdo No. 001-2020 (La Gaceta 35,166, vigente desde el 4-feb-2020), consolidado con el texto D1 de doble testigo; D1–D4 y matriz firmados el 2026-11-29 (reserva R2-RRGM)', 'adjudicacion', 'PLIEGO_D5_D8_RRGM_OLA16.md (D1–D8)', 'promocion_fecha', '2026-11-29', 'promocion_ola', 'OLA16')
  WHERE ingest_batch = 'OLA16_RRGM_2020_01' AND id IN ('OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:9');
  UPDATE public.biblioteca_vectores SET revision_pendiente = false, es_norma_vigente = true,
    metadata = (metadata - 'rol' - 'clasificacion_propuesta') || jsonb_build_object('estado_v', 'V5', 'vigencia', 'TRUE_PRESUNTA', 'revision_pendiente', false, 'motivo_rol', 'PRIMARY: art. 11 vigente según el Acuerdo No. 001-2020 (La Gaceta 35,166, vigente desde el 4-feb-2020), consolidado con el texto D1 de doble testigo; D1–D4 y matriz firmados el 2026-11-29 (reserva R2-RRGM)', 'adjudicacion', 'PLIEGO_D5_D8_RRGM_OLA16.md (D1–D8)', 'promocion_fecha', '2026-11-29', 'promocion_ola', 'OLA16')
  WHERE ingest_batch = 'OLA16_RRGM_2020_01' AND id IN ('OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:11');
  SELECT count(*) INTO n FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA16_RRGM_2020_01' AND revision_pendiente = false AND metadata->>'estado_v' = 'V5';
  IF n <> 32 THEN RAISE EXCEPTION 'postcondición visibles V5 = % (esperado 32)', n; END IF;
  SELECT count(*) INTO n FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA16_RRGM_2020_01' AND es_norma_vigente = true AND NOT (metadata ? 'rol');
  IF n <> 28 THEN RAISE EXCEPTION 'postcondición PRIMARY vigentes = % (esperado 28)', n; END IF;
  SELECT count(*) INTO n FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA16_RRGM_2020_01' AND es_norma_vigente = true AND metadata->>'rol' = 'CONTEXT';
  IF n <> 0 THEN RAISE EXCEPTION 'postcondición CONTEXT vigentes = % (esperado 0)', n; END IF;
  SELECT count(*) INTO n FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA16_RRGM_2020_01' AND es_norma_vigente = false AND metadata->>'rol' = 'CONTEXT';
  IF n <> 4 THEN RAISE EXCEPTION 'postcondición CONTEXT derogados = % (esperado 4)', n; END IF;
  SELECT count(*) INTO n FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA16_RRGM_2020_01' AND es_norma_vigente IS NULL AND metadata->>'rol' = 'CONTEXT';
  IF n <> 0 THEN RAISE EXCEPTION 'postcondición CONTEXT pendientes = % (esperado 0)', n; END IF;
  SELECT count(*) INTO n FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA16_RRGM_2020_01' AND es_norma_vigente = false AND NOT (metadata ? 'rol');
  IF n <> 0 THEN RAISE EXCEPTION 'postcondición derogados PRIMARY (prohibido) = % (esperado 0)', n; END IF;
  SELECT count(*) INTO n FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA16_RRGM_2020_01' AND num_articulo_norm IS NULL;
  IF n <> 4 THEN RAISE EXCEPTION 'postcondición filas históricas sin num_articulo_norm = % (esperado 4)', n; END IF;
  SELECT count(*) INTO n FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA16_RRGM_2020_01' AND num_articulo_norm IS NULL AND (es_norma_vigente IS DISTINCT FROM false OR metadata->>'rol' IS DISTINCT FROM 'CONTEXT');
  IF n <> 0 THEN RAISE EXCEPTION 'postcondición: % filas sin num_articulo_norm no son CONTEXT derogadas', n; END IF;
END $do$;
COMMIT;
SELECT count(*) AS filas, count(*) FILTER (WHERE revision_pendiente = false) AS visibles, metadata->>'estado_v' AS estado_v,
  count(*) FILTER (WHERE es_norma_vigente = true AND NOT (metadata ? 'rol')) AS primary_vigentes,
  count(*) FILTER (WHERE metadata->>'rol' = 'CONTEXT') AS context,
  count(*) FILTER (WHERE es_norma_vigente = false) AS derogados,
  count(*) FILTER (WHERE embedding IS NOT NULL) AS con_embedding,
  count(*) FILTER (WHERE encode(sha256(convert_to(contenido, 'UTF8')), 'hex') = hash_contenido) AS sha_ok
FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA16_RRGM_2020_01' GROUP BY metadata->>'estado_v';

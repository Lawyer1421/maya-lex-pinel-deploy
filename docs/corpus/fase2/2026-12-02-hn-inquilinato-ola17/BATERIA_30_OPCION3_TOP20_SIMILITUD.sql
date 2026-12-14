-- BATERIA 30 - OPCION 3 DEL AUDITOR - TOP-20 CON RANGO REAL Y SIMILITUD - PRODUCCION - SOLO LECTURA (un bloque DO que no escribe).
-- Corrige el defecto de las baterias ANTES/DESPUES: en ellas el alias `r(id, similarity, ord)` de `... WITH ORDINALITY` quedo desfasado
-- (la funcion devuelve 8 columnas: id, contenido, num_articulo, fuente, fuente_tipo, jurisdiccion, es_norma_vigente, similarity), asi que `ord`
-- era `num_articulo` y las listas salieron ordenadas por articulo (texto), no por rango de retorno. Los CONJUNTOS de ids no se ven afectados.
-- Aqui el alias lleva las 8 columnas + `ord` (rango real 1..20 en el orden devuelto por la funcion) y `similarity` es la real.
-- ESCENARIO A: llamadas reales a buscar_biblioteca_v2 (..., 20, true) y buscar_biblioteca_v3 (..., 20, true, 'HN'), 5 pasadas por consulta.
-- ESCENARIO B (contrafactual): REPLICA INLINE de la consulta de cada funcion (mismo filtro, mismo ORDER BY ... LIMIT 20, MISMO INDICE HNSW) con
--   `AND b.ingest_batch IS DISTINCT FROM 'OLA17_LI_1966_01'`; es decir, el lote se EXCLUYE POST-FILTRO sobre el indice que si lo contiene (los
--   nodos del lote siguen en el grafo HNSW): no reproduce bit a bit el estado previo a la carga, que el escenario C comprueba solo para la replica.
--   v3: se fijan hnsw.iterative_scan=relaxed_order y hnsw.max_scan_tuples=10000 (los de su proconfig) con set_config LOCAL y se restauran.
-- ESCENARIO C (fidelidad de la replica): la misma replica SIN exclusion, 1 pasada; debe coincidir con A (ids y orden).
-- ESCENARIO E (verdad exacta, sin indice): top-30 por distancia exacta (`ORDER BY (distancia) + 0`, secuencial) sobre las filas vigentes,
--   CON y SIN el lote, solo para las 4 consultas afectadas.
-- MODO (constante `modo`; el cuerpo es identico en los cuatro archivos y solo cambia esa linea, para que cada salida quepa en el limite del cliente):
--   RESUMEN (las 30 consultas, escenarios A/B/C: una fila compacta por consulta y funcion + detalle solo de las que cambian) / DETALLE (listas A y B de las 4 consultas afectadas) / EXACTO (escenario E) / ATRIBUTOS (atributos de las filas de esas listas).
-- Los set_config(..., true) son LOCAL a la transaccion y el bloque termina con un error deliberado: no se escribe nada.
DO $do$
DECLARE
  qs text[] := ARRAY[
    'OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:15','OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:101','OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:14',
    'mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a','mayalex_normativos:01_PENAL_7a02f00a_0174_doc_a290f50e','mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2',
    'mayalex_normativos:cpc_comentado_art0196_comentario_c3','mayalex_normativos:cpc_comentado_art0256_comentario_c0','OLA4_CC_2014_01:CODIGO_CIVIL:1879',
    'OLA5_CF_2023_01:CODIGO_FAMILIA:120-A','OLA5_CF_2023_01:CODIGO_FAMILIA:175','OLA5_CF_2023_01:CODIGO_FAMILIA:196',
    'mayalex_normativos:reglamento_notariado_2012_a17','OLA10_NOT_2006_01:LEY_NOTARIADO:28','OLA10_NOT_2006_01:LEY_NOTARIADO:45',
    'OLA7_CT_2023_01:CODIGO_TRABAJO:218','OLA7_CT_2023_01:CODIGO_TRABAJO:654','OLA7_CT_2023_01:CODIGO_TRABAJO:780',
    'OLA11_ADOP_2019_01:LEY_ADOPCIONES:14','OLA11_ADOP_2019_01:LEY_ADOPCIONES:55','OLA11_ADOP_2019_01:LEY_ADOPCIONES:62',
    'OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:116','OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:155','OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:66',
    'OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202','OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38','OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78',
    'A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37','OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:193','OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:21'
  ];
  det_q text[] := ARRAY['OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:14','OLA4_CC_2014_01:CODIGO_CIVIL:1879','OLA7_CT_2023_01:CODIGO_TRABAJO:780','OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38'];
  modo constant text := 'RESUMEN';
  fns text[] := ARRAY['v2','v3'];
  excl constant text := ' AND b.ingest_batch IS DISTINCT FROM ''OLA17_LI_1966_01''';
  q text; fn text; emb vector; p int;
  sql_a text; sql_rep text; sql_b text; sql_c text; sql_e text;
  ids text[]; sims float8[]; idsA text[]; simsA float8[]; idsB text[]; simsB float8[]; idsC text[]; stA boolean; stB boolean;
  it0 text; mx0 text; perd jsonb; nuev jsonb; resumen jsonb := '[]'::jsonb; cambios jsonb := '[]'::jsonb; det jsonb := '{}'::jsonb; dq jsonb; ids_det text[] := '{}'; attrs jsonb; estado jsonb;
  ea text[]; es_ text[]; eb text[]; ebs float8[]; ea_s float8[]; r jsonb;
BEGIN
  SET LOCAL statement_timeout = '300s';
  PERFORM count(*) FROM (SELECT 1 FROM public.biblioteca_vectores ORDER BY embedding <=> (SELECT embedding FROM public.biblioteca_vectores WHERE id = qs[1]) LIMIT 1) s; -- carga las GUC de pgvector
  it0 := coalesce(current_setting('hnsw.iterative_scan', true), 'off'); mx0 := coalesce(current_setting('hnsw.max_scan_tuples', true), '20000');
  estado := jsonb_build_object('ts_servidor', now(), 'hnsw_iterative_scan_sesion', it0, 'hnsw_max_scan_tuples_sesion', mx0,
    'total_filas', (SELECT count(*) FROM public.biblioteca_vectores),
    'filas_ola17', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA17_LI_1966_01'),
    'filas_ola18', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA18_JCA_1987_01'),
    'md5_v2', (SELECT md5(prosrc) FROM pg_proc WHERE proname = 'buscar_biblioteca_v2'),
    'md5_v3', (SELECT md5(prosrc) FROM pg_proc WHERE proname = 'buscar_biblioteca_v3'),
    'feature_flags_filas', (SELECT count(*) FROM public.feature_flags),
    'huella_feature_flags_md5', (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags));
  FOREACH q IN ARRAY CASE WHEN modo = 'RESUMEN' THEN qs ELSE det_q END LOOP
    emb := (SELECT embedding FROM public.biblioteca_vectores WHERE id = q);
    dq := '{}'::jsonb;
    FOREACH fn IN ARRAY CASE WHEN modo = 'EXACTO' THEN '{}'::text[] ELSE fns END LOOP
      IF fn = 'v2' THEN
        sql_a := 'SELECT array_agg(r.id ORDER BY r.ord), array_agg(r.similarity ORDER BY r.ord) FROM public.buscar_biblioteca_v2($1, ''mayalex_normativos'', NULL, 20, true) WITH ORDINALITY AS r(id, contenido, num_articulo, fuente, fuente_tipo, jurisdiccion, es_norma_vigente, similarity, ord)';
        sql_rep := 'SELECT array_agg(t.id ORDER BY t.d), array_agg((1 - t.d)::float8 ORDER BY t.d) FROM (SELECT b.id, b.embedding <=> $1 AS d FROM public.biblioteca_vectores b WHERE b.coleccion = ''mayalex_normativos'' AND b.es_norma_vigente = true AND b.revision_pendiente = false%s ORDER BY b.embedding <=> $1 LIMIT 20) t';
      ELSE
        sql_a := 'SELECT array_agg(r.id ORDER BY r.ord), array_agg(r.similarity ORDER BY r.ord) FROM public.buscar_biblioteca_v3($1, ''mayalex_normativos'', NULL, 20, true, ''HN'') WITH ORDINALITY AS r(id, contenido, num_articulo, fuente, fuente_tipo, jurisdiccion, es_norma_vigente, similarity, ord)';
        sql_rep := 'WITH c AS MATERIALIZED (SELECT b.id, b.embedding <=> $1 AS d FROM public.biblioteca_vectores b WHERE b.coleccion = ''mayalex_normativos'' AND b.jurisdiccion = ''HN'' AND b.es_norma_vigente = true AND b.revision_pendiente = false%s ORDER BY b.embedding <=> $1 LIMIT 20) SELECT array_agg(c.id ORDER BY c.d + 0, c.id), array_agg((1 - c.d)::float8 ORDER BY c.d + 0, c.id) FROM c';
      END IF;
      sql_b := format(sql_rep, excl); sql_c := format(sql_rep, '');
      -- A: funcion real, 5 pasadas
      stA := true;
      FOR p IN 1..5 LOOP
        EXECUTE sql_a INTO ids, sims USING emb;
        IF p = 1 THEN idsA := ids; simsA := sims; ELSIF ids IS DISTINCT FROM idsA OR sims IS DISTINCT FROM simsA THEN stA := false; END IF;
      END LOOP;
      -- B y C: replica inline (con la configuracion HNSW de la funcion)
      IF fn = 'v3' THEN PERFORM set_config('hnsw.iterative_scan', 'relaxed_order', true); PERFORM set_config('hnsw.max_scan_tuples', '10000', true); END IF;
      stB := true;
      FOR p IN 1..5 LOOP
        EXECUTE sql_b INTO ids, sims USING emb;
        IF p = 1 THEN idsB := ids; simsB := sims; ELSIF ids IS DISTINCT FROM idsB OR sims IS DISTINCT FROM simsB THEN stB := false; END IF;
      END LOOP;
      EXECUTE sql_c INTO idsC, sims USING emb;
      PERFORM set_config('hnsw.iterative_scan', it0, true); PERFORM set_config('hnsw.max_scan_tuples', mx0, true);
      perd := (SELECT coalesce(jsonb_agg(jsonb_build_array(t.rk, t.id, round(t.sm::numeric, 5)) ORDER BY t.rk), '[]'::jsonb) FROM unnest(idsB, simsB) WITH ORDINALITY AS t(id, sm, rk) WHERE NOT (t.id = ANY(coalesce(idsA, '{}'))));
      nuev := (SELECT coalesce(jsonb_agg(jsonb_build_array(t.rk, t.id, round(t.sm::numeric, 5)) ORDER BY t.rk), '[]'::jsonb) FROM unnest(idsA, simsA) WITH ORDINALITY AS t(id, sm, rk) WHERE NOT (t.id = ANY(coalesce(idsB, '{}'))));
      -- fila compacta por consulta/funcion: [n.o de consulta (1..30), funcion, nA, nB, estables en 5 pasadas (A y B), replica C igual a A, filas del lote en A, md5(orden A)[1..8], md5(orden B)[1..8]]
      resumen := resumen || jsonb_build_array(jsonb_build_array(array_position(qs, q), fn, coalesce(cardinality(idsA), 0), coalesce(cardinality(idsB), 0), (stA AND stB), (idsC IS NOT DISTINCT FROM idsA),
        (SELECT count(*) FROM unnest(idsA) x WHERE x LIKE 'OLA17_LI_1966_01:%'), left(md5(array_to_string(idsA, ',')), 8), left(md5(array_to_string(idsB, ',')), 8)));
      IF jsonb_array_length(perd) > 0 OR jsonb_array_length(nuev) > 0 OR NOT stA OR NOT stB OR idsC IS DISTINCT FROM idsA THEN
        cambios := cambios || jsonb_build_object('q', q, 'fn', fn, 'sale_al_incluir_lote_[rangoB,id,simB]', perd, 'entra_al_incluir_lote_[rangoA,id,simA]', nuev, 'estable_A', stA, 'estable_B', stB, 'replica_igual_A', (idsC IS NOT DISTINCT FROM idsA));
      END IF;
      IF modo <> 'RESUMEN' THEN
        dq := dq || jsonb_build_object(fn, jsonb_build_object(
          'A', (SELECT jsonb_agg(jsonb_build_array(t.rk, t.id, round(t.sm::numeric, 5)) ORDER BY t.rk) FROM unnest(idsA, simsA) WITH ORDINALITY AS t(id, sm, rk)),
          'B', (SELECT jsonb_agg(jsonb_build_array(t.rk, t.id, round(t.sm::numeric, 5)) ORDER BY t.rk) FROM unnest(idsB, simsB) WITH ORDINALITY AS t(id, sm, rk))));
        ids_det := ids_det || coalesce(idsA, '{}') || coalesce(idsB, '{}');
      END IF;
    END LOOP;
    IF modo IN ('EXACTO','ATRIBUTOS') THEN
      sql_e := 'SELECT array_agg(t.id ORDER BY t.d, t.id), array_agg((1 - t.d)::float8 ORDER BY t.d, t.id) FROM (SELECT b.id, (b.embedding <=> $1) + 0 AS d FROM public.biblioteca_vectores b WHERE b.coleccion = ''mayalex_normativos'' AND b.es_norma_vigente = true AND b.revision_pendiente = false%s ORDER BY (b.embedding <=> $1) + 0, b.id LIMIT 30) t';
      EXECUTE format(sql_e, '') INTO ea, ea_s USING emb;
      EXECUTE format(sql_e, excl) INTO eb, ebs USING emb;
      dq := dq || jsonb_build_object(
        'E_con_lote', (SELECT jsonb_agg(jsonb_build_array(t.rk, t.id, round(t.sm::numeric, 5)) ORDER BY t.rk) FROM unnest(ea, ea_s) WITH ORDINALITY AS t(id, sm, rk)),
        'E_sin_lote', (SELECT jsonb_agg(jsonb_build_array(t.rk, t.id, round(t.sm::numeric, 5)) ORDER BY t.rk) FROM unnest(eb, ebs) WITH ORDINALITY AS t(id, sm, rk)));
      ids_det := ids_det || ea || eb;
    END IF;
    IF modo <> 'RESUMEN' THEN det := det || jsonb_build_object(q, dq); END IF;
  END LOOP;
  IF modo = 'ATRIBUTOS' THEN
    attrs := (WITH x AS (SELECT b.id, b.instrumento_id, b.ingest_batch, b.num_articulo, b.metadata->>'rol' AS rol, b.es_norma_vigente AS v, b.metadata->'elegible_primary' AS ep, b.metadata->>'desplazado_por' AS dp,
        jsonb_build_array(b.fuente, b.fuente_tipo, b.jurisdiccion, b.materia, b.coleccion, b.metadata->>'norm_id', b.metadata->>'documento_origen', b.metadata->>'sub_tipo', b.metadata->>'tipo_fuente') AS tup
      FROM public.biblioteca_vectores b WHERE b.id = ANY(ids_det)),
      d AS (SELECT s.tup, row_number() OVER (ORDER BY s.tup::text) AS k FROM (SELECT DISTINCT x.tup FROM x) s)
      SELECT jsonb_build_object('tuplas_[fuente,fuente_tipo,jurisdiccion,materia,coleccion,norm_id,documento_origen,sub_tipo,tipo_fuente]', (SELECT jsonb_agg(d.tup ORDER BY d.k) FROM d),
        'filas_id:[k_tupla,instrumento_id,lote,articulo,rol,es_norma_vigente,elegible_primary,desplazado_por]', (SELECT jsonb_object_agg(x.id, jsonb_build_array(d.k, x.instrumento_id, x.ingest_batch, x.num_articulo, x.rol, x.v, x.ep, x.dp)) FROM x JOIN d ON d.tup = x.tup)));
  END IF;
  r := CASE modo
    WHEN 'RESUMEN' THEN jsonb_build_object('modo', modo, 'estado', estado, 'filas', resumen, 'cambios', cambios)
    WHEN 'DETALLE' THEN jsonb_build_object('modo', modo, 'ts_servidor', now(), 'detalle', (SELECT jsonb_object_agg(k, jsonb_build_object('v2', v->'v2', 'v3', v->'v3')) FROM jsonb_each(det) AS e(k, v)))
    WHEN 'EXACTO' THEN jsonb_build_object('modo', modo, 'ts_servidor', now(), 'exacto', (SELECT jsonb_object_agg(k, jsonb_build_object('E_con_lote', v->'E_con_lote', 'E_sin_lote', v->'E_sin_lote')) FROM jsonb_each(det) AS e(k, v)))
    ELSE jsonb_build_object('modo', modo, 'ts_servidor', now(), 'atributos', attrs) END;
  RAISE EXCEPTION 'OPCION3_JSON %', r::text;
END $do$;

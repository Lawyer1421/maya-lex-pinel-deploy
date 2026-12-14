-- DIAGNOSTICO DE INDICE HNSW Y hnsw.ef_search - OLA 17 - PRODUCCION (thgrhueckkjdutjvcufp) - SOLO LECTURA
-- Cada bloque se ejecuto como una llamada independiente: BEGIN READ ONLY; [SET LOCAL]; un SELECT; COMMIT;
-- Solo SET LOCAL y SELECT: cero bloques DO, cero escrituras. Cada bloque confirma en la misma transaccion now(), transaction_read_only,
-- total de filas, md5(prosrc) de v2 y v3 y la huella de feature_flags.
-- Los cuatro bloques no se pueden unir en una sola llamada porque el cliente devuelve solo el resultado de la ultima sentencia.

-- ===== BLOQUE D1: estadisticas de tabla e indices =====
BEGIN READ ONLY;
SELECT jsonb_build_object(
 'bloque','D1_ESTADISTICAS',
 'now', now(), 'transaction_read_only', current_setting('transaction_read_only'),
 'hnsw_ef_search_sesion', current_setting('hnsw.ef_search', true),
 'total_filas', (SELECT count(*) FROM public.biblioteca_vectores),
 'filas_ola17', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA17_LI_1966_01'),
 'md5_v2', (SELECT md5(prosrc) FROM pg_proc WHERE proname='buscar_biblioteca_v2'),
 'md5_v3', (SELECT md5(prosrc) FROM pg_proc WHERE proname='buscar_biblioteca_v3'),
 'feature_flags_filas', (SELECT count(*) FROM public.feature_flags),
 'feature_flags_huella', (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags),
 'tabla', (SELECT to_jsonb(t) FROM (SELECT relname, last_vacuum, last_autovacuum, last_analyze, last_autoanalyze, n_tup_ins, n_tup_upd, n_tup_del, n_live_tup, n_dead_tup, vacuum_count, autovacuum_count, analyze_count, autoanalyze_count FROM pg_stat_user_tables WHERE schemaname='public' AND relname='biblioteca_vectores') t),
 'indices', (SELECT jsonb_agg(to_jsonb(i) ORDER BY i.indexrelname) FROM (SELECT s.indexrelname, s.idx_scan, s.idx_tup_read, s.idx_tup_fetch, pg_relation_size(s.indexrelid) AS bytes, left(pg_get_indexdef(s.indexrelid), 160) AS def FROM pg_stat_all_indexes s WHERE s.schemaname='public' AND s.relname='biblioteca_vectores') i),
 'reloptions_indices_hnsw', (SELECT jsonb_agg(jsonb_build_object('idx', c.relname, 'reloptions', c.reloptions)) FROM pg_class c JOIN pg_index x ON x.indexrelid=c.oid WHERE x.indrelid='public.biblioteca_vectores'::regclass AND c.reloptions IS NOT NULL),
 'ventana_utc', jsonb_build_array('2026-12-09 23:13:00+00','2026-12-09 23:58:00+00'),
 'ultimo_por_tipo_en_ventana', (SELECT jsonb_build_object('last_vacuum', last_vacuum BETWEEN timestamptz '2026-12-09 23:13:00+00' AND timestamptz '2026-12-09 23:58:00+00', 'last_autovacuum', last_autovacuum BETWEEN timestamptz '2026-12-09 23:13:00+00' AND timestamptz '2026-12-09 23:58:00+00', 'last_analyze', last_analyze BETWEEN timestamptz '2026-12-09 23:13:00+00' AND timestamptz '2026-12-09 23:58:00+00', 'last_autoanalyze', last_autoanalyze BETWEEN timestamptz '2026-12-09 23:13:00+00' AND timestamptz '2026-12-09 23:58:00+00') FROM pg_stat_user_tables WHERE schemaname='public' AND relname='biblioteca_vectores')
)::text AS salida;
COMMIT;

-- ===== BLOQUE D2: buscar_biblioteca_v2, consulta CC:1879, ef_search por defecto =====
BEGIN READ ONLY;
SELECT jsonb_build_object(
 'bloque','D2_EFSEARCH_DEFECTO','now', now(), 'transaction_read_only', current_setting('transaction_read_only'), 'hnsw_ef_search', current_setting('hnsw.ef_search', true),
 'total_filas', (SELECT count(*) FROM public.biblioteca_vectores),
 'md5_v2', (SELECT md5(prosrc) FROM pg_proc WHERE proname='buscar_biblioteca_v2'), 'md5_v3', (SELECT md5(prosrc) FROM pg_proc WHERE proname='buscar_biblioteca_v3'),
 'feature_flags_filas', (SELECT count(*) FROM public.feature_flags),
 'feature_flags_huella', (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags),
 'v2_CC1879', (SELECT jsonb_agg(jsonb_build_array(r.ord, regexp_replace(r.id, '^[^:]+:', ''), round(r.similarity::numeric, 5)) ORDER BY r.ord) FROM public.buscar_biblioteca_v2((SELECT embedding FROM public.biblioteca_vectores WHERE id = 'OLA4_CC_2014_01:CODIGO_CIVIL:1879'), 'mayalex_normativos', NULL, 20, true) WITH ORDINALITY AS r(id, contenido, num_articulo, fuente, fuente_tipo, jurisdiccion, es_norma_vigente, similarity, ord))
)::text AS salida;
COMMIT;

-- ===== BLOQUE D3: igual que D2 con SET LOCAL hnsw.ef_search = 100 (la etiqueta del bloque cambia a D3_EFSEARCH_100) =====
BEGIN READ ONLY;
SET LOCAL hnsw.ef_search = 100;
SELECT jsonb_build_object(
 'bloque','D3_EFSEARCH_100','now', now(), 'transaction_read_only', current_setting('transaction_read_only'), 'hnsw_ef_search', current_setting('hnsw.ef_search', true),
 'total_filas', (SELECT count(*) FROM public.biblioteca_vectores),
 'md5_v2', (SELECT md5(prosrc) FROM pg_proc WHERE proname='buscar_biblioteca_v2'), 'md5_v3', (SELECT md5(prosrc) FROM pg_proc WHERE proname='buscar_biblioteca_v3'),
 'feature_flags_filas', (SELECT count(*) FROM public.feature_flags),
 'feature_flags_huella', (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags),
 'v2_CC1879', (SELECT jsonb_agg(jsonb_build_array(r.ord, regexp_replace(r.id, '^[^:]+:', ''), round(r.similarity::numeric, 5)) ORDER BY r.ord) FROM public.buscar_biblioteca_v2((SELECT embedding FROM public.biblioteca_vectores WHERE id = 'OLA4_CC_2014_01:CODIGO_CIVIL:1879'), 'mayalex_normativos', NULL, 20, true) WITH ORDINALITY AS r(id, contenido, num_articulo, fuente, fuente_tipo, jurisdiccion, es_norma_vigente, similarity, ord))
)::text AS salida;
COMMIT;

-- ===== BLOQUE D4: igual que D3 con SET LOCAL hnsw.ef_search = 200 (la etiqueta del bloque cambia a D4_EFSEARCH_200) =====
BEGIN READ ONLY;
SET LOCAL hnsw.ef_search = 200;
SELECT jsonb_build_object(
 'bloque','D4_EFSEARCH_200','now', now(), 'transaction_read_only', current_setting('transaction_read_only'), 'hnsw_ef_search', current_setting('hnsw.ef_search', true),
 'total_filas', (SELECT count(*) FROM public.biblioteca_vectores),
 'md5_v2', (SELECT md5(prosrc) FROM pg_proc WHERE proname='buscar_biblioteca_v2'), 'md5_v3', (SELECT md5(prosrc) FROM pg_proc WHERE proname='buscar_biblioteca_v3'),
 'feature_flags_filas', (SELECT count(*) FROM public.feature_flags),
 'feature_flags_huella', (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags),
 'v2_CC1879', (SELECT jsonb_agg(jsonb_build_array(r.ord, regexp_replace(r.id, '^[^:]+:', ''), round(r.similarity::numeric, 5)) ORDER BY r.ord) FROM public.buscar_biblioteca_v2((SELECT embedding FROM public.biblioteca_vectores WHERE id = 'OLA4_CC_2014_01:CODIGO_CIVIL:1879'), 'mayalex_normativos', NULL, 20, true) WITH ORDINALITY AS r(id, contenido, num_articulo, fuente, fuente_tipo, jurisdiccion, es_norma_vigente, similarity, ord))
)::text AS salida;
COMMIT;

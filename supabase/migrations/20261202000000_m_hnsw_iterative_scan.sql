-- ═══════════════════════════════════════════════════════════════════════════
-- 20261202000000_m_hnsw_iterative_scan.sql  (C.3.1 — acotada SOLO a buscar_biblioteca_v3)
--
-- Corrección M-HNSW: buscar_biblioteca_v3 recorre el índice HNSW de forma iterativa
-- (pgvector 0.8.0, hnsw.iterative_scan = relaxed_order) hasta llenar el LIMIT con filas
-- que pasan los filtros, con el tope explícito hnsw.max_scan_tuples = 10000.
--
-- ALCANCE (dictamen del Auditor DevOps, 8-dic-2026, Camino C.3): esta migración actúa
-- EXCLUSIVAMENTE sobre public.buscar_biblioteca_v3. buscar_biblioteca_v2 NO se toca: ni se
-- recrea ni cambia su proconfig. La aplicación del 8-dic-2026 mostró que, con el tope de
-- 10000, v2 llega a p95 752,6 ms (cola: docs/retrieval/aplicacion-2026-12-08/), mientras v3
-- queda en p95 109,6 ms con 20/20 resultados. v2 sigue sirviendo todo el tráfico actual
-- (flag_multi_jurisdiccion_v3 sin fila = apagado); su cola es el ticket C.3.3.
--
-- SOLO SE VERSIONA. No aplicar en staging (aicakncgtuiiuomflkqj) ni en producción
-- (thgrhueckkjdutjvcufp) sin autorización escrita del CLO posterior a la auditoría del
-- Auditor DevOps. Rollback:
-- supabase/rollbacks/20261202000000_m_hnsw_iterative_scan_rollback.sql
--
-- Qué cambia y qué no:
--   * Los parámetros van como cláusula SET de la función (no SET LOCAL en el cuerpo):
--     PostgreSQL los fija al entrar y los restaura al salir, así que no se filtran a
--     la transacción del llamador.
--   * Filtros idénticos: coleccion, materia, vigencia, revision_pendiente = false y
--     jurisdiccion. Tope idéntico: LIMIT least(limite, 20).
--   * relaxed_order puede emitir los vecinos ligeramente desordenados; el CTE
--     MATERIALIZED los reordena por distancia exacta (ORDER BY distancia + 0: el «+ 0»
--     impide que PostgreSQL 17+ omita el Sort heredando el orden del CTE) con
--     desempate estable por id.
--   * Firma, tipo de retorno, volatilidad (STABLE), SECURITY INVOKER, search_path
--     (public, pg_temp) y permisos de v3: sin cambios (sin EXECUTE para anon).
--   * Sin DDL de tablas o índices, sin escrituras de datos. resolver_articulo_exacto
--     no se toca (no usa vectores).
--
-- Falla cerrado si: pgvector < 0.8.0 (sin iterative_scan el SET no tendría efecto
-- o fallaría), si v3 no está en una variante conocida (md5 de prosrc), o si al final v2
-- cambió de cuerpo o de proconfig respecto de como estaba al empezar (garantía de «v2 intacta»).
-- Idempotente: sobre una base que ya tiene esta versión de v3, la reescribe igual.
--
-- Carga de pgvector: el bloque DO inicial ejecuta PERFORM '[1,2,3]'::vector para que hnsw.* exista como parámetro conocido cuando se
-- ejecuta el CREATE OR REPLACE FUNCTION (ver el comentario en el bloque). No cambia ningún cuerpo de función ni md5(prosrc).
-- ═══════════════════════════════════════════════════════════════════════════

BEGIN;

DO $pre$
DECLARE v text; b3 text;
BEGIN
  SELECT extversion INTO v FROM pg_extension WHERE extname = 'vector';
  IF v IS NULL OR string_to_array(split_part(v, '-', 1), '.')::int[] < ARRAY[0, 8, 0] THEN
    RAISE EXCEPTION 'M-HNSW: pgvector % no admite hnsw.iterative_scan (requiere 0.8.0 o superior)', coalesce(v, 'ausente');
  END IF;
  -- Carga de la biblioteca de pgvector en ESTA sesión, dentro de esta transacción y antes del CREATE OR REPLACE FUNCTION.
  -- Sin ella, en una sesión nueva (p. ej. psql) hnsw.* es un parámetro desconocido y PostgreSQL 15+ exige superusuario o un GRANT SET ON
  -- PARAMETER para ponerlo como cláusula SET de una función: «permission denied to set parameter "hnsw.iterative_scan"» (rol postgres de
  -- Supabase, que no es superusuario). Con la biblioteca cargada son parámetros normales (context = user). No lee ni escribe tablas.
  PERFORM '[1,2,3]'::vector;
  SELECT md5(prosrc) INTO b3 FROM pg_proc WHERE oid = 'public.buscar_biblioteca_v3(vector, text, text, integer, boolean, text)'::regprocedure;
  -- v3: 20261125000000 (R1) LF · CRLF · esta migración LF · CRLF
  IF b3 NOT IN ('4392a97aebc5ae90860a8ed2caa8124e', 'df4381e86356e59ab2b52a61d5ff5a60', '014170b079719e734134dee986f7b28b', 'c7a49ac5cb5981bec105c6aed4e283cb') THEN
    RAISE EXCEPTION 'M-HNSW: buscar_biblioteca_v3 en estado desconocido (md5 prosrc %): revisar antes de aplicar', b3;
  END IF;
  -- Foto del estado de v2 (cuerpo + proconfig) en una variable de la transacción, para comprobar al final que NO cambió. No se exige un
  -- md5 concreto de v2: puede estar en el original o, en staging, en la variante de la primera versión de esta migración.
  PERFORM set_config('m_hnsw.v2_antes',
    (SELECT coalesce(md5(prosrc), 'sin-cuerpo') || '|' || coalesce(proconfig::text, '(sin proconfig)')
       FROM pg_proc WHERE oid = to_regprocedure('public.buscar_biblioteca_v2(vector, text, text, integer, boolean)')),
    true);
END
$pre$;

CREATE OR REPLACE FUNCTION public.buscar_biblioteca_v3(
  query_embedding vector,
  coleccion_filtro text,
  materia_filtro text DEFAULT NULL::text,
  limite integer DEFAULT 5,
  solo_norma_vigente boolean DEFAULT false,
  jurisdiccion_filtro text DEFAULT 'HN'
)
RETURNS TABLE(id text, contenido text, num_articulo text, fuente text, fuente_tipo text, jurisdiccion text, es_norma_vigente boolean, similarity double precision)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
SET hnsw.iterative_scan = 'relaxed_order'
SET hnsw.max_scan_tuples = '10000'
AS $function$
BEGIN
  IF jurisdiccion_filtro IS NULL OR jurisdiccion_filtro NOT IN ('HN', 'SV', 'GT', 'CR', 'NI', 'PA') THEN
    RAISE EXCEPTION 'buscar_biblioteca_v3: jurisdiccion_filtro inválida: %', coalesce(quote_literal(jurisdiccion_filtro), 'NULL')
      USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  WITH candidatos AS MATERIALIZED (
    SELECT b.id, b.contenido, b.num_articulo, b.fuente,
           b.fuente_tipo, b.jurisdiccion, b.es_norma_vigente,
           b.embedding <=> query_embedding AS distancia
    FROM public.biblioteca_vectores b
    WHERE b.coleccion = coleccion_filtro
      AND b.jurisdiccion = jurisdiccion_filtro
      AND (materia_filtro IS NULL OR b.materia = materia_filtro)
      AND (NOT solo_norma_vigente OR b.es_norma_vigente = true)
      AND b.revision_pendiente = false
    ORDER BY b.embedding <=> query_embedding
    LIMIT least(limite, 20)
  )
  SELECT c.id, c.contenido, c.num_articulo, c.fuente,
         c.fuente_tipo, c.jurisdiccion, c.es_norma_vigente,
         (1 - c.distancia)::double precision
  FROM candidatos c
  ORDER BY c.distancia + 0, c.id;
END;
$function$;

REVOKE ALL ON FUNCTION public.buscar_biblioteca_v3(vector, text, text, integer, boolean, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.buscar_biblioteca_v3(vector, text, text, integer, boolean, text) TO service_role;

DO $post$
DECLARE c3 text[]; v2_despues text;
BEGIN
  IF (SELECT md5(prosrc) FROM pg_proc WHERE oid = 'public.buscar_biblioteca_v3(vector, text, text, integer, boolean, text)'::regprocedure)
     NOT IN ('014170b079719e734134dee986f7b28b', 'c7a49ac5cb5981bec105c6aed4e283cb') THEN
    RAISE EXCEPTION 'postcondición M-HNSW: buscar_biblioteca_v3 no quedó con el cuerpo del repo';
  END IF;
  SELECT proconfig INTO c3 FROM pg_proc WHERE oid = 'public.buscar_biblioteca_v3(vector, text, text, integer, boolean, text)'::regprocedure;
  IF NOT (c3 @> ARRAY['search_path=public, pg_temp', 'hnsw.iterative_scan=relaxed_order', 'hnsw.max_scan_tuples=10000']) THEN
    RAISE EXCEPTION 'postcondición M-HNSW: faltan search_path o los parámetros hnsw de buscar_biblioteca_v3 (%)', c3;
  END IF;
  IF has_function_privilege('anon', 'public.buscar_biblioteca_v3(vector, text, text, integer, boolean, text)', 'execute') THEN
    RAISE EXCEPTION 'postcondición M-HNSW: anon no debe poder ejecutar buscar_biblioteca_v3';
  END IF;
  -- v2 intacta: mismo cuerpo y mismo proconfig que al empezar la transacción.
  SELECT coalesce(md5(prosrc), 'sin-cuerpo') || '|' || coalesce(proconfig::text, '(sin proconfig)') INTO v2_despues
    FROM pg_proc WHERE oid = to_regprocedure('public.buscar_biblioteca_v2(vector, text, text, integer, boolean)');
  IF v2_despues IS DISTINCT FROM current_setting('m_hnsw.v2_antes', true) THEN
    RAISE EXCEPTION 'postcondición M-HNSW: buscar_biblioteca_v2 cambió (antes %, después %)', current_setting('m_hnsw.v2_antes', true), v2_despues;
  END IF;
END
$post$;

COMMIT;

-- ── VALIDACIÓN POSTERIOR (solo lectura) ─────────────────────────────────────
-- select proname, md5(prosrc), proconfig from pg_proc where proname in ('buscar_biblioteca_v2', 'buscar_biblioteca_v3');
-- Re-medición: npx tsx scripts/retrieval/remedir-m-hnsw.ts (ver su cabecera; requiere autorización escrita).

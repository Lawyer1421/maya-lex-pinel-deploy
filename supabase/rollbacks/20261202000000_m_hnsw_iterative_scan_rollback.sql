-- Rollback de 20261202000000_m_hnsw_iterative_scan.sql: restituye buscar_biblioteca_v2 al cuerpo de
-- 20260925055249_revision_pendiente_instrumentos.sql y buscar_biblioteca_v3 al de 20261125000000_sincronizar_rpc_prod.sql,
-- sin cláusulas hnsw.* (CREATE OR REPLACE reemplaza proconfig entero). No toca datos, índices ni resolver_articulo_exacto.
-- Es la reversión de la función, distinta del paso 99 de las olas. Solo por orden expresa del CLO.

BEGIN;

DO $pre$
DECLARE b2 text; b3 text;
BEGIN
  SELECT md5(prosrc) INTO b2 FROM pg_proc WHERE oid = 'public.buscar_biblioteca_v2(vector, text, text, integer, boolean)'::regprocedure;
  SELECT md5(prosrc) INTO b3 FROM pg_proc WHERE oid = 'public.buscar_biblioteca_v3(vector, text, text, integer, boolean, text)'::regprocedure;
  -- M-HNSW LF · CRLF · original LF · CRLF (idempotente)
  IF b2 NOT IN ('d03fce83812c848e030f54525e938e59', '25df1faa180e8f2f25826acef69fb99f', 'ad99a36b16681b09dc5a4a9f054422d6', 'e95fd1648ac74a0ad16b63b6b803dcf1') THEN
    RAISE EXCEPTION 'rollback M-HNSW: buscar_biblioteca_v2 en estado desconocido (md5 prosrc %)', b2;
  END IF;
  IF b3 NOT IN ('014170b079719e734134dee986f7b28b', 'c7a49ac5cb5981bec105c6aed4e283cb', '4392a97aebc5ae90860a8ed2caa8124e', 'df4381e86356e59ab2b52a61d5ff5a60') THEN
    RAISE EXCEPTION 'rollback M-HNSW: buscar_biblioteca_v3 en estado desconocido (md5 prosrc %)', b3;
  END IF;
END
$pre$;

CREATE OR REPLACE FUNCTION public.buscar_biblioteca_v2(
  query_embedding vector,
  coleccion_filtro text,
  materia_filtro text DEFAULT NULL::text,
  limite integer DEFAULT 5,
  solo_norma_vigente boolean DEFAULT false
)
RETURNS TABLE(id text, contenido text, num_articulo text, fuente text, fuente_tipo text, jurisdiccion text, es_norma_vigente boolean, similarity double precision)
LANGUAGE sql
STABLE
AS $function$
  SELECT b.id, b.contenido, b.num_articulo, b.fuente,
         b.fuente_tipo, b.jurisdiccion, b.es_norma_vigente,
         1 - (b.embedding <=> query_embedding) AS similarity
  FROM biblioteca_vectores b
  WHERE b.coleccion = coleccion_filtro
    AND (materia_filtro IS NULL OR b.materia = materia_filtro)
    AND (NOT solo_norma_vigente OR b.es_norma_vigente = true)
    AND b.revision_pendiente = false
  ORDER BY b.embedding <=> query_embedding
  LIMIT least(limite, 20);
$function$;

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
AS $function$
BEGIN
  IF jurisdiccion_filtro IS NULL OR jurisdiccion_filtro NOT IN ('HN', 'SV', 'GT', 'CR', 'NI', 'PA') THEN
    RAISE EXCEPTION 'buscar_biblioteca_v3: jurisdiccion_filtro inválida: %', coalesce(quote_literal(jurisdiccion_filtro), 'NULL')
      USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  SELECT b.id, b.contenido, b.num_articulo, b.fuente,
         b.fuente_tipo, b.jurisdiccion, b.es_norma_vigente,
         (1 - (b.embedding <=> query_embedding))::double precision AS similarity
  FROM public.biblioteca_vectores b
  WHERE b.coleccion = coleccion_filtro
    AND b.jurisdiccion = jurisdiccion_filtro
    AND (materia_filtro IS NULL OR b.materia = materia_filtro)
    AND (NOT solo_norma_vigente OR b.es_norma_vigente = true)
    AND b.revision_pendiente = false
  ORDER BY b.embedding <=> query_embedding
  LIMIT least(limite, 20);
END;
$function$;

REVOKE ALL ON FUNCTION public.buscar_biblioteca_v3(vector, text, text, integer, boolean, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.buscar_biblioteca_v3(vector, text, text, integer, boolean, text) TO service_role;

DO $post$
BEGIN
  IF (SELECT md5(prosrc) FROM pg_proc WHERE oid = 'public.buscar_biblioteca_v2(vector, text, text, integer, boolean)'::regprocedure)
     NOT IN ('ad99a36b16681b09dc5a4a9f054422d6', 'e95fd1648ac74a0ad16b63b6b803dcf1') THEN
    RAISE EXCEPTION 'postcondición rollback M-HNSW: buscar_biblioteca_v2 no quedó con el cuerpo de 20260925055249';
  END IF;
  IF (SELECT md5(prosrc) FROM pg_proc WHERE oid = 'public.buscar_biblioteca_v3(vector, text, text, integer, boolean, text)'::regprocedure)
     NOT IN ('4392a97aebc5ae90860a8ed2caa8124e', 'df4381e86356e59ab2b52a61d5ff5a60') THEN
    RAISE EXCEPTION 'postcondición rollback M-HNSW: buscar_biblioteca_v3 no quedó con el cuerpo de 20261125000000';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname IN ('buscar_biblioteca_v2', 'buscar_biblioteca_v3')
             AND array_to_string(proconfig, ',') LIKE '%hnsw.%') THEN
    RAISE EXCEPTION 'postcondición rollback M-HNSW: quedan parámetros hnsw en las funciones';
  END IF;
END
$post$;

COMMIT;

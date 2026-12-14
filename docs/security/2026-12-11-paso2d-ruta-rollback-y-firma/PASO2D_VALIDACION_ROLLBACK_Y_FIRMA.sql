-- PASO 2D - VALIDACION DE LA RUTA AUDITADA DE ROLLBACK Y DE LA FIRMA (orden t1041u)
-- Cero conexiones a produccion y a staging. Todo el ensayo ocurre en un clúster PostgreSQL 17.12 desechable con pgvector 0.8.0 real, destruido al final.
-- El ejecutor (scripts/olas/ejecutar-sql.ts) se invoco con la variable de conexion del entorno apuntando al clúster local; su valor se omite de este archivo por higiene.

-- ORDEN: preparacion (00, 00a, 00b, 01, 01b, 02, 01c, 03) -> foto BASE -> variantes de manifiesto -> A. rechazos estaticos -> B. aplicar 3, 4a, 4b, 4c por el ejecutor
-- (modo normal) -> C. orden inverso violado contra el estado vivo -> D. gate de 360 V5 -> E. rollbacks 4c, 4b, 4a, 3 uno por corrida (con 3 derivas negativas del Rollback 3)
-- -> F. reaplicar las 4 migraciones -> G. busqueda con vector real -> destruccion. Las fotos comparan catalogo (ACL, proconfig, md5(prosrc), relacl, reloptions, pg_default_acl, rolcanlogin).

-- ----- script del ensayo: 00_roles_db.sql (roles y base) -----
SET client_min_messages = warning;
CREATE ROLE postgres NOSUPERUSER INHERIT CREATEROLE CREATEDB LOGIN REPLICATION BYPASSRLS;
CREATE ROLE authenticator NOSUPERUSER NOINHERIT NOCREATEROLE NOCREATEDB LOGIN NOREPLICATION NOBYPASSRLS;
CREATE ROLE anon NOLOGIN NOSUPERUSER INHERIT NOBYPASSRLS;
CREATE ROLE authenticated NOLOGIN NOSUPERUSER INHERIT NOBYPASSRLS;
CREATE ROLE service_role NOLOGIN NOSUPERUSER INHERIT BYPASSRLS;
GRANT anon, authenticated, service_role TO authenticator;
-- como en produccion: auditor_devops_ro lo crea supabase_admin y postgres solo tiene ADMIN OPTION (sin INHERIT ni SET)
CREATE ROLE auditor_devops_ro NOSUPERUSER INHERIT NOCREATEROLE NOCREATEDB LOGIN NOREPLICATION NOBYPASSRLS;
GRANT auditor_devops_ro TO postgres WITH ADMIN OPTION, INHERIT FALSE, SET FALSE;
CREATE DATABASE maya_lex_paso2d_desechable OWNER postgres TEMPLATE template0;

-- ----- script del ensayo: 00a_alias.sql (rol de conexion del ejecutor) -----
-- Rol de conexion del ejecutor en el clúster desechable: emula el usuario del pooler (postgres.<ref>), que en Supabase opera como postgres.
CREATE ROLE "postgres.thgrhueckkjdutjvcufp" LOGIN NOSUPERUSER INHERIT NOCREATEROLE NOCREATEDB;
GRANT postgres TO "postgres.thgrhueckkjdutjvcufp" WITH INHERIT TRUE, SET TRUE;
ALTER ROLE "postgres.thgrhueckkjdutjvcufp" SET role = 'postgres';

-- ----- script del ensayo: 00b_extension.sql (extension vector real) -----
-- ===== 00b · EXTENSION vector REAL (pgvector 0.8.0), en el esquema public como en produccion =====
CREATE EXTENSION vector WITH SCHEMA public;
SELECT extname, extversion, extnamespace::regnamespace::text AS esquema FROM pg_extension WHERE extname = 'vector';
SELECT extname, extversion FROM pg_extension WHERE extname = 'vector';
SELECT '[1,2,3]'::public.vector <=> '[3,2,1]'::public.vector AS distancia_coseno_prueba;

-- ----- script del ensayo: 01_schema.sql (estructura replicada de produccion (se ejecuta como postgres)) -----
-- ===== 01 · REPLICA DE LA ESTRUCTURA DE PRODUCCION (sin datos) EN BASE DESECHABLE =====
-- Fuente: metadatos de catalogo de produccion consultados en BEGIN READ ONLY (relacl, reloptions, RLS, pg_default_acl,
-- pg_roles, proacl, proconfig, prosrc exacto) y las definiciones archivadas en los PR #204-#208. No es un volcado pg_dump.
-- Las columnas de las tablas que no intervienen en las pruebas son marcadores minimos. El tipo public.vector es el REAL de pgvector 0.8.0.
SET client_min_messages = warning;
-- La extension vector REAL (v0.8.0) se crea en el paso 00b, en el esquema public como en produccion.
-- Tablas
CREATE TABLE public.biblioteca_vectores (id text primary key, coleccion text, materia text, contenido text, num_articulo text, fuente text, fuente_tipo text, jurisdiccion text, es_norma_vigente boolean, revision_pendiente boolean default false, metadata jsonb, embedding public.vector);
CREATE TABLE public.documentos_aprendizaje (id uuid primary key, estado_moderacion text);
CREATE TABLE public.luna_costos_diarios (dia date not null, plan text not null, gastado_micro bigint not null default 0, consultas bigint not null default 0, actualizado_en timestamptz not null default now(), primary key (dia, plan));

CREATE TABLE public.billing_duplicate_attempts (id int primary key);
CREATE TABLE public.billing_state_transitions (id int primary key);
CREATE TABLE public.billing_verification_attempts (id int primary key);
CREATE TABLE public.consultas (id int primary key);
CREATE TABLE public.feature_flags (flag_name text primary key, enabled boolean, allowed_emails text[], updated_at timestamptz, updated_by text);
CREATE TABLE public.paypal_events (id int primary key);
CREATE TABLE public.plantillas_juridicas (id uuid primary key, tipo_instrumento text, titulo text, contenido_plantilla text, variables jsonb, verificado_sin_pii boolean, embedding public.vector);
CREATE TABLE public.queries_log (id int primary key);
CREATE TABLE public.subscriptions (id int primary key);
CREATE TABLE public.vectores_conocimiento (id int primary key, contenido text, tipo_documento text, documento_id uuid, materia text, embedding public.vector);
CREATE VIEW public.v_biblio_posible_anon_erronea AS
 SELECT id,
    coleccion,
    materia,
    (metadata ->> 'tipo_fuente'::text) AS tipo_fuente_original,
    (metadata ->> 'archivo_src'::text) AS archivo_src,
    "left"(contenido, 200) AS muestra
   FROM biblioteca_vectores
  WHERE (((metadata ->> 'tipo_fuente'::text) = ANY (ARRAY['ley'::text, 'normativo_codigo'::text, 'codigo_base'::text])) AND (contenido ~ '\[(Cliente|Empresa)_An[oó]nimo|Tel[eé]fono_Oculto|Expediente_Anonimizado\]'::text));

ALTER TABLE public.billing_duplicate_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY p_service_role ON public.billing_duplicate_attempts FOR ALL TO service_role USING (true) WITH CHECK (true);
ALTER TABLE public.billing_state_transitions ENABLE ROW LEVEL SECURITY;
CREATE POLICY p_service_role ON public.billing_state_transitions FOR ALL TO service_role USING (true) WITH CHECK (true);
ALTER TABLE public.billing_verification_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY p_service_role ON public.billing_verification_attempts FOR ALL TO service_role USING (true) WITH CHECK (true);
ALTER TABLE public.consultas ENABLE ROW LEVEL SECURITY;
CREATE POLICY p_service_role ON public.consultas FOR ALL TO service_role USING (true) WITH CHECK (true);
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
CREATE POLICY p_service_role ON public.feature_flags FOR ALL TO service_role USING (true) WITH CHECK (true);
ALTER TABLE public.paypal_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY p_service_role ON public.paypal_events FOR ALL TO service_role USING (true) WITH CHECK (true);
ALTER TABLE public.plantillas_juridicas ENABLE ROW LEVEL SECURITY;
CREATE POLICY p_service_role ON public.plantillas_juridicas FOR ALL TO service_role USING (true) WITH CHECK (true);
ALTER TABLE public.queries_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY p_service_role ON public.queries_log FOR ALL TO service_role USING (true) WITH CHECK (true);
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY p_service_role ON public.subscriptions FOR ALL TO service_role USING (true) WITH CHECK (true);
ALTER TABLE public.vectores_conocimiento ENABLE ROW LEVEL SECURITY;
CREATE POLICY p_service_role ON public.vectores_conocimiento FOR ALL TO service_role USING (true) WITH CHECK (true);
ALTER TABLE public.biblioteca_vectores ENABLE ROW LEVEL SECURITY;
CREATE POLICY p_service_role ON public.biblioteca_vectores FOR ALL TO service_role USING (true) WITH CHECK (true);
ALTER TABLE public.feature_flags FORCE ROW LEVEL SECURITY;
ALTER TABLE public.luna_costos_diarios ENABLE ROW LEVEL SECURITY;
-- ACL exactas (relacl) como en produccion
REVOKE ALL ON TABLE public.billing_duplicate_attempts FROM PUBLIC, anon, authenticated, service_role; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.billing_duplicate_attempts TO anon; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.billing_duplicate_attempts TO authenticated; GRANT ALL ON TABLE public.billing_duplicate_attempts TO service_role;
REVOKE ALL ON TABLE public.billing_state_transitions FROM PUBLIC, anon, authenticated, service_role; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.billing_state_transitions TO anon; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.billing_state_transitions TO authenticated; GRANT ALL ON TABLE public.billing_state_transitions TO service_role;
REVOKE ALL ON TABLE public.billing_verification_attempts FROM PUBLIC, anon, authenticated, service_role; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.billing_verification_attempts TO anon; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.billing_verification_attempts TO authenticated; GRANT ALL ON TABLE public.billing_verification_attempts TO service_role;
REVOKE ALL ON TABLE public.consultas FROM PUBLIC, anon, authenticated, service_role; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.consultas TO anon; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.consultas TO authenticated; GRANT ALL ON TABLE public.consultas TO service_role;
REVOKE ALL ON TABLE public.paypal_events FROM PUBLIC, anon, authenticated, service_role; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.paypal_events TO anon; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.paypal_events TO authenticated; GRANT ALL ON TABLE public.paypal_events TO service_role;
REVOKE ALL ON TABLE public.plantillas_juridicas FROM PUBLIC, anon, authenticated, service_role; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.plantillas_juridicas TO anon; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.plantillas_juridicas TO authenticated; GRANT ALL ON TABLE public.plantillas_juridicas TO service_role;
REVOKE ALL ON TABLE public.queries_log FROM PUBLIC, anon, authenticated, service_role; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.queries_log TO anon; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.queries_log TO authenticated; GRANT ALL ON TABLE public.queries_log TO service_role;
REVOKE ALL ON TABLE public.subscriptions FROM PUBLIC, anon, authenticated, service_role; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.subscriptions TO anon; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.subscriptions TO authenticated; GRANT ALL ON TABLE public.subscriptions TO service_role;
REVOKE ALL ON TABLE public.vectores_conocimiento FROM PUBLIC, anon, authenticated, service_role; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.vectores_conocimiento TO anon; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.vectores_conocimiento TO authenticated; GRANT ALL ON TABLE public.vectores_conocimiento TO service_role;
REVOKE ALL ON TABLE public.feature_flags FROM PUBLIC, anon, authenticated, service_role; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.feature_flags TO anon; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.feature_flags TO authenticated; GRANT SELECT, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.feature_flags TO service_role; GRANT SELECT ON TABLE public.feature_flags TO auditor_devops_ro;
REVOKE ALL ON TABLE public.v_biblio_posible_anon_erronea FROM PUBLIC, anon, authenticated, service_role; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.v_biblio_posible_anon_erronea TO anon; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.v_biblio_posible_anon_erronea TO authenticated; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.v_biblio_posible_anon_erronea TO service_role;
REVOKE ALL ON TABLE public.luna_costos_diarios FROM PUBLIC, anon, authenticated, service_role; GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.luna_costos_diarios TO service_role;
REVOKE ALL ON TABLE public.biblioteca_vectores FROM PUBLIC, anon, authenticated, service_role; GRANT ALL ON TABLE public.biblioteca_vectores TO service_role;
-- Funciones con prosrc EXACTO de produccion (md5 verificado en 02)
CREATE FUNCTION public.buscar_biblioteca(query_embedding public.vector, coleccion_filtro text, materia_filtro text, limite integer)
 RETURNS TABLE(contenido text, num_articulo text, fuente text, similarity double precision) LANGUAGE sql STABLE AS $fn$
  select
    b.contenido,
    b.num_articulo,
    b.fuente,
    1 - (b.embedding <=> query_embedding) as similarity
  from biblioteca_vectores b
  where b.coleccion = coleccion_filtro
    and (materia_filtro is null or b.materia = materia_filtro)
  order by b.embedding <=> query_embedding
  limit least(limite, 20);
$fn$;
CREATE FUNCTION public.buscar_biblioteca_v2(query_embedding public.vector, coleccion_filtro text, materia_filtro text, limite integer, solo_norma_vigente boolean)
 RETURNS TABLE(id text, contenido text, num_articulo text, fuente text, fuente_tipo text, jurisdiccion text, es_norma_vigente boolean, similarity double precision) LANGUAGE sql STABLE AS $fn$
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
$fn$;
CREATE FUNCTION public.buscar_conocimiento_comunidad(query_embedding public.vector, materia_filtro text, tipo_filtro text, limite integer)
 RETURNS TABLE(contenido text, tipo_documento text, documento_id uuid, similarity double precision) LANGUAGE sql STABLE AS $fn$
  select
    v.contenido,
    v.tipo_documento,
    v.documento_id,
    1 - (v.embedding <=> query_embedding) as similarity
  from vectores_conocimiento v
  join documentos_aprendizaje d on d.id = v.documento_id
  where d.estado_moderacion = 'aprobado'
    and (materia_filtro is null or v.materia = materia_filtro)
    and (tipo_filtro    is null or v.tipo_documento = tipo_filtro)
  order by v.embedding <=> query_embedding
  limit least(limite, 20);
$fn$;
CREATE FUNCTION public.buscar_plantilla(query_embedding public.vector, tipo_filtro text, limite integer)
 RETURNS TABLE(id uuid, tipo_instrumento text, titulo text, contenido_plantilla text, variables jsonb, similarity double precision) LANGUAGE sql STABLE AS $fn$
  select
    p.id, p.tipo_instrumento, p.titulo, p.contenido_plantilla, p.variables,
    1 - (p.embedding <=> query_embedding) as similarity
  from plantillas_juridicas p
  where p.verificado_sin_pii = true
    and (tipo_filtro is null or p.tipo_instrumento = tipo_filtro)
  order by p.embedding <=> query_embedding
  limit least(limite, 10);
$fn$;
CREATE FUNCTION public.luna_liquidar_costo(p_dia date, p_plan text, p_delta_micro_usd bigint)
 RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $fn$
  update public.luna_costos_diarios
     set gastado_micro = greatest(0, gastado_micro + p_delta_micro_usd), actualizado_en = now()
   where dia = p_dia and plan = p_plan;
$fn$;
CREATE FUNCTION public.luna_reservar_costo(p_dia date, p_plan text, p_micro_usd bigint, p_tope_micro_usd bigint)
 RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
declare filas int;
begin
  if p_micro_usd < 0 or p_tope_micro_usd <= 0 or p_plan not in ('free','academico','premium') then return false; end if;
  insert into public.luna_costos_diarios (dia, plan) values (p_dia, p_plan) on conflict do nothing;
  update public.luna_costos_diarios
     set gastado_micro = gastado_micro + p_micro_usd, consultas = consultas + 1, actualizado_en = now()
   where dia = p_dia and plan = p_plan and gastado_micro + p_micro_usd <= p_tope_micro_usd;
  get diagnostics filas = row_count;
  return filas = 1;
end $fn$;
-- proacl como en produccion: luna_* y v3 solo postgres+service_role; buscar_biblioteca/_conocimiento/_plantilla con PUBLIC+service_role; v2 queda en NULL
REVOKE ALL ON FUNCTION public.luna_liquidar_costo(date, text, bigint) FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION public.luna_liquidar_costo(date, text, bigint) TO service_role;
REVOKE ALL ON FUNCTION public.luna_reservar_costo(date, text, bigint, bigint) FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION public.luna_reservar_costo(date, text, bigint, bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.buscar_biblioteca(public.vector, text, text, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.buscar_conocimiento_comunidad(public.vector, text, text, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.buscar_plantilla(public.vector, text, integer) TO service_role;

-- documentos_aprendizaje: ACL real NO consultada en produccion; ALL a service_role solo para que buscar_conocimiento_comunidad sea invocable en el ensayo
GRANT ALL ON TABLE public.documentos_aprendizaje TO service_role;

-- ----- script del ensayo: 01b_v3.sql (buscar_biblioteca_v3) -----
-- ===== 01b · buscar_biblioteca_v3 (se crea como superusuario por los SET hnsw.*; pgvector define esos GUC en produccion) y se traspasa a postgres =====
CREATE FUNCTION public.buscar_biblioteca_v3(query_embedding public.vector, coleccion_filtro text, materia_filtro text DEFAULT NULL::text, limite integer DEFAULT 5, solo_norma_vigente boolean DEFAULT false, jurisdiccion_filtro text DEFAULT 'HN')
 RETURNS TABLE(id text, contenido text, num_articulo text, fuente text, fuente_tipo text, jurisdiccion text, es_norma_vigente boolean, similarity double precision) LANGUAGE plpgsql STABLE
 SET search_path = public, pg_temp SET hnsw.iterative_scan = relaxed_order SET hnsw.max_scan_tuples = 10000 AS $fn$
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
$fn$;
ALTER FUNCTION public.buscar_biblioteca_v3(public.vector, text, text, integer, boolean, text) OWNER TO postgres;
SET ROLE postgres;
REVOKE ALL ON FUNCTION public.buscar_biblioteca_v3(public.vector, text, text, integer, boolean, text) FROM PUBLIC, anon, authenticated; GRANT EXECUTE ON FUNCTION public.buscar_biblioteca_v3(public.vector, text, text, integer, boolean, text) TO service_role;
RESET ROLE;

-- ----- script del ensayo: 02_defaults_acl_verify.sql (permisos por defecto) -----
-- ===== 02 · PERMISOS POR DEFECTO, ACL DE ESQUEMA Y VERIFICACION DE FIDELIDAD CONTRA PRODUCCION =====
SET client_min_messages = warning;
-- ACL del esquema public como en produccion
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role, auditor_devops_ro;
-- Permisos por defecto de supabase_admin (superusuario) en public
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO postgres, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO postgres, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres, anon, authenticated, service_role;
-- Permisos por defecto de postgres en public (se definen con el rol postgres)
SET ROLE postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres;
RESET ROLE;
\echo '--- fidelidad: pg_default_acl del esquema public (debe coincidir con produccion) ---'
SELECT defaclrole::regrole::text AS rol, defaclobjtype::text AS tipo, defaclacl::text AS acl FROM pg_default_acl WHERE defaclnamespace='public'::regnamespace ORDER BY 1,2;
\echo '--- fidelidad: ACL del esquema public ---'
SELECT nspowner::regrole::text AS dueno, nspacl::text AS acl FROM pg_namespace WHERE nspname='public';
\echo '--- fidelidad: md5(prosrc) de las 7 funciones (deben coincidir con produccion) ---'
SELECT proname, md5(prosrc) AS md5_prosrc FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname ~ '^(luna_|buscar_)' ORDER BY proname;

-- ----- script del ensayo: 01c_datos_prueba.sql (datos de prueba) -----
-- ===== 01c · filas minimas de prueba con embeddings reales (3 dimensiones), como postgres =====
SET ROLE postgres;
INSERT INTO public.biblioteca_vectores (id, coleccion, materia, contenido, num_articulo, fuente, fuente_tipo, jurisdiccion, es_norma_vigente, revision_pendiente, embedding) VALUES
 ('t1','x','civil','contenido uno','1','F','ley','HN',true,false,'[1,0,0]'),
 ('t2','x','civil','contenido dos','2','F','ley','HN',true,false,'[0,1,0]');
RESET ROLE;

-- ----- script del ensayo: 03_v5.sql (huella de 360 V5 para el gate) -----
-- Huella de produccion para el gate del ejecutor: 360 filas V5 de los lotes del 2026-11-21 (columna ingest_batch + metadata->>'estado_v').
SET ROLE postgres;
ALTER TABLE public.biblioteca_vectores ADD COLUMN ingest_batch text;
INSERT INTO public.biblioteca_vectores (id, coleccion, materia, contenido, num_articulo, fuente, fuente_tipo, jurisdiccion, es_norma_vigente, revision_pendiente, metadata, embedding, ingest_batch)
SELECT 'v5_' || g, 'x', 'civil', 'contenido v5 ' || g, g::text, 'F', 'ley', 'HN', true, false, '{"estado_v":"V5"}'::jsonb, '[0,0,1]',
       (ARRAY['A03_CODIGO_NINEZ_01','A04_D35_2013_01','PILOTO_D284_2013_01'])[1 + (g % 3)]
FROM generate_series(1, 360) g;
RESET ROLE;
SELECT count(*) AS filas_v5 FROM public.biblioteca_vectores WHERE ingest_batch IN ('A03_CODIGO_NINEZ_01','A04_D35_2013_01','PILOTO_D284_2013_01') AND metadata->>'estado_v' = 'V5';

-- ----- script del ensayo: foto.sql (foto de catalogo (ANTES/DESPUES)) -----
\pset format unaligned
\pset tuples_only on
\pset footer off
SELECT '## extension';
SELECT extname||' '||extversion||' esquema='||extnamespace::regnamespace::text FROM pg_extension WHERE extname='vector';
SELECT '## roles';
SELECT rolname||' login='||rolcanlogin||' super='||rolsuper||' createrole='||rolcreaterole||' createdb='||rolcreatedb||' bypassrls='||rolbypassrls||' inherit='||rolinherit FROM pg_roles WHERE rolname IN ('supabase_admin','postgres','authenticator','anon','authenticated','service_role','auditor_devops_ro') ORDER BY rolname;
SELECT '## funciones (proowner | proacl ordenado | proconfig | prosecdef | md5(prosrc))';
SELECT p.proname||'('||pg_get_function_identity_arguments(p.oid)||') owner='||p.proowner::regrole::text||' acl='||coalesce((SELECT string_agg(x::text, ',' ORDER BY x::text) FROM unnest(coalesce(p.proacl, acldefault('f', p.proowner))) x),'NULL')||' config='||coalesce(p.proconfig::text,'NULL')||' secdef='||p.prosecdef||' md5='||md5(p.prosrc) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace AND p.proname ~ '^(luna_|buscar_)' ORDER BY p.proname, p.oid;
SELECT '## proacl literal NULL (distingue NULL de la ACL por defecto equivalente)';
SELECT p.proname||' proacl_es_NULL='||(p.proacl IS NULL) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace AND p.proname ~ '^(luna_|buscar_)' ORDER BY p.proname, p.oid;
SELECT '## EXECUTE efectivo (service_role|anon|authenticated|PUBLIC-via-public) por funcion';
SELECT p.proname||' sr='||has_function_privilege('service_role',p.oid,'EXECUTE')||' anon='||has_function_privilege('anon',p.oid,'EXECUTE')||' auth='||has_function_privilege('authenticated',p.oid,'EXECUTE') FROM pg_proc p WHERE p.pronamespace='public'::regnamespace AND p.proname ~ '^(luna_|buscar_)' ORDER BY p.proname, p.oid;
SELECT '## relaciones (owner | relacl | reloptions | rls | force)';
SELECT c.relname||' kind='||c.relkind::text||' owner='||c.relowner::regrole::text||' acl='||coalesce((SELECT string_agg(x::text, ',' ORDER BY x::text) FROM unnest(c.relacl) x),'NULL')||' opts='||coalesce(c.reloptions::text,'NULL')||' rls='||c.relrowsecurity||' force='||c.relforcerowsecurity FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relname IN ('billing_duplicate_attempts','billing_state_transitions','billing_verification_attempts','consultas','feature_flags','paypal_events','plantillas_juridicas','queries_log','subscriptions','vectores_conocimiento','v_biblio_posible_anon_erronea','luna_costos_diarios','biblioteca_vectores') ORDER BY c.relname;
SELECT '## pg_default_acl (schema public)';
SELECT defaclrole::regrole::text||' '||defaclobjtype::text||' '||coalesce((SELECT string_agg(x::text, ',' ORDER BY x::text) FROM unnest(defaclacl) x),'NULL') FROM pg_default_acl WHERE defaclnamespace='public'::regnamespace ORDER BY 1;
SELECT '## privilegios efectivos de auditor_devops_ro';
SELECT 'rolcanlogin='||rolcanlogin FROM pg_roles WHERE rolname='auditor_devops_ro';
SELECT 'select_feature_flags='||has_table_privilege('auditor_devops_ro','public.feature_flags','SELECT');
SELECT 'usage_schema_public='||has_schema_privilege('auditor_devops_ro','public','USAGE');
SELECT '## schema public acl';
SELECT coalesce((SELECT string_agg(x::text, ',' ORDER BY x::text) FROM unnest(nspacl) x),'NULL') FROM pg_namespace WHERE nspname='public';
\pset tuples_only off
\pset format aligned

-- ----- derivas provocadas (como superusuario del clúster desechable) -----
-- D0  UPDATE public.biblioteca_vectores SET metadata = '{"estado_v":"V4"}'::jsonb WHERE id = 'v5_1';   -- 359 V5; D1 lo deshace a V5
-- E-N1 GRANT EXECUTE ON FUNCTION public.luna_reservar_costo(date, text, bigint, bigint) TO anon;   -- deshacer: REVOKE ... FROM anon
-- E-N2 GRANT EXECUTE ON FUNCTION public.luna_liquidar_costo(date, text, bigint) TO PUBLIC;   -- deshacer: REVOKE ... FROM PUBLIC
-- E-N3 ALTER FUNCTION public.luna_liquidar_costo(date, text, bigint) SECURITY INVOKER;   -- deshacer: SECURITY DEFINER

-- ----- invocaciones exactas del ejecutor (en el orden en que se corrieron) -----
-- npx tsx scripts/olas/ejecutar-sql.ts --manifiesto supabase/manifiestos/_tmp_var_rollback_ejecutable.json --destino prod --ref thgrhueckkjdutjvcufp --simular
-- npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/migrations/20261211120000_paso3_luna_search_path.sql --reporte docs/security/2026-12-11-paso2c-ajuste-pre-aplicacion/PASO2C_REPORTE_Y_MANIFIESTO.md --confirmacion-clo AUTORIZO ROLLBACK PASO2C 3 --simular
-- npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto supabase/manifiestos/_tmp_var_huella.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/rollbacks/20261211120300_paso4c_harden_auditor_devops_ro_rollback.sql --reporte docs/security/2026-12-11-paso2c-ajuste-pre-aplicacion/PASO2C_REPORTE_Y_MANIFIESTO.md --confirmacion-clo AUTORIZO ROLLBACK PASO2C 4c --simular
-- npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/rollbacks/20261211120300_paso4c_harden_auditor_devops_ro_rollback.sql --archivo supabase/rollbacks/20261211120200_paso4b_harden_tables_view_defaults_rollback.sql --reporte docs/security/2026-12-11-paso2c-ajuste-pre-aplicacion/PASO2C_REPORTE_Y_MANIFIESTO.md --confirmacion-clo AUTORIZO ROLLBACK PASO2C 4c --simular
-- npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto supabase/manifiestos/_tmp_var_pliego_pendiente.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/rollbacks/20261211120300_paso4c_harden_auditor_devops_ro_rollback.sql --reporte docs/security/_tmp_pliego_pendiente.md --confirmacion-clo AUTORIZO ROLLBACK PASO2C 4c --simular
-- npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/rollbacks/20261211120300_paso4c_harden_auditor_devops_ro_rollback.sql --reporte docs/security/2026-12-11-paso2c-ajuste-pre-aplicacion/PASO2C_REPORTE_Y_MANIFIESTO.md --simular
-- npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/rollbacks/20261211120300_paso4c_harden_auditor_devops_ro_rollback.sql --reporte docs/security/2026-12-11-paso2c-ajuste-pre-aplicacion/PASO2C_REPORTE_Y_MANIFIESTO.md --confirmacion-clo AUTORIZO ROLLBACK PASO2C 4b --simular
-- npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto supabase/manifiestos/_tmp_var_sinbegin.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/rollbacks/_tmp_sinbegin.sql --reporte docs/security/2026-12-11-paso2c-ajuste-pre-aplicacion/PASO2C_REPORTE_Y_MANIFIESTO.md --confirmacion-clo AUTORIZO ROLLBACK PASO2C 4c --simular
-- npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/rollbacks/20261211120300_paso4c_harden_auditor_devops_ro_rollback.sql --confirmacion-clo AUTORIZO ROLLBACK PASO2C 4c --simular
-- npx tsx scripts/olas/ejecutar-sql.ts --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/rollbacks/20261211120300_paso4c_harden_auditor_devops_ro_rollback.sql --simular
-- npx tsx scripts/olas/ejecutar-sql.ts --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --desde 1 --hasta 1
-- npx tsx scripts/olas/ejecutar-sql.ts --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --desde 2 --hasta 2
-- npx tsx scripts/olas/ejecutar-sql.ts --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --desde 3 --hasta 3
-- npx tsx scripts/olas/ejecutar-sql.ts --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --desde 4 --hasta 4
-- npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/rollbacks/20261211120200_paso4b_harden_tables_view_defaults_rollback.sql --reporte docs/security/2026-12-11-paso2c-ajuste-pre-aplicacion/PASO2C_REPORTE_Y_MANIFIESTO.md --confirmacion-clo AUTORIZO ROLLBACK PASO2C 4b
-- npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/rollbacks/20261211120100_paso4a_harden_functions_execute_rollback.sql --reporte docs/security/2026-12-11-paso2c-ajuste-pre-aplicacion/PASO2C_REPORTE_Y_MANIFIESTO.md --confirmacion-clo AUTORIZO ROLLBACK PASO2C 4a
-- npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/rollbacks/20261211120000_paso3_luna_search_path_rollback.sql --reporte docs/security/2026-12-11-paso2c-ajuste-pre-aplicacion/PASO2C_REPORTE_Y_MANIFIESTO.md --confirmacion-clo AUTORIZO ROLLBACK PASO2C 3
-- npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/rollbacks/20261211120300_paso4c_harden_auditor_devops_ro_rollback.sql --reporte docs/security/2026-12-11-paso2c-ajuste-pre-aplicacion/PASO2C_REPORTE_Y_MANIFIESTO.md --confirmacion-clo AUTORIZO ROLLBACK PASO2C 4c
-- npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/rollbacks/20261211120300_paso4c_harden_auditor_devops_ro_rollback.sql --reporte docs/security/2026-12-11-paso2c-ajuste-pre-aplicacion/PASO2C_REPORTE_Y_MANIFIESTO.md --confirmacion-clo AUTORIZO ROLLBACK PASO2C 4c
-- npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/rollbacks/20261211120200_paso4b_harden_tables_view_defaults_rollback.sql --reporte docs/security/2026-12-11-paso2c-ajuste-pre-aplicacion/PASO2C_REPORTE_Y_MANIFIESTO.md --confirmacion-clo AUTORIZO ROLLBACK PASO2C 4b
-- npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/rollbacks/20261211120100_paso4a_harden_functions_execute_rollback.sql --reporte docs/security/2026-12-11-paso2c-ajuste-pre-aplicacion/PASO2C_REPORTE_Y_MANIFIESTO.md --confirmacion-clo AUTORIZO ROLLBACK PASO2C 4a
-- npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/rollbacks/20261211120000_paso3_luna_search_path_rollback.sql --reporte docs/security/2026-12-11-paso2c-ajuste-pre-aplicacion/PASO2C_REPORTE_Y_MANIFIESTO.md --confirmacion-clo AUTORIZO ROLLBACK PASO2C 3
-- npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/rollbacks/20261211120000_paso3_luna_search_path_rollback.sql --reporte docs/security/2026-12-11-paso2c-ajuste-pre-aplicacion/PASO2C_REPORTE_Y_MANIFIESTO.md --confirmacion-clo AUTORIZO ROLLBACK PASO2C 3
-- npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/rollbacks/20261211120000_paso3_luna_search_path_rollback.sql --reporte docs/security/2026-12-11-paso2c-ajuste-pre-aplicacion/PASO2C_REPORTE_Y_MANIFIESTO.md --confirmacion-clo AUTORIZO ROLLBACK PASO2C 3
-- npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --archivo supabase/rollbacks/20261211120000_paso3_luna_search_path_rollback.sql --reporte docs/security/2026-12-11-paso2c-ajuste-pre-aplicacion/PASO2C_REPORTE_Y_MANIFIESTO.md --confirmacion-clo AUTORIZO ROLLBACK PASO2C 3
-- npx tsx scripts/olas/ejecutar-sql.ts --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --desde 1 --hasta 1
-- npx tsx scripts/olas/ejecutar-sql.ts --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --desde 2 --hasta 2
-- npx tsx scripts/olas/ejecutar-sql.ts --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --desde 3 --hasta 3
-- npx tsx scripts/olas/ejecutar-sql.ts --manifiesto supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json --destino prod --ref thgrhueckkjdutjvcufp --desde 4 --hasta 4

-- ----- generador de variantes de manifiesto para los rechazos (solo en el worktree desechable; nunca en el PR) -----
-- """Genera, SOLO en el worktree desechable (nunca en el PR), manifiestos/archivos variantes para las pruebas de rechazo del ejecutor."""
-- import copy, hashlib, json, os, sys
-- 
-- raiz = sys.argv[1]
-- man_dir = os.path.join(raiz, 'supabase', 'manifiestos')
-- base = json.load(open(os.path.join(man_dir, 'MANIFIESTO_PASO2C_SEGURIDAD.json'), encoding='utf8'))
-- 
-- 
-- def guardar(nombre, m):
--     with open(os.path.join(man_dir, nombre), 'w', encoding='utf8', newline='\n') as f:
--         json.dump(m, f, ensure_ascii=False, indent=2)
-- 
-- 
-- def entrada(m, paso):
--     return next(a for a in m['archivos'] if a.get('paso') == paso)
-- 
-- 
-- # 1. rollback marcado como paso ejecutable (orden 1) -> el modo normal debe rechazarlo
-- m = copy.deepcopy(base)
-- entrada(m, '4c')['orden'] = 1
-- guardar('_tmp_var_rollback_ejecutable.json', m)
-- 
-- # 2. huella distinta del manifiesto para el rollback 4c
-- m = copy.deepcopy(base)
-- entrada(m, '4c')['sha256'] = '0' * 64
-- guardar('_tmp_var_huella.json', m)
-- 
-- # 3. pliego sin firmar (linea 3 dice PENDIENTE)
-- pl = open(os.path.join(raiz, base['pliego']), encoding='utf8', newline='').read().replace('\r\n', '\n').split('\n')
-- pl[2] = '**Estado:** PASO2C PENDIENTE DE FIRMA DEL CLO'
-- rel = 'docs/security/_tmp_pliego_pendiente.md'
-- open(os.path.join(raiz, rel), 'w', encoding='utf8', newline='\n').write('\n'.join(pl))
-- m = copy.deepcopy(base)
-- m['pliego'] = rel
-- guardar('_tmp_var_pliego_pendiente.json', m)
-- 
-- # 4. rollback sin contrato BEGIN; ... COMMIT; (listado en el manifiesto con su huella correcta)
-- sql = '-- rollback de prueba sin contrato transaccional\nSELECT 1;\n'
-- open(os.path.join(raiz, 'supabase', 'rollbacks', '_tmp_sinbegin.sql'), 'w', encoding='utf8', newline='\n').write(sql)
-- b = sql.encode('utf8')
-- m = copy.deepcopy(base)
-- e = entrada(m, '4c')
-- e['ruta'] = '../rollbacks/_tmp_sinbegin.sql'
-- e['bytes'] = len(b)
-- e['sha256'] = hashlib.sha256(b).hexdigest()
-- guardar('_tmp_var_sinbegin.json', m)
-- # el pliego debe citar esa huella para llegar al contrato: se comprueba antes; el rechazo esperado es el del contrato transaccional
-- print('variantes generadas')
-- 

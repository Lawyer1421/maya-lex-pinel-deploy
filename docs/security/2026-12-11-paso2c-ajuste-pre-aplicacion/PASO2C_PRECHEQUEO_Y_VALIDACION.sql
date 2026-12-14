-- PASO 2C - PRECHEQUEO Y VALIDACION (orden t1036u). Solo lectura en produccion y staging; ensayo en clúster PostgreSQL 17 desechable.
-- Cero escrituras en produccion (thgrhueckkjdutjvcufp) y cero en staging (aicakncgtuiiuomflkqj). Este archivo contiene las consultas ejecutadas y los scripts del ensayo.

-- ===== PARTE A. PRODUCCION - integridad ANTES (BEGIN READ ONLY ... ROLLBACK) =====
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc,
 (SELECT count(*) FROM public.biblioteca_vectores) AS bv,
 (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210) AS c9,
 (SELECT count(*) FROM public.biblioteca_vectores_ola18_jca_1987_01_backup) AS paso0,
 (SELECT count(*) FROM public.feature_flags) AS ff,
 (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags) AS ff_huella,
 (SELECT jsonb_object_agg(proname, md5(prosrc)) FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname IN ('luna_liquidar_costo','luna_reservar_costo','buscar_biblioteca_v2','buscar_biblioteca_v3')) AS md5_prosrc,
 (SELECT proacl::text FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname='buscar_biblioteca_v3') AS v3_proacl;
ROLLBACK;

-- ===== PARTE A2. PRODUCCION - ADMIN OPTION sobre auditor_devops_ro, ambos sentidos (BEGIN READ ONLY ... ROLLBACK) =====
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc,
 (SELECT jsonb_agg(jsonb_build_object('rolname',rolname,'rolcanlogin',rolcanlogin,'rolsuper',rolsuper,'rolcreaterole',rolcreaterole,'rolinherit',rolinherit) ORDER BY rolname) FROM pg_roles WHERE rolname IN ('auditor_devops_ro','postgres')) AS roles,
 (SELECT version()) AS version,
 (SELECT current_setting('server_version_num')) AS version_num,
 (SELECT coalesce(jsonb_agg(jsonb_build_object('roleid',roleid::regrole::text,'member',member::regrole::text,'grantor',grantor::regrole::text,'admin_option',admin_option,'inherit_option',inherit_option,'set_option',set_option)),'[]'::jsonb) FROM pg_auth_members WHERE roleid='auditor_devops_ro'::regrole) AS membresias_sobre_auditor,
 (SELECT coalesce(jsonb_agg(jsonb_build_object('roleid',roleid::regrole::text,'member',member::regrole::text,'grantor',grantor::regrole::text,'admin_option',admin_option,'inherit_option',inherit_option,'set_option',set_option)),'[]'::jsonb) FROM pg_auth_members WHERE member='auditor_devops_ro'::regrole) AS roles_de_los_que_auditor_es_miembro,
 (SELECT coalesce(jsonb_agg(jsonb_build_object('roleid',roleid::regrole::text,'member',member::regrole::text,'grantor',grantor::regrole::text,'admin_option',admin_option,'inherit_option',inherit_option,'set_option',set_option)),'[]'::jsonb) FROM pg_auth_members WHERE member='postgres'::regrole) AS membresias_de_postgres,
 (SELECT r.oid::regrole::text FROM pg_roles r WHERE r.rolname='auditor_devops_ro') AS auditor_regrole,
 pg_has_role('postgres','auditor_devops_ro','USAGE') AS postgres_usage_sobre_auditor,
 pg_has_role('postgres','auditor_devops_ro','MEMBER') AS postgres_member_sobre_auditor,
 pg_has_role('postgres','auditor_devops_ro','SET') AS postgres_set_sobre_auditor;
ROLLBACK;

-- ===== PARTE A3. STAGING - esquema de vector y objetos presentes (BEGIN READ ONLY ... ROLLBACK) =====
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc,
 (SELECT version()) AS version,
 (SELECT jsonb_agg(jsonb_build_object('extname',e.extname,'extversion',e.extversion,'schema',n.nspname)) FROM pg_extension e JOIN pg_namespace n ON n.oid=e.extnamespace WHERE e.extname='vector') AS ext_vector,
 (SELECT jsonb_agg(jsonb_build_object('typ_schema',tn.nspname,'typname',t.typname)) FROM pg_type t JOIN pg_namespace tn ON tn.oid=t.typnamespace WHERE t.typname='vector') AS tipo_vector,
 (SELECT coalesce(jsonb_agg(jsonb_build_object('nspname',n.nspname,'fn',p.proname,'args',pg_get_function_identity_arguments(p.oid),'secdef',p.prosecdef,'proconfig',p.proconfig::text,'proacl',p.proacl::text) ORDER BY p.proname),'[]'::jsonb) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE p.proname IN ('luna_liquidar_costo','luna_reservar_costo','buscar_biblioteca','buscar_biblioteca_v2','buscar_biblioteca_v3','buscar_conocimiento_comunidad','buscar_plantilla')) AS funciones,
 (SELECT coalesce(jsonb_agg(jsonb_build_object('rel',c.relname,'kind',c.relkind::text,'relacl',c.relacl::text,'reloptions',c.reloptions::text) ORDER BY c.relname),'[]'::jsonb) FROM pg_class c WHERE c.relnamespace='public'::regnamespace AND c.relname IN ('billing_duplicate_attempts','billing_state_transitions','billing_verification_attempts','consultas','feature_flags','paypal_events','plantillas_juridicas','queries_log','subscriptions','vectores_conocimiento','v_biblio_posible_anon_erronea','luna_costos_diarios')) AS relaciones,
 (SELECT coalesce(jsonb_agg(jsonb_build_object('rolname',rolname,'rolcanlogin',rolcanlogin)),'[]'::jsonb) FROM pg_roles WHERE rolname='auditor_devops_ro') AS rol_auditor,
 (SELECT nspacl::text FROM pg_namespace WHERE nspname='public') AS schema_public_acl,
 (SELECT coalesce(jsonb_agg(jsonb_build_object('defaclrole',defaclrole::regrole::text,'objtype',defaclobjtype::text,'acl',defaclacl::text) ORDER BY 1,2),'[]'::jsonb) FROM pg_default_acl WHERE defaclnamespace='public'::regnamespace) AS default_acl_public;
ROLLBACK;

-- ===== PARTE A4. PRODUCCION - integridad DESPUES (BEGIN READ ONLY ... ROLLBACK) =====
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc,
 (SELECT count(*) FROM public.biblioteca_vectores) AS bv,
 (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210) AS c9,
 (SELECT count(*) FROM public.biblioteca_vectores_ola18_jca_1987_01_backup) AS paso0,
 (SELECT count(*) FROM public.feature_flags) AS ff,
 (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags) AS ff_huella,
 (SELECT jsonb_object_agg(proname, md5(prosrc)) FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname IN ('luna_liquidar_costo','luna_reservar_costo','buscar_biblioteca_v2','buscar_biblioteca_v3')) AS md5_prosrc,
 (SELECT proacl::text FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname='buscar_biblioteca_v3') AS v3_proacl;
ROLLBACK;

-- ===== PARTE B. ENSAYO EN CLUSTER DESECHABLE (PostgreSQL 17.12, pgvector 0.8.0 real). Scripts tal como se ejecutaron =====
-- Orden de ejecucion: 00, 00b, 01, 01b, 02, 01c; foto BASE; por cada migracion (3, 4a, 4b, 4c): foto A, pruebas ANTES, aplicar, foto B, comparar A/B,
-- pruebas DESPUES, reaplicar (idempotencia), foto B2, comparar B/B2, rollback, foto C, comparar A/C; luego las 4 en secuencia, 4 rollbacks inversos,
-- comparar BASE/TRAS_RB, reaplicar las 4, comparar FINAL/REAPLICADAS, rollbacks de limpieza y casos negativos. Migraciones y rollbacks: supabase/migrations y supabase/rollbacks.


-- ----- script del ensayo: 00_roles_db.sql -----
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
CREATE DATABASE maya_lex_paso2c_desechable OWNER postgres TEMPLATE template0;

-- ----- script del ensayo: 00b_extension.sql -----
-- ===== 00b · EXTENSION vector REAL (pgvector 0.8.0), en el esquema public como en produccion =====
CREATE EXTENSION vector WITH SCHEMA public;
SELECT extname, extversion, extnamespace::regnamespace::text AS esquema FROM pg_extension WHERE extname = 'vector';
SELECT extname, extversion FROM pg_extension WHERE extname = 'vector';
SELECT '[1,2,3]'::public.vector <=> '[3,2,1]'::public.vector AS distancia_coseno_prueba;

-- ----- script del ensayo: 01_schema.sql -----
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

-- ----- script del ensayo: 01b_v3.sql -----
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

-- ----- script del ensayo: 02_defaults_acl_verify.sql -----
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

-- ----- script del ensayo: 01c_datos_prueba.sql -----
-- ===== 01c · filas minimas de prueba con embeddings reales (3 dimensiones), como postgres =====
SET ROLE postgres;
INSERT INTO public.biblioteca_vectores (id, coleccion, materia, contenido, num_articulo, fuente, fuente_tipo, jurisdiccion, es_norma_vigente, revision_pendiente, embedding) VALUES
 ('t1','x','civil','contenido uno','1','F','ley','HN',true,false,'[1,0,0]'),
 ('t2','x','civil','contenido dos','2','F','ley','HN',true,false,'[0,1,0]');
RESET ROLE;

-- ----- script del ensayo: foto.sql -----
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

-- ----- script del ensayo: t3.sql -----
\set ON_ERROR_STOP off
SET client_min_messages = notice;
\echo '>> reinicio de datos de prueba (como postgres)'
SET ROLE postgres; DELETE FROM public.luna_costos_diarios; RESET ROLE;
SET ROLE service_role;
\echo '>> tope: reservar 100 (tope 150) -> t ; reservar 60 -> f (160>150) ; reservar 50 -> t (=150)'
SELECT public.luna_reservar_costo('2026-12-11','free',100,150) AS r1;
SELECT public.luna_reservar_costo('2026-12-11','free',60,150) AS r2;
SELECT public.luna_reservar_costo('2026-12-11','free',50,150) AS r3;
\echo '>> validaciones: plan invalido, monto negativo, tope 0 -> f'
SELECT public.luna_reservar_costo('2026-12-11','otro',10,150) AS plan_invalido;
SELECT public.luna_reservar_costo('2026-12-11','free',-1,150) AS monto_negativo;
SELECT public.luna_reservar_costo('2026-12-11','free',1,0) AS tope_cero;
RESET ROLE;
SELECT dia, plan, gastado_micro, consultas FROM public.luna_costos_diarios ORDER BY 1,2;
SET ROLE service_role;
\echo '>> liquidacion normal: delta -30 sobre 150 -> 120'
SELECT public.luna_liquidar_costo('2026-12-11','free',-30);
RESET ROLE;
SELECT dia, plan, gastado_micro FROM public.luna_costos_diarios ORDER BY 1,2;
SET ROLE service_role;
\echo '>> delta = NULL (greatest ignora NULL: el acumulado pasa a 0). Debe ser IDENTICO antes y despues de la migracion'
SELECT public.luna_liquidar_costo('2026-12-11','free',NULL);
RESET ROLE;
SELECT dia, plan, gastado_micro FROM public.luna_costos_diarios ORDER BY 1,2;
SET ROLE service_role;
\echo '>> piso en 0: reservar 40, liquidar -5000 -> 0'
SELECT public.luna_reservar_costo('2026-12-11','free',40,150) AS r4;
SELECT public.luna_liquidar_costo('2026-12-11','free',-5000);
RESET ROLE;
SELECT dia, plan, gastado_micro FROM public.luna_costos_diarios ORDER BY 1,2;
\echo '>> sombreado: tabla TEMPORAL homonima creada por service_role ANTES de invocar luna_reservar_costo'
SET ROLE service_role;
CREATE TEMP TABLE luna_costos_diarios (dia date, plan text, gastado_micro bigint, consultas bigint, actualizado_en timestamptz);
SELECT public.luna_reservar_costo('2026-12-12','premium',10,150) AS reserva_con_temp;
SELECT count(*) AS filas_en_tabla_temporal FROM pg_temp.luna_costos_diarios;
DROP TABLE pg_temp.luna_costos_diarios;
RESET ROLE;
SELECT dia, plan, gastado_micro, consultas FROM public.luna_costos_diarios ORDER BY 1,2;

-- ----- script del ensayo: t4a.sql -----
\set ON_ERROR_STOP off
SET client_min_messages = notice;
\echo '>> EXECUTE efectivo por rol (has_function_privilege) en las 4 funciones objetivo + v3 (control)'
SELECT r AS rol,
 has_function_privilege(r,'public.buscar_biblioteca_v2(public.vector,text,text,integer,boolean)','EXECUTE') AS v2,
 has_function_privilege(r,'public.buscar_biblioteca(public.vector,text,text,integer)','EXECUTE') AS bb,
 has_function_privilege(r,'public.buscar_conocimiento_comunidad(public.vector,text,text,integer)','EXECUTE') AS bcc,
 has_function_privilege(r,'public.buscar_plantilla(public.vector,text,integer)','EXECUTE') AS bp,
 has_function_privilege(r,'public.buscar_biblioteca_v3(public.vector,text,text,integer,boolean,text)','EXECUTE') AS v3_control
FROM unnest(ARRAY['service_role','anon','authenticated']) AS r ORDER BY 1;
\echo '>> llamadas reales con SET ROLE'
SET ROLE service_role;
SELECT count(*) AS v2_service_role FROM public.buscar_biblioteca_v2('[1,0,0]'::public.vector,'x',NULL,5,false);
SELECT count(*) AS bb_service_role FROM public.buscar_biblioteca('[1,0,0]'::public.vector,'x',NULL,5);
SELECT count(*) AS bcc_service_role FROM public.buscar_conocimiento_comunidad('[1,0,0]'::public.vector,NULL,NULL,5);
SELECT count(*) AS bp_service_role FROM public.buscar_plantilla('[1,0,0]'::public.vector,NULL,5);
SELECT count(*) AS v3_service_role FROM public.buscar_biblioteca_v3('[1,0,0]'::public.vector,'x');
RESET ROLE;
SET ROLE anon;
SELECT count(*) AS v2_anon FROM public.buscar_biblioteca_v2('[1,0,0]'::public.vector,'x',NULL,5,false);
SELECT count(*) AS bb_anon FROM public.buscar_biblioteca('[1,0,0]'::public.vector,'x',NULL,5);
SELECT count(*) AS bcc_anon FROM public.buscar_conocimiento_comunidad('[1,0,0]'::public.vector,NULL,NULL,5);
SELECT count(*) AS bp_anon FROM public.buscar_plantilla('[1,0,0]'::public.vector,NULL,5);
SELECT count(*) AS v3_anon_control FROM public.buscar_biblioteca_v3('[1,0,0]'::public.vector,'x');
RESET ROLE;
SET ROLE authenticated;
SELECT count(*) AS v2_authenticated FROM public.buscar_biblioteca_v2('[1,0,0]'::public.vector,'x',NULL,5,false);
SELECT count(*) AS bb_authenticated FROM public.buscar_biblioteca('[1,0,0]'::public.vector,'x',NULL,5);
SELECT count(*) AS bcc_authenticated FROM public.buscar_conocimiento_comunidad('[1,0,0]'::public.vector,NULL,NULL,5);
SELECT count(*) AS bp_authenticated FROM public.buscar_plantilla('[1,0,0]'::public.vector,NULL,5);
SELECT count(*) AS v3_authenticated_control FROM public.buscar_biblioteca_v3('[1,0,0]'::public.vector,'x');
RESET ROLE;

-- ----- script del ensayo: t4b.sql -----
\set ON_ERROR_STOP off
SET client_min_messages = notice;
\echo '>> service_role: TRUNCATE sobre luna_costos_diarios (se deshace con ROLLBACK)'
SET ROLE service_role;
BEGIN;
TRUNCATE public.luna_costos_diarios;
ROLLBACK;
\echo '>> service_role: luna_* siguen operando'
SELECT public.luna_reservar_costo('2026-12-13','academico',5,100) AS reserva_ok;
SELECT public.luna_liquidar_costo('2026-12-13','academico',-1);
RESET ROLE;
\echo '>> anon / authenticated: TRUNCATE de las 10 tablas y de la vista (cada intento en subtransaccion deshecha)'
CREATE OR REPLACE FUNCTION pg_temp.intentar_truncate(rol text) RETURNS void LANGUAGE plpgsql AS $f$
DECLARE t text; r text;
BEGIN
  FOREACH t IN ARRAY ARRAY['billing_duplicate_attempts','billing_state_transitions','billing_verification_attempts','consultas','feature_flags','paypal_events','plantillas_juridicas','queries_log','subscriptions','vectores_conocimiento','biblioteca_vectores'] LOOP
    EXECUTE format('SET LOCAL ROLE %I', rol);
    BEGIN
      EXECUTE format('TRUNCATE public.%I', t);
      r := 'PERMITIDO';
      RAISE EXCEPTION 'deshacer';
    EXCEPTION WHEN insufficient_privilege THEN r := 'DENEGADO: '||SQLERRM;
              WHEN raise_exception THEN NULL;
    END;
    RESET ROLE;
    RAISE NOTICE '% TRUNCATE %: %', rol, t, r;
  END LOOP;
END $f$;
SELECT pg_temp.intentar_truncate('anon');
SELECT pg_temp.intentar_truncate('authenticated');
\echo '>> TRIGGER/REFERENCES/MAINTAIN/TRUNCATE efectivos de anon y authenticated sobre las 10 tablas y la vista'
SELECT c.relname, r.rol, string_agg(p, ',' ORDER BY p) FILTER (WHERE has_table_privilege(r.rol, c.oid, p)) AS privilegios_hardening
FROM pg_class c CROSS JOIN (VALUES ('anon'),('authenticated')) r(rol) CROSS JOIN unnest(ARRAY['TRUNCATE','TRIGGER','REFERENCES','MAINTAIN']) p
WHERE c.relnamespace='public'::regnamespace AND c.relname IN ('billing_duplicate_attempts','billing_state_transitions','billing_verification_attempts','consultas','feature_flags','paypal_events','plantillas_juridicas','queries_log','subscriptions','vectores_conocimiento','v_biblio_posible_anon_erronea')
GROUP BY c.relname, r.rol ORDER BY 1,2;
\echo '>> tabla NUEVA creada por postgres: ACL resultante'
SET ROLE postgres;
CREATE TABLE public.zz_nueva_postgres (id int);
SELECT relacl::text AS relacl_tabla_nueva_postgres FROM pg_class WHERE oid='public.zz_nueva_postgres'::regclass;
SELECT has_table_privilege('anon','public.zz_nueva_postgres','TRUNCATE') AS anon_truncate, has_table_privilege('authenticated','public.zz_nueva_postgres','MAINTAIN') AS auth_maintain;
DROP TABLE public.zz_nueva_postgres;
RESET ROLE;
\echo '>> RESIDUO 1: tabla NUEVA creada por supabase_admin (postgres no puede alterar esos permisos por defecto)'
SET ROLE supabase_admin;
CREATE TABLE public.zz_nueva_supabase_admin (id int);
SELECT relacl::text AS relacl_tabla_nueva_supabase_admin FROM pg_class WHERE oid='public.zz_nueva_supabase_admin'::regclass;
DROP TABLE public.zz_nueva_supabase_admin;
RESET ROLE;
\echo '>> intento de postgres (no superusuario) de alterar los permisos por defecto de supabase_admin'
SET ROLE postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public REVOKE TRUNCATE ON TABLES FROM anon;
RESET ROLE;
\echo '>> RESIDUO 2: funcion NUEVA creada por postgres: proacl y EXECUTE efectivo'
SET ROLE postgres;
CREATE FUNCTION public.zz_nueva_funcion() RETURNS int LANGUAGE sql AS 'select 1';
SELECT coalesce(proacl::text,'NULL') AS proacl_funcion_nueva_postgres FROM pg_proc WHERE oid='public.zz_nueva_funcion()'::regprocedure;
SELECT has_function_privilege('anon','public.zz_nueva_funcion()','EXECUTE') AS anon_execute, has_function_privilege('authenticated','public.zz_nueva_funcion()','EXECUTE') AS auth_execute;
DROP FUNCTION public.zz_nueva_funcion();
RESET ROLE;
\echo '>> vista: reloptions'
SELECT coalesce(reloptions::text,'NULL') AS reloptions_vista FROM pg_class WHERE oid='public.v_biblio_posible_anon_erronea'::regclass;

-- ----- script del ensayo: t4c.sql -----
\set ON_ERROR_STOP off
\echo '>> auditor_devops_ro: estado esperado DESPUES = f / f / f'
SELECT rolcanlogin AS rolcanlogin FROM pg_roles WHERE rolname='auditor_devops_ro';
SELECT has_table_privilege('auditor_devops_ro','public.feature_flags','SELECT') AS select_feature_flags;
SELECT has_schema_privilege('auditor_devops_ro','public','USAGE') AS usage_schema_public;

-- ----- casos negativos (falla simulada). Cada caso: provocar deriva, foto, aplicar la migracion (debe ABORTAR), foto, comparar (deben ser identicas), deshacer la deriva -----
-- N1  paso 3: GRANT EXECUTE ON FUNCTION public.luna_reservar_costo(date, text, bigint, bigint) TO anon;
-- N2  paso 3: ALTER FUNCTION public.luna_reservar_costo(date, text, bigint, bigint) RENAME TO luna_reservar_costo_x;   (funcion ausente)
-- N3  paso 4a: GRANT EXECUTE ON FUNCTION public.buscar_biblioteca_v2(public.vector, text, text, integer, boolean) TO authenticator;
-- N4  paso 4a: ALTER FUNCTION public.buscar_plantilla(public.vector, text, integer) RENAME TO buscar_plantilla_x;   (funcion ausente)
-- N5  paso 4b: GRANT SELECT ON TABLE public.consultas TO anon;   (ACL ya no es el esperado)
-- N6  paso 4b: ALTER TABLE public.consultas RENAME TO consultas_x;   (tabla ausente)
-- N7  paso 4c: ALTER ROLE auditor_devops_ro RENAME TO auditor_devops_ro_x;   (rol ausente)

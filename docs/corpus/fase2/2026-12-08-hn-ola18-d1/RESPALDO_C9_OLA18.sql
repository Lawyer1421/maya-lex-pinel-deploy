-- RESPALDO C9 PREVIO A OLA 18 (OLA18_JCA_1987_01) - PRODUCCION (thgrhueckkjdutjvcufp)
-- Autorizacion expresa y acotada del CLO: UNICAMENTE crear el respaldo C9 de biblioteca_vectores (92,513 filas). Cero DML sobre biblioteca_vectores,
-- cero cambios en feature_flags, cero paso 99, OLA 18 NO se carga.
--
-- NOTA SOBRE EL «PASO 0» DEL PAQUETE: 00_precheck_y_respaldo_prod.sql crea biblioteca_vectores_ola18_jca_1987_01_backup, que es un snapshot de las filas
-- LEGACY del instrumento (hoy 0 filas), no una copia de las 92,513. Para no dejar esa tabla creada (el Paso 0 real fallaria con «ya existe») y para tener
-- el respaldo completo que exige el CLO, el C9 se crea con otro nombre inequivoco (el alternativo autorizado) y el Paso 0 queda intacto para la carga.
--
-- PARTE 1 (escritura autorizada, UNA transaccion): copia completa. No copia indices (la tabla de respaldo no lleva HNSW).
BEGIN;
DO $do$ BEGIN
  IF to_regclass('public.biblioteca_vectores_backup_ola18_20261210') IS NOT NULL THEN RAISE EXCEPTION 'El respaldo C9 ya existe: revisar antes de reintentar'; END IF;
  IF (SELECT count(*) FROM public.biblioteca_vectores) <> 92513 THEN RAISE EXCEPTION 'biblioteca_vectores no tiene 92,513 filas'; END IF;
  IF (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA18_JCA_1987_01') <> 0 THEN RAISE EXCEPTION 'OLA 18 ya tiene filas'; END IF;
END $do$;
CREATE TABLE public.biblioteca_vectores_backup_ola18_20261210 AS SELECT * FROM public.biblioteca_vectores;
ALTER TABLE public.biblioteca_vectores_backup_ola18_20261210 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.biblioteca_vectores_backup_ola18_20261210 FROM anon, authenticated;
DO $do$ BEGIN
  IF (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210) <> 92513 THEN RAISE EXCEPTION 'el respaldo no tiene 92,513 filas'; END IF;
END $do$;
COMMIT;

-- PARTE 2 (solo lectura): verificacion. Cada bloque se ejecuto en una llamada propia: BEGIN READ ONLY; SHOW transaction_read_only; <SELECT>; COMMIT;
-- 2a. Estado y conteos (respaldo vs produccion, desglose por coleccion, huella de ids, RLS/permisos, md5 de v2/v3, feature_flags):
--   SELECT jsonb_build_object('now', now(), 'transaction_read_only', current_setting('transaction_read_only'),
--    'filas_respaldo', (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210),
--    'ids_distintos_respaldo', (SELECT count(DISTINCT id) FROM public.biblioteca_vectores_backup_ola18_20261210),
--    'filas_prod', (SELECT count(*) FROM public.biblioteca_vectores),
--    'prod_ola17', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA17_LI_1966_01'),
--    'prod_ola18', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch='OLA18_JCA_1987_01'),
--    'respaldo_ola17', (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210 WHERE ingest_batch='OLA17_LI_1966_01'),
--    'respaldo_ola18', (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210 WHERE ingest_batch='OLA18_JCA_1987_01'),
--    'desglose_respaldo_coleccion', (SELECT jsonb_object_agg(coalesce(coleccion,'(null)'), n) FROM (SELECT coleccion, count(*) n FROM public.biblioteca_vectores_backup_ola18_20261210 GROUP BY 1) x),
--    'desglose_prod_coleccion', (SELECT jsonb_object_agg(coalesce(coleccion,'(null)'), n) FROM (SELECT coleccion, count(*) n FROM public.biblioteca_vectores GROUP BY 1) x),
--    'huella_respaldo_md5_ids', (SELECT md5(string_agg(id, '|' ORDER BY id)) FROM public.biblioteca_vectores_backup_ola18_20261210),
--    'huella_prod_md5_ids', (SELECT md5(string_agg(id, '|' ORDER BY id)) FROM public.biblioteca_vectores),
--    'rls_respaldo', (SELECT relrowsecurity FROM pg_class WHERE oid='public.biblioteca_vectores_backup_ola18_20261210'::regclass),
--    'grants_anon_authenticated', (SELECT count(*) FROM information_schema.role_table_grants WHERE table_schema='public' AND table_name='biblioteca_vectores_backup_ola18_20261210' AND grantee IN ('anon','authenticated')),
--    'tam_respaldo_mb', pg_total_relation_size('public.biblioteca_vectores_backup_ola18_20261210')/1048576,
--    'paso0_tabla_existe', to_regclass('public.biblioteca_vectores_ola18_jca_1987_01_backup') IS NOT NULL,
--    'md5_v2', (SELECT md5(prosrc) FROM pg_proc WHERE proname='buscar_biblioteca_v2'),
--    'md5_v3', (SELECT md5(prosrc) FROM pg_proc WHERE proname='buscar_biblioteca_v3'),
--    'feature_flags_filas', (SELECT count(*) FROM public.feature_flags),
--    'feature_flags_huella', (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags))::text AS s;
-- 2b. Huella de contenido completo por coleccion, una llamada para el respaldo y otra para produccion (misma consulta, cambiando la tabla):
--   SELECT jsonb_object_agg(c, h) FROM (SELECT coleccion c, md5(string_agg(md5(t::text), '' ORDER BY t.id)) h FROM public.<tabla> t GROUP BY coleccion) x;
-- Nota: una primera version de 2a que ademas calculaba la huella de filas completas de ambas tablas en la misma llamada agoto el tiempo (sin efectos: solo lectura); se dividio en 2a y 2b.

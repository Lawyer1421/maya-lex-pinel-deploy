-- PRECHEQUEO AL MINUTO DE EJECUTAR - OLA 18 (OLA18_JCA_1987_01) - PRODUCCION (thgrhueckkjdutjvcufp) - SOLO LECTURA
-- Precede a la ejecucion local de ejecutar_prod.ps1 -DesdePaso 0 -HastaPaso 3 por el CLO. Cero escrituras desde este entorno.
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT now() AS now_exacto;
SELECT jsonb_build_object('transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'prod_filas', (SELECT count(*) FROM public.biblioteca_vectores),
 'prod_ids_distintos', (SELECT count(DISTINCT id) FROM public.biblioteca_vectores),
 'prod_ola17', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA17_LI_1966_01'),
 'prod_ola18', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA18_JCA_1987_01'),
 'prod_ola18_por_instrumento', (SELECT count(*) FROM public.biblioteca_vectores WHERE instrumento_id = 'LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO' OR metadata->>'norm_id' = 'HN:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO'),
 'respaldo_c9_filas', (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210),
 'respaldo_legacy_paso0_existe', to_regclass('public.biblioteca_vectores_ola18_jca_1987_01_backup') IS NOT NULL,
 'funciones', (SELECT jsonb_agg(jsonb_build_object('proname', p.proname, 'md5_prosrc', md5(p.prosrc)) ORDER BY p.proname, p.oid)
   FROM pg_proc p WHERE p.proname IN ('buscar_biblioteca_v2', 'buscar_biblioteca_v3') AND p.pronamespace = 'public'::regnamespace),
 'feature_flags_filas', (SELECT count(*) FROM public.feature_flags),
 'feature_flags_huella_md5', (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;

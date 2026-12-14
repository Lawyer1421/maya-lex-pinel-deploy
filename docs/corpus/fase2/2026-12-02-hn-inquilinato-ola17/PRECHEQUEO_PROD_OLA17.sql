-- PRECHEQUEO OLA17 · PRODUCCIÓN (thgrhueckkjdutjvcufp) · SOLO LECTURA (un único SELECT). Se ejecuta justo antes del despliegue de los pasos 0–3.
-- El ref del proyecto no es consultable desde SQL: lo fija el proyecto al que se envía la consulta (ver PRECHEQUEO_PROD_OLA17.md).
SELECT now() AS ts_servidor, current_database() AS base,
  (SELECT count(*) FROM public.biblioteca_vectores) AS total_filas,
  (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA17_LI_1966_01') AS filas_ola17,
  (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA18_JCA_1987_01') AS filas_ola18,
  (SELECT count(*) FROM public.biblioteca_vectores WHERE instrumento_id = 'LEY_INQUILINATO' OR metadata->>'norm_id' = 'HN:LEY_INQUILINATO') AS filas_ley_inquilinato,
  (SELECT to_regclass('public.biblioteca_vectores_ola17_li_1966_01_backup')::text) AS tabla_respaldo_existente,
  (SELECT md5(prosrc) FROM pg_proc WHERE proname = 'buscar_biblioteca_v2') AS md5_v2,
  (SELECT md5(prosrc) FROM pg_proc WHERE proname = 'buscar_biblioteca_v3') AS md5_v3,
  (SELECT count(*) FROM public.feature_flags) AS feature_flags_filas,
  (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags) AS huella_feature_flags_md5;

-- C6 común (OLA 17 y OLA 18) · SOLO LECTURA (SELECT) · se ejecuta en STAGING (aicakncgtuiiuomflkqj) y en PRODUCCIÓN (thgrhueckkjdutjvcufp). Cada Q# por separado.
-- La salida cruda con marca de tiempo está en INFORME_AUDITORIA_C6_STAGING_OLA17.md y en INFORME_AUDITORIA_C6_STAGING_OLA18.md (§ evidencia común).

-- Q4 · M3: huella md5 del código de las funciones de búsqueda (histórica v2; vigente v3 tras C.3.1).
SELECT now() AS ts_servidor, current_database() AS base, proname, md5(prosrc) AS md5_prosrc FROM pg_proc WHERE proname IN ('buscar_biblioteca_v2', 'buscar_biblioteca_v3') ORDER BY proname;

-- Q5 · Línea base de feature_flags (detalle). No se imprimen correos ni updated_by: solo cardinalidad y huella.
SELECT now() AS ts_servidor, current_database() AS base, flag_name, enabled, coalesce(cardinality(allowed_emails), 0) AS n_allowed_emails, updated_at, md5(coalesce(updated_by, '')) AS md5_updated_by FROM public.feature_flags ORDER BY flag_name;

-- Q6 · Línea base de feature_flags (agregado): conteo, activos, última modificación y huella determinista.
SELECT now() AS ts_servidor, current_database() AS base, count(*) AS filas, count(*) FILTER (WHERE enabled) AS activos, max(updated_at) AS ultima_modificacion,
  md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) AS huella_feature_flags_md5
FROM public.feature_flags;

-- Q7 · Producción: totales y ausencia de las dos olas (solo producción; en staging se usa Q1).
SELECT now() AS ts_servidor, current_database() AS base, count(*) AS total,
  count(*) FILTER (WHERE ingest_batch IN ('OLA17_LI_1966_01','OLA17_INQUILINATO_2026_12_02','OLA18_JCA_1987_01')) AS filas_de_los_tres_lotes,
  count(*) FILTER (WHERE instrumento_id IN ('LEY_INQUILINATO','LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO')) AS filas_de_los_dos_instrumentos
FROM public.biblioteca_vectores;

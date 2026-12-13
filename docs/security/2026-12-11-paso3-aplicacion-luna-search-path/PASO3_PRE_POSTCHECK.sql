-- PASO 3 - PRECHEQUEO (Fase A) y POSTCHEQUEO (Fase D) EN PRODUCCION (thgrhueckkjdutjvcufp). SOLO LECTURA. Se ejecuta el MISMO archivo en ambas fases.
-- Cero escrituras: el bloque abre con BEGIN READ ONLY y cierra con ROLLBACK. Cada fila es "clave | valor"; la unica fila que difiere entre fases por diseno es ts_utc.
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT k AS clave, v AS valor FROM (
  SELECT '00 transaction_read_only' AS k, current_setting('transaction_read_only') AS v
  UNION ALL SELECT '01 ts_utc', now()::text
  UNION ALL SELECT '10 biblioteca_vectores', (SELECT count(*) FROM public.biblioteca_vectores)::text
  UNION ALL SELECT '11 respaldo_c9', (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210)::text
  UNION ALL SELECT '12 respaldo_paso0', (SELECT count(*) FROM public.biblioteca_vectores_ola18_jca_1987_01_backup)::text
  UNION ALL SELECT '13 v5_360', (SELECT count(*) FROM public.biblioteca_vectores WHERE ingest_batch IN ('A03_CODIGO_NINEZ_01','A04_D35_2013_01','PILOTO_D284_2013_01') AND metadata->>'estado_v' = 'V5')::text
  UNION ALL SELECT '20 feature_flags_filas', (SELECT count(*) FROM public.feature_flags)::text
  UNION ALL SELECT '21 feature_flags_huella', (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags)
  UNION ALL SELECT '30 luna_liquidar_costo proconfig', coalesce((SELECT proconfig::text FROM pg_proc WHERE oid = to_regprocedure('public.luna_liquidar_costo(date, text, bigint)')), 'AUSENTE')
  UNION ALL SELECT '31 luna_liquidar_costo prosecdef', coalesce((SELECT prosecdef::text FROM pg_proc WHERE oid = to_regprocedure('public.luna_liquidar_costo(date, text, bigint)')), 'AUSENTE')
  UNION ALL SELECT '32 luna_liquidar_costo proacl', coalesce((SELECT proacl::text FROM pg_proc WHERE oid = to_regprocedure('public.luna_liquidar_costo(date, text, bigint)')), 'NULL')
  UNION ALL SELECT '33 luna_liquidar_costo md5_prosrc', coalesce((SELECT md5(prosrc) FROM pg_proc WHERE oid = to_regprocedure('public.luna_liquidar_costo(date, text, bigint)')), 'AUSENTE')
  UNION ALL SELECT '34 luna_liquidar_costo propietario', coalesce((SELECT proowner::regrole::text FROM pg_proc WHERE oid = to_regprocedure('public.luna_liquidar_costo(date, text, bigint)')), 'AUSENTE')
  UNION ALL SELECT '40 luna_reservar_costo proconfig', coalesce((SELECT proconfig::text FROM pg_proc WHERE oid = to_regprocedure('public.luna_reservar_costo(date, text, bigint, bigint)')), 'AUSENTE')
  UNION ALL SELECT '41 luna_reservar_costo prosecdef', coalesce((SELECT prosecdef::text FROM pg_proc WHERE oid = to_regprocedure('public.luna_reservar_costo(date, text, bigint, bigint)')), 'AUSENTE')
  UNION ALL SELECT '42 luna_reservar_costo proacl', coalesce((SELECT proacl::text FROM pg_proc WHERE oid = to_regprocedure('public.luna_reservar_costo(date, text, bigint, bigint)')), 'NULL')
  UNION ALL SELECT '43 luna_reservar_costo md5_prosrc', coalesce((SELECT md5(prosrc) FROM pg_proc WHERE oid = to_regprocedure('public.luna_reservar_costo(date, text, bigint, bigint)')), 'AUSENTE')
  UNION ALL SELECT '44 luna_reservar_costo propietario', coalesce((SELECT proowner::regrole::text FROM pg_proc WHERE oid = to_regprocedure('public.luna_reservar_costo(date, text, bigint, bigint)')), 'AUSENTE')
  UNION ALL SELECT '50 testigo 4a v2 proacl_es_NULL', (SELECT (proacl IS NULL)::text FROM pg_proc WHERE oid = to_regprocedure('public.buscar_biblioteca_v2(public.vector,text,text,integer,boolean)'))
  UNION ALL SELECT '51 v2 md5_prosrc', (SELECT md5(prosrc) FROM pg_proc WHERE oid = to_regprocedure('public.buscar_biblioteca_v2(public.vector,text,text,integer,boolean)'))
  UNION ALL SELECT '52 v2 proconfig', coalesce((SELECT proconfig::text FROM pg_proc WHERE oid = to_regprocedure('public.buscar_biblioteca_v2(public.vector,text,text,integer,boolean)')), 'NULL')
  UNION ALL SELECT '60 v3 md5_prosrc', (SELECT md5(prosrc) FROM pg_proc WHERE oid = to_regprocedure('public.buscar_biblioteca_v3(public.vector,text,text,integer,boolean,text)'))
  UNION ALL SELECT '61 v3 proacl', coalesce((SELECT proacl::text FROM pg_proc WHERE oid = to_regprocedure('public.buscar_biblioteca_v3(public.vector,text,text,integer,boolean,text)')), 'NULL')
  UNION ALL SELECT '62 v3 proconfig', coalesce((SELECT proconfig::text FROM pg_proc WHERE oid = to_regprocedure('public.buscar_biblioteca_v3(public.vector,text,text,integer,boolean,text)')), 'NULL')
  UNION ALL SELECT '70 testigo 4b v_biblio_posible_anon_erronea reloptions', coalesce((SELECT coalesce(reloptions::text, 'NULL') FROM pg_class WHERE oid = to_regclass('public.v_biblio_posible_anon_erronea')), 'AUSENTE')
  UNION ALL SELECT '71 v_biblio_posible_anon_erronea relacl', coalesce((SELECT coalesce(relacl::text, 'NULL') FROM pg_class WHERE oid = to_regclass('public.v_biblio_posible_anon_erronea')), 'AUSENTE')
  UNION ALL SELECT '80 testigo 4c auditor_devops_ro rolcanlogin', coalesce((SELECT rolcanlogin::text FROM pg_roles WHERE rolname = 'auditor_devops_ro'), 'AUSENTE')
) t ORDER BY k;
ROLLBACK;

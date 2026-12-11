-- PRECHEQUEO DE SOLO LECTURA (2026-12-11): luna_* search_path, logs de API y roles de scripts. Cero escrituras.
-- Las consultas SQL se ejecutaron en llamadas aparte con BEGIN READ ONLY; ... COMMIT;. Las consultas de logs (ClickHouse) son de solo lectura por construccion.

-- PARTE 1 · funciones propias (luna_* y las otras 8) · PRODUCCION  [herramienta execute_sql, proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T16:33:15.753Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc, p.proname, pg_get_function_identity_arguments(p.oid) AS firma, l.lanname, p.prosecdef, p.proowner::regrole::text AS propietario, p.proconfig, p.proacl::text AS proacl,
 CASE WHEN p.proconfig IS NULL THEN 'proconfig NULL: sin search_path fijado' WHEN EXISTS (SELECT 1 FROM unnest(p.proconfig) c WHERE c LIKE 'search_path=%') THEN 'search_path fijado' ELSE 'proconfig sin search_path' END AS evaluacion_search_path
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace JOIN pg_language l ON l.oid = p.prolang
LEFT JOIN pg_depend d ON d.classid = 'pg_proc'::regclass AND d.objid = p.oid AND d.deptype = 'e'
WHERE n.nspname = 'public' AND d.objid IS NULL AND p.prokind IN ('f','p')
ORDER BY (p.proname IN ('luna_liquidar_costo','luna_reservar_costo')) DESC, p.proname;
COMMIT;

-- PARTE 2 · funciones propias (luna_* y las otras) · STAGING  [herramienta execute_sql, proyecto aicakncgtuiiuomflkqj, enviado 2026-12-11T16:33:18.195Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc, p.proname, pg_get_function_identity_arguments(p.oid) AS firma, l.lanname, p.prosecdef, p.proowner::regrole::text AS propietario, p.proconfig, p.proacl::text AS proacl,
 CASE WHEN p.proconfig IS NULL THEN 'proconfig NULL: sin search_path fijado' WHEN EXISTS (SELECT 1 FROM unnest(p.proconfig) c WHERE c LIKE 'search_path=%') THEN 'search_path fijado' ELSE 'proconfig sin search_path' END AS evaluacion_search_path
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace JOIN pg_language l ON l.oid = p.prolang
LEFT JOIN pg_depend d ON d.classid = 'pg_proc'::regclass AND d.objid = p.oid AND d.deptype = 'e'
WHERE n.nspname = 'public' AND d.objid IS NULL AND p.prokind IN ('f','p')
ORDER BY (p.proname IN ('luna_liquidar_costo','luna_reservar_costo')) DESC, p.proname;
COMMIT;

-- PARTE 3a · fuentes de logs disponibles (ventana 24 h) · PRODUCCION  [herramienta query_logs, proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T16:33:28.257Z ventana=2026-12-10T16:40:00Z..2026-12-11T16:40:00Z]
select source, count(*) as n, min(timestamp) as ts_min, max(timestamp) as ts_max from logs group by source order by n desc

-- PARTE 3a · fuentes de logs disponibles (ventana 24 h) · STAGING  [herramienta query_logs, proyecto aicakncgtuiiuomflkqj, enviado 2026-12-11T16:33:29.267Z ventana=2026-12-10T16:40:00Z..2026-12-11T16:40:00Z]
select source, count(*) as n, min(timestamp) as ts_min, max(timestamp) as ts_max from logs group by source order by n desc

-- PARTE 3b · listado de nombres de atributos de edge_logs · PRODUCCION  [herramienta query_logs, proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T16:33:34.419Z ventana=2026-12-10T16:40:00Z..2026-12-11T16:40:00Z]
select distinct arrayJoin(mapKeys(log_attributes)) as k from logs where source = 'edge_logs'

-- PARTE 3c · edge_logs por ruta y rol (ventana 24 h mas reciente) · PRODUCCION  [herramienta query_logs, proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T16:33:41.315Z ventana=2026-12-10T16:40:00Z..2026-12-11T16:40:00Z]
select if(startsWith(log_attributes['request.path'],'/rest/v1/rpc/'), log_attributes['request.path'], arrayStringConcat(arraySlice(splitByChar('/', log_attributes['request.path']),1,4),'/')) as ruta, if(log_attributes['request.sb.jwt.authorization.payload.role']!='', log_attributes['request.sb.jwt.authorization.payload.role'], if(log_attributes['request.sb.jwt.apikey.payload.role']!='', concat('apikey:',log_attributes['request.sb.jwt.apikey.payload.role']), 'sin_jwt')) as rol, count(*) as n, min(timestamp) as ts_min, max(timestamp) as ts_max from logs where source='edge_logs' group by ruta, rol order by n desc limit 60

-- PARTE 3c · edge_logs por ruta y rol (ventana 24 h mas reciente) · STAGING  [herramienta query_logs, proyecto aicakncgtuiiuomflkqj, enviado 2026-12-11T16:33:44.062Z ventana=2026-12-10T16:40:00Z..2026-12-11T16:40:00Z]
select if(startsWith(log_attributes['request.path'],'/rest/v1/rpc/'), log_attributes['request.path'], arrayStringConcat(arraySlice(splitByChar('/', log_attributes['request.path']),1,4),'/')) as ruta, if(log_attributes['request.sb.jwt.authorization.payload.role']!='', log_attributes['request.sb.jwt.authorization.payload.role'], if(log_attributes['request.sb.jwt.apikey.payload.role']!='', concat('apikey:',log_attributes['request.sb.jwt.apikey.payload.role']), 'sin_jwt')) as rol, count(*) as n, min(timestamp) as ts_min, max(timestamp) as ts_max from logs where source='edge_logs' group by ruta, rol order by n desc limit 60

-- PARTE 3d · edge_logs por ruta rpc y rol (ventana 24 h previa) · PRODUCCION  [herramienta query_logs, proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T16:33:52.392Z ventana=2026-12-09T16:40:00Z..2026-12-10T16:40:00Z]
select if(startsWith(log_attributes['request.path'],'/rest/v1/rpc/'), log_attributes['request.path'], 'otras') as ruta, if(log_attributes['request.sb.jwt.authorization.payload.role']!='', log_attributes['request.sb.jwt.authorization.payload.role'], if(log_attributes['request.sb.jwt.apikey.payload.role']!='', concat('apikey:',log_attributes['request.sb.jwt.apikey.payload.role']), 'sin_jwt')) as rol, count(*) as n, min(timestamp) as ts_min, max(timestamp) as ts_max from logs where source='edge_logs' group by ruta, rol order by n desc limit 40

-- PARTE 3d · edge_logs por ruta rpc y rol (segunda ventana previa) · PRODUCCION  [herramienta query_logs, proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T16:33:54.594Z ventana=2026-12-08T16:40:00Z..2026-12-09T16:40:00Z]
select if(startsWith(log_attributes['request.path'],'/rest/v1/rpc/'), log_attributes['request.path'], 'otras') as ruta, if(log_attributes['request.sb.jwt.authorization.payload.role']!='', log_attributes['request.sb.jwt.authorization.payload.role'], if(log_attributes['request.sb.jwt.apikey.payload.role']!='', concat('apikey:',log_attributes['request.sb.jwt.apikey.payload.role']), 'sin_jwt')) as rol, count(*) as n, min(timestamp) as ts_min, max(timestamp) as ts_max from logs where source='edge_logs' group by ruta, rol order by n desc limit 40

-- PARTE 3d · edge_logs por ruta rpc y rol (ventana 24 h previa) · STAGING  [herramienta query_logs, proyecto aicakncgtuiiuomflkqj, enviado 2026-12-11T16:33:56.363Z ventana=2026-12-09T16:40:00Z..2026-12-10T16:40:00Z]
select if(startsWith(log_attributes['request.path'],'/rest/v1/rpc/'), log_attributes['request.path'], 'otras') as ruta, if(log_attributes['request.sb.jwt.authorization.payload.role']!='', log_attributes['request.sb.jwt.authorization.payload.role'], if(log_attributes['request.sb.jwt.apikey.payload.role']!='', concat('apikey:',log_attributes['request.sb.jwt.apikey.payload.role']), 'sin_jwt')) as rol, count(*) as n, min(timestamp) as ts_min, max(timestamp) as ts_max from logs where source='edge_logs' group by ruta, rol order by n desc limit 40

-- PARTE 3e · pg_stat_statements resumen · PRODUCCION  [herramienta execute_sql, proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T16:34:07.907Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc,
 (SELECT count(*) FROM pg_extension WHERE extname = 'pg_stat_statements') AS ext_instalada,
 (SELECT count(*) FROM pg_stat_statements) AS entradas_totales,
 (SELECT stats_reset FROM pg_stat_statements_info) AS stats_reset,
 (SELECT count(*) FROM pg_stat_statements WHERE query ~* 'buscar_biblioteca\M(?!_v)') AS q_buscar_biblioteca,
 (SELECT count(*) FROM pg_stat_statements WHERE query ~* 'buscar_biblioteca_v2') AS q_v2,
 (SELECT coalesce(sum(calls),0) FROM pg_stat_statements WHERE query ~* 'buscar_biblioteca_v2') AS calls_v2,
 (SELECT count(*) FROM pg_stat_statements WHERE query ~* 'buscar_biblioteca_v3') AS q_v3,
 (SELECT count(*) FROM pg_stat_statements WHERE query ~* 'buscar_conocimiento_comunidad') AS q_comunidad,
 (SELECT count(*) FROM pg_stat_statements WHERE query ~* 'buscar_plantilla') AS q_plantilla,
 (SELECT count(*) FROM pg_stat_statements WHERE query ~* 'luna_(reservar|liquidar)_costo') AS q_luna;
COMMIT;

-- PARTE 3e · pg_stat_statements resumen · STAGING  [herramienta execute_sql, proyecto aicakncgtuiiuomflkqj, enviado 2026-12-11T16:34:10.781Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc,
 (SELECT count(*) FROM pg_extension WHERE extname = 'pg_stat_statements') AS ext_instalada,
 (SELECT count(*) FROM pg_stat_statements) AS entradas_totales,
 (SELECT stats_reset FROM pg_stat_statements_info) AS stats_reset,
 (SELECT count(*) FROM pg_stat_statements WHERE query ~* 'buscar_biblioteca\M(?!_v)') AS q_buscar_biblioteca,
 (SELECT count(*) FROM pg_stat_statements WHERE query ~* 'buscar_biblioteca_v2') AS q_v2,
 (SELECT coalesce(sum(calls),0) FROM pg_stat_statements WHERE query ~* 'buscar_biblioteca_v2') AS calls_v2,
 (SELECT count(*) FROM pg_stat_statements WHERE query ~* 'buscar_biblioteca_v3') AS q_v3,
 (SELECT count(*) FROM pg_stat_statements WHERE query ~* 'buscar_conocimiento_comunidad') AS q_comunidad,
 (SELECT count(*) FROM pg_stat_statements WHERE query ~* 'buscar_plantilla') AS q_plantilla,
 (SELECT count(*) FROM pg_stat_statements WHERE query ~* 'luna_(reservar|liquidar)_costo') AS q_luna;
COMMIT;

-- PARTE 3f · pg_stat_statements por funcion de las 4 candidatas · PRODUCCION  [herramienta execute_sql, proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T16:34:21.899Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc, fn.f AS funcion,
 count(*) AS entradas, sum(s.calls) AS calls_total,
 count(*) FILTER (WHERE s.query ~* '(pg_proc|pg_get_functiondef|pg_catalog|information_schema|create (or replace )?function|comment on|grant |revoke |alter function|has_function_privilege|proacl|prosrc)') AS entradas_metadatos_ddl,
 coalesce(sum(s.calls) FILTER (WHERE s.query !~* '(pg_proc|pg_get_functiondef|pg_catalog|information_schema|create (or replace )?function|comment on|grant |revoke |alter function|has_function_privilege|proacl|prosrc)'), 0) AS calls_candidatos_a_invocacion_real
FROM (VALUES ('buscar_biblioteca\M(?!_v)'), ('buscar_biblioteca_v2'), ('buscar_conocimiento_comunidad'), ('buscar_plantilla')) AS fn(f)
LEFT JOIN pg_stat_statements s ON s.query ~* fn.f
GROUP BY fn.f ORDER BY fn.f;
COMMIT;

-- PARTE 3g · pg_stat_statements por rol ejecutor · PRODUCCION  [herramienta execute_sql, proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T16:35:00.293Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc, s.userid::regrole::text AS rol_ejecutor,
 count(*) AS entradas, sum(s.calls) AS calls,
 count(*) FILTER (WHERE s.query ~* '^\s*(insert into|update|delete from|truncate|create |alter |drop )') AS entradas_escritura_ddl,
 count(*) FILTER (WHERE s.query ~* 'insert into\s+(public\.)?biblioteca_vectores') AS entradas_insert_biblioteca_vectores
FROM pg_stat_statements s GROUP BY 3 ORDER BY calls DESC;
COMMIT;

-- PARTE 3h · pg_stat_statements por funcion y rol ejecutor · PRODUCCION  [herramienta execute_sql, proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T16:35:06.284Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc, fn.f AS funcion, s.userid::regrole::text AS rol_ejecutor, count(*) AS entradas, sum(s.calls) AS calls,
 coalesce(sum(s.calls) FILTER (WHERE s.query !~* '(pg_proc|pg_get_functiondef|pg_catalog|information_schema|create (or replace )?function|comment on|grant |revoke |alter function|has_function_privilege|proacl|prosrc)'), 0) AS calls_excl_metadatos
FROM (VALUES ('buscar_biblioteca\M(?!_v)'), ('buscar_biblioteca_v2'), ('buscar_conocimiento_comunidad'), ('buscar_plantilla')) AS fn(f)
JOIN pg_stat_statements s ON s.query ~* fn.f
GROUP BY fn.f, 4 ORDER BY fn.f, calls DESC;
COMMIT;

-- PARTE 3i · entradas del rol anon en pg_stat_statements · PRODUCCION  [herramienta execute_sql, proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T16:35:08.806Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc, s.userid::regrole::text AS rol_ejecutor, s.calls,
 CASE WHEN s.query ~* 'buscar_|luna_|paypal_|resolver_articulo' THEN 'menciona_funcion_propia' WHEN s.query ~* 'pg_(class|proc|namespace|catalog)|information_schema|set_config|current_setting' THEN 'metadatos_o_config' ELSE 'otra' END AS categoria,
 left(regexp_replace(s.query, '\s+', ' ', 'g'), 40) AS inicio_consulta_40c
FROM pg_stat_statements s WHERE s.userid::regrole::text = 'anon';
COMMIT;

-- PARTE 5 · integridad · PRODUCCION  [herramienta execute_sql, proyecto thgrhueckkjdutjvcufp, enviado 2026-12-11T16:35:31.718Z]
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT current_setting('transaction_read_only') AS transaction_read_only, now() AS ts_utc,
 (SELECT count(*) FROM public.biblioteca_vectores) AS biblioteca_vectores,
 (SELECT count(*) FROM public.biblioteca_vectores_backup_ola18_20261210) AS respaldo_c9,
 (SELECT count(*) FROM public.biblioteca_vectores_ola18_jca_1987_01_backup) AS respaldo_paso0,
 (SELECT count(*) FROM public.feature_flags) AS feature_flags,
 (SELECT md5(string_agg(flag_name || '|' || enabled::text || '|' || coalesce(array_to_string(allowed_emails, ';'), '') || '|' || updated_at::text || '|' || coalesce(updated_by, ''), '#' ORDER BY flag_name)) FROM public.feature_flags) AS feature_flags_huella;
COMMIT;

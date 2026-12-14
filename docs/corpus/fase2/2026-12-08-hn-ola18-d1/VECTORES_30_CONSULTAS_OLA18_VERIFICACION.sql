-- VERIFICACION EN PRODUCCION DE LOS 30 VECTORES ARCHIVADOS (VECTORES_30_CONSULTAS_OLA18.json) - SOLO LECTURA
-- Devuelve, para cada una de las 30 filas testigo, la dimension y el SHA-256 del texto del embedding almacenado (embedding::text, UTF-8), para compararlos con el
-- SHA-256 individual archivado en el .json. Si coinciden, los vectores archivados son byte a byte los almacenados en la base, que son los que usaron la bateria ANTES
-- y el Top-25 exacto (ambos tomaron el embedding de la propia fila por id).
BEGIN READ ONLY;
SHOW transaction_read_only;
SELECT jsonb_build_object('transaction_read_only', current_setting('transaction_read_only'), 'now_inicio', now(),
 'consultas', (SELECT jsonb_agg(jsonb_build_object('n', q.n, 'id', q.id, 'encontrada', b.id IS NOT NULL, 'dims', vector_dims(b.embedding), 'sha256_embedding_text', encode(sha256(convert_to(b.embedding::text, 'UTF8')), 'hex')) ORDER BY q.n)
   FROM unnest(ARRAY[
    'OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:15','OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:101','OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:14',
    'mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a','mayalex_normativos:01_PENAL_7a02f00a_0174_doc_a290f50e','mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2',
    'mayalex_normativos:cpc_comentado_art0196_comentario_c3','mayalex_normativos:cpc_comentado_art0256_comentario_c0','OLA4_CC_2014_01:CODIGO_CIVIL:1879',
    'OLA5_CF_2023_01:CODIGO_FAMILIA:120-A','OLA5_CF_2023_01:CODIGO_FAMILIA:175','OLA5_CF_2023_01:CODIGO_FAMILIA:196',
    'mayalex_normativos:reglamento_notariado_2012_a17','OLA10_NOT_2006_01:LEY_NOTARIADO:28','OLA10_NOT_2006_01:LEY_NOTARIADO:45',
    'OLA7_CT_2023_01:CODIGO_TRABAJO:218','OLA7_CT_2023_01:CODIGO_TRABAJO:654','OLA7_CT_2023_01:CODIGO_TRABAJO:780',
    'OLA11_ADOP_2019_01:LEY_ADOPCIONES:14','OLA11_ADOP_2019_01:LEY_ADOPCIONES:55','OLA11_ADOP_2019_01:LEY_ADOPCIONES:62',
    'OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:116','OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:155','OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:66',
    'OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202','OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38','OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78',
    'A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37','OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:193','OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:21'
   ]) WITH ORDINALITY AS q(id, n) LEFT JOIN public.biblioteca_vectores b ON b.id = q.id),
 'now_cierre', clock_timestamp())::text AS salida;
COMMIT;

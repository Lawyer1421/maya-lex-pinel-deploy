-- Q2-v3 · LISTAS del pool vigente (…, 20, true) y conteo del pool general (…, 25, false) de buscar_biblioteca_v3 para las 30 consultas FIJADAS (ids de Q1). SOLO LECTURA.
-- PRIMARY (criterio por metadata, ver el .md): es_norma_vigente IS TRUE y coalesce(metadata->>'rol','PRIMARY') = 'PRIMARY'. Las listas conservan el orden de retorno de la función.
WITH q(id) AS (VALUES
    ('OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:15'),
    ('OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:101'),
    ('OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:14'),
    ('mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a'),
    ('mayalex_normativos:01_PENAL_7a02f00a_0174_doc_a290f50e'),
    ('mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2'),
    ('mayalex_normativos:cpc_comentado_art0196_comentario_c3'),
    ('mayalex_normativos:cpc_comentado_art0256_comentario_c0'),
    ('OLA4_CC_2014_01:CODIGO_CIVIL:1879'),
    ('OLA5_CF_2023_01:CODIGO_FAMILIA:120-A'),
    ('OLA5_CF_2023_01:CODIGO_FAMILIA:175'),
    ('OLA5_CF_2023_01:CODIGO_FAMILIA:196'),
    ('mayalex_normativos:reglamento_notariado_2012_a17'),
    ('OLA10_NOT_2006_01:LEY_NOTARIADO:28'),
    ('OLA10_NOT_2006_01:LEY_NOTARIADO:45'),
    ('OLA7_CT_2023_01:CODIGO_TRABAJO:218'),
    ('OLA7_CT_2023_01:CODIGO_TRABAJO:654'),
    ('OLA7_CT_2023_01:CODIGO_TRABAJO:780'),
    ('OLA11_ADOP_2019_01:LEY_ADOPCIONES:14'),
    ('OLA11_ADOP_2019_01:LEY_ADOPCIONES:55'),
    ('OLA11_ADOP_2019_01:LEY_ADOPCIONES:62'),
    ('OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:116'),
    ('OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:155'),
    ('OLA9_CTRIB_2024_01:CODIGO_TRIBUTARIO:66'),
    ('OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:202'),
    ('OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:38'),
    ('OLA12_LOAT_2007_01:LEY_ORGANIZACION_TRIBUNALES:78'),
    ('A03_CODIGO_NINEZ_01:CODIGO_NINEZ:37'),
    ('OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:193'),
    ('OLA13_RLMUN_1993_01:REGLAMENTO_LEY_MUNICIPALIDADES:21')
), e AS (SELECT q.id AS qid, (SELECT embedding FROM public.biblioteca_vectores WHERE id = q.id) AS embedding FROM q),
v AS (
  SELECT e.qid, r.id, r.ord, (b.es_norma_vigente IS TRUE AND coalesce(b.metadata->>'rol','PRIMARY') = 'PRIMARY') AS es_primary
  FROM e CROSS JOIN LATERAL public.buscar_biblioteca_v3(e.embedding, 'mayalex_normativos', NULL, 20, true, 'HN') WITH ORDINALITY AS r(id, similarity, ord) JOIN public.biblioteca_vectores b ON b.id = r.id
), g AS (SELECT e.qid, count(*) AS n FROM e CROSS JOIN LATERAL public.buscar_biblioteca_v3(e.embedding, 'mayalex_normativos', NULL, 25, false, 'HN') r GROUP BY e.qid)
SELECT now() AS ts_servidor, current_database() AS base, 'v3' AS funcion, q.id AS qid, count(v.id) AS n_vigente, (SELECT n FROM g WHERE g.qid = q.id) AS n_general,
  count(v.id) FILTER (WHERE v.es_primary) AS n_primary, md5(string_agg(v.id, ',' ORDER BY v.ord) FILTER (WHERE v.es_primary)) AS md5_primary,
  json_agg(v.id ORDER BY v.ord) FILTER (WHERE v.es_primary) AS primary_ids
FROM q LEFT JOIN v ON v.qid = q.id GROUP BY q.id ORDER BY q.id;

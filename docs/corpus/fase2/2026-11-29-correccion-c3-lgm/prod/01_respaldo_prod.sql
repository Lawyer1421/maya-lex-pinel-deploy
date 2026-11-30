-- Corrección C3 · LGM · residuos mecánicos de OCR · paso 01 · respaldo protegido (V5)
-- DESTINO EXCLUSIVO: mayalex-ia-pinel-hn (producción) (thgrhueckkjdutjvcufp). Solo tras la firma «C3 FIRMADA» del CLO en el dictamen; el ejecutor verifica ref y huella.
-- Generado por scripts/olas/correccion-c3-lgm-ocr.ts; no editar a mano (la huella está en manifiesto.json y en el dictamen).

BEGIN;
-- 01 · Respaldo protegido de las 11 filas auditadas (idempotente).
DO $c3$ DECLARE n int; BEGIN
  SELECT count(*) INTO n FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA15_LGM_2016_01';
  IF n <> 87 THEN RAISE EXCEPTION 'C3: el lote OLA15_LGM_2016_01 tiene % filas (esperadas 87)', n; END IF;
  IF to_regclass('public.biblioteca_vectores_c3_lgm_ocr_backup') IS NULL THEN
    -- Solo se respalda el estado auditado: las 11 filas con su huella previa, V5, vigentes y visibles.
    SELECT count(*) INTO n FROM public.biblioteca_vectores b JOIN (VALUES ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:5', 'dc97f23ea9eeee141099f017f49a185bb689427f3cf7911f95834ab62b624971'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:13', '6cfc821522ad06799d928b63831d9bacab127e90ab335ef9599235fe3061cf41'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:17', 'ffa970ee85bc8470e7e4ec58f9d7b94b8b6489832678a457ef7099a99bac11ac'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:35', 'eefadf21d04cfb5e216b6d59f1a302f3ea3107d9e89e62bc49060b487f276399'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:42', '3a61f406cd525c864d0ba8bdb5f344744977939337f097a05e22bca533b7b7f5'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:43', '2064d0a216cfb5dd07bf42d43958a59b23237c38a4c351608a967cec3c4e57c4'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:53', '19bfcb845699e271f7d3465754a3ad11257027606c988321f3e37000e1ac365f'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:55', 'f55342df1691cd5c41d61b9433f5608fbbb331274b11c139a094ceb88bb12388'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:58', '188b83839f89c57298445f898ff29044d3a29651bbb0490f2aef481c043a8682'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:62', 'b636d895dbc58ab4df754af606c2065e553af6dfb6d654417ee7d1d192e7f300'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:75', 'a0be6efd534bddd246c604d3ddb03d650e9bf15a152d612df60dc661d6af6352')) v(id, pre) ON b.id = v.id
     WHERE b.hash_contenido = v.pre AND encode(sha256(convert_to(b.contenido,'UTF8')),'hex') = v.pre AND b.ingest_batch = 'OLA15_LGM_2016_01' AND b.metadata->>'estado_v' = 'V5'
       AND b.es_norma_vigente AND NOT b.revision_pendiente;
    IF n <> 11 THEN RAISE EXCEPTION 'C3: % de 11 filas en el estado auditado (V5); no se respalda', n; END IF;
    CREATE TABLE public.biblioteca_vectores_c3_lgm_ocr_backup AS SELECT * FROM public.biblioteca_vectores WHERE id IN ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:5', 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:13', 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:17', 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:35', 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:42', 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:43', 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:53', 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:55', 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:58', 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:62', 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:75');
    RAISE NOTICE 'C3: respaldo creado (public.biblioteca_vectores_c3_lgm_ocr_backup)';
  ELSE
    RAISE NOTICE 'C3: el respaldo ya existía; se verifica';
  END IF;
END $c3$;
ALTER TABLE public.biblioteca_vectores_c3_lgm_ocr_backup ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.biblioteca_vectores_c3_lgm_ocr_backup FROM PUBLIC, anon, authenticated;
DO $c3$ DECLARE n int; rol_bd text; priv text; BEGIN
  SELECT count(*) INTO n FROM public.biblioteca_vectores_c3_lgm_ocr_backup;
  IF n <> 11 THEN RAISE EXCEPTION 'C3: el respaldo tiene % filas (esperadas 11)', n; END IF;
  SELECT count(*) INTO n FROM public.biblioteca_vectores_c3_lgm_ocr_backup r JOIN (VALUES ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:5', 'dc97f23ea9eeee141099f017f49a185bb689427f3cf7911f95834ab62b624971'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:13', '6cfc821522ad06799d928b63831d9bacab127e90ab335ef9599235fe3061cf41'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:17', 'ffa970ee85bc8470e7e4ec58f9d7b94b8b6489832678a457ef7099a99bac11ac'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:35', 'eefadf21d04cfb5e216b6d59f1a302f3ea3107d9e89e62bc49060b487f276399'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:42', '3a61f406cd525c864d0ba8bdb5f344744977939337f097a05e22bca533b7b7f5'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:43', '2064d0a216cfb5dd07bf42d43958a59b23237c38a4c351608a967cec3c4e57c4'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:53', '19bfcb845699e271f7d3465754a3ad11257027606c988321f3e37000e1ac365f'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:55', 'f55342df1691cd5c41d61b9433f5608fbbb331274b11c139a094ceb88bb12388'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:58', '188b83839f89c57298445f898ff29044d3a29651bbb0490f2aef481c043a8682'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:62', 'b636d895dbc58ab4df754af606c2065e553af6dfb6d654417ee7d1d192e7f300'), ('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:75', 'a0be6efd534bddd246c604d3ddb03d650e9bf15a152d612df60dc661d6af6352')) v(id, pre) ON r.id = v.id
   WHERE r.hash_contenido = v.pre AND encode(sha256(convert_to(r.contenido,'UTF8')),'hex') = v.pre AND r.metadata->>'estado_v' = 'V5';
  IF n <> 11 THEN RAISE EXCEPTION 'C3: el respaldo no contiene las 11 filas auditadas (V5)'; END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.biblioteca_vectores_c3_lgm_ocr_backup'::regclass) THEN RAISE EXCEPTION 'C3: el respaldo no tiene RLS'; END IF;
  FOREACH rol_bd IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    FOREACH priv IN ARRAY ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'] LOOP
      IF has_table_privilege(rol_bd, 'public.biblioteca_vectores_c3_lgm_ocr_backup', priv) THEN RAISE EXCEPTION 'C3: % conserva % sobre el respaldo', rol_bd, priv; END IF;
    END LOOP;
  END LOOP;
  RAISE NOTICE 'C3: respaldo verificado (11 filas auditadas, RLS activo, sin privilegios para anon/authenticated)';
END $c3$;
COMMIT;

-- Corrección C3 · LGM · residuos mecánicos de OCR · paso 99 · reversión (solo por orden expresa)
-- DESTINO EXCLUSIVO: mayalex-ia-pinel-hn (producción) (thgrhueckkjdutjvcufp). Solo tras la firma «C3 FIRMADA» del CLO en el dictamen; el ejecutor verifica ref y huella.
-- Generado por scripts/olas/correccion-c3-lgm-ocr.ts; no editar a mano (la huella está en manifiesto.json y en el dictamen).

BEGIN;
-- 99 · Reversión: devuelve las 11 filas al respaldo, byte a byte (idempotente). Exige orden expresa del CLO.
DO $c3$ DECLARE n int; ya int := 0; hechas int := 0; BEGIN
  IF to_regclass('public.biblioteca_vectores_c3_lgm_ocr_backup') IS NULL THEN RAISE EXCEPTION 'C3: falta el respaldo; no hay nada que revertir con seguridad'; END IF;
  PERFORM 1 FROM public.biblioteca_vectores b JOIN public.biblioteca_vectores_c3_lgm_ocr_backup k USING (id) WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:5' AND to_jsonb(b) = to_jsonb(k);
  IF FOUND THEN ya := ya + 1;
  ELSE
    UPDATE public.biblioteca_vectores b SET contenido = k.contenido, hash_contenido = k.hash_contenido, embedding = k.embedding, metadata = k.metadata
      FROM public.biblioteca_vectores_c3_lgm_ocr_backup k
     WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:5' AND k.id = b.id AND b.hash_contenido = '6c3aa32ad68c41141f70a66856d700eb62908f951a014695aa4b348ae6112280' AND encode(sha256(convert_to(b.contenido,'UTF8')),'hex') = '6c3aa32ad68c41141f70a66856d700eb62908f951a014695aa4b348ae6112280' AND b.metadata = (k.metadata || jsonb_build_object('article_sha256', '6c3aa32ad68c41141f70a66856d700eb62908f951a014695aa4b348ae6112280',
      'correcciones_saneamiento', coalesce(k.metadata->'correcciones_saneamiento', '[]'::jsonb) || '["C3_RESIDUO_OCR: «conforme ala presente Ley» → «conforme a la presente Ley» (pág. 4: «conforme» al pie de la col. izq. y «a la presente Ley.» al inicio de la der.)"]'::jsonb,
      'correcciones_clo', coalesce(k.metadata->'correcciones_clo', '[]'::jsonb) || '[{"id":"C3","fecha":"2026-11-29","dictamen":"docs/corpus/fase2/2026-11-29-correccion-c3-lgm/DICTAMEN_CORRECCION_C3_LGM.md","hash_anterior":"dc97f23ea9eeee141099f017f49a185bb689427f3cf7911f95834ab62b624971"}]'::jsonb))
       AND (to_jsonb(b) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata') = (to_jsonb(k) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata');
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> 1 THEN RAISE EXCEPTION 'C3: OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:5 no está ni corregida por C3 ni en el estado del respaldo; no se toca'; END IF;
    hechas := hechas + 1;
  END IF;
  PERFORM 1 FROM public.biblioteca_vectores b JOIN public.biblioteca_vectores_c3_lgm_ocr_backup k USING (id) WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:13' AND to_jsonb(b) = to_jsonb(k);
  IF FOUND THEN ya := ya + 1;
  ELSE
    UPDATE public.biblioteca_vectores b SET contenido = k.contenido, hash_contenido = k.hash_contenido, embedding = k.embedding, metadata = k.metadata
      FROM public.biblioteca_vectores_c3_lgm_ocr_backup k
     WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:13' AND k.id = b.id AND b.hash_contenido = '3b0df28e8128fb0fd71252e96e941f7119dfe148b584a535cfdd80be11be09d7' AND encode(sha256(convert_to(b.contenido,'UTF8')),'hex') = '3b0df28e8128fb0fd71252e96e941f7119dfe148b584a535cfdd80be11be09d7' AND b.metadata = (k.metadata || jsonb_build_object('article_sha256', '3b0df28e8128fb0fd71252e96e941f7119dfe148b584a535cfdd80be11be09d7',
      'correcciones_saneamiento', coalesce(k.metadata->'correcciones_saneamiento', '[]'::jsonb) || '["C3_RESIDUO_OCR: «satisfecho enel caso» → «satisfecho en el caso» (pág. 6 izq.: «en el caso de un mensaje de datos electrónico:»)","C3_RESIDUO_OCR: «acuerdo escrito : entre» → «acuerdo escrito entre» (pág. 6 izq.: «…cualquier acuerdo escrito» / «entre las partes.», sin dos puntos)"]'::jsonb,
      'correcciones_clo', coalesce(k.metadata->'correcciones_clo', '[]'::jsonb) || '[{"id":"C3","fecha":"2026-11-29","dictamen":"docs/corpus/fase2/2026-11-29-correccion-c3-lgm/DICTAMEN_CORRECCION_C3_LGM.md","hash_anterior":"6cfc821522ad06799d928b63831d9bacab127e90ab335ef9599235fe3061cf41"}]'::jsonb))
       AND (to_jsonb(b) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata') = (to_jsonb(k) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata');
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> 1 THEN RAISE EXCEPTION 'C3: OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:13 no está ni corregida por C3 ni en el estado del respaldo; no se toca'; END IF;
    hechas := hechas + 1;
  END IF;
  PERFORM 1 FROM public.biblioteca_vectores b JOIN public.biblioteca_vectores_c3_lgm_ocr_backup k USING (id) WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:17' AND to_jsonb(b) = to_jsonb(k);
  IF FOUND THEN ya := ya + 1;
  ELSE
    UPDATE public.biblioteca_vectores b SET contenido = k.contenido, hash_contenido = k.hash_contenido, embedding = k.embedding, metadata = k.metadata
      FROM public.biblioteca_vectores_c3_lgm_ocr_backup k
     WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:17' AND k.id = b.id AND b.hash_contenido = 'b32330486e3f1e360f848c6a41e4f74f7902190a318ff928decdaa6b23e990f3' AND encode(sha256(convert_to(b.contenido,'UTF8')),'hex') = 'b32330486e3f1e360f848c6a41e4f74f7902190a318ff928decdaa6b23e990f3' AND b.metadata = (k.metadata || jsonb_build_object('article_sha256', 'b32330486e3f1e360f848c6a41e4f74f7902190a318ff928decdaa6b23e990f3',
      'correcciones_saneamiento', coalesce(k.metadata->'correcciones_saneamiento', '[]'::jsonb) || '["C3_RESIDUO_OCR: «pero enel caso» → «pero en el caso» (pág. 7 izq.: «en el caso de que éstos sean fungibles»)"]'::jsonb,
      'correcciones_clo', coalesce(k.metadata->'correcciones_clo', '[]'::jsonb) || '[{"id":"C3","fecha":"2026-11-29","dictamen":"docs/corpus/fase2/2026-11-29-correccion-c3-lgm/DICTAMEN_CORRECCION_C3_LGM.md","hash_anterior":"ffa970ee85bc8470e7e4ec58f9d7b94b8b6489832678a457ef7099a99bac11ac"}]'::jsonb))
       AND (to_jsonb(b) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata') = (to_jsonb(k) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata');
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> 1 THEN RAISE EXCEPTION 'C3: OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:17 no está ni corregida por C3 ni en el estado del respaldo; no se toca'; END IF;
    hechas := hechas + 1;
  END IF;
  PERFORM 1 FROM public.biblioteca_vectores b JOIN public.biblioteca_vectores_c3_lgm_ocr_backup k USING (id) WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:35' AND to_jsonb(b) = to_jsonb(k);
  IF FOUND THEN ya := ya + 1;
  ELSE
    UPDATE public.biblioteca_vectores b SET contenido = k.contenido, hash_contenido = k.hash_contenido, embedding = k.embedding, metadata = k.metadata
      FROM public.biblioteca_vectores_c3_lgm_ocr_backup k
     WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:35' AND k.id = b.id AND b.hash_contenido = 'f0d229095020febdc53093ff85611ec14ad751d5ba462b78c7468e33d94ab35f' AND encode(sha256(convert_to(b.contenido,'UTF8')),'hex') = 'f0d229095020febdc53093ff85611ec14ad751d5ba462b78c7468e33d94ab35f' AND b.metadata = (k.metadata || jsonb_build_object('article_sha256', 'f0d229095020febdc53093ff85611ec14ad751d5ba462b78c7468e33d94ab35f',
      'correcciones_saneamiento', coalesce(k.metadata->'correcciones_saneamiento', '[]'::jsonb) || '["C3_RESIDUO_OCR: «GARANTE. Enel caso» → «GARANTE. En el caso» (pág. 10 der.: «GARANTE. En el caso de garantías mobiliarias»)"]'::jsonb,
      'correcciones_clo', coalesce(k.metadata->'correcciones_clo', '[]'::jsonb) || '[{"id":"C3","fecha":"2026-11-29","dictamen":"docs/corpus/fase2/2026-11-29-correccion-c3-lgm/DICTAMEN_CORRECCION_C3_LGM.md","hash_anterior":"eefadf21d04cfb5e216b6d59f1a302f3ea3107d9e89e62bc49060b487f276399"}]'::jsonb))
       AND (to_jsonb(b) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata') = (to_jsonb(k) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata');
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> 1 THEN RAISE EXCEPTION 'C3: OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:35 no está ni corregida por C3 ni en el estado del respaldo; no se toca'; END IF;
    hechas := hechas + 1;
  END IF;
  PERFORM 1 FROM public.biblioteca_vectores b JOIN public.biblioteca_vectores_c3_lgm_ocr_backup k USING (id) WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:42' AND to_jsonb(b) = to_jsonb(k);
  IF FOUND THEN ya := ya + 1;
  ELSE
    UPDATE public.biblioteca_vectores b SET contenido = k.contenido, hash_contenido = k.hash_contenido, embedding = k.embedding, metadata = k.metadata
      FROM public.biblioteca_vectores_c3_lgm_ocr_backup k
     WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:42' AND k.id = b.id AND b.hash_contenido = 'ef3a3b3c3119b60ce4573393e47387b99a907c2d5871d325f910db385024c817' AND encode(sha256(convert_to(b.contenido,'UTF8')),'hex') = 'ef3a3b3c3119b60ce4573393e47387b99a907c2d5871d325f910db385024c817' AND b.metadata = (k.metadata || jsonb_build_object('article_sha256', 'ef3a3b3c3119b60ce4573393e47387b99a907c2d5871d325f910db385024c817',
      'correcciones_saneamiento', coalesce(k.metadata->'correcciones_saneamiento', '[]'::jsonb) || '["C3_RESIDUO_OCR: «únicamente . ala verificación» → «únicamente a la verificación» (pág. 11 der.: «únicamente» / «a la verificación», sin punto (mancha en el margen de la CCIT))"]'::jsonb,
      'correcciones_clo', coalesce(k.metadata->'correcciones_clo', '[]'::jsonb) || '[{"id":"C3","fecha":"2026-11-29","dictamen":"docs/corpus/fase2/2026-11-29-correccion-c3-lgm/DICTAMEN_CORRECCION_C3_LGM.md","hash_anterior":"3a61f406cd525c864d0ba8bdb5f344744977939337f097a05e22bca533b7b7f5"}]'::jsonb))
       AND (to_jsonb(b) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata') = (to_jsonb(k) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata');
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> 1 THEN RAISE EXCEPTION 'C3: OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:42 no está ni corregida por C3 ni en el estado del respaldo; no se toca'; END IF;
    hechas := hechas + 1;
  END IF;
  PERFORM 1 FROM public.biblioteca_vectores b JOIN public.biblioteca_vectores_c3_lgm_ocr_backup k USING (id) WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:43' AND to_jsonb(b) = to_jsonb(k);
  IF FOUND THEN ya := ya + 1;
  ELSE
    UPDATE public.biblioteca_vectores b SET contenido = k.contenido, hash_contenido = k.hash_contenido, embedding = k.embedding, metadata = k.metadata
      FROM public.biblioteca_vectores_c3_lgm_ocr_backup k
     WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:43' AND k.id = b.id AND b.hash_contenido = '90afecaa8844fe8789899f33909d84aab3011140298a962fc5ef8b87ef23e6f7' AND encode(sha256(convert_to(b.contenido,'UTF8')),'hex') = '90afecaa8844fe8789899f33909d84aab3011140298a962fc5ef8b87ef23e6f7' AND b.metadata = (k.metadata || jsonb_build_object('article_sha256', '90afecaa8844fe8789899f33909d84aab3011140298a962fc5ef8b87ef23e6f7',
      'correcciones_saneamiento', coalesce(k.metadata->'correcciones_saneamiento', '[]'::jsonb) || '["C3_RESIDUO_OCR: «autorización ; del deudor» → «autorización del deudor» (pág. 12 izq.: «…contar con la autorización» / «del deudor garante», sin punto y coma)"]'::jsonb,
      'correcciones_clo', coalesce(k.metadata->'correcciones_clo', '[]'::jsonb) || '[{"id":"C3","fecha":"2026-11-29","dictamen":"docs/corpus/fase2/2026-11-29-correccion-c3-lgm/DICTAMEN_CORRECCION_C3_LGM.md","hash_anterior":"2064d0a216cfb5dd07bf42d43958a59b23237c38a4c351608a967cec3c4e57c4"}]'::jsonb))
       AND (to_jsonb(b) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata') = (to_jsonb(k) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata');
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> 1 THEN RAISE EXCEPTION 'C3: OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:43 no está ni corregida por C3 ni en el estado del respaldo; no se toca'; END IF;
    hechas := hechas + 1;
  END IF;
  PERFORM 1 FROM public.biblioteca_vectores b JOIN public.biblioteca_vectores_c3_lgm_ocr_backup k USING (id) WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:53' AND to_jsonb(b) = to_jsonb(k);
  IF FOUND THEN ya := ya + 1;
  ELSE
    UPDATE public.biblioteca_vectores b SET contenido = k.contenido, hash_contenido = k.hash_contenido, embedding = k.embedding, metadata = k.metadata
      FROM public.biblioteca_vectores_c3_lgm_ocr_backup k
     WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:53' AND k.id = b.id AND b.hash_contenido = 'ccb143a11f5ee38a50d4bbf3a7a3b5387945fc52ac2d08c8998a6a339f0023ca' AND encode(sha256(convert_to(b.contenido,'UTF8')),'hex') = 'ccb143a11f5ee38a50d4bbf3a7a3b5387945fc52ac2d08c8998a6a339f0023ca' AND b.metadata = (k.metadata || jsonb_build_object('article_sha256', 'ccb143a11f5ee38a50d4bbf3a7a3b5387945fc52ac2d08c8998a6a339f0023ca',
      'correcciones_saneamiento', coalesce(k.metadata->'correcciones_saneamiento', '[]'::jsonb) || '["C3_RESIDUO_OCR: «posterioridad ala garantía» → «posterioridad a la garantía» (pág. 13 der.: «con posterioridad» / «a la garantía anterior.»)"]'::jsonb,
      'correcciones_clo', coalesce(k.metadata->'correcciones_clo', '[]'::jsonb) || '[{"id":"C3","fecha":"2026-11-29","dictamen":"docs/corpus/fase2/2026-11-29-correccion-c3-lgm/DICTAMEN_CORRECCION_C3_LGM.md","hash_anterior":"19bfcb845699e271f7d3465754a3ad11257027606c988321f3e37000e1ac365f"}]'::jsonb))
       AND (to_jsonb(b) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata') = (to_jsonb(k) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata');
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> 1 THEN RAISE EXCEPTION 'C3: OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:53 no está ni corregida por C3 ni en el estado del respaldo; no se toca'; END IF;
    hechas := hechas + 1;
  END IF;
  PERFORM 1 FROM public.biblioteca_vectores b JOIN public.biblioteca_vectores_c3_lgm_ocr_backup k USING (id) WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:55' AND to_jsonb(b) = to_jsonb(k);
  IF FOUND THEN ya := ya + 1;
  ELSE
    UPDATE public.biblioteca_vectores b SET contenido = k.contenido, hash_contenido = k.hash_contenido, embedding = k.embedding, metadata = k.metadata
      FROM public.biblioteca_vectores_c3_lgm_ocr_backup k
     WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:55' AND k.id = b.id AND b.hash_contenido = 'fd518dbae351290517abd57eb55fce94a3d90c20ccb3b9cf76a48ed05ef4c0a5' AND encode(sha256(convert_to(b.contenido,'UTF8')),'hex') = 'fd518dbae351290517abd57eb55fce94a3d90c20ccb3b9cf76a48ed05ef4c0a5' AND b.metadata = (k.metadata || jsonb_build_object('article_sha256', 'fd518dbae351290517abd57eb55fce94a3d90c20ccb3b9cf76a48ed05ef4c0a5',
      'correcciones_saneamiento', coalesce(k.metadata->'correcciones_saneamiento', '[]'::jsonb) || '["C3_RESIDUO_OCR: «Fuera delos supuestos» → «Fuera de los supuestos» (pág. 14 der.: «3) Fuera de los supuestos previstos»)"]'::jsonb,
      'correcciones_clo', coalesce(k.metadata->'correcciones_clo', '[]'::jsonb) || '[{"id":"C3","fecha":"2026-11-29","dictamen":"docs/corpus/fase2/2026-11-29-correccion-c3-lgm/DICTAMEN_CORRECCION_C3_LGM.md","hash_anterior":"f55342df1691cd5c41d61b9433f5608fbbb331274b11c139a094ceb88bb12388"}]'::jsonb))
       AND (to_jsonb(b) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata') = (to_jsonb(k) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata');
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> 1 THEN RAISE EXCEPTION 'C3: OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:55 no está ni corregida por C3 ni en el estado del respaldo; no se toca'; END IF;
    hechas := hechas + 1;
  END IF;
  PERFORM 1 FROM public.biblioteca_vectores b JOIN public.biblioteca_vectores_c3_lgm_ocr_backup k USING (id) WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:58' AND to_jsonb(b) = to_jsonb(k);
  IF FOUND THEN ya := ya + 1;
  ELSE
    UPDATE public.biblioteca_vectores b SET contenido = k.contenido, hash_contenido = k.hash_contenido, embedding = k.embedding, metadata = k.metadata
      FROM public.biblioteca_vectores_c3_lgm_ocr_backup k
     WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:58' AND k.id = b.id AND b.hash_contenido = '79351258202b7ac1d30c17438634657e35a66244f4d372878a6aa2fee30c07e1' AND encode(sha256(convert_to(b.contenido,'UTF8')),'hex') = '79351258202b7ac1d30c17438634657e35a66244f4d372878a6aa2fee30c07e1' AND b.metadata = (k.metadata || jsonb_build_object('article_sha256', '79351258202b7ac1d30c17438634657e35a66244f4d372878a6aa2fee30c07e1',
      'correcciones_saneamiento', coalesce(k.metadata->'correcciones_saneamiento', '[]'::jsonb) || '["C3_RESIDUO_OCR: «partes enel formulario» → «partes en el formulario» (pág. 16 izq.: «…de las partes en el» / «formulario registral»)"]'::jsonb,
      'correcciones_clo', coalesce(k.metadata->'correcciones_clo', '[]'::jsonb) || '[{"id":"C3","fecha":"2026-11-29","dictamen":"docs/corpus/fase2/2026-11-29-correccion-c3-lgm/DICTAMEN_CORRECCION_C3_LGM.md","hash_anterior":"188b83839f89c57298445f898ff29044d3a29651bbb0490f2aef481c043a8682"}]'::jsonb))
       AND (to_jsonb(b) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata') = (to_jsonb(k) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata');
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> 1 THEN RAISE EXCEPTION 'C3: OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:58 no está ni corregida por C3 ni en el estado del respaldo; no se toca'; END IF;
    hechas := hechas + 1;
  END IF;
  PERFORM 1 FROM public.biblioteca_vectores b JOIN public.biblioteca_vectores_c3_lgm_ocr_backup k USING (id) WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:62' AND to_jsonb(b) = to_jsonb(k);
  IF FOUND THEN ya := ya + 1;
  ELSE
    UPDATE public.biblioteca_vectores b SET contenido = k.contenido, hash_contenido = k.hash_contenido, embedding = k.embedding, metadata = k.metadata
      FROM public.biblioteca_vectores_c3_lgm_ocr_backup k
     WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:62' AND k.id = b.id AND b.hash_contenido = '4384307cc92021ba75312bc978e101da1c70c850e05b617cb5558b12462ee50a' AND encode(sha256(convert_to(b.contenido,'UTF8')),'hex') = '4384307cc92021ba75312bc978e101da1c70c850e05b617cb5558b12462ee50a' AND b.metadata = (k.metadata || jsonb_build_object('article_sha256', '4384307cc92021ba75312bc978e101da1c70c850e05b617cb5558b12462ee50a',
      'correcciones_saneamiento', coalesce(k.metadata->'correcciones_saneamiento', '[]'::jsonb) || '["C3_RESIDUO_OCR: «1) Silos bienes» → «1) Si los bienes» (pág. 16 der.: «1) Si los bienes muebles en garantía se cotizan…»)","C3_RESIDUO_OCR: «2) Silos bienes» → «2) Si los bienes» (pág. 16 der.: «2) Si los bienes muebles en garantía se tratasen…»)"]'::jsonb,
      'correcciones_clo', coalesce(k.metadata->'correcciones_clo', '[]'::jsonb) || '[{"id":"C3","fecha":"2026-11-29","dictamen":"docs/corpus/fase2/2026-11-29-correccion-c3-lgm/DICTAMEN_CORRECCION_C3_LGM.md","hash_anterior":"b636d895dbc58ab4df754af606c2065e553af6dfb6d654417ee7d1d192e7f300"}]'::jsonb))
       AND (to_jsonb(b) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata') = (to_jsonb(k) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata');
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> 1 THEN RAISE EXCEPTION 'C3: OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:62 no está ni corregida por C3 ni en el estado del respaldo; no se toca'; END IF;
    hechas := hechas + 1;
  END IF;
  PERFORM 1 FROM public.biblioteca_vectores b JOIN public.biblioteca_vectores_c3_lgm_ocr_backup k USING (id) WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:75' AND to_jsonb(b) = to_jsonb(k);
  IF FOUND THEN ya := ya + 1;
  ELSE
    UPDATE public.biblioteca_vectores b SET contenido = k.contenido, hash_contenido = k.hash_contenido, embedding = k.embedding, metadata = k.metadata
      FROM public.biblioteca_vectores_c3_lgm_ocr_backup k
     WHERE b.id = 'OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:75' AND k.id = b.id AND b.hash_contenido = '80c6f5f06cf95f793c14c8ad5903582a88b2580feb15a2493f4fca2d0dccde52' AND encode(sha256(convert_to(b.contenido,'UTF8')),'hex') = '80c6f5f06cf95f793c14c8ad5903582a88b2580feb15a2493f4fca2d0dccde52' AND b.metadata = (k.metadata || jsonb_build_object('article_sha256', '80c6f5f06cf95f793c14c8ad5903582a88b2580feb15a2493f4fca2d0dccde52',
      'correcciones_saneamiento', coalesce(k.metadata->'correcciones_saneamiento', '[]'::jsonb) || '["C3_RESIDUO_OCR: «conformidad conla legislación» → «conformidad con la legislación» (pág. 18 der.: «con la legislación nacional»)"]'::jsonb,
      'correcciones_clo', coalesce(k.metadata->'correcciones_clo', '[]'::jsonb) || '[{"id":"C3","fecha":"2026-11-29","dictamen":"docs/corpus/fase2/2026-11-29-correccion-c3-lgm/DICTAMEN_CORRECCION_C3_LGM.md","hash_anterior":"a0be6efd534bddd246c604d3ddb03d650e9bf15a152d612df60dc661d6af6352"}]'::jsonb))
       AND (to_jsonb(b) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata') = (to_jsonb(k) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata');
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> 1 THEN RAISE EXCEPTION 'C3: OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:75 no está ni corregida por C3 ni en el estado del respaldo; no se toca'; END IF;
    hechas := hechas + 1;
  END IF;
  SELECT count(*) INTO n FROM public.biblioteca_vectores b JOIN public.biblioteca_vectores_c3_lgm_ocr_backup k USING (id) WHERE to_jsonb(b) = to_jsonb(k);
  IF n <> 11 THEN RAISE EXCEPTION 'C3: tras la reversión solo % de 11 filas son idénticas al respaldo', n; END IF;
  PERFORM 1 FROM (SELECT md5(string_agg(id || '|' || hash_contenido, E'\n' ORDER BY id || '|' || hash_contenido COLLATE "C")) h FROM public.biblioteca_vectores WHERE ingest_batch = 'OLA15_LGM_2016_01') s WHERE s.h = 'e9af934c1bf5c90c42761519f82d95c3';
  IF NOT FOUND THEN RAISE EXCEPTION 'C3: tras la reversión la huella del lote no es la auditada (e9af934c1bf5c90c42761519f82d95c3)'; END IF;
  RAISE NOTICE 'C3: % filas revertidas, % ya estaban en el estado del respaldo', hechas, ya;
END $c3$;
COMMIT;

/**
 * scripts/olas/correccion-c3-lgm-ocr.ts
 * Corrección C3 · Ley de Garantías Mobiliarias (OLA 15, lote OLA15_LGM_2016_01): residuos MECÁNICOS de OCR en 11 artículos (13 ediciones),
 * verificados contra los tres testigos de La Gaceta 32,125 (base dc919517…, TSC 66270e8d…, CCIT 94b68701…). Son palabras pegadas
 * («enel», «delos», «conla», «ala», «Silos») y signos sueltos («. », « : », « ; ») que el OCR leyó y la impresión no tiene. Las grafías
 * auténticas de La Gaceta (p. ej. «entrada en vigencias», art. 80) se conservan por fidelidad literal.
 *
 * No toca la matriz firmada de la OLA 15 (15bece35…) ni el paquete cargado (rows.jsonl a2e4a11e…): parte de ese contenido, tal como está en
 * staging (V4) y producción (V5), y lo corrige fila por fila.
 *
 * Genera en docs/corpus/fase2/2026-11-29-correccion-c3-lgm/ los SQL (staging V4 y producción V5), el manifiesto con sus huellas y los
 * envoltorios .ps1. NO se conecta a ninguna base.
 *
 *   npx tsx scripts/olas/correccion-c3-lgm-ocr.ts             → escribe los SQL, el manifiesto y los .ps1
 *   npx tsx scripts/olas/correccion-c3-lgm-ocr.ts --ensayar   → además, ensayo completo en PGlite EN MEMORIA (pgvector real; nada persiste)
 *
 * Diseño (los SQL de staging y de producción comparten los mismos cuerpos; solo cambia el estado esperado, V4 o V5):
 *  - 01 respaldo: comprueba que el lote tiene 87 filas y que las 11 filas están EXACTAMENTE en el estado auditado (huella de contenido,
 *    estado, vigencia, visibilidad); crea `biblioteca_vectores_c3_lgm_ocr_backup` solo desde ese estado, con RLS y sin privilegios para
 *    PUBLIC/anon/authenticated. Idempotente: si el respaldo existe, lo verifica.
 *  - 02 corrección: por fila, contenido + hash_contenido + embedding + metadata (article_sha256 y la constancia en correcciones_saneamiento y
 *    correcciones_clo). Solo actúa sobre una fila idéntica a su respaldo; si ya está corregida no hace nada; cualquier otro estado aborta.
 *    Postcondiciones: las 11 filas con la huella nueva y solo esas columnas cambiadas; el lote con 87 filas y la huella de lote esperada.
 *  - 99 reversión (no la corre el ejecutor; exige su propia orden): devuelve las 11 filas al respaldo, byte a byte.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { generarPs1, type ConfigOla, type FilaOla } from './paquete-ola';

export const DIR = 'docs/corpus/fase2/2026-11-29-correccion-c3-lgm';
export const DICTAMEN = `${DIR}/DICTAMEN_CORRECCION_C3_LGM.md`;
export const LOTE = 'OLA15_LGM_2016_01';
export const RESPALDO = 'biblioteca_vectores_c3_lgm_ocr_backup';
const ROWS = 'out/ola15-lgm/rows.jsonl';
/** Paquete firmado y cargado de la OLA 15 (pliego D5–D8, §3): contenido exacto de staging y producción. */
export const ROWS_SHA = 'a2e4a11e384b69050af3758460ad2ed8531b1e998b1e16fc462c562dddd89b79';
/** md5 de `id|hash_contenido` del lote (orden «C»): el de staging y producción el 2026-11-29 (lectura MCP). */
export const LOTE_MD5_PRE = 'e9af934c1bf5c90c42761519f82d95c3';
/** Firmados el 2026-11-29 (dictamen §4) y verificados en staging (§8) y producción (§9): manifiesto del paquete y huella de lote tras C3. */
export const MANIFIESTO_C3 = '342811c6a4e920c4c2f852269ede8dc6fc36784579bbe0edbdd492d024141317';
export const LOTE_MD5_POST_C3 = '5527070f71c6f7962bbcc50ccdc77f93';
const SALIDA = 'out/c3-lgm';
const sha = (s: string | Buffer) => createHash('sha256').update(s).digest('hex');

/**
 * Las 13 ediciones. `de` debe aparecer EXACTAMENTE una vez en el contenido cargado de la fila; `imagen`: lo que imprimen los tres testigos.
 */
export const EDICIONES: ReadonlyArray<{ art: string; de: string; a: string; imagen: string }> = [
  { art: '5', de: 'conforme ala presente Ley', a: 'conforme a la presente Ley', imagen: 'pág. 4: «conforme» al pie de la col. izq. y «a la presente Ley.» al inicio de la der.' },
  { art: '13', de: 'satisfecho enel caso', a: 'satisfecho en el caso', imagen: 'pág. 6 izq.: «en el caso de un mensaje de datos electrónico:»' },
  { art: '13', de: 'acuerdo escrito : entre', a: 'acuerdo escrito entre', imagen: 'pág. 6 izq.: «…cualquier acuerdo escrito» / «entre las partes.», sin dos puntos' },
  { art: '17', de: 'pero enel caso', a: 'pero en el caso', imagen: 'pág. 7 izq.: «en el caso de que éstos sean fungibles»' },
  { art: '35', de: 'GARANTE. Enel caso', a: 'GARANTE. En el caso', imagen: 'pág. 10 der.: «GARANTE. En el caso de garantías mobiliarias»' },
  { art: '42', de: 'únicamente . ala verificación', a: 'únicamente a la verificación', imagen: 'pág. 11 der.: «únicamente» / «a la verificación», sin punto (mancha en el margen de la CCIT)' },
  { art: '43', de: 'autorización ; del deudor', a: 'autorización del deudor', imagen: 'pág. 12 izq.: «…contar con la autorización» / «del deudor garante», sin punto y coma' },
  { art: '53', de: 'posterioridad ala garantía', a: 'posterioridad a la garantía', imagen: 'pág. 13 der.: «con posterioridad» / «a la garantía anterior.»' },
  { art: '55', de: 'Fuera delos supuestos', a: 'Fuera de los supuestos', imagen: 'pág. 14 der.: «3) Fuera de los supuestos previstos»' },
  { art: '58', de: 'partes enel formulario', a: 'partes en el formulario', imagen: 'pág. 16 izq.: «…de las partes en el» / «formulario registral»' },
  { art: '62', de: '1) Silos bienes', a: '1) Si los bienes', imagen: 'pág. 16 der.: «1) Si los bienes muebles en garantía se cotizan…»' },
  { art: '62', de: '2) Silos bienes', a: '2) Si los bienes', imagen: 'pág. 16 der.: «2) Si los bienes muebles en garantía se tratasen…»' },
  { art: '75', de: 'conformidad conla legislación', a: 'conformidad con la legislación', imagen: 'pág. 18 der.: «con la legislación nacional»' },
];
/** Grafías auténticas impresas en los tres testigos, que C3 conserva (fidelidad literal). El generador comprueba que siguen ahí. */
export const CONSERVADAS: ReadonlyArray<{ art: string; texto: string; nota: string }> = [
  { art: '80', texto: 'entrada en vigencias de la', nota: 'pág. 19 izq.: «A partir de la entrada en vigencias de la», impreso así en los tres testigos' },
];

export interface FilaC3 { id: string; art: string; pre: string; post: string; contenidoPre: string; contenido: string; ediciones: Array<{ de: string; a: string; imagen: string }> }

/** Contenido cargado de la OLA 15 (verifica la huella del paquete firmado) con las ediciones de C3 aplicadas. Falla si algo no casa. */
export function filasCorregidas(): { filas: FilaC3[]; lotePre: Array<{ id: string; hash: string }> } {
  const bruto = readFileSync(ROWS);
  if (sha(bruto) !== ROWS_SHA) throw new Error(`rows.jsonl de la OLA 15 no es el firmado: ${sha(bruto)}`);
  return aplicarC3(bruto.toString('utf8').trim().split('\n').map((l) => JSON.parse(l) as FilaOla));
}

/**
 * Aplica las 13 ediciones de C3 a las 87 filas de la OLA 15. Sirve igual con el paquete cargado (`rows.jsonl`, no versionado) que con las filas
 * que reconstruye `construir()` de ola15-lgm.ts desde los insumos firmados y versionados (verificar-firmadas.ts y las pruebas, también en CI).
 * Exige la huella de lote auditada antes de C3 (e9af934c…) y que cada edición case exactamente una vez.
 */
export function aplicarC3(rows: readonly FilaOla[]): { filas: FilaC3[]; lotePre: Array<{ id: string; hash: string }> } {
  const lotePre = rows.map((r) => ({ id: r.id, hash: r.hash_contenido }));
  const md5 = createHash('md5').update(lotePre.map((x) => `${x.id}|${x.hash}`).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)).join('\n')).digest('hex');
  if (md5 !== LOTE_MD5_PRE) throw new Error(`huella de lote ${md5} ≠ ${LOTE_MD5_PRE}`);
  const porArt = new Map<string, FilaC3>();
  for (const e of EDICIONES) {
    const r = rows.find((x) => x.num_articulo === e.art && x.num_articulo_norm === e.art);
    if (!r) throw new Error(`art. ${e.art}: no hay fila vigente`);
    const f = porArt.get(e.art) ?? { id: r.id, art: e.art, pre: r.hash_contenido, post: '', contenidoPre: r.contenido, contenido: r.contenido, ediciones: [] };
    const veces = f.contenido.split(e.de).length - 1;
    if (veces !== 1) throw new Error(`art. ${e.art}: «${e.de}» aparece ${veces} veces`);
    f.contenido = f.contenido.replace(e.de, e.a);
    f.ediciones.push({ de: e.de, a: e.a, imagen: e.imagen });
    porArt.set(e.art, f);
  }
  for (const c of CONSERVADAS) {
    const r = rows.find((x) => x.num_articulo === c.art && x.num_articulo_norm === c.art)!;
    if (r.contenido.split(c.texto).length !== 2) throw new Error(`art. ${c.art}: la grafía conservada «${c.texto}» no está una vez`);
  }
  const filas = [...porArt.values()].map((f) => ({ ...f, post: sha(f.contenido) }));
  for (const f of filas) {
    // El contenido va entre $texto$ dentro de bloques DO $c3$: ninguno de los dos delimitadores puede aparecer en el texto.
    if (f.contenido.includes('$texto$') || f.contenido.includes('$c3$')) throw new Error(`${f.id}: el texto contiene un delimitador de cita`);
    if (/\p{L} [.,;:] \p{L}/u.test(f.contenido)) throw new Error(`${f.id}: queda un signo suelto entre palabras`);
  }
  return { filas, lotePre };
}

export function loteMd5Post(filas: readonly FilaC3[], lotePre: ReadonlyArray<{ id: string; hash: string }>): string {
  const post = new Map(filas.map((f) => [f.id, f.post]));
  return createHash('md5').update(lotePre.map((x) => `${x.id}|${post.get(x.id) ?? x.hash}`).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)).join('\n')).digest('hex');
}

const shaSql = (expr: string) => `encode(sha256(convert_to(${expr},'UTF8')),'hex')`;
const vecLit = (v: readonly number[]) => `'[${v.map((x) => x.toFixed(6)).join(',')}]'::vector(384)`;
const lit = (s: string) => `'${s.replace(/'/g, "''")}'`;
const COLS_FIJAS = (a: string) => `(to_jsonb(${a}) - 'contenido' - 'hash_contenido' - 'embedding' - 'metadata')`;

/** Parche de metadata de una fila: article_sha256 y la constancia de C3 añadida a las listas existentes. Se aplica sobre la del respaldo. */
const PARCHE = (k: string, f: FilaC3) => `(${k}.metadata || jsonb_build_object('article_sha256', ${lit(f.post)},
      'correcciones_saneamiento', coalesce(${k}.metadata->'correcciones_saneamiento', '[]'::jsonb) || ${lit(JSON.stringify(f.ediciones.map((e) => `C3_RESIDUO_OCR: «${e.de}» → «${e.a}» (${e.imagen})`)))}::jsonb,
      'correcciones_clo', coalesce(${k}.metadata->'correcciones_clo', '[]'::jsonb) || ${lit(JSON.stringify([{ id: 'C3', fecha: '2026-11-29', dictamen: DICTAMEN, hash_anterior: f.pre }]))}::jsonb))`;

function cuerpos(filas: readonly FilaC3[], emb: ReadonlyMap<string, number[]>, estado: 'V4' | 'V5', md5Post: string) {
  const ids = filas.map((f) => lit(f.id)).join(', ');
  const preVals = filas.map((f) => `(${lit(f.id)}, ${lit(f.pre)})`).join(', ');
  const c01 = `-- 01 · Respaldo protegido de las ${filas.length} filas auditadas (idempotente).
DO $c3$ DECLARE n int; BEGIN
  SELECT count(*) INTO n FROM public.biblioteca_vectores WHERE ingest_batch = '${LOTE}';
  IF n <> 87 THEN RAISE EXCEPTION 'C3: el lote ${LOTE} tiene % filas (esperadas 87)', n; END IF;
  IF to_regclass('public.${RESPALDO}') IS NULL THEN
    -- Solo se respalda el estado auditado: las ${filas.length} filas con su huella previa, ${estado}, vigentes y visibles.
    SELECT count(*) INTO n FROM public.biblioteca_vectores b JOIN (VALUES ${preVals}) v(id, pre) ON b.id = v.id
     WHERE b.hash_contenido = v.pre AND ${shaSql('b.contenido')} = v.pre AND b.ingest_batch = '${LOTE}' AND b.metadata->>'estado_v' = '${estado}'
       AND b.es_norma_vigente AND NOT b.revision_pendiente;
    IF n <> ${filas.length} THEN RAISE EXCEPTION 'C3: % de ${filas.length} filas en el estado auditado (${estado}); no se respalda', n; END IF;
    CREATE TABLE public.${RESPALDO} AS SELECT * FROM public.biblioteca_vectores WHERE id IN (${ids});
    RAISE NOTICE 'C3: respaldo creado (public.${RESPALDO})';
  ELSE
    RAISE NOTICE 'C3: el respaldo ya existía; se verifica';
  END IF;
END $c3$;
ALTER TABLE public.${RESPALDO} ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.${RESPALDO} FROM PUBLIC, anon, authenticated;
DO $c3$ DECLARE n int; rol_bd text; priv text; BEGIN
  SELECT count(*) INTO n FROM public.${RESPALDO};
  IF n <> ${filas.length} THEN RAISE EXCEPTION 'C3: el respaldo tiene % filas (esperadas ${filas.length})', n; END IF;
  SELECT count(*) INTO n FROM public.${RESPALDO} r JOIN (VALUES ${preVals}) v(id, pre) ON r.id = v.id
   WHERE r.hash_contenido = v.pre AND ${shaSql('r.contenido')} = v.pre AND r.metadata->>'estado_v' = '${estado}';
  IF n <> ${filas.length} THEN RAISE EXCEPTION 'C3: el respaldo no contiene las ${filas.length} filas auditadas (${estado})'; END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.${RESPALDO}'::regclass) THEN RAISE EXCEPTION 'C3: el respaldo no tiene RLS'; END IF;
  FOREACH rol_bd IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    FOREACH priv IN ARRAY ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'] LOOP
      IF has_table_privilege(rol_bd, 'public.${RESPALDO}', priv) THEN RAISE EXCEPTION 'C3: % conserva % sobre el respaldo', rol_bd, priv; END IF;
    END LOOP;
  END LOOP;
  RAISE NOTICE 'C3: respaldo verificado (${filas.length} filas auditadas, RLS activo, sin privilegios para anon/authenticated)';
END $c3$;
`;
  const fila02 = (f: FilaC3) => `  -- ${f.id}: ${f.pre.slice(0, 8)}… → ${f.post.slice(0, 8)}…
  PERFORM 1 FROM public.biblioteca_vectores b JOIN public.${RESPALDO} k USING (id)
   WHERE b.id = ${lit(f.id)} AND b.hash_contenido = ${lit(f.post)} AND ${shaSql('b.contenido')} = ${lit(f.post)} AND b.embedding = ${vecLit(emb.get(f.id)!)} AND b.metadata = ${PARCHE('k', f)};
  IF FOUND THEN ya := ya + 1;
  ELSE
    UPDATE public.biblioteca_vectores b SET contenido = $texto$${f.contenido}$texto$, hash_contenido = ${lit(f.post)}, embedding = ${vecLit(emb.get(f.id)!)}, metadata = ${PARCHE('k', f)}
      FROM public.${RESPALDO} k
     WHERE b.id = ${lit(f.id)} AND k.id = b.id AND to_jsonb(b) = to_jsonb(k) AND k.hash_contenido = ${lit(f.pre)};
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> 1 THEN RAISE EXCEPTION 'C3: ${f.id} no está ni en el estado auditado (idéntica a su respaldo) ni en el corregido; no se toca'; END IF;
    hechas := hechas + 1;
  END IF;
`;
  const c02 = `-- 02 · Corrección de los residuos de OCR: contenido, huella, embedding y constancia (idempotente; aborta ante cualquier estado ajeno).
DO $c3$ DECLARE n int; ya int := 0; hechas int := 0; BEGIN
  IF to_regclass('public.${RESPALDO}') IS NULL THEN RAISE EXCEPTION 'C3: falta el respaldo; ejecute 01 primero'; END IF;
  SELECT count(*) INTO n FROM public.${RESPALDO} r JOIN (VALUES ${preVals}) v(id, pre) ON r.id = v.id
   WHERE r.hash_contenido = v.pre AND ${shaSql('r.contenido')} = v.pre AND r.metadata->>'estado_v' = '${estado}';
  IF n <> ${filas.length} THEN RAISE EXCEPTION 'C3: el respaldo no tiene las ${filas.length} filas auditadas (${estado})'; END IF;
${filas.map(fila02).join('')}  -- Postcondiciones. El embedding debe ser EXACTAMENTE el recalculado (no basta con que cambie: en el art. 5, de más de 512 tokens, la
  -- edición cae fuera de la ventana del modelo y el vector recalculado coincide con el anterior).
  SELECT count(*) INTO n FROM public.biblioteca_vectores b JOIN public.${RESPALDO} k USING (id)
   JOIN (VALUES ${filas.map((f) => `(${lit(f.id)}, ${lit(f.post)}, ${vecLit(emb.get(f.id)!)})`).join(',\n     ')}) e(id, post, v) ON e.id = b.id
   WHERE ${COLS_FIJAS('b')} = ${COLS_FIJAS('k')} AND ${shaSql('b.contenido')} = b.hash_contenido AND b.hash_contenido = e.post AND b.hash_contenido <> k.hash_contenido
     AND b.metadata->>'article_sha256' = b.hash_contenido AND b.embedding = e.v;
  IF n <> ${filas.length} THEN
    RAISE EXCEPTION 'C3: postcondición: % de ${filas.length} filas corregidas con solo contenido, huella, embedding y metadata cambiados; fallan: %', n,
      (SELECT string_agg(b.id || ' [fijas ' || (${COLS_FIJAS('b')} = ${COLS_FIJAS('k')}) || ', sha ' || (${shaSql('b.contenido')} = b.hash_contenido) || ', huella nueva ' || (b.hash_contenido <> k.hash_contenido)
         || ', article_sha256 ' || coalesce((b.metadata->>'article_sha256' = b.hash_contenido)::text, 'null') || ']', '; ')
       FROM public.biblioteca_vectores b JOIN public.${RESPALDO} k USING (id)
       WHERE NOT (${COLS_FIJAS('b')} = ${COLS_FIJAS('k')} AND ${shaSql('b.contenido')} = b.hash_contenido AND b.hash_contenido <> k.hash_contenido
         AND b.metadata->>'article_sha256' = b.hash_contenido));
  END IF;
  SELECT count(*) INTO n FROM public.biblioteca_vectores WHERE ingest_batch = '${LOTE}' AND metadata->>'estado_v' = '${estado}' AND NOT revision_pendiente;
  IF n <> 87 THEN RAISE EXCEPTION 'C3: postcondición: el lote tiene % filas ${estado} visibles (esperadas 87)', n; END IF;
  PERFORM 1 FROM (SELECT md5(string_agg(id || '|' || hash_contenido, E'\\n' ORDER BY id || '|' || hash_contenido COLLATE "C")) h FROM public.biblioteca_vectores WHERE ingest_batch = '${LOTE}') s WHERE s.h = '${md5Post}';
  IF NOT FOUND THEN RAISE EXCEPTION 'C3: postcondición: la huella del lote no es la esperada (${md5Post})'; END IF;
  RAISE NOTICE 'C3: % filas corregidas, % ya estaban; lote ${LOTE} con huella ${md5Post}', hechas, ya;
END $c3$;
`;
  const fila99 = (f: FilaC3) => `  PERFORM 1 FROM public.biblioteca_vectores b JOIN public.${RESPALDO} k USING (id) WHERE b.id = ${lit(f.id)} AND to_jsonb(b) = to_jsonb(k);
  IF FOUND THEN ya := ya + 1;
  ELSE
    UPDATE public.biblioteca_vectores b SET contenido = k.contenido, hash_contenido = k.hash_contenido, embedding = k.embedding, metadata = k.metadata
      FROM public.${RESPALDO} k
     WHERE b.id = ${lit(f.id)} AND k.id = b.id AND b.hash_contenido = ${lit(f.post)} AND ${shaSql('b.contenido')} = ${lit(f.post)} AND b.metadata = ${PARCHE('k', f)}
       AND ${COLS_FIJAS('b')} = ${COLS_FIJAS('k')};
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> 1 THEN RAISE EXCEPTION 'C3: ${f.id} no está ni corregida por C3 ni en el estado del respaldo; no se toca'; END IF;
    hechas := hechas + 1;
  END IF;
`;
  const c99 = `-- 99 · Reversión: devuelve las ${filas.length} filas al respaldo, byte a byte (idempotente). Exige orden expresa del CLO.
DO $c3$ DECLARE n int; ya int := 0; hechas int := 0; BEGIN
  IF to_regclass('public.${RESPALDO}') IS NULL THEN RAISE EXCEPTION 'C3: falta el respaldo; no hay nada que revertir con seguridad'; END IF;
${filas.map(fila99).join('')}  SELECT count(*) INTO n FROM public.biblioteca_vectores b JOIN public.${RESPALDO} k USING (id) WHERE to_jsonb(b) = to_jsonb(k);
  IF n <> ${filas.length} THEN RAISE EXCEPTION 'C3: tras la reversión solo % de ${filas.length} filas son idénticas al respaldo', n; END IF;
  PERFORM 1 FROM (SELECT md5(string_agg(id || '|' || hash_contenido, E'\\n' ORDER BY id || '|' || hash_contenido COLLATE "C")) h FROM public.biblioteca_vectores WHERE ingest_batch = '${LOTE}') s WHERE s.h = '${LOTE_MD5_PRE}';
  IF NOT FOUND THEN RAISE EXCEPTION 'C3: tras la reversión la huella del lote no es la auditada (${LOTE_MD5_PRE})'; END IF;
  RAISE NOTICE 'C3: % filas revertidas, % ya estaban en el estado del respaldo', hechas, ya;
END $c3$;
`;
  return { c01, c02, c99 };
}

const cabecera = (titulo: string, destino: string, ref: string) => `-- Corrección C3 · LGM · residuos mecánicos de OCR · ${titulo}
-- DESTINO EXCLUSIVO: ${destino} (${ref}). Solo tras la firma «C3 FIRMADA» del CLO en el dictamen; el ejecutor verifica ref y huella.
-- Generado por scripts/olas/correccion-c3-lgm-ocr.ts; no editar a mano (la huella está en manifiesto.json y en el dictamen).
`;

export function generar(filas: readonly FilaC3[], emb: ReadonlyMap<string, number[]>, md5Post: string): Record<string, { sql: string; destino: 'staging' | 'prod'; orden: number }> {
  const st = cuerpos(filas, emb, 'V4', md5Post), pr = cuerpos(filas, emb, 'V5', md5Post);
  const S = ['mayalex-staging', 'aicakncgtuiiuomflkqj'] as const, P = ['mayalex-ia-pinel-hn (producción)', 'thgrhueckkjdutjvcufp'] as const;
  const t = (x: string) => `BEGIN;\n${x}COMMIT;\n`;
  return {
    'staging/01_respaldo_staging.sql': { sql: `${cabecera('paso 01 · respaldo protegido (V4)', ...S)}\n${t(st.c01)}`, destino: 'staging', orden: 1 },
    'staging/02_correccion_staging.sql': { sql: `${cabecera('paso 02 · corrección (V4)', ...S)}\n${t(st.c02)}`, destino: 'staging', orden: 2 },
    'staging/99_reversion_staging.sql': { sql: `${cabecera('paso 99 · reversión (solo por orden expresa)', ...S)}\n${t(st.c99)}`, destino: 'staging', orden: 99 },
    'prod/01_respaldo_prod.sql': { sql: `${cabecera('paso 01 · respaldo protegido (V5)', ...P)}\n${t(pr.c01)}`, destino: 'prod', orden: 1 },
    'prod/02_correccion_prod.sql': { sql: `${cabecera('paso 02 · corrección (V5)', ...P)}\n${t(pr.c02)}`, destino: 'prod', orden: 2 },
    'prod/99_reversion_prod.sql': { sql: `${cabecera('paso 99 · reversión (solo por orden expresa)', ...P)}\n${t(pr.c99)}`, destino: 'prod', orden: 99 },
  };
}

const CFG: ConfigOla = { ola: 'C3', normId: 'HN:LEY_GARANTIAS_MOBILIARIAS', instrumentoId: 'LEY_GARANTIAS_MOBILIARIAS', ingestBatch: 'C3_LGM_RESIDUOS_OCR', fechaCorte: '2026-11-29', adjudicacion: `${DICTAMEN} (C3)` };

function escribir(archivos: ReturnType<typeof generar>, extra: Record<string, unknown>) {
  const out: Array<{ ruta: string; bytes: number; sha256: string; destino: 'staging' | 'prod'; orden: number; requiereFirma: boolean }> = [];
  for (const [ruta, a] of Object.entries(archivos)) {
    const buf = Buffer.from(a.sql, 'utf8');
    mkdirSync(join(DIR, ruta, '..'), { recursive: true });
    writeFileSync(join(DIR, ruta), buf);
    out.push({ ruta, bytes: buf.length, sha256: sha(buf), destino: a.destino, orden: a.orden, requiereFirma: true });
  }
  const manifiesto = {
    ola: 'CORRECCION_C3', ingest_batch: CFG.ingestBatch, lote_corregido: LOTE,
    descripcion: 'LGM (OLA15_LGM_2016_01): 13 residuos mecánicos de OCR en 11 artículos, verificados contra los tres testigos de La Gaceta 32,125',
    pliego: DICTAMEN, firma: 'C3 FIRMADA', refs: { staging: 'aicakncgtuiiuomflkqj', prod: 'thgrhueckkjdutjvcufp' }, archivos: out, ...extra,
  };
  writeFileSync(join(DIR, 'manifiesto.json'), `${JSON.stringify(manifiesto, null, 2)}\n`);
  for (const destino of ['staging', 'prod'] as const) {
    const pasos = out.filter((a) => a.destino === destino && a.orden !== 99).sort((x, y) => x.orden - y.orden);
    writeFileSync(join(DIR, `ejecutar_${destino}.ps1`), generarPs1({ cfg: CFG, destino, manifiestoRel: 'manifiesto.json', raizRel: '../../../..', pasos }));
  }
  return out;
}

// ───────────────────────────── ensayo PGlite ─────────────────────────────

interface Db { exec(sql: string): Promise<unknown>; query<T>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>; close(): Promise<void> }
const RPC_MIGRACION = 'supabase/migrations/20261125000000_sincronizar_rpc_prod.sql';

async function nuevaBase(estado: 'V4' | 'V5'): Promise<Db> {
  const { PGlite } = await import('@electric-sql/pglite');
  const { vector } = await import('@electric-sql/pglite-pgvector');
  const db = new PGlite({ extensions: { vector } }) as unknown as Db;
  await db.exec(`CREATE EXTENSION vector; CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;
    CREATE TABLE public.biblioteca_vectores (id text PRIMARY KEY, coleccion text NOT NULL, materia text, contenido text NOT NULL, num_articulo text,
      fuente text, metadata jsonb, embedding vector(384) NOT NULL, created_at timestamptz DEFAULT now(), jurisdiccion text, fuente_tipo text,
      es_norma_vigente boolean, revision_pendiente boolean NOT NULL DEFAULT false, instrumento_id text, num_articulo_norm text,
      hash_contenido text, ingest_batch text, ingested_at timestamptz DEFAULT now());
    ALTER TABLE public.biblioteca_vectores ENABLE ROW LEVEL SECURITY;`);
  const sql = readFileSync(RPC_MIGRACION, 'utf8').replace(/\r\n/g, '\n');
  const funciones = sql.match(/CREATE OR REPLACE FUNCTION[\s\S]*?AS (\$[a-z]*\$)[\s\S]*?\1;/g)!;
  await db.exec(funciones.join('\n\n'));
  // Las 87 filas del lote tal como están cargadas (contenido, embeddings y metadata del paquete firmado + la de la visibilidad V4/V5).
  const emb = new Map(readFileSync('out/ola15-lgm/embeddings_cache.jsonl', 'utf8').trim().split('\n').map((l) => { const o = JSON.parse(l); return [`${o.id}|${o.hash}`, o.embedding as number[]]; }));
  const rows = readFileSync(ROWS, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as FilaOla);
  const vals = rows.map((f) => {
    const k = f.clasificacion;
    const meta = { ...f.metadata, estado_v: estado, vigencia: k.vigencia === 'VIGENTE' ? 'TRUE_PRESUNTA' : 'DEROGADO', revision_pendiente: false, motivo_rol: k.motivo,
      adjudicacion: 'PLIEGO_D5_D8_LGM_OLA15.md (D1–D8)', ...(estado === 'V5' ? { promocion_fecha: '2026-11-28', promocion_ola: 'OLA15' } : {}), ...(k.rol ? { rol: k.rol } : {}) };
    return `(${lit(f.id)}, 'mayalex_normativos', ${lit(f.materia)}, $t$${f.contenido}$t$, ${lit(f.num_articulo)}, ${lit(f.fuente)}, ${lit(JSON.stringify(meta))}::jsonb, ${vecLit(emb.get(`${f.id}|${f.hash_contenido}`)!)},
      'HN', 'codigo', ${k.vigencia === 'VIGENTE'}, false, ${lit(f.instrumento_id)}, ${f.num_articulo_norm ? lit(f.num_articulo_norm) : 'NULL'}, ${lit(f.hash_contenido)}, ${lit(f.ingest_batch)})`;
  });
  const v = (x: number) => `array_fill(${x}::real, ARRAY[384])::vector`;
  await db.exec(`INSERT INTO public.biblioteca_vectores (id, coleccion, materia, contenido, num_articulo, fuente, metadata, embedding, jurisdiccion, fuente_tipo,
      es_norma_vigente, revision_pendiente, instrumento_id, num_articulo_norm, hash_contenido, ingest_batch) VALUES ${vals.join(',\n')},
    ('OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:42', 'mayalex_normativos', '02_CIVIL', 'Fila ajena de control.', '42', 'Control', '{"estado_v":"${estado}"}', ${v(0.05)}, 'HN', 'codigo', true, false, 'REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS', '42', 'x', 'OLA16_RRGM_2020_01'),
    ('legacy:control:1', 'mayalex_normativos', '02_CIVIL', 'Fila legacy oculta de control.', '42', 'Legacy', NULL, ${v(0.03)}, 'HN', 'codigo', NULL, true, NULL, NULL, NULL, NULL);`);
  return db;
}

async function huella(db: Db, donde: string): Promise<string> {
  return (await db.query<{ h: string }>(`SELECT md5(coalesce(string_agg(x, E'\\n' ORDER BY x COLLATE "C"), '')) h FROM (
    SELECT to_jsonb(b)::text x FROM public.biblioteca_vectores b WHERE ${donde}) s`)).rows[0].h;
}

async function debeFallar(db: Db, sql: string, que: string): Promise<string> {
  const antes = await huella(db, 'true');
  try { await db.exec(sql); } catch (e) {
    await db.exec('ROLLBACK');
    if (await huella(db, 'true') !== antes) throw new Error(`${que}: abortó pero dejó cambios`);
    return (e as Error).message.split('\n')[0];
  }
  throw new Error(`${que}: debía abortar y no abortó`);
}

export async function ensayar(filas: readonly FilaC3[], archivos: ReturnType<typeof generar>, md5Post: string): Promise<string[]> {
  const log: string[] = [];
  const L = (s: string) => { log.push(s); console.log(`ENSAYO OK · ${s}`); };
  const ids = filas.map((f) => lit(f.id)).join(', ');
  const loteMd5 = async (db: Db) => (await db.query<{ h: string }>(`SELECT md5(string_agg(id || '|' || hash_contenido, E'\\n' ORDER BY id || '|' || hash_contenido COLLATE "C")) h FROM public.biblioteca_vectores WHERE ingest_batch = '${LOTE}'`)).rows[0].h;
  for (const [destino, estado] of [['staging', 'V4'], ['prod', 'V5']] as const) {
    const db = await nuevaBase(estado);
    const sq = (paso: string) => archivos[`${destino}/${paso}_${destino}.sql`].sql;
    const ajenas0 = await huella(db, `id NOT IN (${ids})`);
    const pre0 = await huella(db, `id IN (${ids})`);
    if (await loteMd5(db) !== LOTE_MD5_PRE) throw new Error(`${destino}: el lote sembrado no tiene la huella auditada`);
    L(`${destino} (${estado}): 87 filas del lote sembradas desde el paquete firmado (md5 ${LOTE_MD5_PRE}) + 2 filas ajenas de control`);
    L(`${destino}: 02 antes de 01 aborta sin cambios: «${await debeFallar(db, sq('02_correccion'), '02 sin 01')}»`);
    // El SQL del otro destino (estado V4 ↔ V5) aborta: no se puede correr el paquete equivocado.
    const otro = destino === 'staging' ? archivos['prod/01_respaldo_prod.sql'].sql : archivos['staging/01_respaldo_staging.sql'].sql;
    L(`${destino}: el 01 del otro destino aborta sin cambios: «${await debeFallar(db, otro, '01 del otro destino')}»`);
    // Una fila ajena al estado auditado impide el respaldo.
    await db.exec(`UPDATE public.biblioteca_vectores SET contenido = contenido || ' ' WHERE id = ${lit(filas[0].id)}`);
    L(`${destino}: 01 con el contenido del art. ${filas[0].art} alterado aborta sin cambios: «${await debeFallar(db, sq('01_respaldo'), '01 con fila alterada')}»`);
    await db.exec(`UPDATE public.biblioteca_vectores SET contenido = left(contenido, -1) WHERE id = ${lit(filas[0].id)}`);
    if (destino === 'prod') {
      const sinRevoke = sq('01_respaldo').replace(/^REVOKE ALL ON TABLE .*$/m, '');
      L(`prod: 01 sin REVOKE aborta (el respaldo heredaría privilegios de anon/authenticated): «${await debeFallar(db, sinRevoke, '01 sin REVOKE')}»`);
    }
    await db.exec(sq('01_respaldo'));
    const tras01 = await huella(db, 'true');
    await db.exec(sq('01_respaldo'));
    if (await huella(db, 'true') !== tras01) throw new Error(`${destino}: 01 repetido cambió algo`);
    L(`${destino}: 01 ×2: respaldo de ${filas.length} filas con RLS y sin privilegios; la repetición solo verifica`);
    // Un embedding alterado después del respaldo impide la corrección de esa fila (no es idéntica a su respaldo).
    await db.exec(`UPDATE public.biblioteca_vectores SET embedding = array_fill(0.01::real, ARRAY[384])::vector WHERE id = ${lit(filas[5].id)}`);
    L(`${destino}: 02 con el embedding del art. ${filas[5].art} alterado aborta sin cambios: «${await debeFallar(db, sq('02_correccion'), '02 con embedding alterado')}»`);
    await db.exec(`UPDATE public.biblioteca_vectores b SET embedding = k.embedding FROM public.${RESPALDO} k WHERE b.id = k.id AND b.id = ${lit(filas[5].id)}`);
    await db.exec(sq('02_correccion'));
    const tras02 = await huella(db, 'true');
    await db.exec(sq('02_correccion'));
    if (await huella(db, 'true') !== tras02) throw new Error(`${destino}: 02 repetido cambió algo`);
    if (await loteMd5(db) !== md5Post) throw new Error(`${destino}: huella de lote tras 02 ≠ ${md5Post}`);
    if (await huella(db, `id NOT IN (${ids})`) !== ajenas0) throw new Error(`${destino}: 02 tocó filas fuera de las ${filas.length}`);
    const post = (await db.query<{ id: string; h: string; ok: boolean; art: string }>(`SELECT id, hash_contenido h, ${shaSql('contenido')} = hash_contenido ok, metadata->>'article_sha256' art FROM public.biblioteca_vectores WHERE id IN (${ids})`)).rows;
    for (const f of filas) { const p = post.find((x) => x.id === f.id)!; if (p.h !== f.post || !p.ok || p.art !== f.post) throw new Error(`${destino}: ${f.id} no quedó con la huella ${f.post}`); }
    L(`${destino}: 02 ×2: ${filas.length} filas con su huella nueva (contenido, embedding y metadata), la repetición no cambia nada; lote md5 ${md5Post}; las otras 76 filas del lote y las ajenas, idénticas`);
    // Recuperación: la RPC exacta devuelve el art. 42 corregido; el embedding nuevo lo encuentra primero.
    const r42 = (await db.query<{ id: string; hash_contenido: string; contenido: string }>(`SELECT id, hash_contenido, contenido FROM public.resolver_articulo_exacto('LEY_GARANTIAS_MOBILIARIAS', '42', 20)`)).rows;
    const f42 = filas.find((f) => f.art === '42')!;
    if (r42.length !== 1 || r42[0].hash_contenido !== f42.post || !r42[0].contenido.includes('únicamente a la verificación')) throw new Error(`${destino}: resolver(42) → ${JSON.stringify(r42.map((x) => x.hash_contenido))}`);
    const e42 = (await db.query<{ e: string }>(`SELECT embedding::text e FROM public.biblioteca_vectores WHERE id = ${lit(f42.id)}`)).rows[0].e;
    const s42 = (await db.query<{ id: string }>(`SELECT id FROM public.buscar_biblioteca_v3('${e42}'::vector, 'mayalex_normativos', NULL, 5, true, 'HN')`)).rows;
    if (s42[0]?.id !== f42.id) throw new Error(`${destino}: semántica con el embedding nuevo del art. 42 → ${s42.map((x) => x.id).join(', ')}`);
    L(`${destino}: resolver_articulo_exacto(LGM, 42) → texto corregido «únicamente a la verificación» (${f42.post.slice(0, 8)}…); búsqueda semántica con su embedding nuevo → art. 42 primero`);
    // Guardián CLO: las filas corregidas siguen PRIMARY (no cambia la identidad ni la vigencia).
    const { clasificarFragmentoClo } = await import('../../lib/legal-retrieval/clo-guards');
    const m42 = (await db.query<{ metadata: Record<string, unknown> }>(`SELECT metadata FROM public.biblioteca_vectores WHERE id = ${lit(f42.id)}`)).rows[0].metadata;
    const c = clasificarFragmentoClo({ id: f42.id, fuente: 'Ley de Garantías Mobiliarias de Honduras (Decreto No. 182-2009)', fuente_tipo: 'codigo', jurisdiccion: 'HN', num_articulo: '42', es_norma_vigente: true, metadata: m42, materia: '02_CIVIL' });
    if (c.rol !== 'PRIMARY' || c.bloqueos.length) throw new Error(`${destino}: guardián CLO sobre el art. 42 corregido → ${c.rol} [${c.bloqueos.join(', ')}]`);
    L(`${destino}: guardián CLO sobre el art. 42 corregido → PRIMARY, sin bloqueos`);
    // Un estado ajeno tras la corrección: 99 aborta sin tocar nada.
    await db.exec(`UPDATE public.biblioteca_vectores SET metadata = metadata || '{"x":1}'::jsonb WHERE id = ${lit(filas[2].id)}`);
    L(`${destino}: 99 con la metadata del art. ${filas[2].art} ajena aborta sin cambios: «${await debeFallar(db, sq('99_reversion'), '99 con metadata ajena')}»`);
    await db.exec(`UPDATE public.biblioteca_vectores SET metadata = metadata - 'x' WHERE id = ${lit(filas[2].id)}`);
    await db.exec(sq('99_reversion'));
    await db.exec(sq('99_reversion'));
    if (await huella(db, `id IN (${ids})`) !== pre0 || await loteMd5(db) !== LOTE_MD5_PRE || await huella(db, `id NOT IN (${ids})`) !== ajenas0) throw new Error(`${destino}: 99 no devolvió el estado auditado byte a byte`);
    L(`${destino}: 99 ×2: las ${filas.length} filas vuelven byte a byte al estado auditado (lote md5 ${LOTE_MD5_PRE}); el resto, idéntico`);
    await db.exec(sq('02_correccion'));
    if (await loteMd5(db) !== md5Post) throw new Error(`${destino}: 02 tras 99 no reaplica`);
    L(`${destino}: 02 tras 99 reaplica la corrección (md5 ${md5Post})`);
    await db.close();
  }
  return log;
}

if (process.argv[1]?.endsWith('correccion-c3-lgm-ocr.ts')) {
  (async () => {
    const { filas, lotePre } = filasCorregidas();
    const md5Post = loteMd5Post(filas, lotePre);
    mkdirSync(SALIDA, { recursive: true });
    const { embeddingsConCache } = await import('./ola1-cpp');
    const emb = await embeddingsConCache(filas.map((f) => ({ id: f.id, contenido: f.contenido, hash_contenido: f.post }) as unknown as FilaOla), join(SALIDA, 'embeddings_cache.jsonl'));
    const archivos = generar(filas, emb, md5Post);
    if (process.argv.includes('--ensayar')) {
      const log = await ensayar(filas, archivos, md5Post);
      writeFileSync(join(SALIDA, 'ensayo_pglite.log'), log.map((l) => `ENSAYO OK · ${l}`).join('\n') + '\n');
      console.log(`ensayo completo: ${log.length} comprobaciones superadas`);
    }
    const tabla = filas.map((f) => ({ id: f.id, articulo: f.art, sha_anterior: f.pre, sha_nuevo: f.post, caracteres: `${f.contenidoPre.length} → ${f.contenido.length}`, ediciones: f.ediciones.map((e) => `«${e.de}» → «${e.a}»`) }));
    const out = escribir(archivos, { lote_md5_pre: LOTE_MD5_PRE, lote_md5_post: md5Post, rows_ola15_sha256: ROWS_SHA, filas: tabla });
    writeFileSync(join(DIR, 'tabla_c3.json'), `${JSON.stringify({ lote_md5_pre: LOTE_MD5_PRE, lote_md5_post: md5Post, conservadas: CONSERVADAS, filas: tabla }, null, 2)}\n`);
    console.log(JSON.stringify({ lote_md5_pre: LOTE_MD5_PRE, lote_md5_post: md5Post, filas: tabla.map((t) => `${t.articulo}: ${t.sha_anterior} → ${t.sha_nuevo} (${t.caracteres})`),
      archivos: out.map((a) => `${a.ruta} ${a.bytes}B ${a.sha256}`), manifiesto: sha(readFileSync(join(DIR, 'manifiesto.json'))),
      ps1: ['staging', 'prod'].map((d) => `ejecutar_${d}.ps1 ${sha(readFileSync(join(DIR, `ejecutar_${d}.ps1`)))}`) }, null, 2));
  })().catch((e) => { console.error(`ERROR: ${e instanceof Error ? e.message : e}`); process.exit(1); });
}

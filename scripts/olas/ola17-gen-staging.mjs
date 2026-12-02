import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const D = 'docs/corpus/fase2/2026-12-02-hn-inquilinato-ola17';
const sha = (s) => createHash('sha256').update(s).digest('hex');
const rows = readFileSync('tmp/ola17-p0/14_PAQUETE_BORRADOR_OLA17.jsonl', 'utf8').trim().split('\n').map(JSON.parse);
const emb = JSON.parse(readFileSync('tmp/ola17-p0/18_EMBEDDINGS_OLA17.json', 'utf8'));
const LOTE = 'OLA17_INQUILINATO_2026_12_02';
const lit = (s) => "'" + s.replace(/'/g, "''") + "'";
const vals = rows.map((r) => {
  const e = emb.find((x) => x.num === r.num_articulo).emb;
  const id = `${LOTE}:LEY_INQUILINATO:${r.num_articulo}`;
  const meta = JSON.stringify({ estado: 'BORRADOR', vigencia: 'NO DECLARADA', norm_id: 'HN:LEY_INQUILINATO', ola: 'OLA17', reservas: 'copias locales A y B; sin testigo oficial' });
  return `(${lit(id)}, 'mayalex_normativos', '02_CIVIL', ${lit(r.texto_trabajo)}, ${lit(r.num_articulo)}, 'Copias locales A y B (sin testigo oficial)', ${lit(meta)}, '[${e.join(',')}]'::vector, 'HN', 'ley', NULL, true, 'LEY_INQUILINATO', ${lit(r.num_articulo)}, ${lit(sha(r.texto_trabajo))}, ${lit(LOTE)})`;
});
const sql = `-- OLA 17 · Ley de Inquilinato · carga en STAGING (aicakncgtuiiuomflkqj)
-- Un solo paso. Falla cerrado: si el lote ya existe o no quedan 91 filas, aborta y revierte.
-- revision_pendiente = true y es_norma_vigente = NULL: no declara vigencia; no entra en la búsqueda pública.
BEGIN;
DO $g$ BEGIN
  IF EXISTS (SELECT 1 FROM public.biblioteca_vectores WHERE ingest_batch = '${LOTE}') THEN
    RAISE EXCEPTION 'el lote ${LOTE} ya existe en staging; abortado';
  END IF;
END $g$;
INSERT INTO public.biblioteca_vectores (id, coleccion, materia, contenido, num_articulo, fuente, metadata, embedding, jurisdiccion, fuente_tipo, es_norma_vigente, revision_pendiente, instrumento_id, num_articulo_norm, hash_contenido, ingest_batch)
VALUES
${vals.join(',\n')};
DO $c$ DECLARE n int; BEGIN
  SELECT count(*) INTO n FROM public.biblioteca_vectores WHERE ingest_batch = '${LOTE}';
  IF n <> 91 THEN RAISE EXCEPTION 'se esperaban 91 filas y hay %', n; END IF;
END $c$;
COMMIT;
`;
writeFileSync(`${D}/01_staging_carga.sql`, sql);
const bytes = readFileSync(`${D}/01_staging_carga.sql`);
const manifiesto = {
  ola: 'OLA17_INQUILINATO', ingest_batch: LOTE, pliego: `${D}/EXPEDIENTE_OLA17_INQUILINATO.md`, firma: 'OLA17 FIRMADA',
  refs: { staging: 'aicakncgtuiiuomflkqj', prod: 'thgrhueckkjdutjvcufp' },
  archivos: [{ ruta: '01_staging_carga.sql', bytes: bytes.length, sha256: sha(bytes), destino: 'staging', orden: 1, requiereFirma: true }],
};
writeFileSync(`${D}/manifiesto_staging.json`, JSON.stringify(manifiesto, null, 2) + '\n');
console.log('sql bytes', bytes.length, 'sha256', sha(bytes));
console.log('manifiesto ok; filas', vals.length);

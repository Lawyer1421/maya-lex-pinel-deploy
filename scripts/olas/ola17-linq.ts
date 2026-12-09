/**
 * scripts/olas/ola17-linq.ts
 * OLA 17 · V5 — HN:LEY_INQUILINATO: Ley de Inquilinato (Decreto Legislativo No. 50, 24-ago-1966), con los arts. 21, 27, 28, 58, 59, 60, 68, 71 y 74
 * reformados por el Decreto No. 866 (18-dic-1979).
 *
 * BORRADOR DE PAQUETE, a la espera de la firma D5–D8 del CLO (pliego PLIEGO_D5_D8_INQUILINATO_OLA17_BORRADOR.md). No conecta con ninguna base de
 * datos y no ejecuta SQL: genera los SQL y sus huellas, y con `--ensayar` los prueba en PGlite EN MEMORIA.
 *
 * Fuente: el paquete firmado del expediente (PAQUETE_OLA17_INQUILINATO.jsonl, sha256 17f03cc0…): una fila por artículo con el texto de trabajo
 * firmado (decisiones I-1, I-21, I-11, I-12 del CLO), el texto original de 1966 y la redacción del Decreto 866 de los 9 artículos reformados.
 * Respecto del borrador cargado en staging, este paquete corrige tres cosas, todas sometidas a la firma del CLO:
 *   H0  El art. 91 del borrador trae pegado el Decreto 866 completo (17,786 caracteres); aquí se corta en «DECRETO NUMERO 866» (el art. 91 propio
 *       mide 276 caracteres en la copia del Poder Judicial).
 *   H1  En los 9 artículos reformados el borrador carga el texto de 1966; aquí el artículo vigente lleva la redacción del Decreto 866 y el texto de
 *       1966 pasa a una fila histórica `…:N-TEXTO-1966` (CONTEXT, es_norma_vigente = false, sin num_articulo_norm), patrón de la OLA 16.
 *   R5  Los arts. 59, 60, 61, 62, 63, 64, 66, 67 y 72 están derogados expresamente por el art. 921(5) del Código Procesal Civil (D.211-2006), ya
 *       en producción (OLA 6): se clasifican DEROGADO/CONTEXT. Ver R5_INQ_BARRIDO_POSTERIOR_1998.md.
 * Uso: npx tsx scripts/olas/ola17-linq.ts [--ensayar]
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { contar, escribirManifiestoYPs1, escribirPaquete, lit, REF_STAGING, type ArchivoPaquete, type Clasificacion, type ConfigOla, type FilaOla } from './paquete-ola';

const sha256 = (x: string | Buffer): string => createHash('sha256').update(x).digest('hex');
const leerLF = (ruta: string) => readFileSync(ruta, 'utf8').replace(/\r\n/g, '\n');

export const DIR = 'docs/corpus/fase2/2026-12-02-hn-inquilinato-ola17';
export const SALIDA = 'out/ola17-linq/paquete';
export const PLIEGO = 'PLIEGO_D5_D8_INQUILINATO_OLA17_BORRADOR.md';
export const LOTE = 'OLA17_LI_1966_01';
export const LOTE_BORRADOR = 'OLA17_INQUILINATO_2026_12_02';
export const INSTRUMENTO = 'LEY_INQUILINATO';
export const MATERIA = '02_CIVIL';
export const FUENTE = 'Ley de Inquilinato de Honduras (Decreto Legislativo No. 50, 1966)';

export const SHA_PAQUETE_FIRMADO = '17f03cc0ec4864769e359fe7115ac8057ade48a6d5f8f21b949b22539dd5377f';
export const SHA_COPIA_A = '5044510fee75b6f5622cef47e8ac5e0fe93c4aabc8a8ee2d40311c039b3aabf6';
export const SHA_COPIA_B = 'f70c537b1ba455acc00f65309e64ff61b0dd753868d742b7a1622cef50545c92';
export const SHA_COPIA_PJ = 'e2f30e3c12108c76ae0540321faab2d3924e592d9d597822f7b8a9d5079e2cc4';

/** Arts. reformados por el Decreto 866 (18-dic-1979). */
export const REFORMADOS = [21, 27, 28, 58, 59, 60, 68, 71, 74] as const;
/** Arts. derogados expresamente por el art. 921(5) del CPC (D.211-2006), texto verificado en producción (OLA6_CPC_2024_01:…:921). */
export const DEROGADOS_CPC = [59, 60, 61, 62, 63, 64, 66, 67, 72] as const;

export const CFG: ConfigOla = {
  ola: 'OLA17', normId: `HN:${INSTRUMENTO}`, instrumentoId: INSTRUMENTO, ingestBatch: LOTE,
  fechaCorte: '2026-12-08', adjudicacion: `${PLIEGO} (D1–D8)`,
};

const ID = (n: number | string) => `${LOTE}:${INSTRUMENTO}:${n}`;
const ID_HIST = (n: number) => ID(`${n}-TEXTO-1966`);
export const IDS_HISTORICOS = REFORMADOS.map((n) => ID_HIST(n));

interface FilaPaquete {
  num_articulo: string; texto_trabajo: string; texto_original_1966: string; texto_vigente_reforma_866: string | null;
  reformas: string[]; derogaciones: string[]; incidencias: string[]; decision_clo: string | null; huella_texto_trabajo: string;
}

const RESERVAS = ['R1-INQ', 'R2-INQ', 'R3-INQ', 'R5-INQ'];
const EXPEDIENTE = 'EXPEDIENTE_OLA17_INQUILINATO.md + PLIEGO_D5_D8_INQUILINATO_OLA17_BORRADOR.md (D1–D8)';
const EDICION = 'Copias locales A («Ley del Inquilinato Corregida.pdf», 29 págs.) y B («Ley de Inquilinato.pdf», 11 págs.), sin testigo oficial; tercera copia de contraste del Poder Judicial (sha256 e2f30e3c…); cotejo del expediente de 2026-12-02.';

const norm = (s: string) => s.replace(/\r/g, '').trim();

/** Corte del art. 91: el borrador trae pegado el Decreto 866 completo detrás del cierre de la Ley. */
export function cortarArt91(texto: string): string {
  const i = texto.indexOf('DECRETO NUMERO 866');
  if (i < 0) throw new Error('art. 91: no se halló el marcador «DECRETO NUMERO 866»');
  return norm(texto.slice(0, i));
}

export function leerPaquete(): FilaPaquete[] {
  const ruta = join(DIR, 'PAQUETE_OLA17_INQUILINATO.jsonl');
  const bruto = readFileSync(ruta);
  if (sha256(bruto) !== SHA_PAQUETE_FIRMADO) throw new Error(`el paquete firmado cambió: ${sha256(bruto)}`);
  const filas = bruto.toString('utf8').trim().split('\n').map((l) => JSON.parse(l) as FilaPaquete);
  if (filas.length !== 91 || filas.some((f, i) => f.num_articulo !== String(i + 1))) throw new Error('el paquete firmado no trae los artículos 1 a 91 en orden');
  return filas;
}

export interface Articulo { fila: FilaOla; origen: 'texto_trabajo' | 'reforma_866' | 'art91_cortado' | 'original_1966' }

export function construir(): Articulo[] {
  const paquete = leerPaquete();
  const huellasBorrador = [...leerLF(join(DIR, '01_staging_carga.sql')).matchAll(new RegExp("'([0-9a-f]{64})', '" + LOTE_BORRADOR + "'", 'g'))].map((m) => m[1]);
  if (huellasBorrador.length !== 91) throw new Error(`el SQL del borrador trae ${huellasBorrador.length} huellas (esperadas 91)`);
  const out: Articulo[] = [];
  const deroga = new Set<number>(DEROGADOS_CPC);
  const reform = new Set<number>(REFORMADOS);
  for (const p of paquete) {
    const n = Number(p.num_articulo);
    let contenido: string; let origen: Articulo['origen'];
    if (n === 91) { contenido = cortarArt91(p.texto_trabajo); origen = 'art91_cortado'; }
    else if (reform.has(n)) {
      if (!p.texto_vigente_reforma_866) throw new Error(`art. ${n}: sin redacción del Decreto 866`);
      contenido = norm(p.texto_vigente_reforma_866).replace(/^-\s*/, ''); origen = 'reforma_866';
    } else { contenido = norm(p.texto_trabajo); origen = 'texto_trabajo'; }
    // Invariante: los 81 artículos intactos conservan EXACTAMENTE la huella (sha256 del contenido) que ya está en el borrador de staging.
    if (origen === 'texto_trabajo' && sha256(contenido) !== huellasBorrador[n - 1]) throw new Error(`art. ${n}: la huella no coincide con la del borrador de staging (${huellasBorrador[n - 1].slice(0, 8)})`);
    const derogado = deroga.has(n);
    const clasificacion: Clasificacion = derogado
      ? { vigencia: 'DEROGADO', rol: 'CONTEXT', motivo: `derogado expresamente por el art. 921(5) del Código Procesal Civil (Decreto 211-2006); texto impreso conservado` }
      : { vigencia: 'VIGENTE', rol: null, motivo: 'PRIMARY elegible: texto consolidado de las copias locales A y B de la Ley de Inquilinato, sin testigo oficial (R1-INQ); vigencia presunta (R5-INQ)' };
    const constancias: Array<{ tipo: string; nota: string }> = [];
    if (reform.has(n)) constancias.push({ tipo: 'REFORMA_D866', nota: 'Redacción del Decreto 866 (18-dic-1979; publicado en La Gaceta del 19-dic-1979 según la copia del Poder Judicial; el número de Gaceta consta en blanco en la copia A). El texto de 1966 está en la fila histórica N-TEXTO-1966.' });
    if (derogado) constancias.push({ tipo: 'DEROGACION_EXPRESA_CPC', nota: 'Art. 921(5) del CPC (D.211-2006): «Los Artículos 59, 60, 61, 62, 63, 64, 66, 67 y 72 de la Ley de Inquilinato, emitida en Decreto Número 50 del 24 de agosto de 1966».' });
    if (n === 26) constancias.push({ tipo: 'DEROGACION_PARCIAL', nota: 'Párrafo tercero (timbres) derogado por el Decreto 131-98, art. 30 (La Gaceta 28,566, 20-may-1998); se conserva impreso. Ver 12_DOCUMENTACION_DEROGACIONES.md (I-7).' });
    if (n === 90) constancias.push({ tipo: 'NOTA_DEROGACION', nota: 'La segunda oración conserva el Decreto 11/1965 «en su parte conducente»; el art. 22 del Decreto 866 lo deroga (I-2). Ver 12_DOCUMENTACION_DEROGACIONES.md.' });
    if (n === 91) constancias.push({ tipo: 'CORTE_ART91', nota: 'El borrador de staging traía el Decreto 866 completo pegado tras el cierre de la Ley (17,786 caracteres); se corta en «DECRETO NUMERO 866».' });
    if (n === 51) constancias.push({ tipo: 'ARTEFACTOS_B', nota: 'Los artefactos de la copia B (`seren`, `articulo`, `desearen`) se conservan sin corrección (R3-INQ). Decisiones I-1, I-21, I-11 del CLO.' });
    const metadata: Record<string, unknown> = {
      norm_id: CFG.normId, instrumento_id: INSTRUMENTO, ola: CFG.ola, ordinal: n, decreto: 'Decreto 50-1966',
      texto_origen: 'COPIAS_LOCALES_A_B_COTEJADAS', edicion_fuente: EDICION, pdf_sha256: SHA_COPIA_A, pdf_contraste_sha256: SHA_COPIA_B, pdf_pj_sha256: SHA_COPIA_PJ,
      article_sha256: sha256(contenido), ubicacion: [], constancias, reservas: RESERVAS, vigente_desde: null, expediente: EXPEDIENTE,
      paquete_firmado_sha256: SHA_PAQUETE_FIRMADO, incidencias: p.incidencias, decision_clo: p.decision_clo,
      ...(reform.has(n) ? { version_anterior_id: ID_HIST(n), reformado_por: 'Decreto 866 (18-dic-1979)' } : {}),
    };
    out.push({ origen, fila: {
      id: ID(n), coleccion: 'mayalex_normativos', materia: MATERIA, contenido, num_articulo: String(n), fuente: FUENTE, metadata,
      jurisdiccion: 'HN', fuente_tipo: 'codigo', instrumento_id: INSTRUMENTO, num_articulo_norm: String(n), hash_contenido: sha256(contenido),
      ingest_batch: LOTE, clasificacion,
    } });
    if (reform.has(n)) {
      const original = norm(p.texto_original_1966);
      out.push({ origen: 'original_1966', fila: {
        id: ID_HIST(n), coleccion: 'mayalex_normativos', materia: MATERIA, contenido: original, num_articulo: String(n), fuente: FUENTE,
        metadata: { ...metadata, ordinal: n, article_sha256: sha256(original), version_anterior_id: undefined, version_vigente_id: ID(n), reformado_por: 'Decreto 866 (18-dic-1979)',
          constancias: [{ tipo: 'SUSTITUCION_D866', nota: 'Texto original de 1966, sustituido por la redacción del Decreto 866 (fila vigente del mismo número). Se conserva solo como antecedente.' }] },
        jurisdiccion: 'HN', fuente_tipo: 'codigo', instrumento_id: INSTRUMENTO, num_articulo_norm: null, hash_contenido: sha256(original), ingest_batch: LOTE,
        clasificacion: { vigencia: 'DEROGADO', rol: 'CONTEXT', motivo: 'redacción original de 1966, sustituida por el Decreto 866; solo antecedente' },
      } });
    }
  }
  return out;
}

/** Retiro del borrador de staging (solo por orden del CLO): borra únicamente el lote OLA17_INQUILINATO_2026_12_02, con guardas. */
export function sqlRetiroBorrador(): string {
  const b = lit(LOTE_BORRADOR);
  return [
    `-- OLA17 · HN:${INSTRUMENTO} · retiro del borrador ${LOTE_BORRADOR} · ${CFG.fechaCorte}`,
    `-- DESTINO EXCLUSIVO: mayalexhn-staging (${REF_STAGING}). El ejecutor verifica el project ref y la huella SHA-256 de este archivo antes de correrlo.`,
    '-- Borra SOLO el lote de borrador (91 filas ocultas, vigencia NULL, estado BORRADOR) para recargar el lote V5 limpio. Falla cerrada.',
    'BEGIN;',
    'DO $do$ DECLARE n int; BEGIN',
    `  SELECT count(*) INTO n FROM public.biblioteca_vectores WHERE ingest_batch = ${lit(LOTE)};`,
    `  IF n <> 0 THEN RAISE EXCEPTION 'el lote ${LOTE} ya existe en staging (% filas); no se retira el borrador', n; END IF;`,
    `  SELECT count(*) INTO n FROM public.biblioteca_vectores WHERE ingest_batch = ${b} AND revision_pendiente = true AND es_norma_vigente IS NULL`,
    `    AND metadata->>'estado' = 'BORRADOR' AND instrumento_id = ${lit(INSTRUMENTO)} AND jurisdiccion = 'HN';`,
    `  IF n <> 91 THEN RAISE EXCEPTION 'el borrador no es el esperado: % filas ocultas en estado BORRADOR (esperadas 91)', n; END IF;`,
    `  SELECT count(*) INTO n FROM public.biblioteca_vectores WHERE ingest_batch = ${b};`,
    `  IF n <> 91 THEN RAISE EXCEPTION 'el lote de borrador tiene % filas (esperadas 91)', n; END IF;`,
    '  DELETE FROM public.biblioteca_vectores WHERE ingest_batch = ' + b + ';',
    '  GET DIAGNOSTICS n = ROW_COUNT;',
    "  IF n <> 91 THEN RAISE EXCEPTION 'se borraron % filas (esperadas 91)', n; END IF;",
    'END $do$;',
    'COMMIT;',
    `SELECT count(*) AS filas_borrador_restantes FROM public.biblioteca_vectores WHERE ingest_batch = ${b};`, '',
  ].join('\n');
}

// ───────────────────────────── ensayo PGlite ─────────────────────────────

const RPC_MIGRACION = 'supabase/migrations/20261125000000_sincronizar_rpc_prod.sql';
function rpcsProduccion(): string {
  const funciones = leerLF(RPC_MIGRACION).match(/CREATE OR REPLACE FUNCTION[\s\S]*?AS (\$[a-z]*\$)[\s\S]*?\1;/g);
  if (!funciones || funciones.length !== 2) throw new Error('no se hallaron las dos funciones en la migración de sincronización');
  return funciones.join('\n\n');
}
interface Db { exec(sql: string): Promise<unknown>; query<T>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>; close(): Promise<void> }

const CONTROL = [
  ['OLA6_CPC_2024_01:CODIGO_PROCESAL_CIVIL:59', 'Texto de control del art. 59 del Código Procesal Civil.', '59', 'CODIGO_PROCESAL_CIVIL', 'OLA6_CPC_2024_01', 0.05],
  ['OLA4_CC_2014_01:CODIGO_CIVIL:21', 'Texto de control del art. 21 del Código Civil.', '21', 'CODIGO_CIVIL', 'OLA4_CC_2014_01', 0.04],
  ['OLA12_LP_2007_01:LEY_PROPIEDAD:28', 'Texto de control del art. 28 de la Ley de Propiedad.', '28', 'LEY_PROPIEDAD', 'OLA12_LP_2007_01', 0.06],
] as const;

async function nuevaBase(prod: boolean): Promise<Db> {
  const { PGlite } = await import('@electric-sql/pglite');
  const { vector } = await import('@electric-sql/pglite-pgvector');
  const db = new PGlite({ extensions: { vector } }) as unknown as Db;
  await db.exec(`CREATE EXTENSION vector; CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;
    CREATE TABLE public.biblioteca_vectores (id text PRIMARY KEY, coleccion text NOT NULL, materia text, contenido text NOT NULL, num_articulo text,
      fuente text, metadata jsonb, embedding vector(384) ${prod ? 'NOT NULL' : ''}, created_at timestamptz DEFAULT now(), jurisdiccion text, fuente_tipo text,
      es_norma_vigente boolean, revision_pendiente boolean NOT NULL DEFAULT false, instrumento_id text, num_articulo_norm text,
      hash_contenido text, ingest_batch text, ingested_at timestamptz DEFAULT now(),
      CONSTRAINT chk_fuente_tipo CHECK (fuente_tipo IS NULL OR fuente_tipo = ANY (ARRAY['ley','codigo','sentencia','doctrina','manual','instrumento'])));
    CREATE INDEX idx_biblio_instrumento_articulo ON public.biblioteca_vectores (instrumento_id, num_articulo_norm) WHERE instrumento_id IS NOT NULL;
    ALTER TABLE public.biblioteca_vectores ENABLE ROW LEVEL SECURITY;`);
  await db.exec(rpcsProduccion());
  const md5 = (await db.query<{ r: string; b: string }>(`SELECT
    (SELECT md5(prosrc) FROM pg_proc WHERE oid = 'public.resolver_articulo_exacto(text, text, integer)'::regprocedure) r,
    (SELECT md5(prosrc) FROM pg_proc WHERE oid = 'public.buscar_biblioteca_v3(vector, text, text, integer, boolean, text)'::regprocedure) b`)).rows[0];
  if (md5.r !== '3773538539da7da81472ab8f9fd9cee5' || md5.b !== '4392a97aebc5ae90860a8ed2caa8124e') throw new Error(`RPC del ensayo distintas de producción: ${JSON.stringify(md5)}`);
  const v = (x: number) => `array_fill(${x}::real, ARRAY[384])::vector`;
  await db.exec(`INSERT INTO public.biblioteca_vectores (id, coleccion, materia, contenido, num_articulo, fuente, metadata, embedding, jurisdiccion, fuente_tipo,
      es_norma_vigente, revision_pendiente, instrumento_id, num_articulo_norm, hash_contenido, ingest_batch) VALUES
    ${CONTROL.map(([id, c, n, ins, lote, x]) => `('${id}', 'mayalex_normativos', '02_CIVIL', '${c}', '${n}', 'Fuente de control', '{"estado_v":"V5","norm_id":"HN:${ins}"}', ${v(x)}, 'HN', 'codigo', true, false, '${ins}', '${n}', 'x', '${lote}')`).join(',\n    ')},
    ('legacy:control:1', 'mayalex_normativos', '02_CIVIL', 'Fila legacy oculta de control.', '9', 'Fuente legacy', NULL, ${v(0.03)}, 'HN', 'codigo', NULL, true, NULL, NULL, NULL, NULL);`);
  return db;
}

const huellaAjenas = async (db: Db) => (await db.query<{ h: string }>(`SELECT md5(coalesce(string_agg(x, E'\\n' ORDER BY x COLLATE "C"), '')) h FROM (
  SELECT id || '|' || contenido || '|' || coalesce(metadata::text, 'NULL') || '|' || revision_pendiente || '|' || coalesce(es_norma_vigente::text, 'NULL') || '|' || coalesce(embedding::text, 'NULL') x
  FROM public.biblioteca_vectores WHERE ingest_batch IS DISTINCT FROM '${LOTE}' AND ingest_batch IS DISTINCT FROM '${LOTE_BORRADOR}') s`)).rows[0].h;
const huellaLote = async (db: Db) => (await db.query<{ h: string }>(`SELECT md5(coalesce(string_agg(x, E'\\n' ORDER BY x COLLATE "C"), '')) h FROM (
  SELECT id || '|' || hash_contenido || '|' || coalesce(metadata::text, 'NULL') || '|' || revision_pendiente || '|' || coalesce(es_norma_vigente::text, 'NULL') || '|' || coalesce(md5(embedding::text), 'NULL') x
  FROM public.biblioteca_vectores WHERE ingest_batch IN ('${LOTE}', '${LOTE_BORRADOR}')) s`)).rows[0].h;

async function debeFallar(db: Db, sql: string, que: string): Promise<string> {
  const antes = await huellaLote(db);
  try { await db.exec(sql); } catch (e) {
    await db.exec('ROLLBACK');
    if (await huellaLote(db) !== antes) throw new Error(`${que}: abortó pero dejó cambios`);
    return (e as Error).message.split('\n')[0];
  }
  throw new Error(`${que}: debía abortar y no abortó`);
}

const vec = (v: readonly number[]) => `[${v.map((x) => x.toFixed(6)).join(',')}]`;
const VIGENCIA_APP = `SELECT id FROM public.biblioteca_vectores WHERE num_articulo = $1 AND fuente_tipo = 'codigo' AND es_norma_vigente = $2 AND revision_pendiente = false`;

async function comprobarRecuperacion(db: Db, filas: readonly FilaOla[], embeddings: ReadonlyMap<string, number[]>, preguntas: ReadonlyArray<{ texto: string; esperado: string; v: number[] }>, log: (s: string) => void, et: string): Promise<void> {
  const porId = new Map(filas.map((f) => [f.id, f]));
  const historicas = new Set(IDS_HISTORICOS);
  const noVigentes = new Set(filas.filter((f) => f.clasificacion.vigencia !== 'VIGENTE').map((f) => f.id));
  // (a) RPC exacta: cada número 1–91 devuelve exactamente su fila (huella firmada); ninguna histórica sale por número.
  for (let n = 1; n <= 91; n++) {
    const r = await db.query<{ id: string; es_norma_vigente: boolean; hash_contenido: string }>(`SELECT id, es_norma_vigente, hash_contenido FROM public.resolver_articulo_exacto('${INSTRUMENTO}', '${n}', 20)`);
    const f = porId.get(ID(n))!;
    if (r.rows.length !== 1 || r.rows[0].id !== ID(n) || r.rows[0].hash_contenido !== f.hash_contenido || r.rows[0].es_norma_vigente !== (f.clasificacion.vigencia === 'VIGENTE')) throw new Error(`${et}: resolver_articulo_exacto(${n}) → ${JSON.stringify(r.rows)}`);
  }
  log(`${et} · barrido 1–91 por resolver_articulo_exacto: 91 filas distintas con la huella firmada y su vigencia (82 vigentes, 9 derogadas por el CPC); ninguna de las 9 históricas sale por número`);
  // (b) Ruta exacta de la aplicación (search.ts): vigentes = true → 82 filas del lote; las 9 históricas no salen con es_norma_vigente = true.
  let vigApp = 0;
  for (let n = 1; n <= 91; n++) {
    const app = (await db.query<{ id: string }>(VIGENCIA_APP, [String(n), true])).rows.map((x) => x.id).filter((x) => x.startsWith(LOTE));
    const esperado = noVigentes.has(ID(n)) ? [] : [ID(n)];
    if (JSON.stringify(app) !== JSON.stringify(esperado)) throw new Error(`${et}: consulta de search.ts art. ${n} (vigentes) → ${app.join(', ')}`);
    vigApp += app.length;
  }
  if (vigApp !== 82) throw new Error(`${et}: ${vigApp} vigentes por la ruta de search.ts (esperadas 82)`);
  log(`${et} · ruta exacta de search.ts (es_norma_vigente = true) del 1 al 91: 82 artículos del lote, 0 históricas, 0 derogadas por el CPC`);
  // (c) Semántica: con solo vigentes, ninguna fila no vigente (derogada o histórica) y ninguna histórica sale, ni con el embedding exacto de cada fila.
  const sem = async (q: readonly number[], solo: boolean, k = 20) => (await db.query<{ id: string; es_norma_vigente: boolean }>(
    `SELECT id, es_norma_vigente FROM public.buscar_biblioteca_v3('${vec(q)}'::vector, 'mayalex_normativos', NULL, ${k}, ${solo}, 'HN')`)).rows;
  let total = 0;
  for (const f of filas) {
    const sv = await sem(embeddings.get(f.id)!, true);
    total += sv.length;
    const mal = sv.find((x) => x.id.startsWith(LOTE) && (noVigentes.has(x.id) || historicas.has(x.id)));
    if (mal) throw new Error(`${et}: la consulta por ${f.id} (solo vigentes) devolvió ${mal.id}`);
  }
  log(`${et} · barrido semántico con el embedding de cada una de las ${filas.length} filas (solo vigentes): ${total} resultados; ninguna histórica ni derogada por el CPC`);
  for (const n of REFORMADOS) {
    const st = await sem(embeddings.get(ID_HIST(n))!, false, 40);
    const h = st.find((x) => x.id === ID_HIST(n));
    if (!h || h.es_norma_vigente !== false) throw new Error(`${et}: sin filtro, la histórica del art. ${n} debía salir marcada false`);
  }
  log(`${et} · sin filtro de vigencia, las 9 históricas de 1966 salen marcadas es_norma_vigente = false`);
  // (d) Art. 91: ya no contiene el Decreto 866.
  const a91 = (await db.query<{ n: number; d: boolean }>(`SELECT length(contenido)::int n, contenido LIKE '%DECRETO NUMERO 866%' d FROM public.biblioteca_vectores WHERE id = '${ID(91)}'`)).rows[0];
  if (a91.d || a91.n > 400) throw new Error(`${et}: el art. 91 sigue trayendo el Decreto 866 (${a91.n} caracteres)`);
  log(`${et} · art. 91: ${a91.n} caracteres, sin el Decreto 866 (el borrador de staging trae 17,786)`);
  // (e) Preguntas en lenguaje natural: dato de calidad, no condición de aceptación (salvo que salga una no vigente).
  for (const q of preguntas) {
    const r = await sem(q.v, true);
    if (r.some((x) => x.id.startsWith(LOTE) && (noVigentes.has(x.id) || historicas.has(x.id)))) throw new Error(`${et}: la pregunta «${q.texto}» devolvió una fila no vigente`);
    const p = r.findIndex((x) => x.id === q.esperado);
    log(`${et} · pregunta «${q.texto}»: ${q.esperado.split(':').pop()} ${p >= 0 ? `en la posición ${p + 1} de ${r.length}` : 'fuera de los 20 primeros'}`);
  }
}

async function postcondiciones(db: Db, estado: 'V4' | 'V5', et: string, log: (s: string) => void): Promise<void> {
  const r = (await db.query<Record<string, number>>(`SELECT count(*)::int total,
      count(*) FILTER (WHERE revision_pendiente = false AND metadata->>'estado_v' = '${estado}')::int visibles,
      count(*) FILTER (WHERE es_norma_vigente = true AND NOT (metadata ? 'rol'))::int primary_vigentes,
      count(*) FILTER (WHERE es_norma_vigente = false AND metadata->>'rol' = 'CONTEXT')::int context_derogados,
      count(*) FILTER (WHERE num_articulo_norm IS NULL)::int sin_norma, count(DISTINCT num_articulo_norm)::int normas,
      count(*) FILTER (WHERE embedding IS NOT NULL AND embedding <> array_fill(0::real, ARRAY[384])::vector)::int con_embedding,
      count(*) FILTER (WHERE encode(sha256(convert_to(contenido, 'UTF8')), 'hex') = hash_contenido)::int sha_ok,
      count(*) FILTER (WHERE materia = '${MATERIA}' AND fuente_tipo = 'codigo')::int materia_ok,
      count(*) FILTER (WHERE metadata->>'version_vigente_id' IS NOT NULL AND num_articulo_norm IS NULL)::int enlaces_hist,
      count(*) FILTER (WHERE metadata->>'version_anterior_id' IS NOT NULL AND num_articulo_norm IS NOT NULL)::int enlaces_vig
    FROM public.biblioteca_vectores WHERE ingest_batch = '${LOTE}'`)).rows[0];
  const esperado = { total: 100, visibles: 100, primary_vigentes: 82, context_derogados: 18, sin_norma: 9, normas: 91, con_embedding: 100, sha_ok: 100, materia_ok: 100, enlaces_hist: 9, enlaces_vig: 9 };
  for (const [k, v] of Object.entries(esperado)) if (r[k] !== v) throw new Error(`${et}: ${k} = ${r[k]} (esperado ${v})`);
  log(`${et} · postcondiciones ${estado}: ${Object.entries(r).map(([k, v]) => `${k} ${v}`).join(', ')}`);
}

export async function ensayar(sqlDe: (ruta: string) => string, filas: readonly FilaOla[], embeddings: ReadonlyMap<string, number[]>, preguntas: ReadonlyArray<{ texto: string; esperado: string; v: number[] }>): Promise<string[]> {
  const log: string[] = [];
  const L = (s: string) => { log.push(s); console.log(`ENSAYO OK · ${s}`); };
  const borrador = leerLF(join(DIR, '01_staging_carga.sql'));

  // ── STAGING ──
  const st = await nuevaBase(false);
  const ajenasSt = await huellaAjenas(st);
  await st.exec(borrador);
  const nb = (await st.query<{ n: number; v: number }>(`SELECT count(*)::int n, count(*) FILTER (WHERE revision_pendiente = false)::int v FROM public.biblioteca_vectores WHERE ingest_batch = '${LOTE_BORRADOR}'`)).rows[0];
  if (nb.n !== 91 || nb.v !== 0) throw new Error('el borrador de la OLA 17 no se cargó como en staging');
  L('staging simulado: borrador OLA17_INQUILINATO_2026_12_02 cargado con su SQL real (91 filas, 0 visibles)');
  const bUno = (await st.query<{ n: number }>(`SELECT length(contenido)::int n FROM public.biblioteca_vectores WHERE ingest_batch = '${LOTE_BORRADOR}' AND num_articulo = '91'`)).rows[0].n;
  L(`staging simulado: el borrador trae el art. 91 con ${bUno} caracteres (hallazgo H0, confirmado también en staging real)`);
  // controles negativos del retiro: borrador alterado (una fila visible) y lote nuevo ya existente.
  await st.exec(`UPDATE public.biblioteca_vectores SET revision_pendiente = false WHERE id = '${LOTE_BORRADOR}:${INSTRUMENTO}:1'`);
  L(`staging 00 con una fila del borrador visible aborta sin cambios: «${await debeFallar(st, sqlDe('staging/00_retiro_borrador_staging.sql'), 'staging 00 borrador alterado')}»`);
  await st.exec(`UPDATE public.biblioteca_vectores SET revision_pendiente = true WHERE id = '${LOTE_BORRADOR}:${INSTRUMENTO}:1'`);
  await st.exec(sqlDe('staging/00_retiro_borrador_staging.sql'));
  const quedan = (await st.query<{ n: number }>(`SELECT count(*)::int n FROM public.biblioteca_vectores WHERE ingest_batch = '${LOTE_BORRADOR}'`)).rows[0].n;
  if (quedan !== 0) throw new Error('el retiro dejó filas del borrador');
  L('staging 00: retiro del borrador → 0 filas del borrador; filas ajenas intactas');
  L(`staging 00 repetido aborta sin cambios: «${await debeFallar(st, sqlDe('staging/00_retiro_borrador_staging.sql'), 'staging 00 repetido')}»`);
  L(`staging 04 antes de 01 aborta sin cambios: «${await debeFallar(st, sqlDe('staging/04_visibilidad_v4_staging.sql'), 'staging 04 sin 01')}»`);
  await st.exec(sqlDe('staging/01_insert_staging.sql'));
  const tras01 = await huellaLote(st);
  await st.exec(sqlDe('staging/01_insert_staging.sql'));
  if (await huellaLote(st) !== tras01) throw new Error('staging 01 repetido cambió el lote');
  L('staging 01 ×2: 100 filas ocultas; la repetición no cambia nada');
  await st.exec(sqlDe('staging/02_embeddings_staging.sql'));
  const tras02 = await huellaLote(st);
  await st.exec(sqlDe('staging/02_embeddings_staging.sql'));
  if (await huellaLote(st) !== tras02) throw new Error('staging 02 repetido cambió el lote');
  L('staging 02 ×2: 100 embeddings; la repetición no cambia nada');
  await st.exec(sqlDe('staging/03_verificacion_staging.sql'));
  L('staging 03: verificación de solo lectura superada (91 números normalizados distintos + 9 filas históricas sin número)');
  const oculto = await st.query(`SELECT * FROM public.resolver_articulo_exacto('${INSTRUMENTO}', '21', 20)`);
  if (oculto.rows.length !== 0) throw new Error('el lote oculto ya resuelve por la RPC exacta');
  L('staging antes de V4: resolver_articulo_exacto(21) → 0 filas (lote oculto)');
  await st.exec(sqlDe('staging/04_visibilidad_v4_staging.sql'));
  await postcondiciones(st, 'V4', 'staging 04', L);
  L(`staging 04 repetido aborta sin cambios: «${await debeFallar(st, sqlDe('staging/04_visibilidad_v4_staging.sql'), 'staging 04 repetido')}»`);
  await comprobarRecuperacion(st, filas, embeddings, preguntas, L, 'staging V4');
  if (await huellaAjenas(st) !== ajenasSt) throw new Error('staging: se tocaron filas ajenas al lote');
  L('staging: filas ajenas al lote intactas (huella idéntica)');
  await st.close();

  // ── PRODUCCIÓN ──
  const pr = await nuevaBase(true);
  const ajenasPr = await huellaAjenas(pr);
  L(`prod 01 sin respaldo aborta: «${await debeFallar(pr, sqlDe('prod/01_datos_prod.sql'), 'prod 01 sin 00')}»`);
  await pr.exec(sqlDe('prod/00_precheck_y_respaldo_prod.sql'));
  const bk = `biblioteca_vectores_${LOTE.toLowerCase()}_backup`;
  const priv = (await pr.query<{ rls: boolean; anon: boolean; auth: boolean; n: number }>(`SELECT c.relrowsecurity rls,
      has_table_privilege('anon', 'public.${bk}', 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') anon,
      has_table_privilege('authenticated', 'public.${bk}', 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') auth,
      (SELECT count(*) FROM public.${bk})::int n FROM pg_class c WHERE c.relname = '${bk}'`)).rows[0];
  if (!priv.rls || priv.anon || priv.auth || priv.n !== 0) throw new Error(`respaldo mal blindado: ${JSON.stringify(priv)}`);
  L(`prod 00: respaldo ${bk} con ${priv.n} filas (no hay filas previas de la Ley), RLS activa, sin privilegios para anon/authenticated`);
  L(`prod 00 repetido aborta sin cambios: «${await debeFallar(pr, sqlDe('prod/00_precheck_y_respaldo_prod.sql'), 'prod 00 repetido')}»`);
  await pr.exec(sqlDe('prod/01_datos_prod.sql'));
  const p01 = await huellaLote(pr);
  await pr.exec(sqlDe('prod/01_datos_prod.sql'));
  if (await huellaLote(pr) !== p01) throw new Error('prod 01 repetido cambió el lote');
  L('prod 01 ×2: 100 filas ocultas con vector cero; la repetición no cambia nada');
  L(`prod 03 antes de 02 aborta sin cambios: «${await debeFallar(pr, sqlDe('prod/03_activacion_v5_prod.sql'), 'prod 03 sin embeddings')}»`);
  await pr.exec(sqlDe('prod/02_embeddings_prod.sql'));
  const p02 = await huellaLote(pr);
  await pr.exec(sqlDe('prod/02_embeddings_prod.sql'));
  if (await huellaLote(pr) !== p02) throw new Error('prod 02 repetido cambió el lote');
  L('prod 02 ×2: vector cero sustituido en las 100 filas; la repetición no cambia nada');
  for (const [id, que] of [[ID(21), 'el art. 21 vigente'], [ID_HIST(21), 'el art. 21 de 1966']] as const) {
    await pr.exec(`UPDATE public.biblioteca_vectores SET contenido = contenido || ' ' WHERE id = '${id}'`);
    L(`prod 03 con el contenido de ${que} alterado aborta sin cambios: «${await debeFallar(pr, sqlDe('prod/03_activacion_v5_prod.sql'), `prod 03 con ${que} alterado`)}»`);
    await pr.exec(`UPDATE public.biblioteca_vectores SET contenido = left(contenido, -1) WHERE id = '${id}'`);
  }
  await pr.exec(`UPDATE public.biblioteca_vectores SET num_articulo_norm = '27' WHERE id = '${ID_HIST(27)}'`);
  L(`prod 03 con la histórica del art. 27 numerada «27» aborta sin cambios: «${await debeFallar(pr, sqlDe('prod/03_activacion_v5_prod.sql'), 'prod 03 con histórica numerada')}»`);
  await pr.exec(`UPDATE public.biblioteca_vectores SET num_articulo_norm = NULL WHERE id = '${ID_HIST(27)}'`);
  await pr.exec(sqlDe('prod/03_activacion_v5_prod.sql'));
  await postcondiciones(pr, 'V5', 'prod 03', L);
  L(`prod 03 repetido aborta sin cambios: «${await debeFallar(pr, sqlDe('prod/03_activacion_v5_prod.sql'), 'prod 03 repetido')}»`);
  await comprobarRecuperacion(pr, filas, embeddings, preguntas, L, 'prod V5');
  const { clasificarFragmentoClo } = await import('../../lib/legal-retrieval/clo-guards');
  const meta = (await pr.query<{ metadata: Record<string, unknown> }>(`SELECT metadata FROM public.biblioteca_vectores WHERE id = $1`, [ID(21)])).rows[0].metadata;
  const cv = clasificarFragmentoClo({ id: ID(21), fuente: FUENTE, fuente_tipo: 'codigo', jurisdiccion: 'HN', num_articulo: '21', es_norma_vigente: true, metadata: meta, materia: MATERIA });
  L(`prod V5 · R4 · guardián CLO sobre el art. 21 vigente: ${cv.rol} [${cv.bloqueos.join(', ')}] (el instrumento se registra en el PR de código posterior a la carga)`);
  if (await huellaAjenas(pr) !== ajenasPr) throw new Error('prod: se tocaron filas ajenas al lote');
  L('prod: filas ajenas al lote intactas tras 00–03 (huella idéntica)');
  await pr.exec(sqlDe('prod/99_reversion_prod.sql'));
  await pr.exec(sqlDe('prod/99_reversion_prod.sql'));
  const q99 = (await pr.query<{ n: number }>(`SELECT count(*)::int n FROM public.biblioteca_vectores WHERE ingest_batch = '${LOTE}'`)).rows[0].n;
  if (q99 !== 0 || await huellaAjenas(pr) !== ajenasPr) throw new Error('99 no dejó la base como estaba');
  L('prod 99 ×2: el lote desaparece y las filas ajenas quedan idénticas al estado inicial');
  await pr.close();
  return log;
}

async function embeddingsConsulta(textos: readonly string[], cache: string): Promise<number[][]> {
  if (existsSync(cache)) { const c = JSON.parse(readFileSync(cache, 'utf8')); if (JSON.stringify(c.textos) === JSON.stringify(textos)) return c.embeddings; }
  const { pipeline } = await import('@xenova/transformers');
  const extractor = await pipeline('feature-extraction', 'Xenova/multilingual-e5-small', { quantized: false } as never);
  const embeddings: number[][] = [];
  for (const t of textos) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const s = await (extractor as any)(`query: ${t}`, { pooling: 'mean', normalize: true });
    embeddings.push(Array.from(s.data as Float32Array));
  }
  writeFileSync(cache, JSON.stringify({ textos, embeddings }) + '\n');
  return embeddings;
}

const PREGUNTAS: ReadonlyArray<{ texto: string; esperado: string }> = [
  { texto: '¿En qué casos expiran los arrendamientos y subarrendamientos de vivienda?', esperado: ID(51) },
  { texto: '¿Cuál es la renta mensual que debe pagar el inquilino por una vivienda?', esperado: ID(21) },
  { texto: '¿Qué sanción tiene el arrendador que cobra más de la renta legal?', esperado: ID(74) },
];

if (process.argv[1]?.endsWith('ola17-linq.ts')) {
  (async () => {
    const articulos = construir();
    const filas = articulos.map((a) => a.fila);
    mkdirSync(SALIDA, { recursive: true });
    const { embeddingsConCache } = await import('./ola1-cpp');
    const embeddings = await embeddingsConCache(filas, join(SALIDA, 'embeddings_cache.jsonl'));
    writeFileSync(join(SALIDA, 'rows.jsonl'), filas.map((f) => JSON.stringify(f)).join('\n') + '\n');
    const { archivos, conteos } = escribirPaquete({ cfg: CFG, filas, embeddings, salida: SALIDA });
    const retiro = Buffer.from(sqlRetiroBorrador(), 'utf8');
    mkdirSync(join(SALIDA, 'staging'), { recursive: true });
    writeFileSync(join(SALIDA, 'staging/00_retiro_borrador_staging.sql'), retiro);
    archivos.push({ ruta: 'staging/00_retiro_borrador_staging.sql', bytes: retiro.length, sha256: sha256(retiro), destino: 'staging', orden: 0, requiereFirma: true });
    const manifiestoArt = {
      instrumento: CFG.normId, ingest_batch: LOTE, lote_borrador_a_retirar: LOTE_BORRADOR, paquete_firmado_sha256: SHA_PAQUETE_FIRMADO,
      copias: { A: SHA_COPIA_A, B: SHA_COPIA_B, poder_judicial: SHA_COPIA_PJ }, materia: MATERIA, fuente: FUENTE,
      texto_sha256: sha256(filas.map((f) => `${f.id}\n${f.contenido}`).join('\n\n')), conteos: contar(filas),
      correcciones_frente_al_borrador: ['H0: art. 91 cortado antes de «DECRETO NUMERO 866»', 'H1: 9 artículos con la redacción del Decreto 866 + 9 históricas de 1966', 'R5: 9 artículos derogados por el art. 921(5) del CPC (CONTEXT, es_norma_vigente = false)'],
      articulos_detalle: filas.map((f) => ({ id: f.id, numero: f.num_articulo, num_articulo_norm: f.num_articulo_norm, sha256: f.hash_contenido, vigencia: f.clasificacion.vigencia, rol: f.clasificacion.rol ?? 'PRIMARY', largo: f.contenido.length })),
    };
    const rutaMA = join(DIR, 'manifiesto_articulos_V5.json');
    writeFileSync(rutaMA, JSON.stringify(manifiestoArt, null, 2) + '\n');
    escribirManifiestoYPs1({ cfg: CFG, salida: SALIDA, archivos, conteos, pliegoRel: `${DIR}/${PLIEGO}`, raizRel: '../../..',
      extra: { paquete_firmado_sha256: SHA_PAQUETE_FIRMADO, texto_sha256: manifiestoArt.texto_sha256, manifiesto_articulos_sha256: sha256(readFileSync(rutaMA)), rows_jsonl_sha256: sha256(readFileSync(join(SALIDA, 'rows.jsonl'))) } });
    console.log(JSON.stringify({ conteos, texto_sha256: manifiestoArt.texto_sha256, manifiesto_articulos_sha256: sha256(readFileSync(rutaMA)),
      manifiesto_paquete_sha256: sha256(readFileSync(join(SALIDA, 'manifiesto_paquete.json'))), rows_jsonl_sha256: sha256(readFileSync(join(SALIDA, 'rows.jsonl'))),
      ps1: ['staging', 'prod'].map((d) => `ejecutar_${d}.ps1 ${sha256(readFileSync(join(SALIDA, `ejecutar_${d}.ps1`)))}`),
      archivos: archivos.sort((a, b) => (a.destino === b.destino ? a.orden - b.orden : a.destino.localeCompare(b.destino))).map((a: ArchivoPaquete) => `${a.destino}/${a.orden} ${a.ruta} ${a.bytes}B ${a.sha256}`) }, null, 2));
    if (process.argv.includes('--ensayar')) {
      const vs = await embeddingsConsulta(PREGUNTAS.map((p) => p.texto), join(SALIDA, 'consultas_cache.json'));
      const log = await ensayar((ruta) => readFileSync(join(SALIDA, ruta), 'utf8'), filas, embeddings, PREGUNTAS.map((p, i) => ({ ...p, v: vs[i] })));
      writeFileSync(join(SALIDA, 'ensayo_pglite.log'), log.map((l) => `ENSAYO OK · ${l}`).join('\n') + '\n');
      console.log(`ensayo completo: ${log.length} comprobaciones superadas`);
    }
  })().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
}

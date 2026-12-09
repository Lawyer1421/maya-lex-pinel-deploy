/**
 * scripts/olas/ola18-ljca.ts
 * OLA 18 · V5 — HN:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO: Ley de la Jurisdicción de lo Contencioso Administrativo (Decreto No. 189-87,
 * 20-nov-1987; La Gaceta No. 25,416, 31-dic-1987 según la nota de la copia; vigencia 1-jul-1988, art. 136).
 *
 * PAQUETE DE BORRADOR a la espera de la firma D5–D8 del CLO (pliego PLIEGO_D5_D8_JCA_OLA18_BORRADOR.md). No conecta con ninguna base de datos y no
 * ejecuta SQL: genera los SQL y sus huellas, y con `--ensayar` los prueba en PGlite EN MEMORIA.
 *
 * Fuentes (todas versionadas en docs/corpus/fase2/2026-12-08-hn-ola18-d1):
 *   - JCA_D189-87_articulado_preliminar.txt (sha256 01670c68…, texto firmado en D2 el 2026-12-08, 136 artículos de la copia de la Corte de 2003);
 *   - JCA_D189-87_articulado_parrafos.txt (mismo texto con los párrafos restituidos; el generador comprueba palabra por palabra que es idéntico);
 *   - JCA_reformas_texto_cotejado.json (redacciones vigentes de los arts. 1, 34, 45, 47, 76, 82, 100, 124 —Decreto 266-2013, cotejadas contra la
 *     imagen de La Gaceta 33,336— y 66 —Código Tributario art. 211—).
 * Estructura (decisión del CLO 2026-12-09, opción a): 145 filas = 133 PRIMARY + 12 CONTEXT:
 *   123 sin reforma conocida + art. 4 (original 1987 con constancia de reforma pendiente del D.161-2000) + 9 reformados (PRIMARY con la redacción
 *   vigente) → PRIMARY; 9 históricas `…:N-TEXTO-1987`, arts. 39 y 50 (superados, texto vigente no disponible) y art. 94 (derogado por el art. 123 de
 *   la Ley sobre Justicia Constitucional) → CONTEXT con es_norma_vigente = false.
 * Uso: npx tsx scripts/olas/ola18-ljca.ts [--ensayar]
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { contar, escribirManifiestoYPs1, escribirPaquete, type ArchivoPaquete, type Clasificacion, type ConfigOla, type FilaOla } from './paquete-ola';

const sha256 = (x: string | Buffer): string => createHash('sha256').update(x).digest('hex');
const leerLF = (ruta: string) => readFileSync(ruta, 'utf8').replace(/\r\n/g, '\n');

export const DIR = 'docs/corpus/fase2/2026-12-08-hn-ola18-d1';
export const SALIDA = 'out/ola18-ljca/paquete';
export const PLIEGO = 'PLIEGO_D5_D8_JCA_OLA18_BORRADOR.md';
export const LOTE = 'OLA18_JCA_1987_01';
export const INSTRUMENTO = 'LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO';
export const MATERIA = '10_LEYES_REGLAMENTOS';
export const FUENTE = 'Ley de la Jurisdicción de lo Contencioso Administrativo de Honduras (Decreto No. 189-87)';

export const SHA_PDF = '10ab9ac8310b8db9a4e71cdf488071ac297d155f13c981515dd76ba13cfd1379';
export const SHA_PRELIMINAR = '01670c68ec00c0a6c5ec563036428ca029e2554912c7c2db9e4b8d91122c7d57';
export const SHA_PARRAFOS = '4b027faa21113a696b63315310c603d5a70af4255d269f4c2322988226cec9af';
export const SHA_GACETA_33336 = 'ed9f0d9cd7da6f648a04abc7d021f067d81cc0efe8819ebef52066ca6ee4d5ea';

export const REFORMADOS = [1, 34, 45, 47, 66, 76, 82, 100, 124] as const;
export const SUPERADOS_SIN_TEXTO = [39, 50] as const;
export const DEROGADOS = [94] as const;
const TOTAL_ARTICULOS = 136;

export const CFG: ConfigOla = {
  ola: 'OLA18', normId: `HN:${INSTRUMENTO}`, instrumentoId: INSTRUMENTO, ingestBatch: LOTE,
  fechaCorte: '2026-12-09', adjudicacion: `${PLIEGO} (D1–D8)`,
};

const ID = (n: number | string) => `${LOTE}:${INSTRUMENTO}:${n}`;
const ID_HIST = (n: number) => ID(`${n}-TEXTO-1987`);
export const IDS_HISTORICOS = REFORMADOS.map((n) => ID_HIST(n));

const RESERVAS = ['R1-JCA', 'R2-JCA', 'R3-JCA', 'R4', 'R5-JCA', 'R6-JCA'];
const EXPEDIENTE = 'PLIEGO_D1_D4_JCA_OLA18_BORRADOR.md (D1–D4 firmadas 2026-12-08) + PLIEGO_D5_D8_JCA_OLA18_BORRADOR.md (D5–D8) + R3_JCA_BARRIDO.md';
const EDICION = 'Copia de la Corte Suprema de Justicia (2003), 33 págs., sin firmas; la nota al pie del art. 136 cita La Gaceta No. 25,416 (31-dic-1987); no es la edición de La Gaceta (R2-JCA). Reformas: D.266-2013 (La Gaceta 33,336, 23-ene-2014) y Código Tributario art. 211.';

const norm = (s: string) => s.replace(/\r/g, '').trim();
const palabras = (s: string) => s.replace(/-\s+/g, '-').split(/\s+/).filter(Boolean).join(' ');

interface Reforma { articulo: number; reformado_por: string; fuente: string; cotejo: string; texto: string; sha256: string }

function leerArticulos(): Map<number, string> {
  const pre = leerLF(join(DIR, 'JCA_D189-87_articulado_preliminar.txt'));
  if (sha256(pre) !== SHA_PRELIMINAR) throw new Error(`el texto preliminar firmado cambió: ${sha256(pre)}`);
  const par = leerLF(join(DIR, 'JCA_D189-87_articulado_parrafos.txt'));
  if (sha256(par) !== SHA_PARRAFOS) throw new Error(`el texto con párrafos cambió: ${sha256(par)}`);
  const bloques = pre.trim().split(/\n\n(?=Art[ií]culo \d+\s*[.\-–])/);
  if (bloques.length !== TOTAL_ARTICULOS) throw new Error(`el texto preliminar trae ${bloques.length} artículos`);
  const out = new Map<number, string>();
  const partes = par.trim().split(/\n\n(?=@@ \d+\n)/);
  if (partes.length !== TOTAL_ARTICULOS) throw new Error(`el texto con párrafos trae ${partes.length} artículos`);
  partes.forEach((p, k) => {
    const m = /^@@ (\d+)\n([\s\S]*)$/.exec(p);
    const n = k + 1;
    if (!m || Number(m[1]) !== n) throw new Error(`orden de artículos roto en ${n}`);
    const original = bloques[k].replace(new RegExp(`^Art[ií]culo\\s+${n}\\s*[.\\-–]\\s*`), '');
    const cuerpo = m[2].replace(new RegExp(`^Art[ií]culo\\s+${n}\\s*[.\\-–]\\s*`), '');
    if (palabras(original) !== palabras(cuerpo)) throw new Error(`art. ${n}: el texto con párrafos difiere palabra por palabra del texto firmado`);
    out.set(n, norm(cuerpo));
  });
  return out;
}

function leerReformas(): Map<number, Reforma> {
  const j = JSON.parse(readFileSync(join(DIR, 'JCA_reformas_texto_cotejado.json'), 'utf8')) as { reformas: Reforma[] };
  const m = new Map<number, Reforma>();
  for (const r of j.reformas) {
    if (sha256(r.texto) !== r.sha256) throw new Error(`reforma del art. ${r.articulo}: la huella del texto no coincide`);
    m.set(r.articulo, r);
  }
  if (m.size !== REFORMADOS.length || REFORMADOS.some((n) => !m.has(n))) throw new Error('las reformas del archivo no son las nueve esperadas');
  return m;
}

export interface Articulo { fila: FilaOla; origen: 'texto_1987' | 'reforma' | 'historico_1987' | 'superado_1987' | 'derogado_1987' }

export function construir(): Articulo[] {
  const textos = leerArticulos();
  const reformas = leerReformas();
  const out: Articulo[] = [];
  const base = (n: number, contenido: string, ctx: Clasificacion, constancias: Array<{ tipo: string; nota: string }>, extra: Record<string, unknown>, id: string, normN: string | null): FilaOla => ({
    id, coleccion: 'mayalex_normativos', materia: MATERIA, contenido, num_articulo: String(n), fuente: FUENTE,
    metadata: {
      norm_id: CFG.normId, instrumento_id: INSTRUMENTO, ola: CFG.ola, ordinal: n, decreto: 'Decreto 189-87',
      texto_origen: 'COPIA_CORTE_2003_COTEJADA', edicion_fuente: EDICION, pdf_sha256: SHA_PDF, texto_preliminar_sha256: SHA_PRELIMINAR,
      article_sha256: sha256(contenido), ubicacion: [], constancias, reservas: RESERVAS, expediente: EXPEDIENTE, ...extra,
    },
    jurisdiccion: 'HN', fuente_tipo: 'codigo', instrumento_id: INSTRUMENTO, num_articulo_norm: normN, hash_contenido: sha256(contenido),
    ingest_batch: LOTE, clasificacion: ctx,
  });
  for (let n = 1; n <= TOTAL_ARTICULOS; n++) {
    const t1987 = textos.get(n)!;
    const constancias: Array<{ tipo: string; nota: string }> = [];
    if (n === 4) constancias.push({ tipo: 'REFORMA_PENDIENTE_D161_2000', nota: 'El art. 95 del Decreto 161-2000 (Ley de Conciliación y Arbitraje) reforma el literal a) añadiendo «…o las cuestiones arbitrales a la que se haya sometido el estado». Se carga la redacción original de 1987; la constancia permanece hasta incorporar La Gaceta oficial del D.161-2000 (OLA 19). R1-JCA.' });
    if (n === 101) {
      constancias.push({ tipo: 'CONCORDANCIA_HISTORICA', nota: 'Remite al art. 349 del Código Penal de 1983 (Decreto No. 144-83), hoy sustituido por el Código Penal vigente (Decreto No. 130-2017). Texto literal conservado; no se asigna un artículo equivalente. Dictamen del CLO 2026-12-08.' });
      constancias.push({ tipo: 'ERRATA_CONSERVADA', nota: 'La expresión «lo daños» se conserva literalmente tal como figura en el testimonio cotejado.' });
    }
    if (n === 63) constancias.push({ tipo: 'ERRATA_CONSERVADA', nota: 'La expresión «defensa previas» se conserva literalmente tal como figura en el testimonio cotejado.' });
    if (n === 134) constancias.push({ tipo: 'SUPLETORIEDAD_ACTUAL', nota: 'El texto impreso declara supletorios el Código de Procedimientos Civiles y la Ley de Organización y Atribuciones de los Tribunales. Hoy la remisión supletoria opera hacia el Código Procesal Civil (Decreto No. 211-2006) y la Ley de Procedimiento Administrativo (Decreto No. 152-87). Dictamen del CLO 2026-12-08 (R5-JCA).' });
    if (n === 136) constancias.push({ tipo: 'PUBLICACION_Y_VIGENCIA', nota: 'La nota al pie de la copia cita La Gaceta No. 25,416 del 31-dic-1987 (dato de la copia, no verificado en La Gaceta; R2-JCA). El texto del propio art. 136 fija la vigencia el 1-jul-1988.' });

    if ((DEROGADOS as readonly number[]).includes(n)) {
      constancias.push({ tipo: 'DEROGACION_EXPRESA_LJC', nota: 'Derogado por el art. 123 de la Ley sobre Justicia Constitucional (Decreto No. 244-2003): «el artículo 94 del Decreto Nº 189-87 del 20 de noviembre de 1987, contentivo de la Ley de Jurisdicción de lo Contencioso Administrativo». Texto de 1987 conservado. R3_JCA_BARRIDO.md.' });
      out.push({ origen: 'derogado_1987', fila: base(n, t1987, { vigencia: 'DEROGADO', rol: 'CONTEXT', motivo: 'derogado expresamente por el art. 123 de la Ley sobre Justicia Constitucional (Decreto 244-2003); texto de 1987 conservado' }, constancias, { vigente_desde: '1988-07-01' }, ID(n), String(n)) });
    } else if ((SUPERADOS_SIN_TEXTO as readonly number[]).includes(n)) {
      constancias.push({ tipo: 'SUPERADO_TEXTO_VIGENTE_NO_DISPONIBLE', nota: n === 39
        ? 'Reformado por el Decreto 266-2013 (art. 4) y de nuevo por el Código Tributario (Decreto 170-2016, art. 211 numeral 1): el texto vigente completo no consta en el corpus (el art. 211 lo transcribe con elisiones «…»). Se conserva el texto de 1987 solo como antecedente (CONTEXT, no vigente) hasta contar con el texto reformado vigente. R6-JCA.'
        : 'Reformado por el Código Tributario (Decreto 170-2016, art. 211 numeral 1), que le añade un párrafo segundo; el texto vigente completo no consta en el corpus (el art. 211 lo transcribe con elisiones «…»). Se conserva el texto de 1987 solo como antecedente (CONTEXT, no vigente) hasta contar con el texto reformado vigente. R6-JCA.' });
      out.push({ origen: 'superado_1987', fila: base(n, t1987, { vigencia: 'DEROGADO', rol: 'CONTEXT', motivo: 'texto de 1987 superado por una reforma cuyo texto vigente completo no está disponible (R6-JCA); solo antecedente' }, constancias, { vigente_desde: '1988-07-01' }, ID(n), String(n)) });
    } else if ((REFORMADOS as readonly number[]).includes(n)) {
      const r = reformas.get(n)!;
      const contenido = norm(r.texto);
      constancias.push({ tipo: 'REFORMA_TEXTO_VIGENTE', nota: `Redacción vigente según ${r.reformado_por}. Fuente: ${r.fuente}. Cotejo: ${r.cotejo}. El texto de 1987 está en la fila histórica N-TEXTO-1987.` });
      if (n === 82) constancias.push({ tipo: 'LITERAL_IMPRESO', nota: 'En el literal a) La Gaceta imprime «anulará total o parcialmente al acto impugnado»; se conserva tal como se imprime.' });
      out.push({ origen: 'reforma', fila: base(n, contenido, { vigencia: 'VIGENTE', rol: null, motivo: `PRIMARY elegible: redacción vigente según ${r.reformado_por}; vigencia presunta (R3-JCA, R2-JCA)` }, constancias, { vigente_desde: null, version_anterior_id: ID_HIST(n), reformado_por: r.reformado_por }, ID(n), String(n)) });
      const f = base(n, t1987, { vigencia: 'DEROGADO', rol: 'CONTEXT', motivo: 'redacción original de 1987, sustituida por la reforma; solo antecedente' },
        [{ tipo: 'SUSTITUCION_POR_REFORMA', nota: `Texto original de 1987, sustituido por la redacción de ${r.reformado_por} (fila vigente del mismo número). Se conserva solo como antecedente.` }],
        { vigente_desde: '1988-07-01', version_vigente_id: ID(n), reformado_por: r.reformado_por }, ID_HIST(n), null);
      out.push({ origen: 'historico_1987', fila: f });
    } else {
      out.push({ origen: 'texto_1987', fila: base(n, t1987, { vigencia: 'VIGENTE', rol: null, motivo: 'PRIMARY elegible: texto de la copia de la Corte (2003) sin reforma conocida en el barrido R3-JCA (parcial); vigencia presunta' }, constancias, { vigente_desde: '1988-07-01' }, ID(n), String(n)) });
    }
  }
  return out;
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
  ['OLA13_LPA_2014_01:LEY_PROCEDIMIENTO_ADMINISTRATIVO:84', 'Texto de control del art. 84 de la Ley de Procedimiento Administrativo.', '84', 'LEY_PROCEDIMIENTO_ADMINISTRATIVO', 'OLA13_LPA_2014_01', 0.04],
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
    ${CONTROL.map(([id, c, n, ins, lote, x]) => `('${id}', 'mayalex_normativos', '10_LEYES_REGLAMENTOS', '${c}', '${n}', 'Fuente de control', '{"estado_v":"V5","norm_id":"HN:${ins}"}', ${v(x)}, 'HN', 'codigo', true, false, '${ins}', '${n}', 'x', '${lote}')`).join(',\n    ')},
    ('legacy:control:1', 'mayalex_normativos', '10_LEYES_REGLAMENTOS', 'Fila legacy oculta de control.', '9', 'Fuente legacy', NULL, ${v(0.03)}, 'HN', 'codigo', NULL, true, NULL, NULL, NULL, NULL);`);
  return db;
}

const huellaAjenas = async (db: Db) => (await db.query<{ h: string }>(`SELECT md5(coalesce(string_agg(x, E'\\n' ORDER BY x COLLATE "C"), '')) h FROM (
  SELECT id || '|' || contenido || '|' || coalesce(metadata::text, 'NULL') || '|' || revision_pendiente || '|' || coalesce(es_norma_vigente::text, 'NULL') || '|' || coalesce(embedding::text, 'NULL') x
  FROM public.biblioteca_vectores WHERE ingest_batch IS DISTINCT FROM '${LOTE}') s`)).rows[0].h;
const huellaLote = async (db: Db) => (await db.query<{ h: string }>(`SELECT md5(coalesce(string_agg(x, E'\\n' ORDER BY x COLLATE "C"), '')) h FROM (
  SELECT id || '|' || hash_contenido || '|' || coalesce(metadata::text, 'NULL') || '|' || revision_pendiente || '|' || coalesce(es_norma_vigente::text, 'NULL') || '|' || coalesce(md5(embedding::text), 'NULL') x
  FROM public.biblioteca_vectores WHERE ingest_batch = '${LOTE}') s`)).rows[0].h;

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
  const nVig = TOTAL_ARTICULOS - SUPERADOS_SIN_TEXTO.length - DEROGADOS.length;
  for (let n = 1; n <= TOTAL_ARTICULOS; n++) {
    const r = await db.query<{ id: string; es_norma_vigente: boolean; hash_contenido: string }>(`SELECT id, es_norma_vigente, hash_contenido FROM public.resolver_articulo_exacto('${INSTRUMENTO}', '${n}', 20)`);
    const f = porId.get(ID(n))!;
    if (r.rows.length !== 1 || r.rows[0].id !== ID(n) || r.rows[0].hash_contenido !== f.hash_contenido || r.rows[0].es_norma_vigente !== (f.clasificacion.vigencia === 'VIGENTE')) throw new Error(`${et}: resolver_articulo_exacto(${n}) → ${JSON.stringify(r.rows)}`);
  }
  log(`${et} · barrido 1–${TOTAL_ARTICULOS} por resolver_articulo_exacto: ${TOTAL_ARTICULOS} filas distintas con su huella y su vigencia (${nVig} vigentes; 39, 50 y 94 no vigentes); ninguna de las 9 históricas sale por número`);
  let vigApp = 0;
  for (let n = 1; n <= TOTAL_ARTICULOS; n++) {
    const app = (await db.query<{ id: string }>(VIGENCIA_APP, [String(n), true])).rows.map((x) => x.id).filter((x) => x.startsWith(LOTE));
    const esperado = noVigentes.has(ID(n)) ? [] : [ID(n)];
    if (JSON.stringify(app) !== JSON.stringify(esperado)) throw new Error(`${et}: consulta de search.ts art. ${n} (vigentes) → ${app.join(', ')}`);
    vigApp += app.length;
  }
  if (vigApp !== nVig) throw new Error(`${et}: ${vigApp} vigentes por la ruta de search.ts (esperadas ${nVig})`);
  log(`${et} · ruta exacta de search.ts (es_norma_vigente = true) del 1 al ${TOTAL_ARTICULOS}: ${nVig} artículos del lote; 0 históricas, 0 de los arts. 39, 50 y 94`);
  const sem = async (q: readonly number[], solo: boolean, k = 20) => (await db.query<{ id: string; es_norma_vigente: boolean }>(
    `SELECT id, es_norma_vigente FROM public.buscar_biblioteca_v3('${vec(q)}'::vector, 'mayalex_normativos', NULL, ${k}, ${solo}, 'HN')`)).rows;
  let total = 0;
  for (const f of filas) {
    const sv = await sem(embeddings.get(f.id)!, true);
    total += sv.length;
    const mal = sv.find((x) => x.id.startsWith(LOTE) && (noVigentes.has(x.id) || historicas.has(x.id)));
    if (mal) throw new Error(`${et}: la consulta por ${f.id} (solo vigentes) devolvió ${mal.id}`);
  }
  log(`${et} · barrido semántico con el embedding de cada una de las ${filas.length} filas (solo vigentes): ${total} resultados; ninguna histórica ni no vigente`);
  for (const n of REFORMADOS) {
    const st = await sem(embeddings.get(ID_HIST(n))!, false, 40);
    const h = st.find((x) => x.id === ID_HIST(n));
    if (!h || h.es_norma_vigente !== false) throw new Error(`${et}: sin filtro, la histórica del art. ${n} debía salir marcada false`);
  }
  log(`${et} · sin filtro de vigencia, las 9 históricas de 1987 salen marcadas es_norma_vigente = false`);
  const reformas = leerReformas();
  for (const n of REFORMADOS) {
    const r = (await db.query<{ contenido: string; h: string }>(`SELECT contenido, (SELECT contenido FROM public.biblioteca_vectores WHERE id = '${ID_HIST(n)}') h FROM public.biblioteca_vectores WHERE id = '${ID(n)}'`)).rows[0];
    if (r.contenido !== norm(reformas.get(n)!.texto) || r.h === r.contenido) throw new Error(`${et}: art. ${n} no lleva la redacción reformada o su histórica es igual`);
  }
  const a4 = (await db.query<{ contenido: string }>(`SELECT contenido FROM public.biblioteca_vectores WHERE id = '${ID(4)}'`)).rows[0].contenido;
  if (!a4.includes('correspondan al Derecho Agrario')) throw new Error(`${et}: el art. 4 no conserva la redacción original`);
  log(`${et} · los 9 reformados llevan la redacción vigente y su histórica de 1987 es distinta; el art. 4 conserva la redacción original`);
  for (const q of preguntas) {
    const r = await sem(q.v, true);
    if (r.some((x) => x.id.startsWith(LOTE) && (noVigentes.has(x.id) || historicas.has(x.id)))) throw new Error(`${et}: la pregunta «${q.texto}» devolvió una fila no vigente`);
    const p = r.findIndex((x) => x.id === q.esperado);
    log(`${et} · pregunta «${q.texto}»: ${q.esperado.split(':').pop()} ${p >= 0 ? `en la posición ${p + 1} de ${r.length}` : 'fuera de los 20 primeros'}`);
  }
}

const ESPERADO = { total: 145, visibles: 145, primary_vigentes: 133, context_derogados: 12, sin_norma: 9, normas: 136, con_embedding: 145, sha_ok: 145, materia_ok: 145, enlaces_hist: 9, enlaces_vig: 9 };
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
  for (const [k, v] of Object.entries(ESPERADO)) if (r[k] !== v) throw new Error(`${et}: ${k} = ${r[k]} (esperado ${v})`);
  log(`${et} · postcondiciones ${estado}: ${Object.entries(r).map(([k, v]) => `${k} ${v}`).join(', ')}`);
}

export async function ensayar(sqlDe: (ruta: string) => string, filas: readonly FilaOla[], embeddings: ReadonlyMap<string, number[]>, preguntas: ReadonlyArray<{ texto: string; esperado: string; v: number[] }>): Promise<string[]> {
  const log: string[] = [];
  const L = (s: string) => { log.push(s); console.log(`ENSAYO OK · ${s}`); };

  // ── STAGING (no hay borrador previo de la OLA 18: el lote no existe) ──
  const st = await nuevaBase(false);
  const ajenasSt = await huellaAjenas(st);
  L(`staging 04 antes de 01 aborta sin cambios: «${await debeFallar(st, sqlDe('staging/04_visibilidad_v4_staging.sql'), 'staging 04 sin 01')}»`);
  await st.exec(sqlDe('staging/01_insert_staging.sql'));
  const tras01 = await huellaLote(st);
  await st.exec(sqlDe('staging/01_insert_staging.sql'));
  if (await huellaLote(st) !== tras01) throw new Error('staging 01 repetido cambió el lote');
  L('staging 01 ×2: 145 filas ocultas; la repetición no cambia nada');
  await st.exec(sqlDe('staging/02_embeddings_staging.sql'));
  const tras02 = await huellaLote(st);
  await st.exec(sqlDe('staging/02_embeddings_staging.sql'));
  if (await huellaLote(st) !== tras02) throw new Error('staging 02 repetido cambió el lote');
  L('staging 02 ×2: 145 embeddings; la repetición no cambia nada');
  await st.exec(sqlDe('staging/03_verificacion_staging.sql'));
  L('staging 03: verificación de solo lectura superada (136 números normalizados distintos + 9 históricas sin número)');
  const oculto = await st.query(`SELECT * FROM public.resolver_articulo_exacto('${INSTRUMENTO}', '45', 20)`);
  if (oculto.rows.length !== 0) throw new Error('el lote oculto ya resuelve por la RPC exacta');
  L('staging antes de V4: resolver_articulo_exacto(45) → 0 filas (lote oculto)');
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
  L('prod 01 ×2: 145 filas ocultas con vector cero; la repetición no cambia nada');
  L(`prod 03 antes de 02 aborta sin cambios: «${await debeFallar(pr, sqlDe('prod/03_activacion_v5_prod.sql'), 'prod 03 sin embeddings')}»`);
  await pr.exec(sqlDe('prod/02_embeddings_prod.sql'));
  const p02 = await huellaLote(pr);
  await pr.exec(sqlDe('prod/02_embeddings_prod.sql'));
  if (await huellaLote(pr) !== p02) throw new Error('prod 02 repetido cambió el lote');
  L('prod 02 ×2: vector cero sustituido en las 145 filas; la repetición no cambia nada');
  for (const [id, que] of [[ID(45), 'el art. 45 vigente'], [ID_HIST(45), 'el art. 45 de 1987']] as const) {
    await pr.exec(`UPDATE public.biblioteca_vectores SET contenido = contenido || ' ' WHERE id = '${id}'`);
    L(`prod 03 con el contenido de ${que} alterado aborta sin cambios: «${await debeFallar(pr, sqlDe('prod/03_activacion_v5_prod.sql'), `prod 03 con ${que} alterado`)}»`);
    await pr.exec(`UPDATE public.biblioteca_vectores SET contenido = left(contenido, -1) WHERE id = '${id}'`);
  }
  await pr.exec(`UPDATE public.biblioteca_vectores SET num_articulo_norm = '34' WHERE id = '${ID_HIST(34)}'`);
  L(`prod 03 con la histórica del art. 34 numerada «34» aborta sin cambios: «${await debeFallar(pr, sqlDe('prod/03_activacion_v5_prod.sql'), 'prod 03 con histórica numerada')}»`);
  await pr.exec(`UPDATE public.biblioteca_vectores SET num_articulo_norm = NULL WHERE id = '${ID_HIST(34)}'`);
  await pr.exec(sqlDe('prod/03_activacion_v5_prod.sql'));
  await postcondiciones(pr, 'V5', 'prod 03', L);
  L(`prod 03 repetido aborta sin cambios: «${await debeFallar(pr, sqlDe('prod/03_activacion_v5_prod.sql'), 'prod 03 repetido')}»`);
  await comprobarRecuperacion(pr, filas, embeddings, preguntas, L, 'prod V5');
  const { clasificarFragmentoClo } = await import('../../lib/legal-retrieval/clo-guards');
  const meta = (await pr.query<{ metadata: Record<string, unknown> }>(`SELECT metadata FROM public.biblioteca_vectores WHERE id = $1`, [ID(45)])).rows[0].metadata;
  const cv = clasificarFragmentoClo({ id: ID(45), fuente: FUENTE, fuente_tipo: 'codigo', jurisdiccion: 'HN', num_articulo: '45', es_norma_vigente: true, metadata: meta, materia: MATERIA });
  L(`prod V5 · R4 · guardián CLO sobre el art. 45 vigente: ${cv.rol} [${cv.bloqueos.join(', ')}] (el instrumento se registra en el PR de código posterior a la carga)`);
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
  { texto: '¿En qué plazo debe presentarse la demanda contencioso-administrativa?', esperado: ID(48) },
  { texto: '¿Cuándo puede la administración declarar lesivo su propio acto?', esperado: ID(45) },
  { texto: '¿Qué documentos deben acompañar al escrito de demanda contencioso-administrativa?', esperado: ID(47) },
];

if (process.argv[1]?.endsWith('ola18-ljca.ts')) {
  (async () => {
    const articulos = construir();
    const filas = articulos.map((a) => a.fila);
    mkdirSync(SALIDA, { recursive: true });
    const { embeddingsConCache } = await import('./ola1-cpp');
    const embeddings = await embeddingsConCache(filas, join(SALIDA, 'embeddings_cache.jsonl'));
    writeFileSync(join(SALIDA, 'rows.jsonl'), filas.map((f) => JSON.stringify(f)).join('\n') + '\n');
    const { archivos, conteos } = escribirPaquete({ cfg: CFG, filas, embeddings, salida: SALIDA });
    const manifiestoArt = {
      instrumento: CFG.normId, ingest_batch: LOTE, materia: MATERIA, fuente: FUENTE,
      fuentes: { pdf_sha256: SHA_PDF, texto_preliminar_sha256: SHA_PRELIMINAR, texto_parrafos_sha256: SHA_PARRAFOS, gaceta_33336_pdf_sha256: SHA_GACETA_33336,
        reformas_texto_cotejado_sha256: sha256(readFileSync(join(DIR, 'JCA_reformas_texto_cotejado.json'))) },
      texto_sha256: sha256(filas.map((f) => `${f.id}\n${f.contenido}`).join('\n\n')), conteos: contar(filas),
      estructura: { sin_reforma_conocida: 123, art4_original_con_constancia: 1, reformados_vigentes: [...REFORMADOS], historicas_1987: IDS_HISTORICOS.length, superados_context: [...SUPERADOS_SIN_TEXTO], derogados_context: [...DEROGADOS] },
      articulos_detalle: filas.map((f) => ({ id: f.id, numero: f.num_articulo, num_articulo_norm: f.num_articulo_norm, sha256: f.hash_contenido, vigencia: f.clasificacion.vigencia, rol: f.clasificacion.rol ?? 'PRIMARY', largo: f.contenido.length })),
    };
    const rutaMA = join(DIR, 'manifiesto_articulos_V5.json');
    writeFileSync(rutaMA, JSON.stringify(manifiestoArt, null, 2) + '\n');
    escribirManifiestoYPs1({ cfg: CFG, salida: SALIDA, archivos, conteos, pliegoRel: `${DIR}/${PLIEGO}`, raizRel: '../../..',
      extra: { texto_preliminar_sha256: SHA_PRELIMINAR, texto_sha256: manifiestoArt.texto_sha256, manifiesto_articulos_sha256: sha256(readFileSync(rutaMA)), rows_jsonl_sha256: sha256(readFileSync(join(SALIDA, 'rows.jsonl'))) } });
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

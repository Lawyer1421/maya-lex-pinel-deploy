/**
 * scripts/olas/ola16-rrgm.ts
 * OLA 16 · lote 1 — HN:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS: Reglamento del Registro de Garantías Mobiliarias (Acuerdo No. 2074-2010,
 * La Gaceta No. 32,466 del 14-mar-2011; vigente desde su publicación, art. 28), con los arts. 2, 5, 9 y 11 reformados por el Acuerdo
 * No. 001-2020 (La Gaceta No. 35,166 del 4-feb-2020, vigente desde su publicación, art. 7).
 *
 * Fuente: el expediente D1–D4 y la matriz FIRMADOS por el CLO el 2026-11-29 (docs/corpus/fase2/2026-11-28-hn-rrgm-ola16/):
 *   - texto D1 de doble testigo (sha256 a2c75b4f…), una línea por artículo;
 *   - consolidación con el Acuerdo 001-2020 (scripts/olas/ola16-rrgm-matriz.ts → `consolidar`, verificada contra la capa nativa de La
 *     Gaceta 35,166) y su resultado firmado articulos_consolidados_A001-2020.txt (03926d41…);
 *   - matriz_clasificacion.csv (bb25ff37…) y constancias.csv (4d75138b…): cada fila que construye este script debe tener EXACTAMENTE la
 *     huella, el número, la norma, el rol y la vigencia que fija la matriz firmada, y las constancias firmadas de su id; si no, aborta.
 *
 * Salidas: out/ola16-rrgm/paquete/{rows.jsonl, staging/, prod/, manifiesto_paquete.json, ejecutar_*.ps1} (no versionadas) y, en la carpeta
 * del expediente, manifiesto_articulos.json. No conecta con ninguna base de datos. El pliego que autoriza el paquete es
 * PLIEGO_D5_D8_RRGM_OLA16.md (fórmula «D1–D8 FIRMADAS» en su línea **Estado:**).
 *
 * Uso: npx tsx scripts/olas/ola16-rrgm.ts [--ensayar]
 *   --ensayar  además, ensayo completo en PGlite EN MEMORIA (pgvector real; nada persiste): staging 01–04 y producción 00–03 y 99, con
 *              idempotencia, controles negativos, postcondiciones y el aislamiento de las 4 versiones históricas de 2011 (reserva R3).
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { contar, escribirManifiestoYPs1, escribirPaquete, type ArchivoPaquete, type Clasificacion, type ConfigOla, type FilaOla } from './paquete-ola';
import { consolidar, DIR, INSTRUMENTO, LOTE, REFORMADOS, SHA_A001, SHA_D1, textoNativoA001, textosD1, VIGENTE_DESDE_2011, VIGENTE_DESDE_2020 } from './ola16-rrgm-matriz';

const sha256 = (x: string | Buffer): string => createHash('sha256').update(x).digest('hex');

export const SALIDA = 'out/ola16-rrgm/paquete';
export const PLIEGO = 'PLIEGO_D5_D8_RRGM_OLA16.md';

/** Huellas firmadas el 2026-11-29 (expediente D1–D4, §6 y bloque de firma). */
export const FIRMADAS = {
  matriz: 'bb25ff37f1c6888d32d02fdc650f205686e762071aaa6dc30abcb7e343b4a291',
  constancias: '4d75138bcc66e218378a08047995d88487885918a3676e0c3830153bdd939d6a',
  literales: '9c67934900420006e34471ca0cb488054a647fa62f6a315ef30fc30c40097bbe',
  consolidados: '03926d4140d34fe5306f8db173bdb049b39ffe1d20d1a557bf325c2b8fe25a42',
} as const;

/** Testigos (expediente §1). */
export const TESTIGOS = {
  gaceta32466Base: '0af76a202a4c39069fe6aeacf5cbac4bd168b6a46ff5ee361a680739c190ae71',
  gaceta32466Ccit: '6ddef96e1a76e5afb3e7ae6c313406a53acb1caf7d650cfb22bce665a5e1cabc',
  gaceta35166A001: SHA_A001,
} as const;

export const CFG: ConfigOla = {
  ola: 'OLA16', normId: `HN:${INSTRUMENTO}`, instrumentoId: INSTRUMENTO, ingestBatch: LOTE,
  fechaCorte: '2026-11-29', adjudicacion: `${PLIEGO} (D1–D8)`,
};

/** D5(a), adelantada por el CLO el 2026-11-29: con la LGM (lote OLA15_LGM_2016_01) y la Ley de Propiedad. */
export const MATERIA = '02_CIVIL';
export const FUENTE = 'Reglamento del Registro de Garantías Mobiliarias de Honduras (Acuerdo No. 2074-2010)';
const DECRETO = 'Acuerdo 2074-2010';

const ID = (n: number | string) => `${LOTE}:${INSTRUMENTO}:${n}`;
const ID_HIST = (n: number) => ID(`${n}-TEXTO-2011`);
export const IDS_HISTORICOS = REFORMADOS.map((n) => ID_HIST(n));

const RESERVA_R2 = 'R2-RRGM: barrido de reformas al Acuerdo 2074-2010 posteriores al Acuerdo 001-2020 (feb-2020 a nov-2026) no exhaustivo; D4 firmada con esta reserva';

/**
 * Constancias editoriales y nota doctrinal aprobadas por el CLO el 2026-11-29 y asentadas en el expediente §4 (no en constancias.csv, para
 * no alterar las huellas firmadas). Propuesta D5(c): incorporarlas a metadata.constancias de las filas vigentes afectadas. No cambian
 * ningún contenido ni ninguna huella de la matriz.
 */
export const NOTAS_EXPEDIENTE: ReadonlyArray<{ id: string; tipo: string; texto: string }> = [
  { id: ID(2), tipo: 'NOTA', texto: 'Constancia editorial (expediente D1–D4 §4, aprobada por el CLO el 2026-11-29): el literal (a) dice «literales (d) (k) (l)», con espacios, tal como lo imprime La Gaceta No. 35,166; el texto de 2011 decía «(d)(k)(l)». Se conserva por fidelidad literal.' },
  { id: ID(9), tipo: 'NOTA', texto: 'Constancia editorial (expediente D1–D4 §4, aprobada por el CLO el 2026-11-29): el literal (a)(ii) cierra con punto («…el número DIRRSAC.») antes del literal (a)(iii) adicionado, tal como lo imprime el Artículo 1 del Acuerdo No. 001-2020, sin el conector «; y,» del literal (i). Se conserva por fidelidad literal.' },
  { id: ID(9), tipo: 'NOTA', texto: 'Nota doctrinal (expediente D1–D4 §4, aprobada por el CLO el 2026-11-29): la oración introductoria del literal (a), no reformada, sigue refiriéndose al «deudor garante que sea un comerciante social o asociación civil», mientras que el literal (a)(iii) adicionado por el Artículo 3 del Acuerdo No. 001-2020 regula a cualquier otro tipo de persona jurídica (por su RTN) y el epígrafe pasó a «Comerciante Social, Asociación Civil u Otro». La tensión es de redacción del reformador; el texto oficial se reproduce tal como se publicó.' },
];

const leerLF = (ruta: string) => readFileSync(ruta, 'utf8').replace(/\r\n/g, '\n');

/** CSV con comillas dobles (formato de ola16-rrgm-matriz.ts). */
function parsearCsv(s: string): string[][] {
  const filas: string[][] = []; let fila: string[] = [], campo = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { campo += '"'; i++; } else q = false; } else campo += c; }
    else if (c === '"') q = true; else if (c === ',') { fila.push(campo); campo = ''; } else if (c === '\n') { fila.push(campo); filas.push(fila); fila = []; campo = ''; } else campo += c;
  }
  return filas;
}

interface FilaMatriz { articulo: number; id: string; num: string; norm: string; version: string; rol: string; vigencia: string; esVigente: string; desde: string; hasta: string; sha: string; caracteres: number }

/** Matriz firmada (verifica su huella LF). */
export function matrizFirmada(): Map<string, FilaMatriz> {
  const bruto = leerLF(join(DIR, 'matriz_clasificacion.csv'));
  if (sha256(bruto) !== FIRMADAS.matriz) throw new Error(`la matriz no es la firmada: ${sha256(bruto)}`);
  const [cab, ...filas] = parsearCsv(bruto);
  if (cab.join(',') !== 'articulo,id_propuesto,num_articulo,num_articulo_norm,version,rol,vigencia,es_norma_vigente,vigente_desde,derogado_desde,fuente_texto,sha256_contenido,caracteres,constancia') throw new Error('cabecera de la matriz inesperada');
  const m = new Map<string, FilaMatriz>();
  for (const f of filas) m.set(f[1], { articulo: Number(f[0]), id: f[1], num: f[2], norm: f[3], version: f[4], rol: f[5], vigencia: f[6], esVigente: f[7], desde: f[8], hasta: f[9], sha: f[11], caracteres: Number(f[12]) });
  if (m.size !== 32) throw new Error(`la matriz firmada tiene ${m.size} filas (≠ 32)`);
  return m;
}

/** Constancias firmadas por id (verifica la huella LF). */
export function constanciasFirmadas(): Map<string, Array<{ nota: null; tipo: string; decretos: string[]; texto: string }>> {
  const bruto = leerLF(join(DIR, 'constancias.csv'));
  if (sha256(bruto) !== FIRMADAS.constancias) throw new Error(`constancias.csv no es el firmado: ${sha256(bruto)}`);
  const [cab, ...filas] = parsearCsv(bruto);
  if (cab.join(',') !== 'id_propuesto,tipo,decretos,texto') throw new Error('cabecera de constancias inesperada');
  const m = new Map<string, Array<{ nota: null; tipo: string; decretos: string[]; texto: string }>>();
  for (const [id, tipo, decretos, texto] of filas) m.set(id, [...(m.get(id) ?? []), { nota: null, tipo, decretos: decretos ? [decretos] : [], texto }]);
  if (filas.length !== 21) throw new Error(`constancias firmadas: ${filas.length} (≠ 21)`);
  return m;
}

export interface ArticuloRrgm { fila: FilaOla }

/**
 * `rehacerConsolidacion` (por omisión, y siempre en el paquete y en verificar-firmadas): rehace la consolidación de 2020 desde la capa nativa
 * de La Gaceta 35,166 (PDF en out/, no versionado; requiere pdftotext) y exige que reproduzca byte a byte el archivo firmado. Con `false`
 * (pruebas en CI) toma el texto de 2020 del archivo firmado y versionado articulos_consolidados_A001-2020.txt, cuya huella (03926d41…) se
 * verifica igual: las filas que resultan son las mismas.
 */
export function construir(opciones: { rehacerConsolidacion?: boolean } = {}): ArticuloRrgm[] {
  const rehacer = opciones.rehacerConsolidacion ?? true;
  const textos = textosD1();
  const nativo = rehacer ? textoNativoA001() : '';
  for (const [ruta, h] of [['literales_reformados_A001-2020.csv', FIRMADAS.literales], ['articulos_consolidados_A001-2020.txt', FIRMADAS.consolidados]] as const)
    if (sha256(leerLF(join(DIR, ruta))) !== h) throw new Error(`${ruta} no es el firmado`);
  const consolidadosFirmados = leerLF(join(DIR, 'articulos_consolidados_A001-2020.txt')).replace(/\n$/, '').split('\n');
  const matriz = matrizFirmada();
  const constancias = constanciasFirmadas();

  const comun = (n: number, contenido: string, texto_origen: string, pdf: string, extra: Record<string, unknown>) => ({
    norm_id: CFG.normId, instrumento_id: INSTRUMENTO, ingest_batch: LOTE, ola: CFG.ola, ordinal: n, decreto: DECRETO,
    texto_origen,
    edicion_fuente: 'Sin edición consolidada: texto D1 de La Gaceta No. 32,466 cotejado con doble testigo (escaneos de OneDrive/TSC y de la CCIT), consolidado con el Acuerdo No. 001-2020 (La Gaceta No. 35,166, capa nativa); expediente D1–D4 y matriz firmados por el CLO el 2026-11-29.',
    pdf_sha256: pdf, article_sha256: sha256(contenido), ubicacion: [], sustituye_id_legacy: null,
    expediente: `${DIR}/EXPEDIENTE_D1_D4_RRGM_OLA16.md`, matriz_sha256: FIRMADAS.matriz, texto_d1_sha256: SHA_D1,
    reservas: [RESERVA_R2], correcciones_saneamiento: [], ...extra,
  });
  const constanciasDe = (id: string) => [...(constancias.get(id) ?? []), ...NOTAS_EXPEDIENTE.filter((x) => x.id === id).map((x) => ({ nota: 'EXPEDIENTE_D1_D4 §4', tipo: x.tipo, decretos: [] as string[], texto: x.texto }))];
  const base = (id: string, n: number, contenido: string, norm: string | null, clasificacion: Clasificacion, metadata: Record<string, unknown>): FilaOla => ({
    id, coleccion: 'mayalex_normativos', materia: MATERIA, contenido, num_articulo: String(n), fuente: FUENTE, metadata,
    jurisdiccion: 'HN', fuente_tipo: 'codigo', instrumento_id: INSTRUMENTO, num_articulo_norm: norm,
    hash_contenido: sha256(contenido), ingest_batch: LOTE, clasificacion,
  });
  const PRIMARY = (motivo: string): Clasificacion => ({ vigencia: 'VIGENTE', rol: null, motivo });
  const out: ArticuloRrgm[] = [];
  let k = 0;
  for (const [n, t] of textos) {
    if ((REFORMADOS as readonly number[]).includes(n)) {
      const t2020 = rehacer ? consolidar(n, t, nativo).t2020 : consolidadosFirmados[k];
      if (t2020 !== consolidadosFirmados[k++]) throw new Error(`art. ${n}: la consolidación no reproduce articulos_consolidados_A001-2020.txt firmado`);
      out.push({ fila: base(ID(n), n, t2020, String(n),
        PRIMARY(`PRIMARY: art. ${n} vigente según el Acuerdo No. 001-2020 (La Gaceta 35,166, vigente desde el 4-feb-2020), consolidado con el texto D1 de doble testigo; D1–D4 y matriz firmados el 2026-11-29 (reserva R2-RRGM)`),
        comun(n, t2020, 'GACETA_32466_D1_DOBLE_TESTIGO_CONSOLIDADO_A001_2020_NATIVO', TESTIGOS.gaceta35166A001, {
          vigente_desde: VIGENTE_DESDE_2020, version: 'TEXTO_VIGENTE_A001_2020', version_anterior_id: ID_HIST(n), testigos_texto_base: [TESTIGOS.gaceta32466Base, TESTIGOS.gaceta32466Ccit],
          constancias: constanciasDe(ID(n)),
        })) });
      out.push({ fila: base(ID_HIST(n), n, t, null,
        { vigencia: 'DEROGADO', rol: 'CONTEXT', motivo: `DEROGADO (sustituido en sus literales reformados) por el Acuerdo No. 001-2020 desde el 4-feb-2020: texto original de 2011 conservado como antecedente, sin num_articulo_norm para que ningún resolvedor por número lo alcance` },
        comun(n, t, 'GACETA_32466_D1_DOBLE_TESTIGO', TESTIGOS.gaceta32466Base, {
          vigente_desde: VIGENTE_DESDE_2011, derogado_desde: VIGENTE_DESDE_2020, derogado_por: 'Acuerdo 001-2020', version: 'TEXTO_ORIGINAL_2011_SUSTITUIDO', version_vigente_id: ID(n),
          testigos_texto_base: [TESTIGOS.gaceta32466Base, TESTIGOS.gaceta32466Ccit], constancias: constanciasDe(ID_HIST(n)),
        })) });
      continue;
    }
    out.push({ fila: base(ID(n), n, t, String(n),
      PRIMARY('PRIMARY: texto de 2011 cotejado con doble testigo de La Gaceta 32,466 (D1), vigente desde el 14-mar-2011 (art. 28); D1–D4 y matriz firmados el 2026-11-29 (reserva R2-RRGM)'),
      comun(n, t, 'GACETA_32466_D1_DOBLE_TESTIGO', TESTIGOS.gaceta32466Base, { vigente_desde: VIGENTE_DESDE_2011, testigos_texto_base: [TESTIGOS.gaceta32466Base, TESTIGOS.gaceta32466Ccit], constancias: constanciasDe(ID(n)) })) });
  }

  // Vínculo estricto con la matriz firmada: mismas 32 filas, mismo número, norma, rol, vigencia, fechas y huella de contenido.
  if (out.length !== 32) throw new Error(`se construyeron ${out.length} filas (≠ 32)`);
  const vistas = new Set<string>();
  for (const { fila: f } of out) {
    const m = matriz.get(f.id);
    if (!m) throw new Error(`fila ${f.id} ausente de la matriz firmada`);
    vistas.add(f.id);
    const rol = f.clasificacion.rol ?? 'PRIMARY';
    const md = f.metadata as { vigente_desde: string; derogado_desde?: string; constancias: Array<{ nota: string | null }> };
    const ok = m.sha === f.hash_contenido && m.caracteres === f.contenido.length && m.num === f.num_articulo && m.norm === (f.num_articulo_norm ?? '') && m.rol === rol
      && m.vigencia === f.clasificacion.vigencia && m.esVigente === String(f.clasificacion.vigencia === 'VIGENTE') && m.desde === md.vigente_desde && m.hasta === (md.derogado_desde ?? '');
    if (!ok) throw new Error(`fila ${f.id} no coincide con la matriz firmada (sha ${f.hash_contenido.slice(0, 8)} vs ${m.sha.slice(0, 8)})`);
    const firmadas = constancias.get(f.id) ?? [];
    if (md.constancias.filter((c) => c.nota === null).length !== firmadas.length) throw new Error(`fila ${f.id}: constancias distintas de las firmadas`);
  }
  if (vistas.size !== matriz.size) throw new Error('filas de la matriz sin construir');
  return out;
}

// ───────────────────────────── ensayo PGlite ─────────────────────────────

const RPC_MIGRACION = 'supabase/migrations/20261125000000_sincronizar_rpc_prod.sql';

/** Las dos RPC tal como están hoy en producción (cuerpo del repo, md5 37735385…/4392a97a…), sin el bloque de precondiciones. */
function rpcsProduccion(): string {
  const sql = leerLF(RPC_MIGRACION);
  const funciones = sql.match(/CREATE OR REPLACE FUNCTION[\s\S]*?AS (\$[a-z]*\$)[\s\S]*?\1;/g);
  if (!funciones || funciones.length !== 2) throw new Error('no se hallaron las dos funciones en la migración de sincronización');
  return funciones.join('\n\n');
}

interface Db { exec(sql: string): Promise<unknown>; query<T>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>; close(): Promise<void> }

/** Filas ajenas de control: el mismo número (2, 9 y 28) en otros instrumentos vigentes y una fila legacy oculta. Ningún paso debe tocarlas. */
const CONTROL = [
  ['OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:2', 'Texto de control del art. 2 de la Ley de Garantías Mobiliarias.', '2', 'LEY_GARANTIAS_MOBILIARIAS', 'OLA15_LGM_2016_01', 0.05],
  ['OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:9', 'Texto de control del art. 9 de la Ley de Garantías Mobiliarias.', '9', 'LEY_GARANTIAS_MOBILIARIAS', 'OLA15_LGM_2016_01', 0.04],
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

async function huellaAjenas(db: Db): Promise<string> {
  const r = await db.query<{ h: string }>(`SELECT md5(coalesce(string_agg(x, E'\\n' ORDER BY x COLLATE "C"), '')) h FROM (
    SELECT id || '|' || contenido || '|' || coalesce(metadata::text, 'NULL') || '|' || revision_pendiente || '|' || coalesce(es_norma_vigente::text, 'NULL') || '|' || coalesce(embedding::text, 'NULL') x
    FROM public.biblioteca_vectores WHERE ingest_batch IS DISTINCT FROM '${LOTE}') s`);
  return r.rows[0].h;
}

async function huellaLote(db: Db): Promise<string> {
  const r = await db.query<{ h: string }>(`SELECT md5(coalesce(string_agg(x, E'\\n' ORDER BY x COLLATE "C"), '')) h FROM (
    SELECT id || '|' || hash_contenido || '|' || coalesce(metadata::text, 'NULL') || '|' || revision_pendiente || '|' || coalesce(es_norma_vigente::text, 'NULL') || '|' || coalesce(md5(embedding::text), 'NULL') x
    FROM public.biblioteca_vectores WHERE ingest_batch = '${LOTE}') s`);
  return r.rows[0].h;
}

async function debeFallar(db: Db, sql: string, que: string): Promise<string> {
  const antes = await huellaLote(db);
  try { await db.exec(sql); } catch (e) {
    await db.exec('ROLLBACK');
    if (await huellaLote(db) !== antes) throw new Error(`${que}: abortó pero dejó cambios`);
    return (e as Error).message.split('\n')[0];
  }
  throw new Error(`${que}: debía abortar y no abortó`);
}

const VIGENCIA_APP = `SELECT id FROM public.biblioteca_vectores WHERE num_articulo = $1 AND fuente_tipo = 'codigo' AND es_norma_vigente = $2 AND revision_pendiente = false`;

/** Comprobaciones de recuperación y aislamiento (R3) sobre una base con el lote visible. Devuelve la tabla semántica por artículo. */
async function comprobarRecuperacion(db: Db, filas: readonly FilaOla[], embeddings: ReadonlyMap<string, number[]>, consultas: ReadonlyArray<{ texto: string; esperado: string; v: number[] }>, log: (s: string) => void, etiqueta: string): Promise<void> {
  const vec = (v: readonly number[]) => `[${v.map((x) => x.toFixed(6)).join(',')}]`;
  const shaDe = new Map(filas.map((f) => [f.id, f.hash_contenido]));
  const historicas = new Set(IDS_HISTORICOS);
  // (a) RPC exacta: cada número 1–28 devuelve exactamente su fila vigente (con la huella firmada); ninguna histórica sale por ningún número.
  const vistos = new Set<string>();
  for (let n = 1; n <= 28; n++) {
    const r = await db.query<{ id: string; es_norma_vigente: boolean; hash_contenido: string }>(`SELECT id, es_norma_vigente, hash_contenido FROM public.resolver_articulo_exacto('${INSTRUMENTO}', '${n}', 20)`);
    if (r.rows.length !== 1 || r.rows[0].id !== ID(n) || !r.rows[0].es_norma_vigente || r.rows[0].hash_contenido !== shaDe.get(ID(n))) throw new Error(`${etiqueta}: resolver_articulo_exacto(${n}) → ${JSON.stringify(r.rows)}`);
    vistos.add(r.rows[0].id);
  }
  if (vistos.size !== 28 || [...vistos].some((x) => historicas.has(x))) throw new Error(`${etiqueta}: barrido 1–28 incoherente`);
  log(`${etiqueta} · R3 · barrido 1–28 por resolver_articulo_exacto: 28 filas distintas, todas vigentes y con la huella firmada; ninguna de las 4 históricas sale por ningún número`);
  const r2 = (n: number) => db.query<{ id: string; hash_contenido: string }>(`SELECT id, hash_contenido FROM public.resolver_articulo_exacto('${INSTRUMENTO}', '${n}', 20)`);
  for (const n of REFORMADOS) {
    const r = (await r2(n)).rows;
    if (r[0].hash_contenido !== filas.find((f) => f.id === ID(n))!.hash_contenido) throw new Error('hash');
  }
  log(`${etiqueta} · R3 · arts. 2, 5, 9 y 11 por la RPC exacta → texto de 2020 (${REFORMADOS.map((n) => `${n}: ${shaDe.get(ID(n))!.slice(0, 8)}…`).join(', ')})`);
  // (b) Ruta exacta de la aplicación (lib/rag/search.ts): num_articulo = n, fuente_tipo 'codigo', vigentes → solo la de 2020 del lote.
  for (const n of REFORMADOS) {
    const app = (await db.query<{ id: string }>(VIGENCIA_APP, [String(n), true])).rows.map((x) => x.id).filter((x) => x.startsWith(LOTE));
    if (app.length !== 1 || app[0] !== ID(n)) throw new Error(`${etiqueta}: consulta de search.ts art. ${n} → ${app.join(', ')}`);
    const appFalse = (await db.query<{ id: string }>(VIGENCIA_APP, [String(n), false])).rows.map((x) => x.id);
    if (appFalse.length !== 1 || appFalse[0] !== ID_HIST(n)) throw new Error(`${etiqueta}: consulta false art. ${n} → ${appFalse.join(', ')}`);
  }
  const ajenas = (await db.query<{ id: string }>(VIGENCIA_APP, ['2', true])).rows.map((x) => x.id).filter((x) => !x.startsWith(LOTE));
  log(`${etiqueta} · R3 · consulta exacta de search.ts (num_articulo = n, es_norma_vigente = true) para 2, 5, 9 y 11 → del lote solo la versión de 2020; la de 2011 solo saldría con es_norma_vigente = false (paso eliminado por el CLO el 28-oct-2026); el art. 2 de otro instrumento sigue apareciendo aparte (${ajenas.join(', ')}), como hoy`);
  // (c) Semántica, peor caso: consultar con el embedding EXACTO de cada texto de 2011.
  const sem = async (q: readonly number[], solo: boolean, k = 20) => (await db.query<{ id: string; es_norma_vigente: boolean; similarity: number }>(
    `SELECT id, es_norma_vigente, similarity FROM public.buscar_biblioteca_v3('${vec(q)}'::vector, 'mayalex_normativos', NULL, ${k}, ${solo}, 'HN')`)).rows;
  const { clasificarFragmentoClo } = await import('../../lib/legal-retrieval/clo-guards');
  const posiciones: string[] = [];
  for (const n of REFORMADOS) {
    const e = embeddings.get(ID_HIST(n))!;
    const sv = await sem(e, true);
    if (sv.some((x) => historicas.has(x.id))) throw new Error(`${etiqueta}: semántica con solo vigentes devolvió una histórica (art. ${n})`);
    const p = sv.findIndex((x) => x.id === ID(n));
    if (p < 0) throw new Error(`${etiqueta}: la versión vigente del art. ${n} no sale con el embedding de su texto de 2011`);
    const st = await sem(e, false, 40);
    const h = st.find((x) => x.id === ID_HIST(n));
    if (!h || h.es_norma_vigente !== false) throw new Error(`${etiqueta}: sin filtro, la histórica del art. ${n} debía salir marcada false`);
    const meta = (await db.query<{ metadata: Record<string, unknown> }>(`SELECT metadata FROM public.biblioteca_vectores WHERE id = $1`, [ID_HIST(n)])).rows[0].metadata;
    const c = clasificarFragmentoClo({ id: ID_HIST(n), fuente: FUENTE, fuente_tipo: 'codigo', jurisdiccion: 'HN', num_articulo: String(n), es_norma_vigente: false, metadata: meta, materia: MATERIA });
    if (c.rol !== 'CONTEXT' || !c.bloqueos.includes('VIGENCIA_FALSE_EXCLUIDA')) throw new Error(`${etiqueta}: guardián CLO sobre la histórica del art. ${n} → ${c.rol} [${c.bloqueos.join(', ')}]`);
    posiciones.push(`art. ${n}: vigente en la posición ${p + 1}; sin filtro, la de 2011 sale en la ${st.indexOf(h) + 1} marcada false y el guardián la degrada a CONTEXT [${c.bloqueos.join(', ')}]`);
  }
  log(`${etiqueta} · R3 · semántica, peor caso (embedding exacto de cada texto de 2011), solo vigentes: ninguna de las 4 históricas sale; ${posiciones.join(' · ')}`);
  // (d) Barrido semántico completo: con solo vigentes, ninguna consulta por el embedding de cualquiera de las 32 filas devuelve una histórica.
  let total = 0;
  for (const f of filas) {
    const sv = await sem(embeddings.get(f.id)!, true);
    total += sv.length;
    if (sv.some((x) => historicas.has(x.id))) throw new Error(`${etiqueta}: la consulta por ${f.id} devolvió una histórica con solo vigentes`);
  }
  log(`${etiqueta} · R3 · barrido semántico con el embedding de cada una de las 32 filas (solo vigentes): ${total} resultados, ninguna fila histórica`);
  // (e) Guardián CLO sobre una fila vigente: hoy el instrumento no está registrado → CONTEXT (SIN_INSTRUMENT_ID), reserva R4.
  const metaV = (await db.query<{ metadata: Record<string, unknown> }>(`SELECT metadata FROM public.biblioteca_vectores WHERE id = $1`, [ID(9)])).rows[0].metadata;
  const cv = clasificarFragmentoClo({ id: ID(9), fuente: FUENTE, fuente_tipo: 'codigo', jurisdiccion: 'HN', num_articulo: '9', es_norma_vigente: true, metadata: metaV, materia: MATERIA });
  log(`${etiqueta} · R4 · guardián CLO sobre el art. 9 vigente: ${cv.rol} [${cv.bloqueos.join(', ')}] (el instrumento se registra en el PR de código posterior a la carga)`);
  // (f) Preguntas en lenguaje natural (dato de calidad semántica; no es condición de aceptación salvo que nunca salga una histórica).
  for (const q of consultas) {
    const r = await sem(q.v, true);
    if (r.some((x) => historicas.has(x.id))) throw new Error(`${etiqueta}: la pregunta «${q.texto}» devolvió una histórica`);
    const rango = (await db.query<{ id: string }>(`SELECT id FROM public.biblioteca_vectores WHERE ingest_batch = '${LOTE}' AND revision_pendiente = false AND es_norma_vigente
      ORDER BY embedding <=> '${vec(q.v)}'::vector`)).rows.map((x) => x.id);
    const p = r.findIndex((x) => x.id === q.esperado);
    log(`${etiqueta} · pregunta «${q.texto}» (solo vigentes): ninguna histórica; ${q.esperado.split(':').pop()} ${p >= 0 ? `en la posición ${p + 1} de ${r.length}` : 'fuera de los 20 primeros'} (posición ${rango.indexOf(q.esperado) + 1} de ${rango.length} vigentes del lote)`);
  }
}

async function postcondiciones(db: Db, estado: 'V4' | 'V5', etiqueta: string, log: (s: string) => void): Promise<void> {
  const r = (await db.query<Record<string, number>>(`SELECT count(*)::int total,
      count(*) FILTER (WHERE revision_pendiente = false AND metadata->>'estado_v' = '${estado}')::int visibles,
      count(*) FILTER (WHERE es_norma_vigente = true AND NOT (metadata ? 'rol'))::int primary_vigentes,
      count(*) FILTER (WHERE es_norma_vigente = false AND metadata->>'rol' = 'CONTEXT')::int context_derogados,
      count(*) FILTER (WHERE num_articulo_norm IS NULL)::int sin_norma,
      count(DISTINCT num_articulo_norm)::int normas,
      count(*) FILTER (WHERE embedding IS NOT NULL AND embedding <> array_fill(0::real, ARRAY[384])::vector)::int con_embedding,
      count(*) FILTER (WHERE encode(sha256(convert_to(contenido, 'UTF8')), 'hex') = hash_contenido)::int sha_ok,
      count(*) FILTER (WHERE metadata->>'vigente_desde' = '${VIGENTE_DESDE_2011}')::int desde_2011,
      count(*) FILTER (WHERE metadata->>'vigente_desde' = '${VIGENTE_DESDE_2020}')::int desde_2020,
      count(*) FILTER (WHERE materia = '${MATERIA}')::int materia_ok,
      count(*) FILTER (WHERE metadata->>'version_vigente_id' IS NOT NULL AND num_articulo_norm IS NULL)::int enlaces_hist,
      count(*) FILTER (WHERE metadata->>'version_anterior_id' IS NOT NULL AND es_norma_vigente)::int enlaces_vig
    FROM public.biblioteca_vectores WHERE ingest_batch = '${LOTE}'`)).rows[0];
  const esperado = { total: 32, visibles: 32, primary_vigentes: 28, context_derogados: 4, sin_norma: 4, normas: 28, con_embedding: 32, sha_ok: 32, desde_2011: 28, desde_2020: 4, materia_ok: 32, enlaces_hist: 4, enlaces_vig: 4 };
  for (const [k, v] of Object.entries(esperado)) if (r[k] !== v) throw new Error(`${etiqueta}: ${k} = ${r[k]} (esperado ${v})`);
  log(`${etiqueta} · postcondiciones ${estado}: ${Object.entries(r).map(([k, v]) => `${k} ${v}`).join(', ')}`);
}

export async function ensayar(sqlDe: (ruta: string) => string, filas: readonly FilaOla[], embeddings: ReadonlyMap<string, number[]>, consultas: ReadonlyArray<{ texto: string; esperado: string; v: number[] }>): Promise<string[]> {
  const log: string[] = [];
  const L = (s: string) => { log.push(s); console.log(`ENSAYO OK · ${s}`); };

  // ── STAGING ──
  const st = await nuevaBase(false);
  const ajenasSt = await huellaAjenas(st);
  L(`staging 04 antes de 01 aborta sin cambios: «${await debeFallar(st, sqlDe('staging/04_visibilidad_v4_staging.sql'), 'staging 04 sin 01')}»`);
  await st.exec(sqlDe('staging/01_insert_staging.sql'));
  const tras01 = await huellaLote(st);
  await st.exec(sqlDe('staging/01_insert_staging.sql'));
  if (await huellaLote(st) !== tras01) throw new Error('staging 01 repetido cambió el lote');
  L('staging 01 ×2: 32 filas ocultas; la repetición no cambia nada (ON CONFLICT DO NOTHING)');
  L(`staging 04 antes de 02 aborta sin cambios: «${await debeFallar(st, sqlDe('staging/04_visibilidad_v4_staging.sql'), 'staging 04 sin embeddings')}»`);
  await st.exec(sqlDe('staging/02_embeddings_staging.sql'));
  const tras02 = await huellaLote(st);
  await st.exec(sqlDe('staging/02_embeddings_staging.sql'));
  if (await huellaLote(st) !== tras02) throw new Error('staging 02 repetido cambió el lote');
  L('staging 02 ×2: 32 embeddings; la repetición no cambia nada (solo filas con embedding NULL)');
  await st.exec(sqlDe('staging/03_verificacion_staging.sql'));
  L('staging 03: verificación de solo lectura superada (28 números normalizados distintos + 4 filas históricas sin número)');
  const oculto = await st.query(`SELECT * FROM public.resolver_articulo_exacto('${INSTRUMENTO}', '9', 20)`);
  if (oculto.rows.length !== 0) throw new Error('el lote oculto ya resuelve por la RPC exacta');
  L('staging antes de V4: resolver_articulo_exacto(9) → 0 filas (lote oculto)');
  await st.exec(sqlDe('staging/04_visibilidad_v4_staging.sql'));
  await postcondiciones(st, 'V4', 'staging 04', L);
  L(`staging 04 repetido aborta sin cambios: «${await debeFallar(st, sqlDe('staging/04_visibilidad_v4_staging.sql'), 'staging 04 repetido')}»`);
  await comprobarRecuperacion(st, filas, embeddings, consultas, L, 'staging V4');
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
      (SELECT count(*)::int FROM public.${bk}) n FROM pg_class c WHERE c.relname = '${bk}'`)).rows[0];
  if (!priv.rls || priv.anon || priv.auth || priv.n !== 0) throw new Error(`respaldo mal blindado: ${JSON.stringify(priv)}`);
  L(`prod 00: respaldo ${bk} con ${priv.n} filas (no hay filas previas del Reglamento), RLS activa, sin privilegios para anon/authenticated`);
  L(`prod 00 repetido aborta sin cambios: «${await debeFallar(pr, sqlDe('prod/00_precheck_y_respaldo_prod.sql'), 'prod 00 repetido')}»`);
  await pr.exec(sqlDe('prod/01_datos_prod.sql'));
  const p01 = await huellaLote(pr);
  await pr.exec(sqlDe('prod/01_datos_prod.sql'));
  if (await huellaLote(pr) !== p01) throw new Error('prod 01 repetido cambió el lote');
  L('prod 01 ×2: 32 filas ocultas con vector cero; la repetición no cambia nada');
  L(`prod 03 antes de 02 aborta sin cambios: «${await debeFallar(pr, sqlDe('prod/03_activacion_v5_prod.sql'), 'prod 03 sin embeddings')}»`);
  await pr.exec(sqlDe('prod/02_embeddings_prod.sql'));
  const p02 = await huellaLote(pr);
  await pr.exec(sqlDe('prod/02_embeddings_prod.sql'));
  if (await huellaLote(pr) !== p02) throw new Error('prod 02 repetido cambió el lote');
  L('prod 02 ×2: vector cero sustituido en las 32 filas; la repetición no cambia nada');
  // Controles negativos: un contenido alterado (vigente o histórico) o una histórica con número normalizado impiden la activación.
  for (const [id, que] of [[ID(9), 'el art. 9 vigente'], [ID_HIST(2), 'el art. 2 de 2011']] as const) {
    await pr.exec(`UPDATE public.biblioteca_vectores SET contenido = contenido || ' ' WHERE id = '${id}'`);
    L(`prod 03 con el contenido de ${que} alterado aborta sin cambios: «${await debeFallar(pr, sqlDe('prod/03_activacion_v5_prod.sql'), `prod 03 con ${que} alterado`)}»`);
    await pr.exec(`UPDATE public.biblioteca_vectores SET contenido = left(contenido, -1) WHERE id = '${id}'`);
  }
  await pr.exec(`UPDATE public.biblioteca_vectores SET num_articulo_norm = '5' WHERE id = '${ID_HIST(5)}'`);
  L(`prod 03 con la histórica del art. 5 numerada «5» aborta sin cambios: «${await debeFallar(pr, sqlDe('prod/03_activacion_v5_prod.sql'), 'prod 03 con histórica numerada')}»`);
  await pr.exec(`UPDATE public.biblioteca_vectores SET num_articulo_norm = NULL WHERE id = '${ID_HIST(5)}'`);
  await pr.exec(sqlDe('prod/03_activacion_v5_prod.sql'));
  await postcondiciones(pr, 'V5', 'prod 03', L);
  L(`prod 03 repetido aborta sin cambios: «${await debeFallar(pr, sqlDe('prod/03_activacion_v5_prod.sql'), 'prod 03 repetido')}»`);
  await comprobarRecuperacion(pr, filas, embeddings, consultas, L, 'prod V5');
  if (await huellaAjenas(pr) !== ajenasPr) throw new Error('prod: se tocaron filas ajenas al lote');
  L('prod: filas ajenas al lote intactas tras 00–03 (huella idéntica)');
  await pr.exec(sqlDe('prod/99_reversion_prod.sql'));
  await pr.exec(sqlDe('prod/99_reversion_prod.sql'));
  const quedan = (await pr.query<{ n: number }>(`SELECT count(*)::int n FROM public.biblioteca_vectores WHERE ingest_batch = '${LOTE}'`)).rows[0].n;
  if (quedan !== 0 || await huellaAjenas(pr) !== ajenasPr) throw new Error('99 no dejó la base como estaba');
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

/** Preguntas en lenguaje natural sobre lo que cambió en 2020 (cada una con el artículo vigente que debería responderla). */
const PREGUNTAS: ReadonlyArray<{ texto: string; esperado: string }> = [
  { texto: '¿Qué es el número DIRRSAC en el Registro de Garantías Mobiliarias?', esperado: ID(2) },
  { texto: '¿Quién debe autorizar el formulario registral de cesión?', esperado: ID(5) },
  { texto: '¿Cómo se identifica a una persona jurídica que no es comerciante social ni asociación civil como deudor garante?', esperado: ID(9) },
];

if (process.argv[1]?.endsWith('ola16-rrgm.ts')) {
  (async () => {
    const articulos = construir();
    const filas = articulos.map((a) => a.fila);
    mkdirSync(SALIDA, { recursive: true });
    const { embeddingsConCache } = await import('./ola1-cpp');
    const embeddings = await embeddingsConCache(filas, join(SALIDA, 'embeddings_cache.jsonl'));
    writeFileSync(join(SALIDA, 'rows.jsonl'), filas.map((f) => JSON.stringify(f)).join('\n') + '\n');
    const manifiestoArt = {
      instrumento: CFG.normId, ingest_batch: LOTE, texto_d1_sha256: SHA_D1, matriz_sha256: FIRMADAS.matriz, constancias_sha256: FIRMADAS.constancias,
      literales_sha256: FIRMADAS.literales, consolidados_sha256: FIRMADAS.consolidados, testigos: TESTIGOS, materia: MATERIA, fuente: FUENTE,
      texto_sha256: sha256(filas.map((f) => `${f.id}\n${f.contenido}`).join('\n\n')),
      conteos: contar(filas),
      articulos_detalle: filas.map((f) => ({
        id: f.id, numero: f.num_articulo, num_articulo_norm: f.num_articulo_norm, sha256: f.hash_contenido, vigencia: f.clasificacion.vigencia,
        rol: f.clasificacion.rol ?? 'PRIMARY', vigente_desde: f.metadata.vigente_desde, derogado_desde: f.metadata.derogado_desde ?? null,
        constancias: (f.metadata.constancias as Array<{ tipo: string; decretos: string[]; nota: string | null }>).map((c) => ({ tipo: c.tipo, decretos: c.decretos, origen: c.nota ?? 'constancias.csv' })),
      })),
    };
    const rutaMA = join(DIR, 'manifiesto_articulos.json');
    writeFileSync(rutaMA, JSON.stringify(manifiestoArt, null, 2) + '\n');
    const { archivos, conteos } = escribirPaquete({ cfg: CFG, filas, embeddings, salida: SALIDA });
    escribirManifiestoYPs1({ cfg: CFG, salida: SALIDA, archivos, conteos, pliegoRel: `${DIR}/${PLIEGO}`, raizRel: '../../..',
      extra: { texto_d1_sha256: SHA_D1, matriz_sha256: FIRMADAS.matriz, constancias_sha256: FIRMADAS.constancias, consolidados_sha256: FIRMADAS.consolidados,
        texto_sha256: manifiestoArt.texto_sha256, manifiesto_articulos_sha256: sha256(readFileSync(rutaMA)), rows_jsonl_sha256: sha256(readFileSync(join(SALIDA, 'rows.jsonl'))) } });
    const manifiesto = readFileSync(join(SALIDA, 'manifiesto_paquete.json'));
    console.log(JSON.stringify({ conteos, texto_sha256: manifiestoArt.texto_sha256, manifiesto_articulos_sha256: sha256(readFileSync(rutaMA)),
      manifiesto_paquete_sha256: sha256(manifiesto), rows_jsonl_sha256: sha256(readFileSync(join(SALIDA, 'rows.jsonl'))),
      ps1: ['staging', 'prod'].map((d) => `ejecutar_${d}.ps1 ${sha256(readFileSync(join(SALIDA, `ejecutar_${d}.ps1`)))}`),
      archivos: archivos.map((a: ArchivoPaquete) => `${a.ruta} ${a.bytes}B ${a.sha256}`) }, null, 2));
    if (process.argv.includes('--ensayar')) {
      const vs = await embeddingsConsulta(PREGUNTAS.map((p) => p.texto), join(SALIDA, 'consultas_cache.json'));
      const log = await ensayar((ruta) => readFileSync(join(SALIDA, ruta), 'utf8'), filas, embeddings, PREGUNTAS.map((p, i) => ({ ...p, v: vs[i] })));
      writeFileSync(join(SALIDA, 'ensayo_pglite.log'), log.map((l) => `ENSAYO OK · ${l}`).join('\n') + '\n');
      console.log(`ensayo completo: ${log.length} comprobaciones superadas`);
    }
  })().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
}

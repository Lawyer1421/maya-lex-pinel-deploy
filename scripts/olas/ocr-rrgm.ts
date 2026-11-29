/**
 * scripts/olas/ocr-rrgm.ts
 * OLA 16 — Reglamento del Registro de Garantías Mobiliarias (Acuerdo No. 2074-2010, La Gaceta No. 32,466 del 14-mar-2011, págs. A.9–A.17):
 * OCR por columnas y cotejo D1 de lecturas. Solo lee archivos locales; no escribe en ninguna base de datos ni genera paquete alguno.
 *
 * Fuente única: el escaneo a 100 ppi (sha 0af76a20…). La copia del TSC (tsc.gob.hn/web/leyes/Reglamento del Registro de Garantías
 * Mobiliarias.pdf) es byte a byte el mismo archivo, así que no hay segundo testigo independiente del texto base. Por eso el cotejo es entre
 * TRES LECTURAS de la misma imagen (Tesseract `spa` psm 4, psm 6 y psm 6 sobre renglones reespaciados, como en la OLA 15) y toda
 * discrepancia, más toda palabra unánime ausente del vocabulario del corpus firmado, se resuelve contra la imagen (RESOLUCIONES).
 *
 * Págs. 1–9: articulado (arts. 1–28). Págs. 10–27: Anexo A (formularios registrales), fuera del articulado (art. 27 los adopta como anexo).
 *
 * Uso: npx tsx scripts/olas/ocr-rrgm.ts [--rehacer-ocr] → out/ola16-rrgm/ocr/ (imágenes, TSV, lecturas.json, articulado_votado.txt, cotejo.json)
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { alinear, geometria, reespaciar } from './cotejo-lgm';

const TESSERACT = process.env.OLAS_TESSERACT ?? 'C:/Program Files/Tesseract-OCR/tesseract.exe';
const PDFTOPPM = process.env.OLAS_PDFTOPPM ?? 'pdftoppm';
export const PDF_RRGM = 'C:/Users/fredy/OneDrive/Email attachments/Documentos/CODIGOS/Reglamento del Registro de Garantías Mobiliarias.pdf';
export const SHA_RRGM = '0af76a202a4c39069fe6aeacf5cbac4bd168b6a46ff5ee361a680739c190ae71';
export const SALIDA = 'out/ola16-rrgm/ocr';
const PPI = 300;
export const PAGINAS = 9;
const MODOS = ['psm4', 'psm6', 'renglones'] as const;
type Modo = (typeof MODOS)[number];

const sha256 = (b: Buffer | string): string => createHash('sha256').update(b).digest('hex');

export interface Linea { pagina: number; columna: 'izq' | 'der'; n: number; top: number; texto: string; conf: number }

/** Líneas de un TSV de Tesseract (nivel 5) con su posición vertical (en px de la columna a 300 ppi). */
function lineasTsv(tsv: string, pagina: number, columna: 'izq' | 'der', mapa: Array<{ y0: number; ny0: number }> | null): Linea[] {
  const por = new Map<string, { top: number; palabras: string[]; conf: number[] }>();
  for (const fila of tsv.split(/\r?\n/).slice(1)) {
    const c = fila.split('\t');
    if (c[0] !== '5' || !c[11] || !c[11].trim()) continue;
    const k = `${c[2]}/${c[3]}/${c[4]}`;
    const e = por.get(k) ?? { top: Number(c[7]), palabras: [], conf: [] };
    e.palabras.push(c[11].trim()); e.conf.push(Number(c[10])); e.top = Math.min(e.top, Number(c[7]));
    por.set(k, e);
  }
  const aOriginal = (ny: number): number => {
    if (!mapa || !mapa.length) return ny;
    let k = 0; while (k + 1 < mapa.length && mapa[k + 1].ny0 <= ny) k++;
    return mapa[k].y0 + (ny - mapa[k].ny0);
  };
  return [...por.values()].map((e) => ({ pagina, columna, n: 0, top: aOriginal(e.top), texto: e.palabras.join(' '), conf: e.conf.reduce((a, b) => a + b, 0) / e.conf.length }))
    .sort((a, b) => a.top - b.top).map((l, i) => ({ ...l, n: i + 1 }));
}

/** Cabecera de página («La Gaceta · REPÚBLICA DE HONDURAS … 14 DE MARZO DEL 2011 · No. 32,466», «Sección A Acuerdos y Leyes») y pie «A. N». */
const RE_CABECERA = /Gaceta|REP[UÚ]BLICA\s+DE\s+HONDURAS|TEGUCIGALPA|MARZO\s+DEL|32[.,]\s?466|Secci[oó]n\s*A|Acuerdos\s*y\s*Leyes/i;
const RE_PIE = /^\s*A\.?\s*[|I1l]?\s*\d{1,2}\s*[|I1l]?\s*$/;

/** OCR de las 9 páginas del articulado en los tres modos. Devuelve, por modo, la secuencia de líneas de todas las columnas en orden de lectura. */
export interface FuenteOcr { pdf: string; sha: string; salida: string }
/** Testigo base (100 ppi, gris). El segundo testigo (CCIT, 150 ppi, color) usa la misma función con otra FuenteOcr. */
export const FUENTE_BASE: FuenteOcr = { pdf: PDF_RRGM, sha: SHA_RRGM, salida: SALIDA };

export function ocr(rehacer: boolean, fuente: FuenteOcr = FUENTE_BASE): { porModo: Record<Modo, Linea[]>; geo: unknown[] } {
  const { pdf, salida } = fuente;
  const raw = readFileSync(pdf);
  if (sha256(raw) !== fuente.sha) throw new Error(`el escaneo ${pdf} no es el diagnosticado (${fuente.sha.slice(0, 8)}…)`);
  mkdirSync(join(salida, 'img'), { recursive: true });
  const porModo = { psm4: [], psm6: [], renglones: [] } as Record<Modo, Linea[]>;
  const geo: unknown[] = [];
  for (let pagina = 1; pagina <= PAGINAS; pagina++) {
    const g = geometria(pdf, pagina, salida);
    for (const [columna, x, w] of [['izq', 0, g.corte], ['der', g.corte, g.ancho - g.corte]] as Array<['izq' | 'der', number, number]>) {
      const img = join(salida, 'img', `p${String(pagina).padStart(2, '0')}_${columna}`);
      if (rehacer || !existsSync(`${img}.png`)) execFileSync(PDFTOPPM, ['-gray', '-png', '-r', String(PPI), '-f', String(pagina), '-l', String(pagina), '-singlefile',
        '-x', String(x), '-y', '0', '-W', String(w), '-H', String(g.alto), pdf, img]);
      for (const modo of MODOS) {
        const base = `${img}_${modo}`;
        let mapa: Array<{ y0: number; ny0: number }> | null = null;
        if (modo === 'renglones') { mapa = reespaciar(`${img}.png`, `${img}_renglones.pgm`); writeFileSync(`${base}.mapa.json`, JSON.stringify(mapa)); }
        if (rehacer || !existsSync(`${base}.tsv`)) execFileSync(TESSERACT, [modo === 'renglones' ? `${img}_renglones.pgm` : `${img}.png`, base, '-l', 'spa', '--psm', modo === 'psm4' ? '4' : '6', 'tsv'], { stdio: 'ignore' });
        const ls = lineasTsv(readFileSync(`${base}.tsv`, 'utf8'), pagina, columna, mapa);
        // Cabecera: líneas en el 11 % superior que la nombran (y todo lo que está por encima de la última). Pie: «A. N» en el 8 % inferior.
        const corte = Math.max(-1, ...ls.filter((l) => l.top < g.alto * 0.11 && RE_CABECERA.test(l.texto)).map((l) => l.top + 40));
        porModo[modo].push(...ls.filter((l) => l.top > corte && !(l.top > g.alto * 0.9 && RE_PIE.test(l.texto))));
      }
    }
    geo.push({ pagina, ...g });
  }
  return { porModo, geo };
}

/** Tokens de lectura con su línea de origen. */
interface Tok { t: string; pagina: number; columna: string; n: number; top: number }
const tokens = (ls: Linea[]): Tok[] => ls.flatMap((l) => l.texto.split(/\s+/).filter(Boolean).map((t) => ({ t, pagina: l.pagina, columna: l.columna, n: l.n, top: l.top })));

export type EstadoPos = 'UNANIME' | 'MAYORIA' | 'CONFLICTO';
export interface Pos { i: number; lecturas: [string, string, string]; voto: string; estado: EstadoPos; pagina: number; columna: string; n: number; top: number; insertado?: boolean }

/**
 * Voto por posición: se toma como pivote la lectura con más palabras, se le alinean las otras dos por columna, y en cada posición gana la
 * forma que dan dos de tres lecturas (UNANIME si las tres). Si las tres difieren → CONFLICTO (se resuelve contra la imagen). Una palabra que
 * el pivote omite y las otras dos insertan igual en el mismo hueco entra como insertada (MAYORIA).
 */
export function votar(porModo: Record<Modo, Linea[]>): Pos[] {
  const out: Pos[] = [];
  const claves = [...new Set(porModo.psm4.map((l) => `${l.pagina}_${l.columna}`))];
  for (const k of claves) {
    const col = (m: Modo) => tokens(porModo[m].filter((l) => `${l.pagina}_${l.columna}` === k));
    // Pivote: la lectura con más palabras con letra o cifra (la de renglones suele sumar basura de la raya vertical: «|», «—»).
    const reales = (ts: Tok[]) => ts.filter((x) => /[\p{L}\d]/u.test(x.t)).length;
    const lect = MODOS.map((m) => ({ m, toks: col(m) })).sort((a, b) => reales(b.toks) - reales(a.toks));
    const piv = lect[0], o1 = alinear(piv.toks.map((x) => x.t), lect[1].toks.map((x) => x.t)), o2 = alinear(piv.toks.map((x) => x.t), lect[2].toks.map((x) => x.t));
    const orden = (a: string, b: string, c: string): [string, string, string] => {
      const r: Record<string, string> = { [piv.m]: a, [lect[1].m]: b, [lect[2].m]: c };
      return [r.psm4, r.psm6, r.renglones];
    };
    piv.toks.forEach((x, i) => {
      for (const [ins1, ins2] of [[o1.ins[i], o2.ins[i]]]) if (ins1 && ins1 === ins2) out.push({ i: out.length, lecturas: orden('', ins1, ins2), voto: ins1, estado: 'MAYORIA', pagina: x.pagina, columna: x.columna, n: x.n, top: x.top, insertado: true });
      const a = x.t, b = o1.en[i], c = o2.en[i];
      const basura = (s: string) => !/[\p{L}\d]/u.test(s);
      // Omisión de dos lecturas: gana solo frente a basura sin letras ni cifras. Una palabra real que lee una sola lectura NO se borra por
      // mayoría (lección de la OLA 15: «la omisión gana el empate» borró texto real): queda en CONFLICTO y se resuelve contra la imagen.
      const omiten = [a, b, c].filter((s) => s === '').length;
      const unica = [a, b, c].find((s) => s !== '') ?? '';
      let estado: EstadoPos, voto: string;
      if (omiten === 2) { estado = basura(unica) ? 'MAYORIA' : 'CONFLICTO'; voto = basura(unica) ? '' : unica; }
      else if (a === b && b === c) { estado = 'UNANIME'; voto = a; }
      else if (a === b || a === c) { estado = 'MAYORIA'; voto = a; }
      else if (b === c && b !== '') { estado = 'MAYORIA'; voto = b; }
      else { estado = 'CONFLICTO'; voto = a; }
      out.push({ i: out.length, lecturas: orden(a, b, c), voto, estado, pagina: x.pagina, columna: x.columna, n: x.n, top: x.top });
    });
  }
  return out;
}

/** Vocabulario del corpus firmado: todas las olas V5 (incluida la LGM) + el Acuerdo 001-2020 (texto nativo de La Gaceta 35,166). */
export function vocabulario(): Set<string> {
  const voc = new Set<string>();
  for (const d of ['ola1-cpp', 'ola2-cp', 'ola3-con', 'ola4-cc', 'ola5-cf', 'ola6-cpc', 'ola7-ct', 'ola9-ctrib', 'ola10-not', 'ola11-adop', 'ola12-ljc', 'ola12-loat', 'ola12-lp', 'ola12-la', 'ola13-lpa', 'ola13-lmun', 'ola13-rlmun', 'ola14-lgap', 'ola15-lgm']) {
    const f = join('out', d, 'rows.jsonl');
    if (!existsSync(f)) continue;
    for (const l of readFileSync(f, 'utf8').split('\n').filter(Boolean)) for (const w of String(JSON.parse(l).contenido).split(/[^\p{L}]+/u)) if (w) voc.add(w.toLowerCase());
  }
  const a001 = 'out/ola16-rrgm/a001_columnas.txt';
  if (existsSync(a001)) for (const w of readFileSync(a001, 'utf8').split(/[^\p{L}]+/u)) if (w) voc.add(w.toLowerCase());
  return voc;
}

const palabras = (s: string) => s.split(/[^\p{L}]+/u).filter((w) => w.length > 1);
const enVocabulario = (s: string, voc: Set<string>) => palabras(s).every((w) => voc.has(w.toLowerCase()));

/**
 * Depuración por vocabulario del corpus firmado: si la forma votada no existe en el corpus y otra lectura de la misma posición sí (tildes
 * que dos lecturas pierden: «digitos»/«dígitos»; «Gobiemo»/«Gobierno»), gana la del corpus. Devuelve las sustituciones para el reporte.
 */
export function depurar(pos: Pos[], voc: Set<string>): string[] {
  const cambios: string[] = [];
  for (const p of pos) {
    if (p.estado === 'CONFLICTO' || !p.voto || enVocabulario(p.voto, voc)) continue;
    const alt = p.lecturas.find((l) => l && l !== p.voto && enVocabulario(l, voc) && palabras(l).length === palabras(p.voto).length);
    if (alt) { cambios.push(`${p.pagina}${p.columna[0]}${p.n}: «${p.voto}» → «${alt}»`); p.voto = alt; }
  }
  return cambios;
}

/** Encabezados «Artículo N.» en orden 1–28 sobre el texto votado (sin marcas de línea). */
export function encabezados(texto: string): Array<{ n: number; i: number }> {
  const out: Array<{ n: number; i: number }> = [];
  for (const m of texto.matchAll(/Art[ií]culo\s+(\d{1,2})\s*[.,]-?\s/gu)) {
    const n = Number(m[1]);
    if (n === (out.at(-1)?.n ?? 0) + 1) out.push({ n, i: m.index! });
  }
  return out;
}

/**
 * Resoluciones por renglón (clave = página + columna + número de línea de la lectura pivote), verificadas contra la imagen del escaneo
 * (out/ola16-rrgm/ocr/img/pNN_col.png). Sustituyen el renglón votado entero. Un renglón vacío ('') lo elimina (ruido o pie de página).
 */
export const RESOLUCIONES: Readonly<Record<string, { texto: string; motivo: string }>> = {
  '1d30': { texto: 'registral de inscripción inicial y cualquier información registral', motivo: 'imagen: «y cualquier información registral»; psm4 y psm6 pegaron «cualquierinformación»' },
  '1d53': { texto: '', motivo: 'ruido junto al pie «A. 9»' },
  '1d54': { texto: 'permisos o licencias.', motivo: 'imagen: «permisos o licencias.» (último renglón del art. 2(i)); «—» es la raya del pie' },
  '1d55': { texto: '', motivo: 'pie «A. 9» y duplicado del renglón anterior' },
  '1d56': { texto: '', motivo: 'pie «A. 9»' },
  '4i29': { texto: '(b) El Registro deberá crear un record con el número de', motivo: 'imagen; solo psm4 leyó «de»' },
  '4i30': { texto: 'inscripción asignado al formulario registral de inscripción inicial', motivo: 'imagen: renglón completo que solo leyó psm4' },
  '4i37': { texto: 'del deudor garante determinará si una Inscripción es o no', motivo: 'imagen: «es o no» (lecturas «esono» / «no» / «eso»); «—» es la raya' },
  '4i36': { texto: '(d) Una búsqueda pública utilizando el número de identificación', motivo: 'imagen; «|» y «—» son la raya vertical' },
  '5d31': { texto: '(c) Un error en la información requerida en los literales anteriores', motivo: 'imagen: «(c) Un error … requerida en los literales»; NINGUNA lectura leyó «Un»' },
  '6d02': { texto: '(f) Un error en el número de serie de los bienes garantizadores', motivo: 'imagen; «Un» solo en psm4' },
  '7i23': { texto: '(xiii) El formulario registral de ejecución no provee una razón', motivo: 'imagen: «(xiii)»; dos lecturas daban «(xi)» (numeral romano mal leído por mayoría, como en la OLA 15)' },
  '7i24': { texto: 'para la ejecución según lo requerido por el Artículo 58', motivo: 'imagen: «por» con una mancha encima (lecturas «pr» / «ger» / «gbr»)' },
  '8i35': { texto: 'Registro.', motivo: 'imagen: fin del art. 20(c); solo psm4' },
  '9i24': { texto: 'a la fecha de vencimiento.', motivo: 'imagen: «a la fecha»; las tres lecturas pegaron «ala»; «+» es ruido' },
  '9i25': { texto: '(b) Con la inscripción en tiempo de un formulario registral de', motivo: 'imagen: «Con la inscripción» (lecturas «Conla» + «la»)' },
  // ── Lectura de cotejo renglón por renglón contra la imagen (fuente única): págs. 1–2 ──
  '1i48': { texto: 'Garantías Mobiliarias, tanto en forma electrónica como en papel.', motivo: 'imagen: coma, no punto y coma' },
  '1d03': { texto: 'Artículo 2. Definiciones.', motivo: 'imagen: puntos (OCR: comas)' },
  '1d07': { texto: 'Artículo 2 literales (d)(k)(l) y descritos en los Artículos 9, 10,', motivo: 'imagen: «Artículo» con tilde y literal «(l)» (OCR: «(1)»)' },
  '1d14': { texto: 'el año, dos dígitos para indicar el mes, dos dígitos para indicar', motivo: 'imagen: «dígitos»' },
  '1d19': { texto: 'de una búsqueda del formulario registral de inscripción inicial.', motivo: 'imagen: «de una» (OCR pegó «deuna»)' },
  '1d20': { texto: '(c) Ley: es la Ley de Garantías Mobiliarias publicada en el Diario', motivo: 'imagen: «es la» (OCR pegó «esla»)' },
  '1d21': { texto: 'Oficial, La Gaceta, el 28 de Enero de 2010. El Artículo 85', motivo: 'imagen: punto tras «2010» (OCR: coma)' },
  '1d27': { texto: 'consistir de catorce dígitos.', motivo: 'imagen: «dígitos»' },
  '1d34': { texto: '(f) Formularios Registrales: son los formularios que se', motivo: 'imagen: literal «(f)» (perdido por el OCR) y sin coma tras «se»' },
  '1d37': { texto: '(g) Información Registral: es la información presentada al', motivo: 'imagen: literal «(g)» (perdido por el OCR)' },
  '1d44': { texto: '(i) Bienes Garantizadores con Número de Serie: son los', motivo: 'imagen: literal «(i)» (OCR: «(1)»)' },
  '1d47': { texto: 'o de identificación permanentemente marcado en o adherido', motivo: 'imagen: «o de» (OCR pegó «ode»)' },
  '2i04': { texto: '(i) En el caso de un vehículo automotor, es el número de', motivo: 'imagen: «(i) En el» (OCR: «(1) Enel»)' },
  '2i07': { texto: '(ii) En el caso de equipo de construcción móvil y maquinaria', motivo: 'imagen: «(ii) En el» (OCR: «(ú) Enel»)' },
  '2i10': { texto: '(iii) En el caso de permisos y licencias, es el número', motivo: 'imagen: «(iii)» (OCR: «(ii)»)' },
  '2i18': { texto: 'hondureños, y que consiste de trece dígitos en la secuencia', motivo: 'imagen: «dígitos»' },
  '2i19': { texto: 'numérica que se indica, cuatro dígitos que indican la', motivo: 'imagen: «dígitos» (mancha tras «cuatro»)' },
  '2i21': { texto: 'dígitos que indican el año de la inscripción, y cinco dígitos', motivo: 'imagen: «dígitos»' },
  '2i22': { texto: 'que indican la secuencia de de la inscripción; o', motivo: 'imagen: «de de» IMPRESO así en La Gaceta (posible errata del original; se conserva)' },
  '2i23': { texto: '(ii) El número asignado a todo residente que no sea', motivo: 'imagen: «(ii)» (OCR: «(i)»)' },
  '2i25': { texto: 'Extranjería, Decreto Número 208-2003, provisto en la', motivo: 'imagen: «provisto en la» (el OCR perdió «en»)' },
  '2i28': { texto: '(iii) El número del pasaporte vigente emitido por el Gobierno', motivo: 'imagen: «Gobierno» (OCR: «Gobiemo»)' },
  '2i31': { texto: '(l) Número URSAC: es el número asignado una asociación', motivo: 'imagen: literal «(l)» (perdido por el OCR); «asignado una» IMPRESO así (falta «a»; posible errata; se conserva)' },
  '2i35': { texto: 'indican el año y seis dígitos que indican el orden de recepción.', motivo: 'imagen: «dígitos»' },
  '2d05': { texto: 'o restricciones adicionales.', motivo: 'imagen: «o restricciones» (el OCR perdió «o»)' },
  '2d06': { texto: '(c) Las oficinas del Registro recibirán formularios registrales en', motivo: 'imagen: «Las oficinas», «formularios» (OCR: «Lasoficinas», «formularos»)' },
  '2d28': { texto: '(f) La presentación electrónica de formularios registrales a través', motivo: 'imagen: «(f) La presentación» (OCR: «(1) Lapresentación»)' },
  '2d31': { texto: '(g) El tenedor de una cuenta de usuario podrá presentar', motivo: 'imagen: literal «(g)» (perdido por el OCR)' },
  '2d39': { texto: '(i) El Registro podrá suspender temporalmente uno o más de', motivo: 'imagen: «(i)» (OCR: «(1)»)' },
  '2d51': { texto: '(b) En el caso de presentaciones ante la ventanilla del Registro,', motivo: 'imagen: «En el» (OCR: «Enel»)' },
  '2d55': { texto: '', motivo: 'pie «A. 10»' },
  // ── págs. 3–4 ── (\n = renglón que las TRES lecturas perdieron: renglones de tipo condensado)
  '3i01': { texto: '', motivo: 'cabecera de página' },
  '3i03': { texto: 'de dinero en una cuenta asignada al Registro en las\ninstituciones financieras autorizadas por el Registro. El tenedor', motivo: 'imagen: renglón «instituciones financieras autorizadas por el Registro. El tenedor» perdido por las tres lecturas' },
  '3i18': { texto: 'de usuario principal cualquier saldo a favor en su cuenta de\nusuario.', motivo: 'imagen: renglón «usuario.» perdido por las tres lecturas' },
  '3i39': { texto: 'con los requisitos establecidos en el Artículo 71 de la Ley.', motivo: 'imagen: «en el» (OCR: «erfel»)' },
  '3d01': { texto: '', motivo: 'cabecera de página' },
  '3d06': { texto: '(a) La información registral deberá presentarse al Registro a través', motivo: 'imagen: «La información» (OCR pegó)' },
  '3d07': { texto: 'de los formularios registrales correspondientes.', motivo: 'imagen: «de los» (OCR pegó)' },
  '3d16': { texto: 'Document Format (PDF). En el caso de anexos presentados', motivo: 'imagen: «Portable Document Format» (OCR: «de Format»)' },
  '3d24': { texto: 'correspondientes del formulario registral en papel o en la', motivo: 'imagen: minúscula' },
  '3d27': { texto: 'de dígitos correspondientes de conformidad con lo', motivo: 'imagen: «dígitos»' },
  '3d29': { texto: '(d) La información registral sólo puede comunicarse al Registro', motivo: 'imagen: «La información» (OCR pegó)' },
  '3d34': { texto: '(ICANN). 1252. El Registro pondrá el Código de Serie', motivo: 'imagen: «1252.» IMPRESO así tras «(ICANN).» (posible errata del original; se conserva); «Él» es mancha sobre «El»' },
  '3d38': { texto: 'caracteres que pueden ingresarse en cada casilla de los\nformularios registrales.', motivo: 'imagen: renglón «formularios registrales.» perdido por las tres lecturas' },
  '3d42': { texto: '(f) A todo formulario registral de inscripción inicial se le asignará', motivo: 'imagen: «A todo» (OCR pegó)' },
  '3d45': { texto: 'número de inscripción, fecha y hora de inscripción. Los\nformularios registrales que se encuentren relacionados estarán', motivo: 'imagen: renglón perdido por las tres lecturas' },
  '3d48': { texto: '(g) Una Inscripción quedará tramitada cuando la información', motivo: 'imagen: literal «(g)» (perdido por el OCR)' },
  '4i10': { texto: 'a la información registral que reciba.', motivo: 'imagen: «a la» (OCR pegó)' },
  '4i11': { texto: '(c) Las obligaciones y responsabilidades del Registro en relación', motivo: 'imagen: «Las obligaciones» (OCR pegó)' },
  '4i20': { texto: 'del Registro disponible para búsquedas sino hasta que su plazo', motivo: 'imagen: sin comillas (ruido)' },
  '4i34': { texto: '(c) Las Inscripciones podrán ser objeto de una búsqueda pública\nutilizando el número de identificación del deudor garante, según', motivo: 'imagen: renglón perdido por las tres lecturas' },
  '4i45': { texto: '(f) Los tenedores de cuentas de usuario podrán realizar', motivo: 'imagen: literal «(f)» (perdido por el OCR)' },
  '4d04': { texto: 'Artículo 9. Identificación del Deudor Garante –', motivo: 'imagen: raya «–» al final del renglón del epígrafe' },
  '4d11': { texto: 'número URSAC según se define en el Artículo 2(l) de', motivo: 'imagen: «2(l)» (OCR: «2(1)»)' },
  '4d13': { texto: '(ii) El tipo de identificación, ya sea “Comerciante Social,” si', motivo: 'imagen: «(ii)» (OCR: «(i)»)' },
  '4d20': { texto: '(b) La información registral en relación al deudor garante que sea', motivo: 'imagen: «La información» (OCR pegó)' },
  '4d26': { texto: '(ii) La dirección fisica del deudor garante en Honduras.', motivo: 'imagen: «(ii)» (OCR: «(ú)»); «fisica» IMPRESO sin tilde (ligadura «fi», confirmado por el segundo testigo (CCIT 6ddef96e, 150 ppi)); la «ç» final, presente en ambos testigos, es una marca no textual tras el punto final' },
  '4d32': { texto: 'Artículo 10. Identificación del Deudor Garante –', motivo: 'imagen: raya «–»' },
  '4d40': { texto: '(i) El número único de identificación personal según se define', motivo: 'imagen' },
  '4d41': { texto: 'en el Artículo 2(k) de este Reglamento; y,', motivo: 'imagen: el OCR partió el renglón' },
  '4d42': { texto: '', motivo: 'resto del renglón anterior' },
  '4d43': { texto: '(ii) El tipo de identificación, ya sea “Ciudadano o Comerciante', motivo: 'imagen: «(ii) El tipo de identificación» (OCR pegó «Eltipodeidentificación» y perdió «(ii)»)' },
  '4d47': { texto: 'residente de Honduras que no sea un ciudadano; o “No', motivo: 'imagen: «o» (OCR: «0»)' },
  '4d48': { texto: 'Residente” en el caso que no sea ciudadano o residente', motivo: 'imagen: «o» (OCR: «0»)' },
  // ── pág. 5 ──
  '5i02': { texto: '(c) La información registral en relación al deudor garante que sea', motivo: 'imagen: «La información» (OCR pegó)' },
  '5i05': { texto: '(i) El nombre del deudor garante según aparezca en el', motivo: 'imagen: numeral «(i)» (perdido por el OCR)' },
  '5i13': { texto: '(d) La dirección fisica del deudor garante en Honduras.', motivo: 'cotejo de doble testigo: «fisica» IMPRESO sin tilde (ligadura «fi»; segundo testigo (CCIT 6ddef96e, 150 ppi))' },
  '5i16': { texto: 'Artículo 11. Identificación del Acreedor Garantizado –', motivo: 'imagen: raya «–»' },
  '5i21': { texto: '(i) El número de identificación del comerciante social según', motivo: 'imagen: «(i)» (OCR: «(1)»)' },
  '5i23': { texto: 'número URSAC según se define en el Artículo 2(l) de', motivo: 'imagen: «2(l)» (OCR: «2(1)»)' },
  '5i29': { texto: '(iii) El tipo de identificación, ya sea “Comerciante Social,” si', motivo: 'imagen: «(iii)» (OCR: «(ii)»)' },
  '5i44': { texto: 'Artículo 12. Identificación del Acreedor Garantizado –', motivo: 'imagen: raya «–»' },
  '5d02': { texto: '(ii) Si el acreedor garantizado no tiene un número de', motivo: 'imagen: «(ii)», «no», «número de» (OCR: «(ú)», «ño», «número.»)' },
  '5d09': { texto: 'residente de Honduras que no sea un ciudadano; o “No', motivo: 'imagen: «o» (OCR: «0»)' },
  '5d12': { texto: '(iv) Se indicará el tipo de identificación como “No Residente,”', motivo: 'imagen: «Se indicará» (OCR pegó)' },
  '5d14': { texto: 'identificación según se define en el Artículo 2 de este\nReglamento;', motivo: 'imagen: renglón «Reglamento;» perdido por las tres lecturas' },
  '5d17': { texto: 'de identificación. El nombre deberá proveerse en las', motivo: 'imagen: punto tras «identificación» (OCR: coma)' },
  '5d19': { texto: 'pantalla desplegada a los tenedores de cuentas de usuario,', motivo: 'imagen: «desplegada a los» (el OCR perdió «a»)' },
  '5d21': { texto: 'de apellido(s), primer nombre y cualquier nombre\nadicional; y,', motivo: 'imagen: renglón «adicional; y,» perdido por las tres lecturas' },
  '5d22': { texto: '(vi) La dirección fisica del acreedor garantizado.', motivo: 'imagen: «fisica» IMPRESO sin tilde (ligadura «fi», confirmado por el segundo testigo (CCIT 6ddef96e, 150 ppi); el 11(a)(vi) sí lleva «física»)' },
  // ── pág. 6 ──
  '6i03': { texto: '(a) Quien presente los formularios registrales en papel deberá', motivo: 'imagen: literal «(a)» IMPRESO así tras el 13(c) (la secuencia del original es a, b, c, a, d; posible errata: «(d)»); se conserva' },
  '6i04': { texto: 'incluir a los deudores garantes y acreedores garantizados\nadicionales en el formulario registral para información adicional', motivo: 'imagen: renglón perdido por las tres lecturas' },
  '6i05': { texto: '– acreedores y/o deudores. El formulario registral para', motivo: 'imagen: raya «–» al inicio' },
  '6i06': { texto: 'información adicional – acreedores y/o deudores únicamente', motivo: 'imagen: raya «–»' },
  '6i15': { texto: 'añada más de dos deudores garantes o más de un acreedor', motivo: 'imagen: «un» con mancha (OCR: «uri»)' },
  '6i22': { texto: 'o específica de los bienes garantizadores de conformidad con', motivo: 'cotejo de doble testigo: «específica» con tilde, nítida en el segundo testigo (CCIT 6ddef96e, 150 ppi); a 100 ppi la base no la distingue' },
  '6i21': { texto: '(a) La información registral deberá incluir una descripción genérica', motivo: 'imagen (OCR: «Lainfornaciónregistral»)' },
  '6i35': { texto: 'por el deudor garante durante el período de vigencia de la\nInscripción.', motivo: 'imagen: renglón «Inscripción.» perdido por las tres lecturas' },
  '6i37': { texto: 'con número de serie según se define en el Artículo 2(i) de este', motivo: 'imagen: «2(i)» (OCR: «2(1)»)' },
  '6i41': { texto: '(i) Indicar el tipo de bienes garantizadores con número de', motivo: 'imagen: «(i)» (OCR: «(1)»)' },
  '6i42': { texto: 'serie;', motivo: 'imagen (OCR: «sene;»)' },
  '6i43': { texto: '(ii) Proveer el número de serie de los bienes garantizadores;\ny,', motivo: 'imagen: renglón «y,» perdido por las tres lecturas' },
  '6i45': { texto: '(iii) Proveer una descripción de los bienes garantizadores con', motivo: 'imagen: «(iii)» (OCR: «(ti)»)' },
  '6i52': { texto: '(c), (d)(i); y, (d)(iii) anteriores no hará que la Inscripción se\nconsidere ineficaz.', motivo: 'imagen: renglón «considere ineficaz.» perdido por las tres lecturas' },
  '6d07': { texto: '(a) La información registral deberá indicar el tipo de garantía', motivo: 'imagen: «garantía»' },
  '6d10': { texto: '(b) La información registral deberá indicar si la garantía mobiliaria', motivo: 'imagen: «La información» (OCR pegó)' },
  '6d11': { texto: 'se extiende sobre bienes sujetos a garantía específica para', motivo: 'imagen: «específica» con tilde' },
  '6d14': { texto: '(a) No se realizará una Inscripción cuando el Registro se rehúse', motivo: 'imagen: «se realizará» (OCR pegó)' },
  '6d18': { texto: '(i) La información registral no se provee en uno de los', motivo: 'imagen: «La» (perdido por el OCR)' },
  '6d20': { texto: '(ii) El formulario registral se presenta al Registro por', motivo: 'imagen: «(ii)» (OCR: «(i)»)' },
  '6d21': { texto: 'cualquier otro medio que no sea en persona o a través', motivo: 'imagen: «o» (OCR: «0»)' },
  '6d23': { texto: '3 de este Reglamento;', motivo: 'imagen: «de este» (OCR pegó)' },
  '6d24': { texto: '(iii) La información registral no provee la información que', motivo: 'imagen: «(iii) La» (OCR: «(ii)», sin «La»)' },
  '6d29': { texto: 'suficientes;', motivo: 'imagen: punto y coma (OCR: coma)' },
  '6d30': { texto: '(v) La información registral no provee el número de', motivo: 'imagen: «(v)» (OCR: «(Y»)' },
  '6d33': { texto: 'identificación cuyo número de dígitos es incorrecto;', motivo: 'imagen: «dígitos»' },
  '6d37': { texto: '(vii) La información registral no incluye bienes', motivo: 'imagen: «(vii)» (OCR: «(vi)»)' },
  '6d41': { texto: 'número de serie de que se trate;', motivo: 'imagen: «de que se trate» (el OCR perdió «se»)' },
  '6d42': { texto: '(viii) El formulario registral de modificación [acreedor,', motivo: 'imagen: «(viii)» y coma (OCR: «(vii)»)' },
  '6d43': { texto: 'deudor o bienes garantizadores], el formulario registral', motivo: 'imagen: corchete de cierre «]» (OCR: «)»)' },
  '6d49': { texto: 'registral de inscripción inicial, o proveen un número de\ninscripción de un formulario registral de inscripción inicial', motivo: 'imagen: último renglón de la columna perdido por las tres lecturas' },
  // ── pág. 7 ──
  '7i03': { texto: 'ya no está vigente;', motivo: 'imagen: «ya» (perdido por el OCR)' },
  '7i04': { texto: '(ix) El formulario registral para información adicional-', motivo: 'imagen: «(ix)» (OCR: «(x)»)' },
  '7i11': { texto: '(x) El formulario registral de modificación [acreedor,', motivo: 'imagen: coma tras «acreedor»' },
  '7i18': { texto: 'o bienes garantizadores], o en el formulario registral', motivo: 'imagen: «o bienes» (OCR pegó «obienes»)' },
  '7i20': { texto: '(xii) El formulario registral de cancelación por el deudor', motivo: 'imagen: «(xii)» (OCR: «(xi)»)' },
  '7i29': { texto: '(xiv) El formulario registral de prórroga o cancelación de\ninscripción por el acreedor garantizado presentado para', motivo: 'imagen: renglón perdido por las tres lecturas' },
  '7i46': { texto: 'identificación no tiene el número de dígitos correcto. Los', motivo: 'imagen: «dígitos»' },
  '7i48': { texto: 'e inmediatamente de dichas omisiones o errores.', motivo: 'imagen: «e» (perdido por el OCR)' },
  '7d29': { texto: '(b) Si la modificación se trata de una cesión, la información', motivo: 'imagen: «(b)» (OCR: «(6)»)' },
  '7d31': { texto: 'conformidad con los Artículo 9 al 13 de este Reglamento. En', motivo: 'imagen: «Artículo» con tilde; «los Artículo» (singular) IMPRESO así; se conserva' },
  '7d34': { texto: '(c) Si la modificación es para añadir o eliminar a un acreedor', motivo: 'imagen: «Si la» (OCR pegó)' },
  '7d39': { texto: 'conformidad con los Artículos 11 y 12 de este Reglamento.', motivo: 'imagen: «con los Artículos» (OCR pegó y sin tilde)' },
  '7d40': { texto: '(d) Si la modificación es para añadir o eliminar a un deudor garante,', motivo: 'imagen: «Si la» (perdido por el OCR)' },
  '7d52': { texto: '', motivo: 'pie «A. 15»' },
  // ── pág. 8 ──
  '8i02': { texto: '(f) Una modificación que pretenda añadir bienes garantizadores', motivo: 'imagen: literal «(f)» (perdido por el OCR)' },
  '8i04': { texto: 'se encuentre inscrita o añadir a un nuevo deudor garante a la\nInscripción, será efectiva respecto de los bienes garantizadores', motivo: 'imagen: renglón perdido por las tres lecturas' },
  '8i07': { texto: '(g) Si la modificación ha sido ordenada por una autoridad judicial,', motivo: 'imagen (OCR: «Silamodificación»)' },
  '8i11': { texto: '(h) La inscripción de un formulario registral de modificación no', motivo: 'imagen: «La» (perdido por el OCR)' },
  '8i16': { texto: 'o realizar una cesión.', motivo: 'imagen (OCR: «orealizar»)' },
  '8i17': { texto: '(j) Una modificación no podrá eliminar al único deudor garante', motivo: 'imagen: literal «(j)» (perdido por el OCR)' },
  '8i21': { texto: '(a) Previo a iniciar un procedimiento de ejecución de conformidad', motivo: 'imagen: «Previo a iniciar» (el OCR perdió «a»)' },
  '8i23': { texto: 'inscribir un formulario registral de ejecución.', motivo: 'imagen: punto (OCR: coma)' },
  '8i26': { texto: '(c) Para la ejecución extrajudicial, deberá adjuntarse al formulario', motivo: 'imagen (OCR: «Parala»)' },
  '8d09': { texto: 'conformidad con el Artículo 17(6)(d) de la Ley:', motivo: 'imagen: «Artículo 17(6)(d)» (OCR: «Articulo»)' },
  '8d10': { texto: '(i) Todas las obligaciones garantizadas, incluyendo cualquier', motivo: 'imagen (OCR: «(1) Todaslas»)' },
  '8d15': { texto: '(iii) No se haya otorgado un contrato de garantía por parte', motivo: 'imagen: «(iii)» (OCR: «(tii)»)' },
  '8d18': { texto: '(c) Si la Inscripción identifica a más de un deudor garante, y los', motivo: 'imagen (OCR: «Sila»)' },
  '8d24': { texto: 'Inscripción. Dicho deudor garante no podrá requerir que se', motivo: 'imagen: punto tras «Inscripción»' },
  '8d32': { texto: '(d) Si la descripción de bienes provista en la Inscripción incluye', motivo: 'imagen (OCR: «Sila»)' },
  '8d39': { texto: 'de los quince días siguientes a su recibo, en caso de no hacerlo,', motivo: 'imagen (OCR: «delos»)' },
  '8d42': { texto: 'Artículo 71 de la Ley para cancelar la Inscripción únicamente', motivo: 'imagen (OCR: «dela»)' },
  '8d43': { texto: 'en lo que a esos bienes corresponde.', motivo: 'imagen: punto (OCR: dos puntos)' },
  '8d48': { texto: '(f) Una Inscripción será inefectiva desde el momento en que se', motivo: 'imagen: «(f)» (OCR: «(1)»)' },
  // ── pág. 9 ──
  '9i33': { texto: 'necesario.', motivo: 'imagen: punto (OCR: coma)' },
  '9d04': { texto: 'oficina del Registro.', motivo: 'imagen: punto (OCR: «.-»)' },
  '9d12': { texto: '(e) El certificado registral de búsqueda deberá indicar que no se\nencontraron Inscripciones utilizando el número de identificación', motivo: 'imagen: renglón perdido por las tres lecturas' },
  '9d17': { texto: '(f) Cualquier persona también puede solicitar al Registro que le', motivo: 'imagen: literal «(f)» (perdido por el OCR)' },
  '9d21': { texto: '49 de la Ley. El Registro entregará dichas copias cuando la', motivo: 'imagen (OCR: «dela»)' },
  '9d23': { texto: 'de registro en la cantidad estipulada.', motivo: 'imagen (OCR: «deregistro»)' },
  '9d24': { texto: '(g) Un certificado registral de búsqueda emitido de conformidad', motivo: 'imagen: «(g)» (OCR: «(e)»)' },
};
/** Renglones de ruido fuera del texto (cabeceras, pies, transparencias del reverso): se eliminan. */
export const RUIDO: readonly string[] = ['3d50', '4d22', '4d28', '4d31', '4d49', '4d62', '5d52', '6d50'];

const clave = (p: { pagina: number; columna: string; n: number }) => `${p.pagina}${p.columna[0]}${String(p.n).padStart(2, '0')}`;

/** Renglones del texto votado: conflictos sin palabra del corpus → fuera; con palabra → se conservan marcados ⟦…⟧ (pendientes); resoluciones aplicadas. */
export function renglones(pos: Pos[], voc: Set<string>): Array<{ k: string; texto: string; resuelto: boolean; pendiente: boolean }> {
  const por = new Map<string, Pos[]>();
  for (const p of pos) { const k = clave(p); por.set(k, [...(por.get(k) ?? []), p]); }
  const out: Array<{ k: string; texto: string; resuelto: boolean; pendiente: boolean }> = [];
  for (const [k, ps] of por) {
    if (RUIDO.includes(k)) continue;
    const r = RESOLUCIONES[k];
    if (r) { if (r.texto) out.push({ k, texto: r.texto, resuelto: true, pendiente: false }); continue; }
    let pendiente = false;
    const t = ps.map((p) => {
      if (p.estado !== 'CONFLICTO') return p.voto;
      const reales = p.lecturas.filter((l) => l && palabras(l).some((w) => voc.has(w.toLowerCase())));
      if (!reales.length) return '';
      pendiente = true; return `⟦${p.lecturas.join('|')}⟧`;
    }).filter((x) => x && /[\p{L}\d]/u.test(x)).join(' ');
    if (t) out.push({ k, texto: t, resuelto: false, pendiente });
  }
  return out;
}

if (process.argv[1]?.endsWith('ocr-rrgm.ts')) (async () => {
  const { porModo, geo } = ocr(process.argv.includes('--rehacer-ocr'));
  writeFileSync(join(SALIDA, 'lecturas.json'), JSON.stringify({ geo, porModo }, null, 1));
  const pos = votar(porModo);
  const voc = vocabulario();
  const cambiosVoc = depurar(pos, voc);
  const oov = pos.filter((p) => p.estado !== 'CONFLICTO' && p.voto && !enVocabulario(p.voto, voc));
  const corrido = pos.filter((p) => p.voto).map((p) => p.voto).join(' ');
  const ini = corrido.search(/Art[ií]culo\s+1\s*\.\s*Objeto/u), fin = corrido.search(/PORFIRIO\s+LOBO/u);
  const enc = encabezados(corrido.slice(ini, fin));
  writeFileSync(join(SALIDA, 'encabezados.json'), JSON.stringify({ ini, fin, encontrados: enc.map((e) => e.n) }, null, 1));
  writeFileSync(join(SALIDA, 'cambios_vocabulario.txt'), cambiosVoc.join('\n') + '\n');
  // Texto preliminar: renglones del articulado (desde «Artículo 1. Objeto» hasta antes de la firma), guiones de fin de renglón unidos,
  // formas pegadas separadas con el vocabulario del corpus, un artículo por línea.
  const rs = renglones(pos, voc);
  const iIni = rs.findIndex((r) => /Art[ií]culo\s+1\s*\.\s*Objeto/u.test(r.texto)), iFin = rs.findIndex((r) => /PORFIRIO/u.test(r.texto));
  const cuerpo = rs.slice(iIni, iFin);
  writeFileSync(join(SALIDA, 'renglones.txt'), cuerpo.map((r) => `[${r.k}]${r.resuelto ? '*' : r.pendiente ? '?' : ' '} ${r.texto}`).join('\n') + '\n');
  // Guion a fin de renglón: palabra partida («regis-⏎tral») salvo que ambos lados sean palabras y la unión no lo sea: entonces es el guion
  // del compuesto impreso «información adicional-⏎acreedores» (como «adicional-bienes»), y se conserva.
  let corridoR = cuerpo.map((r) => r.texto).join('\n')
    .replace(/(\p{L}+)-\n(\p{Ll}+)/gu, (_m, a: string, b: string) => (voc.has(a.toLowerCase()) && voc.has(b.toLowerCase()) && !voc.has((a + b).toLowerCase()) ? `${a}-${b}` : a + b))
    .replace(/\n/g, ' ').replace(/\s+/g, ' ');
  // Sin separación automática de formas pegadas: la lectura de cotejo completa las resolvió todas renglón por renglón (RESOLUCIONES), y
  // el separador por vocabulario dañaba palabras válidas ausentes del corpus («subsecuente» → «sub se cuente»).
  const sep = { separadas: new Map<string, string>() };
  const marcas = encabezados(corridoR);
  const arts = marcas.map((m, k) => corridoR.slice(m.i, marcas[k + 1]?.i ?? corridoR.length).trim());
  writeFileSync(join(SALIDA, 'articulado_preliminar.txt'), arts.join('\n') + '\n');
  writeFileSync(join(SALIDA, 'separadas.json'), JSON.stringify(Object.fromEntries(sep.separadas), null, 1));
  console.log(`renglones ${cuerpo.length} (resueltos ${cuerpo.filter((r) => r.resuelto).length}, pendientes ${cuerpo.filter((r) => r.pendiente).length}); artículos ${arts.length}; formas separadas ${sep.separadas.size}`);
  // Texto votado, una línea del pivote por renglón (se marca «⟦a|b|c⟧» cada conflicto para resolverlo contra la imagen).
  let texto = '', clave = '';
  for (const p of pos) {
    const k = `${p.pagina}_${p.columna}_${p.n}`;
    if (k !== clave) { texto += (texto ? '\n' : '') + `[${p.pagina}${p.columna === 'izq' ? 'i' : 'd'}${String(p.n).padStart(2, '0')}] `; clave = k; }
    texto += (p.estado === 'CONFLICTO' ? `⟦${p.lecturas.join('|')}⟧` : p.voto) + ' ';
  }
  writeFileSync(join(SALIDA, 'articulado_votado.txt'), texto + '\n');
  writeFileSync(join(SALIDA, 'cotejo.json'), JSON.stringify({ conflictos: pos.filter((p) => p.estado === 'CONFLICTO'), oov }, null, 1));
  const c = { UNANIME: 0, MAYORIA: 0, CONFLICTO: 0 } as Record<EstadoPos, number>;
  for (const p of pos) c[p.estado]++;
  console.log(JSON.stringify({ posiciones: pos.length, ...c, sustituciones_vocabulario: cambiosVoc.length, fuera_de_vocabulario: oov.length,
    encabezados: `${enc.length}/28 (último ${enc.at(-1)?.n ?? '—'})`, geo: (geo as Array<{ pagina: number; corte: number; metodo: string }>).map((g) => `${g.pagina}:${g.corte}/${g.metodo}`).join(' ') }));
})().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });

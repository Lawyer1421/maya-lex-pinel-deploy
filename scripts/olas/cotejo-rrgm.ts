/**
 * scripts/olas/cotejo-rrgm.ts
 * OLA 16 — cotejo de doble testigo para levantar la reserva R1-RRGM: el texto preliminar D1 (RRGM_OLA16_articulado_preliminar.txt,
 * construido sobre el escaneo base `0af76a20…`, 100 ppi) contra un segundo escaneo independiente de la misma impresión de La Gaceta
 * No. 32,466, publicado por la CCIT (`6ddef96e…`, 9 págs., color, 150 ppi). Solo lee archivos locales; no escribe en ninguna base de datos.
 *
 * Por artículo, el texto preliminar se alinea con cada una de las tres lecturas OCR del testigo CCIT (psm 4, psm 6, renglones):
 *  - una palabra queda CONFIRMADA si alguna lectura CCIT da exactamente la misma forma (letras, tildes y signos);
 *  - DISCREPANCIA FUERTE: ninguna lectura la confirma y al menos dos lecturas CCIT coinciden en otra forma (se resuelve contra ambas imágenes);
 *  - DISCREPANCIA DÉBIL: ninguna lectura la confirma y las lecturas CCIT no coinciden entre sí (ruido del OCR del testigo; se muestrea).
 *
 * Uso: npx tsx scripts/olas/cotejo-rrgm.ts [--rehacer-ocr] → out/ola16-rrgm/ocr_ccit/ (imágenes, TSV, cotejo_ccit.json)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ocr, type FuenteOcr, type Linea } from './ocr-rrgm';
import { alinear } from './cotejo-lgm';

export const CCIT: FuenteOcr = {
  pdf: 'out/ola16-rrgm/web_barrido/RRGM_CCIT.pdf',
  sha: '6ddef96e1a76e5afb3e7ae6c313406a53acb1caf7d650cfb22bce665a5e1cabc',
  salida: 'out/ola16-rrgm/ocr_ccit',
};
export const URL_CCIT = 'https://www.ccit.hn/_files/ugd/7ccb0d_d8abc8796cad4e0ba69e61f98d3878de.pdf';
const PRELIMINAR = 'docs/corpus/fase2/ocr/RRGM_OLA16_articulado_preliminar.txt';
const MODOS = ['psm4', 'psm6', 'renglones'] as const;

/** Tokens de una lectura, con el guion de fin de renglón unido como en el texto preliminar. */
function tokensLectura(ls: Linea[]): string[] {
  return ls.map((l) => l.texto).join('\n').replace(/(\p{L})-\n(\p{Ll})/gu, '$1$2').split(/\s+/).filter(Boolean);
}

/** Posición de cada encabezado «Artículo N.» (1–28, en orden) en una secuencia de tokens; tolera «Articulo», «Artícu1o». */
function inicios(toks: string[]): Map<number, number> {
  const out = new Map<number, number>();
  let esperado = 1;
  for (let i = 0; i + 1 < toks.length && esperado <= 28; i++) {
    if (!/^Art[ií1l]cu[l1I]o$/u.test(toks[i])) continue;
    const m = /^(\d{1,2})[.,]?-?$/.exec(toks[i + 1]);
    if (!m) continue;
    const n = Number(m[1]);
    if (n >= esperado && n <= esperado + 2) { out.set(n, i); esperado = n + 1; }
  }
  return out;
}

export interface Discrepancia { articulo: number; i: number; preliminar: string; ccit: [string, string, string]; contexto: string; tipo: 'FUERTE' | 'DEBIL'; clase?: Clase }

/**
 * Discrepancias examinadas en recortes de AMBAS imágenes (base y CCIT, mismo renglón) y su veredicto. Toda discrepancia que no sea
 * un error mecánico del OCR del testigo (clases PEGADO, LITERAL, TILDE_OCR, GLIFO) tiene que figurar aquí.
 * Las cuatro correcciones que este cotejo introdujo en el texto (RESOLUCIONES 4d26, 5i13, 5d22 y 6i22 de ocr-rrgm.ts) ya están aplicadas
 * en el texto preliminar, de modo que no aparecen como discrepancias.
 */
export const VERIFICADAS: Readonly<Record<string, string>> = {
  '2:596': '«(ii)» en ambas imágenes', '2:634': '«(iii)» en ambas', '12:93': '«(iii)» en ambas', '16:179': '«(vii)» en ambas',
  '16:218': '«(viii)» en ambas', '16:420': '«(xii)» en ambas', '16:443': '«(xiii)» en ambas', '22:128': '«(iii)» en ambas',
  '6:270': '«Registro»: la marca sobre la «o» en la CCIT es una mancha (no está en la base)',
  '8:4': 'punto final del epígrafe en ambas', '24:8': 'punto final del epígrafe en ambas',
  '9:6': 'raya corta espaciada «–» en ambas', '10:6': 'raya «–» (misma tipografía que 9)', '11:6': 'raya «–»', '12:6': 'raya «–»',
  '13:179': 'raya «–» en ambas', '13:189': 'raya «–» en ambas',
  '13:76': '«11(a)(ii)» en ambas', '14:276': '«(c),» en ambas', '14:277': '«(d)(i);» en ambas', '14:279': '«(d)(iii)» en ambas',
  '16:195': '«serie,» coma en ambas; el punto sobre la coma en la CCIT es una mancha tenue (menor que el punto de la «i»)',
  '16:309': '«adicional-⏎acreedores»: guion a fin de renglón en ambas; compuesto impreso (cf. «adicional-bienes» en mitad del renglón siguiente)',
  '16:404': '«o» minúscula en ambas',
  '22:451': 'último renglón del art. 22 presente en ambas, sobre el pie «A. 16»; el OCR del testigo lo descartó con el pie',
  '22:452': 'ídem', '22:453': 'ídem', '22:454': 'ídem', '22:455': 'ídem',
  '10:182': '«(c)» en ambas (inicio de la pág. A.13, bajo la cabecera)', '10:183': 'ídem', '10:184': 'ídem',
  '14:289': '«(f)» en ambas', '14:290': 'ídem',
  '2:156': '«Garantías» con tilde en ambas', '2:586': '«dígitos» con tilde en ambas', '6:197': '«Artículo» con tilde en ambas', '14:26': 'ídem',
  '9:152': '«fisica» sin tilde tras la corrección (ligadura «fi»)', '9:149': '«(ii)» en ambas', '2:31': '«(d)(k)(l)» en ambas', '2:658': '«(l)» en ambas',
  '9:70': '«(ii)» en ambas', '10:65': '«(ii)» en ambas', '11:67': '«(ii)» en ambas', '12:62': '«(ii)» en ambas', '16:51': '«(ii)» en ambas',
  '22:113': '«(ii)» en ambas', '11:99': '«(iii)» en ambas', '16:86': '«(iii)» en ambas',
};

export type Clase = 'PEGADO' | 'LITERAL' | 'TILDE_OCR' | 'GLIFO' | 'VERIFICADA' | 'SIN_CLASIFICAR';
const sinTilde = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '');
/** Errores mecánicos conocidos del OCR del testigo, con su par de glifos. */
const GLIFOS: Array<[RegExp, RegExp]> = [[/^Ejecutiva$/, /^Fjecutiva$/], [/^financieras$/, /^financicras$/], [/^formulario$/, /^tormulario$/],
  [/^se$/, /^sc$/], [/^sea$/, /^sca$/], [/^o$/, /^0$/], [/^Inscripciones\.$/, /^Inscripciones,$/], [/^Inscripción\.$/, /^Inscripción,$/],
  [/^–$/, /^[—|]$/], [/^La$/, /^—$/], [/^serie,$/, /^serie;$/], [/^o$/, /^O$/], [/^Registro$/, /^Registró$/], [/^especifica$/, /^específica$/]];

export function clasificar(d: Discrepancia, p: string[]): Clase {
  const k = `${d.articulo}:${d.i}`;
  if (VERIFICADAS[k]) return 'VERIFICADA';
  const lec = d.ccit.filter(Boolean);
  const vecino = (x: string) => [p.slice(d.i - 2, d.i + 1), p.slice(d.i - 1, d.i + 1), p.slice(d.i, d.i + 2), p.slice(d.i, d.i + 3), p.slice(d.i - 1, d.i + 2)]
    .some((s) => s.length > 1 && s.join('') === x.replace(/,$/, '') ) || (x.length > d.preliminar.length && (x.endsWith(d.preliminar) || x.startsWith(d.preliminar)));
  // Palabra que el OCR del testigo pegó con su vecina (la vecina queda vacía en la alineación: lecturas '' en la discrepancia DÉBIL).
  // Al menos dos lecturas del testigo la traen pegada a su vecina, o la omiten porque quedó dentro de la forma pegada contigua.
  if (lec.filter((x) => vecino(x)).length >= 2 || d.ccit.filter((x) => !x).length >= 2) return 'PEGADO';
  if (/^\d*(\([a-zA-Z]+\))+[,;.]?$/.test(d.preliminar)) return 'LITERAL';
  if (lec.some((x) => sinTilde(x) === sinTilde(d.preliminar) && x !== d.preliminar && sinTilde(d.preliminar) !== d.preliminar && x === sinTilde(x))) return 'TILDE_OCR';
  if (GLIFOS.some(([a, b]) => a.test(d.preliminar) && lec.some((x) => b.test(x)))) return 'GLIFO';
  return 'SIN_CLASIFICAR';
}

if (process.argv[1]?.endsWith('cotejo-rrgm.ts')) {
  const { porModo } = ocr(process.argv.includes('--rehacer-ocr'), CCIT);
  const arts = readFileSync(PRELIMINAR, 'utf8').replace(/\r\n/g, '\n').trim().split('\n');
  const prelim = arts.map((a) => a.split(/\s+/).filter(Boolean));
  // Lecturas CCIT por modo, desde «Artículo 1» hasta la firma, partidas por artículo (un artículo sin encabezado hallado se une al anterior).
  const porArt = MODOS.map((m) => {
    const t = tokensLectura(porModo[m]);
    const ini = inicios(t);
    const fin = t.findIndex((x, i) => /^PORFIRIO$/u.test(x) && i > (ini.get(28) ?? 0));
    const spans = new Map<number, string[]>();
    const nums = [...ini.keys()].sort((a, b) => a - b);
    nums.forEach((n, k) => spans.set(n, t.slice(ini.get(n)!, k + 1 < nums.length ? ini.get(nums[k + 1])! : fin < 0 ? t.length : fin)));
    return { m, spans, hallados: nums.length };
  });
  const discrepancias: Discrepancia[] = [];
  let total = 0, confirmadas = 0;
  for (let n = 1; n <= 28; n++) {
    const p = prelim[n - 1];
    // Para cada modo, el tramo CCIT que corresponde al artículo n (si al modo le falta el encabezado de n, el tramo de n − k lo contiene).
    const alineadas = porArt.map(({ spans }) => {
      let k = n; while (k > 0 && !spans.has(k)) k--;
      const tramo = spans.get(k) ?? [];
      return alinear(p, tramo).en;
    });
    p.forEach((tok, i) => {
      total++;
      const lec = alineadas.map((a) => a[i] ?? '') as [string, string, string];
      if (lec.includes(tok)) { confirmadas++; return; }
      const cuenta = new Map<string, number>();
      for (const x of lec) if (x) cuenta.set(x, (cuenta.get(x) ?? 0) + 1);
      const fuerte = [...cuenta.values()].some((c) => c >= 2);
      discrepancias.push({ articulo: n, i, preliminar: tok, ccit: lec, contexto: p.slice(Math.max(0, i - 4), i + 5).join(' '), tipo: fuerte ? 'FUERTE' : 'DEBIL' });
    });
  }
  for (const d of discrepancias) d.clase = clasificar(d, prelim[d.articulo - 1]);
  const fuertes = discrepancias.filter((d) => d.tipo === 'FUERTE');
  const porClase: Record<string, number> = {};
  for (const d of discrepancias) porClase[`${d.tipo}/${d.clase}`] = (porClase[`${d.tipo}/${d.clase}`] ?? 0) + 1;
  writeFileSync(join(CCIT.salida, 'cotejo_ccit.json'), JSON.stringify({ total, confirmadas, encabezados: porArt.map((x) => `${x.m}=${x.hallados}`), porClase, discrepancias }, null, 1));
  console.log(JSON.stringify({ palabras: total, confirmadas, pct: ((100 * confirmadas) / total).toFixed(2), fuertes: fuertes.length, debiles: discrepancias.length - fuertes.length, encabezados_ccit: porArt.map((x) => `${x.m}=${x.hallados}/28`).join(' '), porClase }));
  for (const d of discrepancias.filter((x) => x.clase === 'SIN_CLASIFICAR')) console.log('SIN_CLASIFICAR', `${d.articulo}:${d.i}`, d.preliminar, '|', d.ccit.join(' '), '||', d.contexto);
}

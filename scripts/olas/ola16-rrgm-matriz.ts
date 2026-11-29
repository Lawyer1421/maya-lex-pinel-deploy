/**
 * scripts/olas/ola16-rrgm-matriz.ts
 * OLA 16 — Reglamento del Registro de Garantías Mobiliarias (Acuerdo No. 2074-2010, La Gaceta No. 32,466 del 14-mar-2011), reformado
 * por el Acuerdo No. 001-2020 (La Gaceta No. 35,166 del 4-feb-2020): matriz de clasificación propuesta para la firma del CLO (D1–D4 +
 * matriz). Solo lee archivos locales; no escribe en ninguna base de datos ni genera SQL.
 *
 * Entradas:
 *   - docs/corpus/fase2/ocr/RRGM_OLA16_articulado_preliminar.txt: texto D1 del cotejo de doble testigo (SHA-256 a2c75b4f…, PR #188),
 *     una línea por artículo;
 *   - out/ola16-rrgm/fuentes/Acuerdo_001-2020_Gaceta_35166.pdf (SHA-256 d54d0969…, PDF nativo): cada texto de 2020 que entra en la
 *     consolidación debe aparecer LITERALMENTE en su capa de texto (págs. 2–4), o el script se detiene.
 * Salidas (en la carpeta del expediente):
 *   - matriz_clasificacion.csv: 32 filas (28 artículos vigentes + 4 versiones históricas de 2011 de los arts. 2, 5, 9 y 11);
 *   - literales_reformados_A001-2020.csv: cada literal reformado o adicionado, con su texto de 2011 y de 2020;
 *   - articulos_consolidados_A001-2020.txt: el texto vigente consolidado de los arts. 2, 5, 9 y 11 (una línea por artículo);
 *   - constancias.csv.
 * La consolidación es determinista: cada literal de 2011 que se sustituye debe hallarse exactamente una vez entre su marcador y el del
 * literal siguiente; si no, el script se detiene.
 *
 * Uso: npx tsx scripts/olas/ola16-rrgm-matriz.ts
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const DIR = 'docs/corpus/fase2/2026-11-28-hn-rrgm-ola16';
const TEXTO_D1 = 'docs/corpus/fase2/ocr/RRGM_OLA16_articulado_preliminar.txt';
export const SHA_D1 = 'a2c75b4f6c056432c6e10795720411a23be8f9808c2fbf204e103b1b2c146b52';
const PDF_A001 = 'out/ola16-rrgm/fuentes/Acuerdo_001-2020_Gaceta_35166.pdf';
export const SHA_A001 = 'd54d09691e8a3503ee7fd89973a9dd0e4307e971a3c567c5693f773c642c4b24';

export const INSTRUMENTO = 'REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS';
export const LOTE = 'OLA16_RRGM_2020_01';
export const VIGENTE_DESDE_2011 = '2011-03-14';
export const VIGENTE_DESDE_2020 = '2020-02-04';
export const REFORMADOS = [2, 5, 9, 11] as const;

const sha256 = (x: string | Buffer): string => createHash('sha256').update(x).digest('hex');

export type Operacion = 'SUSTITUCION' | 'ADICION' | 'EPIGRAFE';
/**
 * Reformas del Acuerdo 001-2020 sobre el articulado. `desde`/`hasta`: marcadores exactos (en el texto de 2011) del inicio del literal y
 * del inicio del literal siguiente; el tramo entre ambos es el texto de 2011 que se sustituye. En una ADICION el nuevo literal se inserta
 * antes de `hasta` y no se sustituye nada. `nuevo`: texto de 2020 tal como lo imprime La Gaceta 35,166, sin las comillas de cita del
 * Acuerdo. `cita`: forma en que el texto aparece en la capa nativa (si difiere de `nuevo` solo por las comillas de cierre de la cita).
 */
export const REFORMAS: ReadonlyArray<{ art: number; literal: string; op: Operacion; acuerdo: string; desde: string; hasta: string; nuevo: string; cita?: string }> = [
  { art: 2, literal: '(a)', op: 'SUSTITUCION', acuerdo: 'art. 1', desde: '(a) Número de Identificación:', hasta: ' (b) Número de Inscripción Inicial:',
    nuevo: '(a) Número de Identificación: incluye al número de identificación de comerciante social, al número DIRRSAC y al número único de identificación personal, definidos en el Artículo 2 literales (d) (k) (l) y descritos en los Artículos 9, 10, 11 y 12 de este Reglamento.' },
  { art: 2, literal: '(d)', op: 'SUSTITUCION', acuerdo: 'art. 1', desde: '(d) Número de Identificación de Comerciante Social:', hasta: ' (e) Inscripción:',
    nuevo: '(d) Número de Identificación de Comerciante Social: Es el número de Registro Tributario Nacional asignado a un comerciante social por la Administración Tributaria. El número de identificación de comerciante social deberá consistir de catorce dígitos.' },
  { art: 2, literal: '(l)', op: 'SUSTITUCION', acuerdo: 'art. 1', desde: '(l) Número URSAC:', hasta: ' (m) Cuenta de Usuario:',
    nuevo: '(l) Número DIRRSAC: Es el número asignado a una asociación civil al inscribirse en la Dirección de Regulación, Registro y Seguimiento de Asociaciones Civiles (DIRRSAC), que consiste de diez dígitos, en la secuencia numérica que se indica, cuatro dígitos que indican el año y seis dígitos que indican el orden de recepción.' },
  { art: 5, literal: '(b)', op: 'SUSTITUCION', acuerdo: 'art. 2 (reforma por adición del Formulario Registral de Cesión)', desde: '(b) El formulario registral de modificación,', hasta: ' (c) El Registro no determinará',
    nuevo: '(b) El Formulario Registral de Modificación, el Formulario Registral de Prórroga o Cancelación de Inscripción por el Acreedor, el Formulario Registral de Ejecución, el Formulario Registral de Terminación de la Ejecución y el Formulario Registral de Cesión, deberán presentarse al Registro con la autorización de o en nombre del acreedor garantizado identificado en la Inscripción, el Formulario Registral de Modificación para añadir bienes garantizadores de uno de los deudores garantes que figuren en una inscripción debe ser autorizado por dicho deudor garante de conformidad con el Artículo 43 de la Ley. El Formulario Registral de Cancelación por el Deudor Garante deberá presentarse al Registro con la autorización del deudor garante identificado en la Inscripción cuando se haya cumplido con los requisitos establecidos en el Artículo 71 de la Ley.' },
  { art: 9, literal: 'epígrafe', op: 'EPIGRAFE', acuerdo: 'arts. 1 y 3 (transcripción del artículo reformado)', desde: 'Identificación del Deudor Garante – Comerciante Social o Asociación Civil.', hasta: ' (a) Se considera',
    nuevo: 'Identificación del Deudor Garante – Comerciante Social, Asociación Civil u Otro.' },
  { art: 9, literal: '(a)(i)', op: 'SUSTITUCION', acuerdo: 'art. 1', desde: '(i) El número de identificación del comerciante social', hasta: ' (ii) El tipo de identificación',
    nuevo: '(i) El número de identificación del comerciante social según se define en el Artículo 2(d) de este Reglamento, o el número DIRRSAC según se define en el Artículo 2(l) de este Reglamento; y,' },
  { art: 9, literal: '(a)(ii)', op: 'SUSTITUCION', acuerdo: 'art. 1', desde: '(ii) El tipo de identificación', hasta: ' (b) La información registral',
    nuevo: '(ii) El tipo de identificación, ya sea “Comerciante Social”, si el deudor garante tiene un número de Registro Tributario Nacional asignado por la Administración Tributaria o “Asociación Civil”, si el deudor garante tiene el número DIRRSAC.' },
  { art: 9, literal: '(a)(iii)', op: 'ADICION', acuerdo: 'art. 3 (reforma por adición)', desde: '', hasta: ' (b) La información registral',
    nuevo: '(iii) Cuando el deudor garante sea un tipo de persona jurídica no comprendida en ninguna de las categorías antes indicadas, es decir, comerciante social o asociación civil, se identificará con el mismo criterio de identificación establecido para el comerciante social, según se define en el Artículo 2 literal (d) de este Reglamento, es decir el número de Registro Tributario Nacional (RTN).',
    cita: '(iii) Cuando el deudor garante sea un tipo de persona jurídica no comprendida en ninguna de las categorías antes indicadas, es decir, comerciante social o asociación civil, se identificará con el mismo criterio de identificación establecido para el comerciante social, según se define en el Artículo 2 literal (d) de este Reglamento, es decir el número de Registro Tributario Nacional (RTN)”.' },
  { art: 11, literal: '(a)(i)', op: 'SUSTITUCION', acuerdo: 'art. 1', desde: '(i) El número de identificación del comerciante social', hasta: ' (ii) Si el acreedor garantizado',
    nuevo: '(i) El número de identificación del comerciante social según se define en el Artículo 2(d) de este Reglamento o el Número DIRRSAC según se define en el Artículo 2(l) de este Reglamento;' },
  { art: 11, literal: '(a)(iii)', op: 'SUSTITUCION', acuerdo: 'art. 1', desde: '(iii) El tipo de identificación', hasta: ' (iv) Se indicará',
    nuevo: '(iii) El tipo de identificación, ya sea “Comerciante Social”, si el acreedor garantizado tiene un número de Registro Tributario Nacional asignado por la Administración Tributaria; o “Asociación Civil” si el acreedor garantizado tiene un número DIRRSAC;' },
];

/** Cabecera de página de La Gaceta 35,166 en la capa nativa (número, «La Gaceta», «A.», sección y línea de fecha). */
const CABECERA_A001 = /^(?:\d+|La Gaceta|A\.|Sección A Acuerdos y Leyes|.*\b4 DE FEBRERO DEL 2020 No\. 35,166.*)$/;

/**
 * Capa de texto nativa de La Gaceta 35,166, págs. 2–4 (donde el Acuerdo transcribe los artículos reformados): página por página, sin la
 * cabecera de cada página (el literal 5(b) cruza de la pág. 3 a la 4), con los espacios normalizados.
 */
export function textoNativoA001(): string {
  const pdf = readFileSync(PDF_A001);
  if (sha256(pdf) !== SHA_A001) throw new Error(`el PDF del Acuerdo 001-2020 no es el diagnosticado: ${sha256(pdf)}`);
  return [2, 3, 4].map((p) => {
    const ls = execFileSync('pdftotext', ['-f', String(p), '-l', String(p), '-raw', '-enc', 'UTF-8', PDF_A001, '-'], { encoding: 'utf8' }).split(/\r?\n/);
    let k = 0; while (k < ls.length && CABECERA_A001.test(ls[k].trim())) k++;
    if (k < 4) throw new Error(`pág. ${p} del Acuerdo 001-2020: cabecera no reconocida`);
    return ls.slice(k).join(' ');
  }).join(' ').replace(/\s+/g, ' ');
}

/** Aplica las reformas de un artículo al texto de 2011. Devuelve el texto de 2020 y, por literal, el tramo de 2011 sustituido. */
export function consolidar(n: number, t2011: string, nativo: string): { t2020: string; tramos: Array<{ literal: string; op: Operacion; acuerdo: string; antes: string; nuevo: string }> } {
  let t = t2011;
  const tramos: Array<{ literal: string; op: Operacion; acuerdo: string; antes: string; nuevo: string }> = [];
  for (const r of REFORMAS.filter((x) => x.art === n)) {
    if (!nativo.includes(r.cita ?? r.nuevo)) throw new Error(`art. ${n} ${r.literal}: el texto de 2020 no aparece literalmente en La Gaceta 35,166`);
    const iH = t.indexOf(r.hasta);
    if (iH < 0 || t.indexOf(r.hasta, iH + 1) >= 0) throw new Error(`art. ${n} ${r.literal}: el marcador «${r.hasta}» no es único`);
    if (r.op === 'ADICION') { t = `${t.slice(0, iH)} ${r.nuevo}${t.slice(iH)}`; tramos.push({ literal: r.literal, op: r.op, acuerdo: r.acuerdo, antes: '', nuevo: r.nuevo }); continue; }
    const iD = t.lastIndexOf(r.desde, iH);
    if (iD < 0 || t.indexOf(r.desde) !== iD) throw new Error(`art. ${n} ${r.literal}: el marcador «${r.desde}» no es único o no precede a «${r.hasta}»`);
    const antes = t.slice(iD, iH);
    t = t.slice(0, iD) + r.nuevo + t.slice(iH);
    tramos.push({ literal: r.literal, op: r.op, acuerdo: r.acuerdo, antes, nuevo: r.nuevo });
  }
  if (/URSAC|Ejecutiva de Ingresos/.test(t)) throw new Error(`art. ${n}: el texto de 2020 conserva «URSAC» o «Dirección Ejecutiva de Ingresos»`);
  return { t2020: t, tramos };
}

/**
 * Erratas de origen conservadas por fidelidad literal (decisión del CLO del 2026-11-28; reporte D1 §6), con la lectura probable. `en`:
 * versiones de la fila en que aparecen ('2011' histórica, '2020' consolidada o 'unica' para los artículos no reformados). Cada `texto`
 * debe estar exactamente una vez en las versiones indicadas, y en ninguna otra.
 */
export const ERRATAS_ORIGEN: ReadonlyArray<{ art: number; en: ReadonlyArray<'2011' | '2020' | 'unica'>; texto: string; nota: string }> = [
  { art: 2, en: ['2011', '2020'], texto: 'la secuencia de de la inscripción', nota: 'literal (k)(i): «la secuencia de de la inscripción»; lectura probable «la secuencia de la inscripción»' },
  { art: 2, en: ['2011'], texto: 'es el número asignado una asociación civil', nota: 'literal (l) de 2011: «asignado una asociación civil»; lectura probable «asignado a una» (el Acuerdo 001-2020 la corrige en el texto vigente)' },
  { art: 5, en: ['2020'], texto: 'identificado en la Inscripción, el Formulario Registral de Modificación para añadir', nota: 'literal (b) según el Acuerdo 001-2020: «…identificado en la Inscripción, el Formulario Registral de Modificación para añadir…»; el texto de 2011 trae punto y seguido («Inscripción. El formulario»); lectura probable con punto' },
  { art: 6, en: ['unica'], texto: '(ICANN). 1252. El Registro', nota: 'literal (d): «(ICANN). 1252. El Registro»; lectura probable sin el «1252.» suelto' },
  { art: 8, en: ['unica'], texto: 'Artículo 2(h)', nota: 'literal (e): remite al «Artículo 2(h)» (que define «Registro»); lectura probable «Artículo 2(i)» (bienes garantizadores con número de serie), como cita el art. 14(d)' },
  { art: 9, en: ['2011', '2020'], texto: 'La dirección fisica del deudor garante', nota: 'literal (b)(ii): «fisica», sin tilde, impreso con la ligadura «fi»; lectura probable «física»' },
  { art: 10, en: ['unica'], texto: 'La dirección fisica del deudor garante', nota: 'literal (d): «fisica», sin tilde, impreso con la ligadura «fi»; lectura probable «física»' },
  { art: 12, en: ['unica'], texto: 'La dirección fisica del acreedor garantizado', nota: 'literal (a)(vi): «fisica», sin tilde, impreso con la ligadura «fi»; lectura probable «física»' },
  { art: 13, en: ['unica'], texto: '(a) Quien presente los formularios registrales en papel', nota: 'literales impresos en la secuencia (a), (b), (c), (a), (d); lectura probable (a)–(e)' },
  { art: 14, en: ['unica'], texto: 'y el nombre el propietario', nota: 'literal (b): «y el nombre el propietario»; lectura probable «del propietario»' },
  { art: 19, en: ['unica'], texto: 'los Artículo 9 al 13', nota: 'literal (b): «los Artículo 9 al 13»; lectura probable «los Artículos 9 al 13»' },
];

/** Constancias de reforma, sustitución y nota (texto que el paquete copiará a metadata.constancias). */
const GACETA_A001 = 'Acuerdo No. 001-2020 de la Secretaría de Finanzas (8-ene-2020), publicado en La Gaceta No. 35,166 del 4 de febrero de 2020 y vigente desde su publicación (art. 7 del Acuerdo)';
export const CONSTANCIAS: Readonly<Record<string, { tipo: string; decretos: string; texto: string }>> = {
  REFORMA_2: { tipo: 'REFORMA', decretos: 'A001-2020', texto: `Literales (a), (d) y (l) reformados por el Artículo 1 del ${GACETA_A001}: «Dirección Ejecutiva de Ingresos» pasa a «Administración Tributaria» (art. 195 numeral 2 del Código Tributario) y «URSAC» a «DIRRSAC» (Decreto Ejecutivo PCM-055-2017). Texto de esos literales tomado de La Gaceta No. 35,166; el resto del artículo, del texto de 2011 cotejado.` },
  NOTA_2M: { tipo: 'NOTA', decretos: '50-2016', texto: 'Nota aclaratoria sobre el literal (m) (decisión del CLO, 2026-11-29): desde el 4 de julio de 2016, el Artículo 47 de la Ley de Garantías Mobiliarias, reformado por el Artículo 10 del Decreto No. 50-2016, atribuye la administración del Registro al Instituto de la Propiedad y ordena mantener la relación existente y operativa con el Registro Mercantil de Francisco Morazán, adscrito a la Cámara de Comercio e Industria de Tegucigalpa (CCIT), como centro asociado adscrito al Instituto de la Propiedad. La remisión del literal (m) al «Registro Mercantil de Francisco Morazán» se entiende hecha a ese centro asociado, que opera el Registro.' },
  REFORMA_5: { tipo: 'REFORMA', decretos: 'A001-2020', texto: `Literal (b) reformado por adición por el Artículo 2 del ${GACETA_A001}, que crea el Formulario Registral de Cesión, separado del formulario de modificación. Texto del literal tomado de La Gaceta No. 35,166; el resto del artículo, del texto de 2011 cotejado.` },
  REFORMA_9: { tipo: 'REFORMA', decretos: 'A001-2020', texto: `Literales (a)(i) y (a)(ii) reformados por el Artículo 1, y literal (a)(iii) adicionado por el Artículo 3, del ${GACETA_A001}. El epígrafe se lee «Comerciante Social, Asociación Civil u Otro», como lo transcriben ambos artículos del Acuerdo. Texto de esos literales y del epígrafe tomado de La Gaceta No. 35,166; el resto del artículo, del texto de 2011 cotejado.` },
  REFORMA_11: { tipo: 'REFORMA', decretos: 'A001-2020', texto: `Literales (a)(i) y (a)(iii) reformados por el Artículo 1 del ${GACETA_A001}. Texto de esos literales tomado de La Gaceta No. 35,166; el resto del artículo, del texto de 2011 cotejado.` },
  SUSTITUCION_2011: { tipo: 'SUSTITUCION', decretos: 'A001-2020', texto: 'Texto original de 2011 (La Gaceta No. 32,466), con literales sustituidos o adicionados por el Acuerdo No. 001-2020 (La Gaceta No. 35,166 del 4 de febrero de 2020). Se conserva como antecedente; no es norma vigente.' },
};
const REFORMA_DE: Record<number, string> = { 2: 'REFORMA_2', 5: 'REFORMA_5', 9: 'REFORMA_9', 11: 'REFORMA_11' };

const csv = (filas: Array<Array<string | number | boolean | null>>): string =>
  filas.map((f) => f.map((v) => (v === null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v))).join(',')).join('\n') + '\n';

/** Texto D1 por artículo (verifica la huella LF del archivo cotejado). */
export function textosD1(): Map<number, string> {
  const bruto = readFileSync(TEXTO_D1, 'utf8').replace(/\r\n/g, '\n');
  if (sha256(bruto) !== SHA_D1) throw new Error(`el texto D1 no es el del cotejo de doble testigo: ${sha256(bruto)}`);
  const lineas = bruto.replace(/\n$/, '').split('\n');
  if (lineas.length !== 28) throw new Error(`se esperaban 28 artículos, hay ${lineas.length}`);
  const out = new Map<number, string>();
  lineas.forEach((l, k) => {
    if (!new RegExp(`^Artículo ${k + 1}\\.`).test(l)) throw new Error(`la línea ${k + 1} no empieza por «Artículo ${k + 1}.»`);
    if (!/[.;:”"]$/.test(l)) throw new Error(`art. ${k + 1}: no termina en signo de cierre`);
    out.set(k + 1, l);
  });
  return out;
}

if (process.argv[1]?.endsWith('ola16-rrgm-matriz.ts')) {
  const textos = textosD1();
  const nativo = textoNativoA001();
  const id = (n: string): string => `${LOTE}:${INSTRUMENTO}:${n}`;
  const FUENTE_2011 = 'Acuerdo 2074-2010, La Gaceta 32,466 (14-mar-2011); texto D1 de doble testigo';
  const FUENTE_2020 = 'Acuerdo 2074-2010 (texto D1 de doble testigo) consolidado con el Acuerdo 001-2020, La Gaceta 35,166 (4-feb-2020; capa nativa)';
  const filas: Array<Array<string | number | boolean | null>> = [['articulo', 'id_propuesto', 'num_articulo', 'num_articulo_norm', 'version', 'rol', 'vigencia', 'es_norma_vigente', 'vigente_desde', 'derogado_desde', 'fuente_texto', 'sha256_contenido', 'caracteres', 'constancia']];
  const constancias: Array<Array<string | number | boolean | null>> = [['id_propuesto', 'tipo', 'decretos', 'texto']];
  const literales: Array<Array<string | number | boolean | null>> = [['articulo', 'literal', 'operacion', 'articulo_acuerdo_001_2020', 'texto_2011', 'texto_2020', 'sha256_texto_2020']];
  const consolidados: string[] = [];
  const usadas = new Map<number, number>();
  const erratasDe = (n: number, version: '2011' | '2020' | 'unica', t: string): string[] => {
    const out: string[] = [];
    for (const e of ERRATAS_ORIGEN.filter((x) => x.art === n)) {
      const veces = t.split(e.texto).length - 1;
      const debe = e.en.includes(version);
      if (debe && veces !== 1) throw new Error(`errata de origen art. ${n} (${version}): «${e.texto}» aparece ${veces} veces`);
      if (!debe && veces !== 0) throw new Error(`errata de origen art. ${n}: «${e.texto}» no debía estar en la versión ${version}`);
      if (debe) { out.push(e.nota); usadas.set(ERRATAS_ORIGEN.indexOf(e), (usadas.get(ERRATAS_ORIGEN.indexOf(e)) ?? 0) + 1); }
    }
    return out;
  };
  const constanciaErratas = (idf: string, notas: string[]) => {
    if (!notas.length) return null;
    constancias.push([idf, 'NOTA', '', `Errata de origen conservada por fidelidad literal (decisión del CLO, 2026-11-28): ${notas.join('; ')}.`]);
    return 'NOTA errata de origen';
  };
  for (const [n, t] of textos) {
    if ((REFORMADOS as readonly number[]).includes(n)) {
      const { t2020, tramos } = consolidar(n, t, nativo);
      consolidados.push(t2020);
      for (const x of tramos) literales.push([n, x.literal, x.op, x.acuerdo, x.antes || null, x.nuevo, sha256(x.nuevo)]);
      const idV = id(String(n)), idH = id(`${n}-TEXTO-2011`);
      const cV = [`REFORMA A001-2020`];
      constancias.push([idV, CONSTANCIAS[REFORMA_DE[n]].tipo, CONSTANCIAS[REFORMA_DE[n]].decretos, CONSTANCIAS[REFORMA_DE[n]].texto]);
      if (n === 2) { constancias.push([idV, CONSTANCIAS.NOTA_2M.tipo, CONSTANCIAS.NOTA_2M.decretos, CONSTANCIAS.NOTA_2M.texto]); cV.push('NOTA art. 2(m) centro asociado'); }
      const eV = constanciaErratas(idV, erratasDe(n, '2020', t2020)); if (eV) cV.push(eV);
      filas.push([n, idV, String(n), String(n), 'Acuerdo 2074-2010 reformado por el Acuerdo 001-2020 (texto vigente)', 'PRIMARY', 'VIGENTE', true, VIGENTE_DESDE_2020, null, FUENTE_2020, sha256(t2020), t2020.length, cV.join('; ')]);
      const cH = ['SUSTITUCION A001-2020'];
      constancias.push([idH, CONSTANCIAS.SUSTITUCION_2011.tipo, CONSTANCIAS.SUSTITUCION_2011.decretos, CONSTANCIAS.SUSTITUCION_2011.texto]);
      const eH = constanciaErratas(idH, erratasDe(n, '2011', t)); if (eH) cH.push(eH);
      filas.push([n, idH, String(n), null, 'Acuerdo 2074-2010 (texto original de 2011, sustituido)', 'CONTEXT', 'DEROGADO', false, VIGENTE_DESDE_2011, VIGENTE_DESDE_2020, FUENTE_2011, sha256(t), t.length, cH.join('; ')]);
      continue;
    }
    const c = constanciaErratas(id(String(n)), erratasDe(n, 'unica', t));
    filas.push([n, id(String(n)), String(n), String(n), 'Acuerdo 2074-2010 (texto 2011 de doble testigo)', 'PRIMARY', 'VIGENTE', true, VIGENTE_DESDE_2011, null, FUENTE_2011, sha256(t), t.length, c]);
  }
  ERRATAS_ORIGEN.forEach((e, k) => { if (!usadas.get(k)) throw new Error(`errata de origen sin uso: art. ${e.art} «${e.texto}»`); });
  if (filas.length - 1 !== 32) throw new Error(`la matriz tiene ${filas.length - 1} filas (≠ 32)`);
  writeFileSync(join(DIR, 'matriz_clasificacion.csv'), csv(filas));
  writeFileSync(join(DIR, 'constancias.csv'), csv(constancias));
  writeFileSync(join(DIR, 'literales_reformados_A001-2020.csv'), csv(literales));
  writeFileSync(join(DIR, 'articulos_consolidados_A001-2020.txt'), consolidados.join('\n') + '\n');
  const cuenta = (rol: string, vig: string) => filas.slice(1).filter((f) => f[5] === rol && f[6] === vig).length;
  const h = (f: string) => sha256(readFileSync(join(DIR, f)));
  console.log(`filas ${filas.length - 1}: PRIMARY vigentes ${cuenta('PRIMARY', 'VIGENTE')} (desde 2011: ${filas.slice(1).filter((f) => f[5] === 'PRIMARY' && f[8] === VIGENTE_DESDE_2011).length}; desde 2020: ${filas.slice(1).filter((f) => f[5] === 'PRIMARY' && f[8] === VIGENTE_DESDE_2020).length}), CONTEXT derogados ${cuenta('CONTEXT', 'DEROGADO')}; literales reformados ${literales.length - 1}; constancias ${constancias.length - 1}`);
  for (const f of ['matriz_clasificacion.csv', 'constancias.csv', 'literales_reformados_A001-2020.csv', 'articulos_consolidados_A001-2020.txt']) console.log(`sha256 ${f} ${h(f)}`);
  console.log(`texto D1 ${SHA_D1}; Acuerdo 001-2020 ${SHA_A001}`);
}

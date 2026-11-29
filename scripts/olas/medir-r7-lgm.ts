/**
 * scripts/olas/medir-r7-lgm.ts
 * Medición de la reserva R7 de la OLA 15: posición del art. 47 vigente (D.50-2016) ante preguntas abiertas, antes y después del complemento
 * léxico (lib/legal-retrieval/complemento-lexico.ts). Sin red ni base de datos: usa las 87 filas firmadas (`construir()`), la caché de
 * embeddings del paquete (out/ola15-lgm/embeddings_cache.jsonl, idéntica a los vectores cargados: §9–§10 del pliego) y embeddings de consulta
 * calculados aquí con el mismo modelo y prefijo que lib/rag/embed.ts (intfloat/multilingual-e5-small, «query: »).
 *
 * Simula la etapa final de buscarEnSupabase con el flag de rerank apagado (por omisión): corte por similitud a k = 5 entre las filas
 * VIGENTES de la LGM. En producción, para estas preguntas, los 5 primeros del pool vigente son (casi) todos de la LGM (medición de solo
 * lectura del 2026-11-28, ver el informe), así que el pool del instrumento es una buena aproximación del corte real.
 *
 * Uso: npx tsx scripts/olas/medir-r7-lgm.ts [--json <salida>]
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { construir, ID_47, SALIDA } from './ola15-lgm';
import { aplicarComplemento, elegirComplemento, instrumentoDelTema } from '../../lib/legal-retrieval/complemento-lexico';

const LGM = 'LEY_GARANTIAS_MOBILIARIAS';
const K = 5;

/** Batería R7: preguntas abiertas cuya respuesta es el art. 47 vigente. */
export const BATERIA: ReadonlyArray<string> = [
  '¿Quién administra el Registro de Garantías Mobiliarias?',
  '¿Qué institución administra el Registro de Garantías Mobiliarias en Honduras?',
  '¿El Instituto de la Propiedad administra el Registro de Garantías Mobiliarias?',
  '¿Puede el Registro de Garantías Mobiliarias autorizar centros asociados?',
  '¿Quién determina las tasas registrales del Registro de Garantías Mobiliarias y en qué se invierten?',
  '¿Qué relación tiene el Registro Mercantil de Francisco Morazán con el Registro de Garantías Mobiliarias?',
  '¿Debe existir una base de datos común nacional para las inscripciones de garantías mobiliarias?',
  'Según la Ley de Garantías Mobiliarias, ¿quién administra el Registro?',
];

/** Controles: preguntas sobre la misma ley cuya respuesta NO es el art. 47 (miden el daño del complemento). */
export const CONTROLES: ReadonlyArray<[string, string[]]> = [
  ['¿Cuánto tiempo dura la inscripción de una garantía mobiliaria?', ['45']],
  ['¿Qué es la garantía específica para compra en las garantías mobiliarias?', ['19', '46', '53']],
  ['¿Qué protección tiene el comprador de un bien sujeto a garantía mobiliaria?', ['52']],
  ['¿Cómo se cancela la inscripción de una garantía mobiliaria?', ['71']],
  ['¿Qué elementos debe contener el contrato de garantía mobiliaria?', ['11']],
  ['¿Cuándo entró en vigencia la Ley de Garantías Mobiliarias?', ['86']],
  ['¿Se puede otorgar un mandato irrevocable en las garantías mobiliarias?', ['72', '73']],
  ['¿Quién puede acceder al Registro de Garantías Mobiliarias para buscar información?', ['48']],
];

async function main(): Promise<void> {
  const filas = construir().map((a) => a.fila).filter((f) => f.clasificacion.vigencia === 'VIGENTE');
  const rutaCache = `${SALIDA}/embeddings_cache.jsonl`;
  if (!existsSync(rutaCache)) throw new Error(`falta ${rutaCache}: genere el paquete con scripts/olas/ola15-lgm.ts`);
  const emb = new Map(readFileSync(rutaCache, 'utf8').split('\n').filter(Boolean).map((l) => { const x = JSON.parse(l); return [x.id as string, x.embedding as number[]]; }));
  const { pipeline } = await import('@xenova/transformers');
  const extractor = await pipeline('feature-extraction', 'Xenova/multilingual-e5-small', { quantized: false } as never);
  const consultaVec = async (q: string) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const s = await (extractor as any)(`query: ${q}`, { pooling: 'mean', normalize: true });
    return Array.from(s.data as Float32Array);
  };
  const dot = (a: readonly number[], b: readonly number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
  const num = (id: string) => id.split(':').pop()!;

  const medir = async (q: string) => {
    const v = await consultaVec(q);
    const orden = [...filas].sort((a, b) => dot(v, emb.get(b.id)!) - dot(v, emb.get(a.id)!));
    const antes = orden.slice(0, K);
    const inst = instrumentoDelTema(q);
    const comp = inst === LGM ? elegirComplemento(q, LGM, filas) : null;
    const despues = aplicarComplemento(antes, comp, K);
    return { q, posicion47: orden.findIndex((f) => f.id === ID_47) + 1, antes: antes.map((f) => num(f.id)), despues: despues.map((f) => num(f.id)), complemento: comp ? num(comp.id) : null };
  };

  const bateria = [];
  for (const q of BATERIA) bateria.push(await medir(q));
  const controles = [];
  for (const [q, esperados] of CONTROLES) {
    const m = await medir(q);
    controles.push({ ...m, esperados, antesOk: m.antes.some((n) => esperados.includes(n)), despuesOk: m.despues.some((n) => esperados.includes(n)), desplazado: m.antes.find((n) => !m.despues.includes(n)) ?? null });
  }
  const resumen = {
    bateria_47_top5_antes: bateria.filter((b) => b.antes.includes('47')).length,
    bateria_47_top5_despues: bateria.filter((b) => b.despues.includes('47')).length,
    controles_ok_antes: controles.filter((c) => c.antesOk).length,
    controles_ok_despues: controles.filter((c) => c.despuesOk).length,
    controles_con_47_insertado: controles.filter((c) => c.complemento === '47' && !c.antes.includes('47')).length,
    total: { bateria: BATERIA.length, controles: CONTROLES.length },
  };
  for (const b of bateria) console.log(`R7  pos47=${String(b.posicion47).padStart(2)}  antes [${b.antes.join(',')}]  después [${b.despues.join(',')}]  complemento ${b.complemento ?? '—'}  · ${b.q}`);
  for (const c of controles) console.log(`CTL esperado ${c.esperados.join('/')}  antes ${c.antesOk ? 'OK' : '—'} [${c.antes.join(',')}]  después ${c.despuesOk ? 'OK' : '—'} [${c.despues.join(',')}]  complemento ${c.complemento ?? '—'}  · ${c.q}`);
  console.log(JSON.stringify(resumen));
  const i = process.argv.indexOf('--json');
  if (i !== -1) writeFileSync(process.argv[i + 1], JSON.stringify({ fecha: '2026-11-28', k: K, resumen, bateria, controles }, null, 2) + '\n');
}

if (process.argv[1]?.endsWith('medir-r7-lgm.ts')) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });

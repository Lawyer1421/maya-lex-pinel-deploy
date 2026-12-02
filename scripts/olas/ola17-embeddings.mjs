import { pipeline } from '@xenova/transformers';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const rows = readFileSync('tmp/ola17-p0/14_PAQUETE_BORRADOR_OLA17.jsonl', 'utf8').trim().split('\n').map(JSON.parse);
const ext = await pipeline('feature-extraction', 'Xenova/multilingual-e5-small', { quantized: false });
const out = [];
for (const r of rows) {
  const v = await ext('passage: ' + r.texto_trabajo, { pooling: 'mean', normalize: true });
  const arr = Array.from(v.data).map((x) => Number(x.toFixed(6)));
  if (arr.length !== 384) throw new Error('dims ' + arr.length);
  out.push({ num: r.num_articulo, emb: arr });
}
const json = JSON.stringify(out);
writeFileSync('tmp/ola17-p0/18_EMBEDDINGS_OLA17.json', json);
console.log('embeddings', out.length, 'sha256', createHash('sha256').update(json).digest('hex').slice(0, 16));

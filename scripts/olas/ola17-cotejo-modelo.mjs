import { pipeline } from '@xenova/transformers';
const texto = 'Los órganos y entidades de la Administración Pública están sujetos a la presente Ley, cuando declaren, reconozcan o limiten los derechos de los particulares.\n\nLa misma no será aplicable al gobierno electrónico o a los procedimientos que se tramiten electrónicamente, mismos que son normados mediante Decreto Ejecutivo emitido por el Presidente de la República en Consejo de Secretarios de Estado.';
const almacenado = [0.050414,-0.030525,-0.017613,-0.086975,0.022913,-0.043174,0.045946,0.060989];
const ext = await pipeline('feature-extraction', 'Xenova/multilingual-e5-small', { quantized: false });
const out = await ext('passage: ' + texto, { pooling: 'mean', normalize: true });
const loc = Array.from(out.data).slice(0, 8);
console.log('local :', loc.map(x => x.toFixed(6)).join(' '));
console.log('prod  :', almacenado.map(x => x.toFixed(6)).join(' '));
console.log('max |dif| en 8 componentes:', Math.max(...loc.map((x, i) => Math.abs(x - almacenado[i]))).toFixed(6));

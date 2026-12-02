// Ensayo de ingesta OLA 17 en PGlite EN MEMORIA. No se conecta a ninguna base de datos ni a staging/producción.
import { PGlite } from '@electric-sql/pglite';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const DIR = 'tmp/ola17-p0';
const sha256 = (s) => createHash('sha256').update(s).digest('hex');
const md5 = (s) => createHash('md5').update(s).digest('hex');
const log = [];
const check = (name, ok, detail = '') => { log.push({ name, ok: !!ok, detail }); };

const jsonl = readFileSync(`${DIR}/14_PAQUETE_BORRADOR_OLA17.jsonl`, 'utf8');
const manifest = JSON.parse(readFileSync(`${DIR}/15_MANIFIESTO_BORRADOR_OLA17.json`, 'utf8'));
const rows = jsonl.trim().split('\n').map((l) => JSON.parse(l));
const LOTE = 'OLA17_INQUILINATO_ENSAYO';

// 1. huella del paquete frente al manifiesto
const hJ = sha256(jsonl);
check('huella JSONL = manifiesto', hJ === manifest.sha256_paquete_jsonl, hJ);

const db = new PGlite();
await db.exec(`
  CREATE TABLE ensayo_ola17 (
    id text PRIMARY KEY,
    instrumento_id text NOT NULL,
    num_articulo_norm text NOT NULL,
    contenido text NOT NULL,
    texto_original_1966 text NOT NULL,
    texto_vigente_reforma_866 text,
    reformas jsonb NOT NULL,
    derogaciones jsonb NOT NULL,
    incidencias text[] NOT NULL,
    decision_clo text,
    hash_contenido text NOT NULL,
    vigencia text NOT NULL CHECK (vigencia LIKE 'NO DECLARADA%'),
    estado text NOT NULL CHECK (estado = 'BORRADOR_NO_CARGADO'),
    ingest_batch text NOT NULL
  );
`);

// 2. carga de las 91 filas (parametrizada, en una transacción)
await db.exec('BEGIN');
for (const r of rows) {
  await db.query(
    `INSERT INTO ensayo_ola17 VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9::text[],$10,$11,$12,$13,$14)`,
    [
      `${r.instrumento}:${r.num_articulo}`, r.instrumento, r.num_articulo, r.texto_trabajo, r.texto_original_1966,
      r.texto_vigente_reforma_866, JSON.stringify(r.reformas), JSON.stringify(r.derogaciones), r.incidencias,
      r.decision_clo, r.huella_texto_trabajo, r.vigencia, r.estado, LOTE,
    ],
  );
}
await db.exec('COMMIT');

const cnt = (await db.query('SELECT count(*)::int AS n FROM ensayo_ola17')).rows[0].n;
check('91 filas cargadas', cnt === 91, cnt);
const dup = (await db.query('SELECT count(*)::int AS n FROM (SELECT num_articulo_norm FROM ensayo_ola17 GROUP BY 1 HAVING count(*) > 1) d')).rows[0].n;
check('sin duplicados por artículo', dup === 0, dup);
const nums = (await db.query("SELECT array_agg(num_articulo_norm::int ORDER BY num_articulo_norm::int) AS a FROM ensayo_ola17")).rows[0].a;
check('artículos 1 a 91 completos', nums.length === 91 && nums.every((x, i) => x === i + 1));

// 3. huellas por artículo: recalcular en JS y comparar con lo cargado
const stored = (await db.query('SELECT num_articulo_norm, contenido, hash_contenido FROM ensayo_ola17')).rows;
const W = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9ñ]+/g, ' ').trim().split(/\s+/).filter(Boolean).join(' ');
const hashMal = stored.filter((s) => sha256(W(s.contenido)) !== s.hash_contenido).map((s) => s.num_articulo_norm);
check('huella por artículo recalculada = guardada', hashMal.length === 0, hashMal.join(',') || 'ok');

// 4. huella de lote (en PGlite, sobre filas ordenadas)
const lote = (await db.query(`SELECT md5(string_agg(id || '|' || hash_contenido, E'\\n' ORDER BY id COLLATE "C")) h FROM ensayo_ola17`)).rows[0].h;
const loteJS = md5(rows.map((r) => ({ id: `${r.instrumento}:${r.num_articulo}`, h: r.huella_texto_trabajo })).sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0)).map((x) => `${x.id}|${x.h}`).join('\n'));
check('huella de lote = recálculo independiente en JS', lote === loteJS, lote + ' / ' + loteJS);

// 5. reservas y metadatos
const vig = (await db.query("SELECT count(*)::int AS n FROM ensayo_ola17 WHERE vigencia LIKE 'NO DECLARADA%'")).rows[0].n;
check('ningún artículo declara vigencia', vig === 91, vig);
const ref = (await db.query("SELECT count(*)::int AS n FROM ensayo_ola17 WHERE texto_vigente_reforma_866 IS NOT NULL")).rows[0].n;
check('9 artículos con texto vigente por Decreto 866', ref === 9, ref);
const refNums = (await db.query("SELECT array_agg(num_articulo_norm::int ORDER BY 1) AS a FROM ensayo_ola17 WHERE texto_vigente_reforma_866 IS NOT NULL")).rows[0].a;
check('arts. reformados = 21,27,28,58,59,60,68,71,74', JSON.stringify(refNums) === JSON.stringify([21, 27, 28, 58, 59, 60, 68, 71, 74]), JSON.stringify(refNums));
const bozo = (await db.query("SELECT count(*)::int AS n FROM ensayo_ola17 WHERE contenido ~ '^-\\s'")).rows[0].n;
check('sin guion inicial en el texto de trabajo', bozo === 0, bozo);

// 6. consultas de prueba
const q = async (n) => (await db.query('SELECT num_articulo_norm, contenido, derogaciones, incidencias, decision_clo FROM ensayo_ola17 WHERE num_articulo_norm = $1', [String(n)])).rows[0];
const a26 = await q(26), a51 = await q(51), a62 = await q(62), a90 = await q(90);
check('art. 26: derogación del párrafo tercero documentada', a26.derogaciones.length === 1 && a26.derogaciones[0].includes('131-98') && a26.incidencias.includes('I-7'), a26.derogaciones.join(';'));
check('art. 51: numeral 9 de B', a51.contenido.includes('capital de la República, y fuera de ella'));
check('art. 51: numerales 13 y 14 de B con el numeral 14', a51.contenido.includes('14) Cuando el propietario pruebe'));
check('art. 51: encabezado de A', a51.contenido.startsWith('Los arrendamientos y subarrendamientos expiran'));
check('art. 51: artefactos de B conservados (seren)', a51.contenido.includes('seren exigibles'));
check('art. 62: disyunción o de B', a62.contenido.includes('vivienda o pieza de mesón') && !a62.contenido.includes('vivienda y pieza de mesón'));
check('art. 90: incidencia I-2 documentada', a90.incidencias.includes('I-2') && a90.derogaciones.length === 1, a90.derogaciones.join(';'));

// 7. restricciones: lo que NO debe poder cargarse
const intento = async (nombre, sql, params) => {
  const antes = (await db.query('SELECT count(*)::int AS n FROM ensayo_ola17')).rows[0].n;
  let fallo = null;
  try { await db.query(sql, params); } catch (e) { fallo = e.message.split('\n')[0]; }
  const despues = (await db.query('SELECT count(*)::int AS n FROM ensayo_ola17')).rows[0].n;
  check(nombre, fallo !== null && antes === despues, fallo || 'NO FALLÓ');
};
await intento('rechaza fila duplicada', `INSERT INTO ensayo_ola17 SELECT id, instrumento_id, num_articulo_norm, contenido, texto_original_1966, NULL, reformas, derogaciones, incidencias, NULL, hash_contenido, vigencia, estado, ingest_batch FROM ensayo_ola17 WHERE num_articulo_norm = '1'`);
await intento('rechaza declarar vigencia', `INSERT INTO ensayo_ola17 VALUES ('x:92','LEY_INQUILINATO_DEC50_1966','92','t','t',NULL,'[]','[]','{}',NULL,'h','VIGENTE','BORRADOR_NO_CARGADO','${LOTE}')`);
await intento('rechaza estado de carga real', `INSERT INTO ensayo_ola17 VALUES ('x:93','LEY_INQUILINATO_DEC50_1966','93','t','t',NULL,'[]','[]','{}',NULL,'h','NO DECLARADA','CARGADO','${LOTE}')`);
await intento('rechaza fila sin texto original', `INSERT INTO ensayo_ola17 VALUES ('x:94','LEY_INQUILINATO_DEC50_1966','94','t',NULL,NULL,'[]','[]','{}',NULL,'h','NO DECLARADA','BORRADOR_NO_CARGADO','${LOTE}')`);
const final = (await db.query('SELECT count(*)::int AS n FROM ensayo_ola17')).rows[0].n;
check('tras los intentos fallidos siguen 91 filas', final === 91, final);

const pasan = log.filter((l) => l.ok).length;
const resultado = { fecha: '2026-12-02', motor: 'PGlite 0.5.4 en memoria', huella_paquete: hJ, huella_lote_pglite: lote, filas: cnt, controles: log.length, pasan, fallan: log.length - pasan, detalle: log, alcance_no_probado: ['vectores y búsqueda semántica (sin embeddings: no hay modelo local)', 'RPC de producción (no aplica a este lote)', 'staging y producción (no se tocan)'] };
writeFileSync(`${DIR}/17_ENSAYO_PGLITE.json`, JSON.stringify(resultado, null, 1));
const md = `# OLA 17 · Ensayo de ingesta en PGlite (2026-12-02)

Motor: PGlite 0.5.4 **en memoria**. No se conecta a ninguna base de datos. Staging y producción no se tocan.

Resultado: **${pasan} de ${log.length} controles pasan**, ${log.length - pasan} fallan.

| Control | Resultado | Detalle |
|---|---|---|
${log.map((l) => `| ${l.name} | ${l.ok ? 'OK' : 'FALLA'} | ${String(l.detail).replace(/\|/g, '/')} |`).join('\n')}

## Huellas

- Paquete (\`14_PAQUETE_BORRADOR_OLA17.jsonl\`): ${hJ}
- Huella de lote en PGlite (md5 de id|huella ordenados): ${lote}. No es la huella del paquete; la del paquete es la de arriba.

## Qué no prueba este ensayo

- La búsqueda vectorial: no hay embeddings. El modelo \`multilingual-e5-small\` se usa por inferencia remota y no hay copia local en caché.
- Las RPC de producción: no aplican a este lote hasta que se genere el embedding.
- Staging y producción: no se tocan.

## Relación con C6

C6 (ensayo de ingesta en PGlite sin tocar staging) queda cubierto en lo estructural. La parte vectorial queda abierta y debe tratarse antes del staging.
`;
writeFileSync(`${DIR}/17_ENSAYO_PGLITE.md`, md);
console.log(`${pasan}/${log.length} OK`);
for (const l of log) if (!l.ok) console.log('FALLA:', l.name, l.detail);
await db.close();

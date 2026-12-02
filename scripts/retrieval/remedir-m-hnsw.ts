/**
 * scripts/retrieval/remedir-m-hnsw.ts
 * Re-medición M-HNSW, SOLO LECTURA. Reproduce el método de docs/retrieval/MEDICION_M_HNSW_2026-11-29.md:
 *   - 30 consultas: 3 por materia visible de mayalex_normativos (revision_pendiente = false), elegidas con md5(id || 'mhnsw');
 *   - vector de consulta = embedding de la misma fila (no se envía ningún vector desde aquí);
 *   - dos pools de la ruta semántica real (lib/legal-retrieval/semantic-retriever.ts): general (…, 25, false) y vigente (…, 20, true);
 *   - cada medición en `BEGIN TRANSACTION READ ONLY` + `SET LOCAL statement_timeout = '60s'` + … + `ROLLBACK`.
 *
 * Mide, para cada consulta y pool, el número de filas que devuelve:
 *   - «rpc»: la función tal como está desplegada en esa base (sea la de main o la de 20261202000000);
 *   - «antes»: el cuerpo de main ejecutado en línea, con hnsw.iterative_scan = off (configuración actual);
 *   - «después»: el cuerpo de 20261202000000 ejecutado en línea, con relaxed_order y cada tope hnsw.max_scan_tuples candidato.
 * Las consultas en línea son SELECT normales: así se mide el «después» sin aplicar la migración. Para cada configuración toma además
 * una muestra de latencia con EXPLAIN (ANALYZE, FORMAT JSON) sobre el peor caso del «antes» y verifica que el nodo superior del plan
 * «después» sea un Sort (orden final por distancia).
 *
 * Salvaguardas (aborta antes de conectar si algo falla):
 *   - DATABASE_URL solo del entorno; nunca se imprime;
 *   - --ref obligatorio y presente en el host o el usuario de la URL; --destino local|staging|prod;
 *   - staging o prod exigen --autorizacion "<referencia del mensaje escrito del CLO>", que se copia al informe;
 *   - la conexión abre con default_transaction_read_only = on, y cada medición además en transacción READ ONLY terminada en ROLLBACK.
 * Nunca escribe en la base. No hace llamadas HTTP.
 *
 * Uso (NO ejecutar contra staging ni producción sin autorización escrita nueva del CLO; t958u no la da):
 *   npx tsx scripts/retrieval/remedir-m-hnsw.ts --destino local|staging|prod --ref <ref> [--autorizacion <texto>]
 *        [--topes 20000,10000,5000] [--salida docs/retrieval/REMEDICION_M_HNSW_<fecha>.md] [--json <ruta>] [--simular]
 */
import { writeFileSync } from 'node:fs';

export const REFS = { staging: 'aicakncgtuiiuomflkqj', prod: 'thgrhueckkjdutjvcufp' } as const;
export const COLECCION = 'mayalex_normativos';
export const SEMILLA = 'mhnsw';
export const POR_MATERIA = 3;
export const POOLS = [
  { nombre: 'general', limite: 25, vigente: false },
  { nombre: 'vigente', limite: 20, vigente: true },
] as const;
export const TOPES_POR_OMISION = [20000, 10000, 5000];
export const TIMEOUT = '60s';

/** Selección determinista de la batería (sin leer embeddings: solo id y materia). */
export const SQL_BATERIA = `
  WITH c AS (
    SELECT id, materia, row_number() OVER (PARTITION BY materia ORDER BY md5(id || '${SEMILLA}')) AS rn
    FROM public.biblioteca_vectores
    WHERE coleccion = '${COLECCION}' AND revision_pendiente = false AND embedding IS NOT NULL AND materia IS NOT NULL
  )
  SELECT id, materia FROM c WHERE rn <= ${POR_MATERIA} ORDER BY materia, rn`;

/**
 * Vector de consulta: subconsulta escalar (InitPlan), como en el README de pgvector («nearest neighbors to a row»). Así el ORDER BY recibe un
 * parámetro en tiempo de ejecución y el planificador puede usar el índice HNSW, igual que con el vector que manda la aplicación. Un JOIN
 * con la fila consulta lo impediría (barrido exacto) y falsearía el «antes».
 */
export const QV = '(SELECT embedding FROM public.biblioteca_vectores WHERE id = $1)';

/** Cuerpo de buscar_biblioteca_v2 en main (20260925055249), en línea. $1 = id de la fila consulta, $2 = limite, $3 = solo_norma_vigente. */
export const SQL_ANTES = `
  SELECT b.id, 1 - (b.embedding <=> ${QV}) AS similarity
  FROM public.biblioteca_vectores b
  WHERE b.coleccion = '${COLECCION}'
    AND (NOT $3::boolean OR b.es_norma_vigente = true)
    AND b.revision_pendiente = false
  ORDER BY b.embedding <=> ${QV}
  LIMIT least($2::int, 20)`;

/** Cuerpo de buscar_biblioteca_v2 en 20261202000000, en línea (mismos parámetros). */
export const SQL_DESPUES = `
  WITH candidatos AS MATERIALIZED (
    SELECT b.id, b.embedding <=> ${QV} AS distancia
    FROM public.biblioteca_vectores b
    WHERE b.coleccion = '${COLECCION}'
      AND (NOT $3::boolean OR b.es_norma_vigente = true)
      AND b.revision_pendiente = false
    ORDER BY b.embedding <=> ${QV}
    LIMIT least($2::int, 20)
  )
  SELECT c.id, 1 - c.distancia AS similarity FROM candidatos c ORDER BY c.distancia + 0, c.id`;

/** La función desplegada, tal cual la llama semantic-retriever.ts sin país (v2). */
export const SQL_RPC = `
  SELECT r.id, r.similarity
  FROM public.buscar_biblioteca_v2(${QV}, '${COLECCION}', NULL, $2::int, $3::boolean) r`;

export const SQL_ESTADO = `
  SELECT (SELECT extversion FROM pg_extension WHERE extname = 'vector') AS pgvector,
         current_setting('server_version') AS postgres,
         current_setting('hnsw.ef_search', true) AS ef_search,
         (SELECT md5(prosrc) FROM pg_proc WHERE oid = to_regprocedure('public.buscar_biblioteca_v2(vector, text, text, integer, boolean)')) AS v2_md5,
         (SELECT proconfig::text FROM pg_proc WHERE oid = to_regprocedure('public.buscar_biblioteca_v2(vector, text, text, integer, boolean)')) AS v2_config,
         (SELECT md5(prosrc) FROM pg_proc WHERE oid = to_regprocedure('public.buscar_biblioteca_v3(vector, text, text, integer, boolean, text)')) AS v3_md5,
         (SELECT proconfig::text FROM pg_proc WHERE oid = to_regprocedure('public.buscar_biblioteca_v3(vector, text, text, integer, boolean, text)')) AS v3_config,
         (SELECT count(*)::int FROM public.biblioteca_vectores WHERE coleccion = '${COLECCION}' AND revision_pendiente = false) AS filas_general,
         (SELECT count(*)::int FROM public.biblioteca_vectores WHERE coleccion = '${COLECCION}' AND revision_pendiente = false AND es_norma_vigente = true) AS filas_vigente,
         (SELECT count(*)::int FROM public.biblioteca_vectores) AS filas_tabla,
         (SELECT string_agg(indexname || ' ' || indexdef, ' ; ') FROM pg_indexes
            WHERE schemaname = 'public' AND tablename = 'biblioteca_vectores' AND indexdef ILIKE '%using hnsw%') AS indices_hnsw`;

export interface Configuracion { clave: string; descripcion: string; sql: string; ajustes: string[] }

export function configuraciones(topes: number[]): Configuracion[] {
  return [
    { clave: 'rpc', descripcion: 'Función desplegada (buscar_biblioteca_v2 tal como está en la base)', sql: SQL_RPC, ajustes: [] },
    { clave: 'antes', descripcion: 'Cuerpo de main, hnsw.iterative_scan = off', sql: SQL_ANTES, ajustes: ["SET LOCAL hnsw.iterative_scan = 'off'"] },
    ...topes.map((t) => ({
      clave: `despues_${t}`,
      descripcion: `Cuerpo de 20261202000000, relaxed_order, max_scan_tuples = ${t}`,
      sql: SQL_DESPUES,
      ajustes: ["SET LOCAL hnsw.iterative_scan = 'relaxed_order'", `SET LOCAL hnsw.max_scan_tuples = '${t}'`],
    })),
  ];
}

export interface Fila { id: string; materia: string; conteos: Record<string, { general: number; vigente: number }> }
export interface Resumen { promedio: number; menos20: number; menos5: number; vacias: number; minimo: number }

export function resumir(valores: number[]): Resumen {
  const n = valores.length || 1;
  return {
    promedio: Math.round((valores.reduce((a, b) => a + b, 0) / n) * 10) / 10,
    menos20: valores.filter((v) => v < 20).length,
    menos5: valores.filter((v) => v < 5).length,
    vacias: valores.filter((v) => v === 0).length,
    minimo: valores.length ? Math.min(...valores) : 0,
  };
}

/** Valida destino, ref y autorización ANTES de conectar. Devuelve la lista de errores (vacía = se puede seguir). */
export function validarDestino(p: { destino?: string; ref?: string; url?: string; autorizacion?: string }): string[] {
  const e: string[] = [];
  if (p.destino !== 'local' && p.destino !== 'staging' && p.destino !== 'prod') e.push('--destino debe ser local, staging o prod');
  if (!p.ref) e.push('--ref es obligatorio');
  if (!p.url) e.push('DATABASE_URL no está en el entorno');
  if (e.length) return e;
  let partes: string[];
  try {
    const u = new URL(p.url!);
    partes = [u.hostname, decodeURIComponent(u.username)];
  } catch {
    return ['DATABASE_URL no es una URL válida'];
  }
  if (!partes.some((x) => x.includes(p.ref!))) e.push(`DATABASE_URL no apunta a ${p.ref} (host/usuario no lo contienen)`);
  if (p.destino === 'staging' || p.destino === 'prod') {
    if (p.ref !== REFS[p.destino]) e.push(`el ref de ${p.destino} es ${REFS[p.destino]}, no ${p.ref}`);
    const otro = p.destino === 'prod' ? REFS.staging : REFS.prod;
    if (partes.some((x) => x.includes(otro))) e.push(`DATABASE_URL contiene el ref del otro destino (${otro})`);
    if (!p.autorizacion?.trim()) e.push(`--autorizacion es obligatoria para ${p.destino} (autorización escrita del CLO; t958u no la da)`);
  } else if (Object.values(REFS).some((r) => partes.some((x) => x.includes(r)))) {
    e.push('--destino local no puede apuntar a staging ni a producción');
  }
  return e;
}

type Cliente = { query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };

/** Una medición = una transacción de solo lectura que siempre termina en ROLLBACK. */
async function enLectura<T>(c: Cliente, ajustes: string[], f: () => Promise<T>): Promise<T> {
  await c.query('BEGIN TRANSACTION READ ONLY');
  try {
    await c.query(`SET LOCAL statement_timeout = '${TIMEOUT}'`);
    for (const a of ajustes) await c.query(a);
    return await f();
  } finally {
    await c.query('ROLLBACK');
  }
}

export async function medir(c: Cliente, topes: number[]) {
  const estado = await enLectura(c, [], async () => (await c.query(SQL_ESTADO)).rows[0]);
  const bateria = await enLectura(c, [], async () => (await c.query(SQL_BATERIA)).rows as Array<{ id: string; materia: string }>);
  const confs = configuraciones(topes);
  const filas: Fila[] = bateria.map((b) => ({ id: b.id, materia: b.materia, conteos: {} }));
  for (const conf of confs) {
    for (const f of filas) {
      const par: { general: number; vigente: number } = { general: 0, vigente: 0 };
      for (const pool of POOLS) {
        const r = await enLectura(c, conf.ajustes, async () => (await c.query(conf.sql, [f.id, pool.limite, pool.vigente])).rows);
        par[pool.nombre] = r.length;
      }
      f.conteos[conf.clave] = par;
    }
  }
  // Peor caso del «antes»: menor pool vigente (desempate por id). Muestra de latencia y forma del plan en cada configuración.
  const peor = [...filas].sort((a, b) => a.conteos.antes.vigente - b.conteos.antes.vigente || a.id.localeCompare(b.id))[0];
  const latencias: Array<{ clave: string; ms: number; filas: number; nodoSuperior: string }> = [];
  if (peor) {
    for (const conf of confs) {
      const plan = await enLectura(c, conf.ajustes, async () =>
        (await c.query(`EXPLAIN (ANALYZE, FORMAT JSON) ${conf.sql}`, [peor.id, 20, true])).rows[0]);
      const j = (Object.values(plan)[0] as Array<{ Plan: { 'Node Type': string; 'Actual Rows': number }; 'Execution Time': number }>)[0];
      latencias.push({ clave: conf.clave, ms: Math.round(j['Execution Time']), filas: j.Plan['Actual Rows'], nodoSuperior: j.Plan['Node Type'] });
    }
  }
  return { estado, filas, confs, peor, latencias };
}

export function informe(r: Awaited<ReturnType<typeof medir>>, meta: { destino: string; ref: string; autorizacion?: string; fecha: string }): string {
  const l: string[] = [];
  l.push(`# Re-medición M-HNSW · ${meta.fecha}`, '');
  l.push(`**Destino:** ${meta.destino} (\`${meta.ref}\`) · **Autorización:** ${meta.autorizacion?.trim() || '— (local)'}`);
  l.push(`**Método:** scripts/retrieval/remedir-m-hnsw.ts, mismo que docs/retrieval/MEDICION_M_HNSW_2026-11-29.md: ${r.filas.length} consultas, ${POR_MATERIA} por materia visible, semilla \`md5(id || '${SEMILLA}')\`, pools general (…, 25, false) y vigente (…, 20, true), cada medición en \`BEGIN TRANSACTION READ ONLY … ROLLBACK\` con \`statement_timeout = ${TIMEOUT}\`. No se escribió nada en la base.`, '');
  l.push('## Estado de la base', '', '| Campo | Valor |', '|---|---|');
  for (const [k, v] of Object.entries(r.estado)) l.push(`| ${k} | ${v ?? '—'} |`);
  l.push('', '## Llenado de los pools', '');
  l.push('| Configuración | General: promedio | < 20 | Vigente: promedio | < 20 | < 5 | Vacías | Mínimo |', '|---|---:|---:|---:|---:|---:|---:|---:|');
  for (const c of r.confs) {
    const g = resumir(r.filas.map((f) => f.conteos[c.clave].general));
    const v = resumir(r.filas.map((f) => f.conteos[c.clave].vigente));
    l.push(`| ${c.descripcion} | ${g.promedio} | ${g.menos20}/${r.filas.length} | ${v.promedio} | ${v.menos20}/${r.filas.length} | ${v.menos5}/${r.filas.length} | ${v.vacias} | ${v.minimo} |`);
  }
  l.push('', `## Latencia (una muestra, EXPLAIN ANALYZE, pool vigente del peor caso del «antes»: \`${r.peor?.id ?? '—'}\`, ${r.peor?.materia ?? ''})`, '');
  l.push('| Configuración | Tiempo | Filas | Nodo superior del plan |', '|---|---:|---:|---|');
  for (const x of r.latencias) l.push(`| ${x.clave} | ${x.ms} ms | ${x.filas} | ${x.nodoSuperior} |`);
  l.push('', 'En las configuraciones «después» el nodo superior debe ser `Sort`: es el ORDER BY final por distancia sobre el CTE materializado.');
  l.push('El umbral de latencia aceptable lo fija el Auditor; este informe no lo declara.', '');
  l.push('## Detalle por consulta (general / vigente)', '');
  l.push(`| Materia | id | ${r.confs.map((c) => c.clave).join(' | ')} |`, `|---|---|${r.confs.map(() => '---:').join('|')}|`);
  for (const f of r.filas) l.push(`| ${f.materia} | \`${f.id}\` | ${r.confs.map((c) => `${f.conteos[c.clave].general}/${f.conteos[c.clave].vigente}`).join(' | ')} |`);
  return l.join('\n') + '\n';
}

function arg(nombre: string): string | undefined {
  const i = process.argv.indexOf(`--${nombre}`);
  return i === -1 ? undefined : process.argv[i + 1];
}

async function main(): Promise<void> {
  const destino = arg('destino');
  const ref = arg('ref');
  const autorizacion = arg('autorizacion');
  const url = process.env.DATABASE_URL;
  const errores = validarDestino({ destino, ref, url, autorizacion });
  if (errores.length) throw new Error(errores.join('; '));
  const topes = (arg('topes') ?? TOPES_POR_OMISION.join(',')).split(',').map((t) => Number(t.trim()));
  if (topes.some((t) => !Number.isInteger(t) || t < 1)) throw new Error('--topes: enteros positivos separados por comas');
  const fecha = new Date().toISOString().slice(0, 10);
  const salida = arg('salida') ?? `docs/retrieval/REMEDICION_M_HNSW_${fecha}.md`;
  console.log(`Re-medición M-HNSW → ${destino} (${ref}); topes ${topes.join(', ')}; informe ${salida}`);
  if (process.argv.includes('--simular')) { console.log('--simular: no se conecta.'); return; }

  const { Client } = await import('pg');
  const client = new Client({
    connectionString: url,
    ssl: destino === 'local' ? undefined : { rejectUnauthorized: false },
    options: '-c default_transaction_read_only=on',
    application_name: 'remedir-m-hnsw',
  });
  await client.connect();
  try {
    const r = await medir(client, topes);
    writeFileSync(salida, informe(r, { destino: destino!, ref: ref!, autorizacion, fecha }));
    const json = arg('json');
    if (json) writeFileSync(json, JSON.stringify(r, null, 2));
    console.log(`Listo: ${r.filas.length} consultas; informe en ${salida}`);
  } finally {
    await client.end();
  }
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/retrieval/remedir-m-hnsw.ts')) {
  main().catch((e) => { console.error(`ABORTADO: ${e instanceof Error ? e.message : String(e)}`); process.exit(1); });
}

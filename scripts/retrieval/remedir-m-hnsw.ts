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
 * Las consultas en línea son SELECT normales: así se mide el «después» sin aplicar la migración. Para cada configuración (el «antes» como
 * referencia y cada tope) mide además la latencia: al menos MUESTRAS_MINIMAS (5) muestras de EXPLAIN (ANALYZE, FORMAT JSON) sobre las
 * PEORES_POR_OMISION (5) peores consultas del «antes», en orden aleatorio (semilla registrada en el informe), con mediana y peor caso por
 * consulta y global, y verifica que el nodo superior del plan «después» sea un Sort (orden final por distancia). El informe declara si se
 * cumple el umbral del Auditor (UMBRALES): pool vigente 20/20 en las 30 consultas, mediana ≤ 150 ms y peor caso ≤ 500 ms.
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
 *        [--topes 10000,5000] [--muestras 5] [--peores 5] [--semilla-orden <entero>]
 *        [--salida docs/retrieval/REMEDICION_M_HNSW_<fecha>.md] [--json <ruta>] [--simular]
 *   npx tsx scripts/retrieval/remedir-m-hnsw.ts --rpc --etiqueta antes|despues [--comparar <base.json>] --json <ruta> --destino … --ref … --autorizacion …
 *        (v2 y v3 TAL COMO ESTÁN DESPLEGADAS, sin SET LOCAL de prueba: resultados en los dos pools y latencia; con --comparar evalúa el criterio de rollback y sale con código 3)
 *   npx tsx scripts/retrieval/remedir-m-hnsw.ts --decision --destino … --ref … --autorizacion … [--salida docs/retrieval/DECISION_TOPE_M_HNSW_<fecha>.md]
 *        (una sola corrida: recall@20 + latencia con calentamiento, mediana/p95/máximo; topes 10000 y 7500; veredicto y regla del CLO)
 *   npx tsx scripts/retrieval/remedir-m-hnsw.ts --recall --destino … --ref … --autorizacion … --topes 10000,5000 [--salida docs/retrieval/RECALL_M_HNSW_<fecha>.md]
 *        (recall@20 del pool vigente contra la búsqueda exacta, enable_indexscan = off; mismo régimen de solo lectura y autorización)
 */
import { writeFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

export const REFS = { staging: 'aicakncgtuiiuomflkqj', prod: 'thgrhueckkjdutjvcufp' } as const;
export const COLECCION = 'mayalex_normativos';
export const SEMILLA = 'mhnsw';
export const POR_MATERIA = 3;
export const POOLS = [
  { nombre: 'general', limite: 25, vigente: false },
  { nombre: 'vigente', limite: 20, vigente: true },
] as const;
export const TOPES_POR_OMISION = [10000, 5000];
export const TIMEOUT = '60s';
/** Latencia: mínimo de muestras por configuración y consulta, y cuántas de las peores consultas del «antes» se miden. */
export const MUESTRAS_MINIMAS = 5;
export const PEORES_POR_OMISION = 5;
/** Umbral del Auditor DevOps (4-dic-2026): pool vigente lleno (20) en todas las consultas, mediana ≤ 150 ms y peor caso ≤ 500 ms. */
export const UMBRALES = { pool: 20, medianaMs: 150, peorMs: 500 } as const;
/** Tope que fija la migración 20261202000000 (orden del CLO del 4-dic-2026). El veredicto principal del informe es sobre este valor. */
export const TOPE_MIGRACION = 10000;

/** Umbral del Auditor DevOps (4-dic-2026) para la relevancia: recall@20 promedio ≥ 0.95 y ninguna consulta < 0.80. */
export const UMBRAL_RECALL = { promedio: 0.95, minimo: 0.8, k: 20 } as const;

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

/**
 * Búsqueda EXACTA de referencia para el recall: mismos filtros que SQL_ANTES/SQL_DESPUES, ejecutada con `SET LOCAL enable_indexscan = off`
 * (y enable_indexonlyscan / enable_bitmapscan off) para que el planificador no use el índice HNSW. Desempate por id.
 * $1 = id de la fila consulta, $2 = límite, $3 = solo_norma_vigente.
 */
export const SQL_EXACTA = `
  SELECT b.id, 1 - (b.embedding <=> ${QV}) AS similarity
  FROM public.biblioteca_vectores b
  WHERE b.coleccion = '${COLECCION}'
    AND (NOT $3::boolean OR b.es_norma_vigente = true)
    AND b.revision_pendiente = false
  ORDER BY b.embedding <=> ${QV}, b.id
  LIMIT least($2::int, 20)`;
export const AJUSTES_EXACTA = ['SET LOCAL enable_indexscan = off', 'SET LOCAL enable_indexonlyscan = off', 'SET LOCAL enable_bitmapscan = off'];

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

// ───────────────────────────── latencia: muestras, orden aleatorio, mediana y veredicto ─────────────────────────────

export type Rng = () => number;

/** PRNG determinista (mulberry32): la misma semilla da el mismo orden, así el sorteo se puede reproducir y auditar. */
export function mulberry32(semilla: number): Rng {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates sobre una copia: no altera la entrada. */
export function barajar<T>(items: readonly T[], rng: Rng): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Mediana con un decimal; con un número par de valores promedia los dos centrales. Vacío = 0. */
export function mediana(valores: number[]): number {
  if (valores.length === 0) return 0;
  const s = [...valores].sort((x, y) => x - y);
  const m = s.length >> 1;
  const v = s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  return Math.round(v * 10) / 10;
}

/** Las n peores consultas del «antes»: menor pool vigente, desempate por id (determinista). */
export function peoresConsultas(filas: Fila[], n: number): Fila[] {
  return [...filas]
    .sort((a, b) => a.conteos.antes.vigente - b.conteos.antes.vigente || a.id.localeCompare(b.id))
    .slice(0, n);
}

export interface PlanMuestra { fila: Fila; clave: string; muestra: number }

/** Todas las combinaciones (consulta × configuración × muestra) en orden aleatorio, para que el calentamiento de caché no favorezca a nadie. */
export function planMuestras(peores: Fila[], claves: string[], muestras: number, rng: Rng): PlanMuestra[] {
  const todas: PlanMuestra[] = [];
  for (const fila of peores) for (const clave of claves) for (let muestra = 1; muestra <= muestras; muestra++) todas.push({ fila, clave, muestra });
  return barajar(todas, rng);
}

export interface Muestra { clave: string; id: string; materia: string; ms: number; planMs: number; filas: number; nodoSuperior: string; orden: number }
export interface LatenciaConsulta { clave: string; id: string; materia: string; n: number; mediana: number; peor: number }
export interface LatenciaGlobal { clave: string; n: number; mediana: number; peor: number; medianaPlanificacion: number; nodos: string[] }

/** Mediana y peor caso por consulta y global, en el orden de `claves` y `peores` (no en el del sorteo). */
export function resumirLatencias(muestras: Muestra[], claves: string[], peores: Fila[]): { porConsulta: LatenciaConsulta[]; global: LatenciaGlobal[] } {
  const porConsulta: LatenciaConsulta[] = [];
  const global: LatenciaGlobal[] = [];
  for (const clave of claves) {
    const deClave = muestras.filter((m) => m.clave === clave);
    for (const f of peores) {
      const v = deClave.filter((m) => m.id === f.id).map((m) => m.ms);
      porConsulta.push({ clave, id: f.id, materia: f.materia, n: v.length, mediana: mediana(v), peor: v.length ? Math.max(...v) : 0 });
    }
    const todas = deClave.map((m) => m.ms);
    global.push({
      clave, n: todas.length, mediana: mediana(todas), peor: todas.length ? Math.max(...todas) : 0,
      medianaPlanificacion: mediana(deClave.map((m) => m.planMs)), nodos: [...new Set(deClave.map((m) => m.nodoSuperior))].sort(),
    });
  }
  return { porConsulta, global };
}

export interface Veredicto {
  clave: string; poolLleno: number; total: number; mediana: number; peor: number;
  cumplePool: boolean; cumpleMediana: boolean; cumplePeor: boolean; cumple: boolean;
}

/** Aplica UMBRALES a una configuración «después»: pool vigente = 20 en TODAS las consultas, mediana global y peor caso global. */
export function evaluar(filas: Fila[], clave: string, g: LatenciaGlobal): Veredicto {
  const poolLleno = filas.filter((f) => f.conteos[clave].vigente >= UMBRALES.pool).length;
  const cumplePool = filas.length > 0 && poolLleno === filas.length;
  const cumpleMediana = g.n > 0 && g.mediana <= UMBRALES.medianaMs;
  const cumplePeor = g.n > 0 && g.peor <= UMBRALES.peorMs;
  return { clave, poolLleno, total: filas.length, mediana: g.mediana, peor: g.peor, cumplePool, cumpleMediana, cumplePeor, cumple: cumplePool && cumpleMediana && cumplePeor };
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

export interface OpcionesLatencia { muestras?: number; peores?: number; semilla?: number; rng?: Rng }

/** Errores de las opciones de latencia (vacío = válidas). El mínimo de muestras no se puede bajar. */
export function validarOpciones(o: { muestras?: number; peores?: number }): string[] {
  const e: string[] = [];
  if (o.muestras !== undefined && (!Number.isInteger(o.muestras) || o.muestras < MUESTRAS_MINIMAS)) e.push(`--muestras debe ser un entero ≥ ${MUESTRAS_MINIMAS}`);
  if (o.peores !== undefined && (!Number.isInteger(o.peores) || o.peores < 1)) e.push('--peores debe ser un entero ≥ 1');
  return e;
}

export async function medir(c: Cliente, topes: number[], opc: OpcionesLatencia = {}) {
  const muestras = opc.muestras ?? MUESTRAS_MINIMAS;
  const errores = validarOpciones({ muestras, peores: opc.peores });
  if (errores.length) throw new Error(errores.join('; '));
  const semilla = opc.semilla ?? (Date.now() >>> 0);
  const rng = opc.rng ?? mulberry32(semilla);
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
  // Latencia: las N peores consultas del «antes» (menor pool vigente, desempate por id), ≥ 5 muestras por configuración, en orden aleatorio.
  // Se mide el pool vigente (…, 20, true). «rpc» no entra: es la función desplegada, que hoy es la de main. Cada muestra es una
  // transacción READ ONLY que termina en ROLLBACK (EXPLAIN ANALYZE ejecuta la consulta, pero nunca escribe).
  const peores = peoresConsultas(filas, opc.peores ?? PEORES_POR_OMISION);
  const clavesLatencia = confs.filter((x) => x.clave !== 'rpc').map((x) => x.clave);
  const plan = planMuestras(peores, clavesLatencia, muestras, rng);
  const muestrasLatencia: Muestra[] = [];
  let orden = 0;
  for (const p of plan) {
    const conf = confs.find((x) => x.clave === p.clave)!;
    const fila = await enLectura(c, conf.ajustes, async () =>
      (await c.query(`EXPLAIN (ANALYZE, FORMAT JSON) ${conf.sql}`, [p.fila.id, 20, true])).rows[0]);
    const j = (Object.values(fila)[0] as Array<{ Plan: { 'Node Type': string; 'Actual Rows': number }; 'Execution Time': number; 'Planning Time'?: number }>)[0];
    muestrasLatencia.push({
      clave: p.clave, id: p.fila.id, materia: p.fila.materia,
      ms: Math.round(j['Execution Time'] * 10) / 10, planMs: Math.round((j['Planning Time'] ?? 0) * 10) / 10,
      filas: j.Plan['Actual Rows'], nodoSuperior: j.Plan['Node Type'], orden: ++orden,
    });
  }
  const latencia = resumirLatencias(muestrasLatencia, clavesLatencia, peores);
  return { estado, filas, confs, peores, muestrasPorConfiguracion: muestras, semilla, clavesLatencia, muestrasLatencia, latencia };
}

/** recall@k de un resultado aproximado frente al exacto: |intersección| / |exacto| (1 si el exacto está vacío). */
export function recallDe(exactos: readonly string[], hallados: readonly string[]): number {
  if (exactos.length === 0) return 1;
  const h = new Set(hallados);
  return exactos.filter((x) => h.has(x)).length / exactos.length;
}

export interface FilaRecall { id: string; materia: string; exactos: number; recall: Record<string, number> }
export interface ResumenRecall { clave: string; promedio: number; minimo: number; peorId: string; bajo080: number }
export interface VeredictoRecall extends ResumenRecall { cumplePromedio: boolean; cumpleMinimo: boolean; cumple: boolean }

const r4 = (x: number) => Math.round(x * 10000) / 10000;

export function resumirRecall(filas: FilaRecall[], clave: string): ResumenRecall {
  const v = filas.map((f) => f.recall[clave]);
  const minimo = Math.min(...v);
  const peor = filas.find((f) => f.recall[clave] === minimo)!;
  return { clave, promedio: r4(v.reduce((a, b) => a + b, 0) / v.length), minimo: r4(minimo), peorId: peor.id, bajo080: v.filter((x) => x < UMBRAL_RECALL.minimo).length };
}

export function evaluarRecall(filas: FilaRecall[], clave: string): VeredictoRecall {
  const s = resumirRecall(filas, clave);
  const cumplePromedio = s.promedio >= UMBRAL_RECALL.promedio;
  const cumpleMinimo = s.minimo >= UMBRAL_RECALL.minimo;
  return { ...s, cumplePromedio, cumpleMinimo, cumple: cumplePromedio && cumpleMinimo };
}

/**
 * Recall@20 del pool vigente (…, 20, true) para las 30 consultas: ids de «antes» (referencia) y de cada tope contra la búsqueda exacta
 * (SQL_EXACTA con enable_indexscan = off). Todo en BEGIN TRANSACTION READ ONLY … ROLLBACK. Si el plan «exacto» menciona el índice HNSW,
 * aborta: el recall sería engañoso.
 */
export async function medirRecall(c: Cliente, topes: number[]) {
  const estado = await enLectura(c, [], async () => (await c.query(SQL_ESTADO)).rows[0]);
  const bateria = await enLectura(c, [], async () => (await c.query(SQL_BATERIA)).rows as Array<{ id: string; materia: string }>);
  const confs = configuraciones(topes).filter((x) => x.clave !== 'rpc');
  const claves = confs.map((x) => x.clave);
  const filas: FilaRecall[] = [];
  const pool = POOLS.find((p) => p.nombre === 'vigente')!;
  for (const b of bateria) {
    const plan = await enLectura(c, AJUSTES_EXACTA, async () => (await c.query(`EXPLAIN (FORMAT JSON) ${SQL_EXACTA}`, [b.id, pool.limite, pool.vigente])).rows[0]);
    if (/hnsw/i.test(JSON.stringify(plan))) throw new Error(`el plan de la búsqueda exacta usa el índice HNSW (consulta ${b.id}); recall no válido`);
    const exactos = (await enLectura(c, AJUSTES_EXACTA, async () => (await c.query(SQL_EXACTA, [b.id, pool.limite, pool.vigente])).rows)).map((r) => String(r.id));
    const recall: Record<string, number> = {};
    for (const conf of confs) {
      const rows = await enLectura(c, conf.ajustes, async () => (await c.query(conf.sql, [b.id, pool.limite, pool.vigente])).rows);
      recall[conf.clave] = r4(recallDe(exactos, rows.map((r) => String(r.id))));
    }
    filas.push({ id: b.id, materia: b.materia, exactos: exactos.length, recall });
  }
  return { estado, filas, claves };
}

export function informeRecall(r: Awaited<ReturnType<typeof medirRecall>>, meta: { destino: string; ref: string; autorizacion?: string; fecha: string; sha?: string }): string {
  const l: string[] = [];
  l.push(`# Recall@20 M-HNSW · ${meta.fecha}`, '');
  l.push(`**Destino:** ${meta.destino} (\`${meta.ref}\`) · **Autorización:** ${meta.autorizacion?.trim() || '— (local)'}`);
  l.push(`**SHA medido (cabeza del repositorio al ejecutar):** \`${meta.sha ?? 'no disponible'}\``);
  l.push(`**Método:** scripts/retrieval/remedir-m-hnsw.ts \`--recall\`. ${r.filas.length} consultas (misma batería: ${POR_MATERIA} por materia visible, semilla \`md5(id || '${SEMILLA}')\`), pool vigente (…, 20, true). recall@20 = |ids devueltos ∩ ids exactos| / |ids exactos|, con la búsqueda EXACTA como referencia: mismos filtros (\`coleccion\`, \`es_norma_vigente = true\`, \`revision_pendiente = false\`), \`ORDER BY distancia, id\`, ejecutada con \`SET LOCAL enable_indexscan = off\` (además \`enable_indexonlyscan\` y \`enable_bitmapscan\` apagados) y comprobado con EXPLAIN que el plan no menciona el índice HNSW. Cada paso en \`BEGIN TRANSACTION READ ONLY … ROLLBACK\` con \`statement_timeout = ${TIMEOUT}\`. No se escribió nada en la base.`, '');
  l.push('## Estado de la base', '', '| Campo | Valor |', '|---|---|');
  for (const [k, v] of Object.entries(r.estado)) l.push(`| ${k} | ${v ?? '—'} |`);
  l.push('', '## Veredicto frente al umbral del Auditor', '');
  l.push(`Umbral: recall@${UMBRAL_RECALL.k} **promedio ≥ ${UMBRAL_RECALL.promedio}** y **ninguna consulta < ${UMBRAL_RECALL.minimo}**. «antes» es solo referencia (no tiene umbral aplicable).`, '');
  l.push('| Configuración | Promedio | Mínimo | Consultas < 0.80 | Peor consulta | Resultado |', '|---|---:|---:|---:|---|---|');
  const ver = r.claves.map((k) => evaluarRecall(r.filas, k));
  for (const v of ver) {
    const res = v.clave === 'antes' ? 'referencia' : `**${v.cumple ? 'CUMPLE' : 'NO CUMPLE'}**`;
    l.push(`| ${v.clave} | ${v.promedio} ${v.cumplePromedio ? '✔' : '✘'} | ${v.minimo} ${v.cumpleMinimo ? '✔' : '✘'} | ${v.bajo080} | \`${v.peorId}\` | ${res} |`);
  }
  const v5 = ver.find((v) => v.clave === 'despues_5000');
  l.push('');
  if (v5) l.push(`**Con \`hnsw.max_scan_tuples = 5000\`: ${v5.cumple ? 'SE CUMPLE' : 'NO SE CUMPLE'} el umbral de recall del Auditor.**`, '');
  else l.push('No se midió el tope 5000; no hay veredicto.', '');
  l.push('## Recall@20 por consulta', '');
  l.push(`| Materia | id | exactos | ${r.claves.join(' | ')} |`, `|---|---|---:|${r.claves.map(() => '---:').join('|')}|`);
  for (const f of r.filas) l.push(`| ${f.materia} | \`${f.id}\` | ${f.exactos} | ${r.claves.map((k) => f.recall[k]).join(' | ')} |`);
  return l.join('\n') + '\n';
}

// ───────────────────────────── posaplicación (--rpc): las funciones tal como están desplegadas ─────────────────────────────

/** v3 tal cual la llama la aplicación con jurisdicción HN; sin SET LOCAL de prueba. */
export const SQL_RPC3 = `
  SELECT r.id, r.similarity
  FROM public.buscar_biblioteca_v3(${QV}, '${COLECCION}', NULL, $2::int, $3::boolean, 'HN') r`;
export const SQL_ANON_V3 = `SELECT has_function_privilege('anon', 'public.buscar_biblioteca_v3(vector, text, text, integer, boolean, text)', 'EXECUTE') AS anon_v3`;
/** Criterio de rollback del CLO (4-dic-2026): funciones con error, alguna consulta con menos resultados que antes, o p95 > 500 ms. */
export const UMBRAL_POSAPLICACION = { p95Ms: 500 } as const;
export const FUNCIONES_RPC = [
  { clave: 'v2', sql: SQL_RPC },
  { clave: 'v3', sql: SQL_RPC3 },
] as const;
type ClaveRpc = 'v2' | 'v3';

export interface ConteoRpc { id: string; materia: string; conteos: Record<ClaveRpc, { general: number; vigente: number }> }
export interface LatenciaRpc { funcion: ClaveRpc; id: string; materia: string; n: number; mediana: number; p95: number; maximo: number }
export interface GlobalRpc { funcion: ClaveRpc; n: number; mediana: number; p95: number; maximo: number }

export interface VeredictoRpc { rollback: boolean; motivos: string[]; regresiones: string[]; p95: Record<ClaveRpc, number> }

/**
 * Criterio de rollback: (b) alguna consulta devuelve menos resultados que en la línea base (cualquier función y pool) y (c) el p95 global de
 * alguna función supera UMBRAL_POSAPLICACION.p95Ms. El caso (a), función con error, lo cubre la excepción de `medirRpc` (el proceso sale con
 * un código distinto de 0 y de 3).
 */
export function evaluarPosaplicacion(despues: { conteos: ConteoRpc[]; global: GlobalRpc[] }, base?: { conteos: ConteoRpc[] }): VeredictoRpc {
  const regresiones: string[] = [];
  if (base) {
    for (const b of base.conteos) {
      const d = despues.conteos.find((x) => x.id === b.id);
      if (!d) { regresiones.push(`${b.id}: ausente después`); continue; }
      for (const f of ['v2', 'v3'] as const) for (const pool of ['general', 'vigente'] as const) {
        if (d.conteos[f][pool] < b.conteos[f][pool]) regresiones.push(`${b.id} ${f} ${pool}: ${b.conteos[f][pool]} → ${d.conteos[f][pool]}`);
      }
    }
  }
  const p95 = { v2: despues.global.find((g) => g.funcion === 'v2')?.p95 ?? 0, v3: despues.global.find((g) => g.funcion === 'v3')?.p95 ?? 0 };
  const motivos: string[] = [];
  if (regresiones.length) motivos.push(`(b) ${regresiones.length} consulta(s) devuelven menos resultados que antes`);
  for (const f of ['v2', 'v3'] as const) if (p95[f] > UMBRAL_POSAPLICACION.p95Ms) motivos.push(`(c) p95 de ${f} = ${p95[f]} ms > ${UMBRAL_POSAPLICACION.p95Ms} ms`);
  return { rollback: motivos.length > 0, motivos, regresiones, p95 };
}

export interface OpcionesRpc { calentamiento?: number; validas?: number; semilla?: number; rng?: Rng }

/** Solo lectura, READ ONLY … ROLLBACK: cuenta resultados de v2 y v3 en los dos pools y mide su latencia en las 30 consultas, sin SET LOCAL. */
export async function medirRpc(c: Cliente, opc: OpcionesRpc = {}) {
  const calentamiento = opc.calentamiento ?? CALENTAMIENTO;
  const validas = opc.validas ?? MUESTRAS_MINIMAS;
  if (!Number.isInteger(calentamiento) || calentamiento < 0) throw new Error('--calentamiento debe ser un entero ≥ 0');
  if (!Number.isInteger(validas) || validas < MUESTRAS_MINIMAS) throw new Error(`--validas debe ser un entero ≥ ${MUESTRAS_MINIMAS}`);
  const semilla = opc.semilla ?? (Date.now() >>> 0);
  const rng = opc.rng ?? mulberry32(semilla);
  const estado = await enLectura(c, [], async () => ({ ...(await c.query(SQL_ESTADO)).rows[0], ...(await c.query(SQL_ANON_V3)).rows[0] }));
  const bateria = await enLectura(c, [], async () => (await c.query(SQL_BATERIA)).rows as Array<{ id: string; materia: string }>);
  const conteos: ConteoRpc[] = [];
  for (const b of bateria) {
    const fila: ConteoRpc = { id: b.id, materia: b.materia, conteos: { v2: { general: 0, vigente: 0 }, v3: { general: 0, vigente: 0 } } };
    for (const f of FUNCIONES_RPC) for (const pool of POOLS) {
      const r = await enLectura(c, [], async () => (await c.query(f.sql, [b.id, pool.limite, pool.vigente])).rows);
      fila.conteos[f.clave][pool.nombre] = r.length;
    }
    conteos.push(fila);
  }
  const vigente = POOLS.find((p) => p.nombre === 'vigente')!;
  const todas: Array<{ funcion: ClaveRpc; sql: string; id: string }> = [];
  for (const b of bateria) for (const f of FUNCIONES_RPC) for (let i = 0; i < calentamiento + validas; i++) todas.push({ funcion: f.clave, sql: f.sql, id: b.id });
  const vistas = new Map<string, number>();
  const muestras: Array<{ funcion: ClaveRpc; id: string; ms: number; orden: number }> = [];
  let descartadas = 0;
  let orden = 0;
  for (const t of barajar(todas, rng)) {
    orden++;
    const k = `${t.funcion}|${t.id}`;
    const n = (vistas.get(k) ?? 0) + 1;
    vistas.set(k, n);
    const fila = await enLectura(c, [], async () => (await c.query(`EXPLAIN (ANALYZE, FORMAT JSON) ${t.sql}`, [t.id, vigente.limite, vigente.vigente])).rows[0]);
    if (n <= calentamiento) { descartadas++; continue; }
    const j = (Object.values(fila)[0] as Array<{ 'Execution Time': number }>)[0];
    muestras.push({ funcion: t.funcion, id: t.id, ms: Math.round(j['Execution Time'] * 10) / 10, orden });
  }
  const porConsulta: LatenciaRpc[] = FUNCIONES_RPC.flatMap((f) => bateria.map((b) => ({ funcion: f.clave as ClaveRpc, id: b.id, materia: b.materia, ...estadistica(muestras.filter((m) => m.funcion === f.clave && m.id === b.id).map((m) => m.ms)) })));
  const global: GlobalRpc[] = FUNCIONES_RPC.map((f) => ({ funcion: f.clave as ClaveRpc, ...estadistica(muestras.filter((m) => m.funcion === f.clave).map((m) => m.ms)) }));
  return { estado, conteos, calentamiento, validas, descartadas, semilla, muestras: muestras.length, porConsulta, global };
}

export function informeRpc(
  r: Awaited<ReturnType<typeof medirRpc>>,
  meta: { destino: string; ref: string; autorizacion?: string; fecha: string; sha?: string; etiqueta: string },
  veredicto?: VeredictoRpc,
): string {
  const l: string[] = [];
  l.push(`# Medición de las funciones desplegadas (${meta.etiqueta}) · ${meta.fecha}`, '');
  l.push(`**Destino:** ${meta.destino} (\`${meta.ref}\`) · **Autorización:** ${meta.autorizacion?.trim() || '— (local)'}`);
  l.push(`**SHA del script (cabeza del repositorio al ejecutar):** \`${meta.sha ?? 'no disponible'}\``);
  l.push(`**Método:** \`--rpc\`. Llama \`buscar_biblioteca_v2\` y \`buscar_biblioteca_v3\` (jurisdicción HN) tal como están desplegadas, sin \`SET LOCAL\` de prueba, en las ${r.conteos.length} consultas de la batería (misma selección de siempre), pools general (…, 25, false) y vigente (…, 20, true). Latencia: \`Execution Time\` de EXPLAIN (ANALYZE) del pool vigente, ${r.calentamiento} ejecuciones de calentamiento descartadas y ${r.validas} válidas por función y consulta, en orden aleatorio (semilla \`${r.semilla}\`). Todo en \`BEGIN TRANSACTION READ ONLY … ROLLBACK\`. No se escribió nada en la base.`, '');
  l.push('## Estado de la base', '', '| Campo | Valor |', '|---|---|');
  for (const [k, v] of Object.entries(r.estado)) l.push(`| ${k} | ${v ?? '—'} |`);
  l.push('', '## Resumen de resultados devueltos', '', '| Función | Pool | Promedio | Consultas con 20 | Con menos de 20 | Con 0 |', '|---|---|---:|---:|---:|---:|');
  for (const f of ['v2', 'v3'] as const) for (const pool of POOLS) {
    const v = r.conteos.map((x) => x.conteos[f][pool.nombre]);
    l.push(`| ${f} | ${pool.nombre} (límite ${pool.limite}) | ${resumir(v).promedio} | ${v.filter((x) => x >= 20).length}/${v.length} | ${v.filter((x) => x < 20).length} | ${v.filter((x) => x === 0).length} |`);
  }
  l.push('', '## Latencia global (Execution Time, pool vigente)', '', '| Función | Muestras | Mediana | p95 | Máximo |', '|---|---:|---:|---:|---:|');
  for (const g of r.global) l.push(`| ${g.funcion} | ${g.n} | ${g.mediana} ms | ${g.p95} ms | ${g.maximo} ms |`);
  if (veredicto) {
    l.push('', '## Criterio de rollback (CLO, 4-dic-2026)', '');
    l.push('Rollback solo si: (a) las funciones dan error, (b) alguna consulta devuelve menos resultados que antes, o (c) el p95 supera 500 ms.');
    l.push(veredicto.rollback ? `**SE CUMPLE al menos una condición de rollback:** ${veredicto.motivos.join('; ')}.` : '**Ninguna condición de rollback se cumple** (sin error, sin regresión de resultados y p95 ≤ 500 ms).');
    if (veredicto.regresiones.length) l.push('', ...veredicto.regresiones.map((x) => `- ${x}`));
  }
  l.push('', '## Por consulta (resultados general/vigente; latencia: mediana / p95 / máximo)', '');
  l.push('| Materia | id | v2 | v3 | v2 ms | v3 ms |', '|---|---|---:|---:|---|---|');
  for (const c of r.conteos) {
    const a = r.porConsulta.find((x) => x.funcion === 'v2' && x.id === c.id)!;
    const b = r.porConsulta.find((x) => x.funcion === 'v3' && x.id === c.id)!;
    l.push(`| ${c.materia} | \`${c.id}\` | ${c.conteos.v2.general}/${c.conteos.v2.vigente} | ${c.conteos.v3.general}/${c.conteos.v3.vigente} | ${a.mediana} / ${a.p95} / ${a.maximo} | ${b.mediana} / ${b.p95} / ${b.maximo} |`);
  }
  return l.join('\n') + '\n';
}

// ───────────────────────────── decisión del tope (--decision): recall + latencia con calentamiento, p95 ─────────────────────────────

/**
 * Criterio del Auditor DevOps para decidir el tope, FIJADO por el CLO el 4-dic-2026 ANTES de medir (se declara aquí y en el informe):
 *   recall@20 promedio ≥ 0.95, ninguna consulta < 0.80, latencia con mediana ≤ 150 ms y p95 ≤ 500 ms.
 * La mediana y el p95 del veredicto son GLOBALES (todas las muestras válidas de la configuración); el informe muestra además la mediana, el
 * p95 y el máximo por consulta y señala cada consulta cuyo p95 supere el umbral.
 * Regla: si 10 000 cumple todo, se queda 10 000; si no y 7 500 cumple todo, se propone 7 500; si ninguno, solo se reporta.
 */
export const UMBRAL_DECISION = { recallPromedio: 0.95, recallMinimo: 0.8, medianaMs: 150, p95Ms: 500 } as const;
export const TOPES_DECISION = [10000, 7500];
export const CALENTAMIENTO = 2;
export const MUESTRAS_VALIDAS = 20;
export const CONSULTAS_DECISION = 8;
/** Consultas que el CLO pidió medir además de las peores del «antes». */
export const CONSULTAS_EXTRA_DECISION = [
  'OLA12_LJC_2007_01:LEY_JUSTICIA_CONSTITUCIONAL:15',
  'mayalex_normativos:01_PENAL_6a527236_0120_doc_5a51ac3a',
  'mayalex_normativos:01_PENAL_f7ca6d06_0236_doc_7c4872b2',
];

/** Percentil por rango más cercano (nearest-rank): el valor de rango ceil(p·n) de la lista ordenada. Un decimal. Vacío = 0. */
export function percentil(valores: number[], p: number): number {
  if (valores.length === 0) return 0;
  const s = [...valores].sort((x, y) => x - y);
  const rango = Math.min(s.length, Math.max(1, Math.ceil(p * s.length)));
  return Math.round(s[rango - 1] * 10) / 10;
}

/**
 * Consultas de latencia de la decisión: las `peoresN` peores del «antes», las `extras` pedidas por el CLO (si existen en la batería) y, si
 * la unión tiene menos de `total` por solapamiento, las siguientes peores del «antes» hasta completar `total`. Sin repetidas.
 */
export function elegirConsultasDecision(filas: Fila[], extras: string[], peoresN: number, total: number): Fila[] {
  const orden = peoresConsultas(filas, filas.length);
  const elegidas: Fila[] = [];
  const agregar = (f: Fila | undefined) => { if (f && !elegidas.some((x) => x.id === f.id)) elegidas.push(f); };
  orden.slice(0, Math.min(peoresN, total)).forEach(agregar);
  for (const id of extras) agregar(filas.find((f) => f.id === id));
  for (const f of orden) { if (elegidas.length >= total) break; agregar(f); }
  return elegidas;
}

export interface PlanDecision { fila: Fila; clave: string; descartada: boolean; orden: number }

/**
 * Plan de ejecución: (calentamiento + válidas) muestras por consulta y configuración, todas mezcladas al azar. En cada celda
 * (consulta × configuración) las primeras `calentamiento` ejecuciones en ese orden son de calentamiento y se descartan.
 */
export function planDecision(consultas: Fila[], claves: string[], calentamiento: number, validas: number, rng: Rng): PlanDecision[] {
  const todas: Array<{ fila: Fila; clave: string }> = [];
  for (const fila of consultas) for (const clave of claves) for (let i = 0; i < calentamiento + validas; i++) todas.push({ fila, clave });
  const vistas = new Map<string, number>();
  return barajar(todas, rng).map((t, i) => {
    const k = `${t.clave}|${t.fila.id}`;
    const n = (vistas.get(k) ?? 0) + 1;
    vistas.set(k, n);
    return { fila: t.fila, clave: t.clave, descartada: n <= calentamiento, orden: i + 1 };
  });
}

export interface EstadisticaLatencia { n: number; mediana: number; p95: number; maximo: number }
const estadistica = (v: number[]): EstadisticaLatencia => ({ n: v.length, mediana: mediana(v), p95: percentil(v, 0.95), maximo: v.length ? Math.round(Math.max(...v) * 10) / 10 : 0 });

export function resumirDecision(muestras: Muestra[], claves: string[], consultas: Fila[]) {
  const porConsulta = claves.flatMap((clave) => consultas.map((f) => ({ clave, id: f.id, materia: f.materia, ...estadistica(muestras.filter((m) => m.clave === clave && m.id === f.id).map((m) => m.ms)) })));
  const global = claves.map((clave) => ({ clave, ...estadistica(muestras.filter((m) => m.clave === clave).map((m) => m.ms)) }));
  return { porConsulta, global };
}

export interface VeredictoTope {
  clave: string; tope: number; recallPromedio: number; recallMinimo: number; mediana: number; p95: number; maximo: number;
  cumpleRecallPromedio: boolean; cumpleRecallMinimo: boolean; cumpleMediana: boolean; cumpleP95: boolean; cumple: boolean;
}

export function evaluarTope(recall: FilaRecall[], clave: string, g: { mediana: number; p95: number; maximo: number; n: number }): VeredictoTope {
  const rs = resumirRecall(recall, clave);
  const cumpleRecallPromedio = rs.promedio >= UMBRAL_DECISION.recallPromedio;
  const cumpleRecallMinimo = rs.minimo >= UMBRAL_DECISION.recallMinimo;
  const cumpleMediana = g.n > 0 && g.mediana <= UMBRAL_DECISION.medianaMs;
  const cumpleP95 = g.n > 0 && g.p95 <= UMBRAL_DECISION.p95Ms;
  return {
    clave, tope: Number(clave.replace('despues_', '')), recallPromedio: rs.promedio, recallMinimo: rs.minimo, mediana: g.mediana, p95: g.p95, maximo: g.maximo,
    cumpleRecallPromedio, cumpleRecallMinimo, cumpleMediana, cumpleP95, cumple: cumpleRecallPromedio && cumpleRecallMinimo && cumpleMediana && cumpleP95,
  };
}

/** Regla del CLO: se queda el primer tope de `orden` (por omisión 10 000, luego 7 500) que cumple todo; si ninguno, null. */
export function decidirTope(veredictos: VeredictoTope[], orden: number[] = TOPES_DECISION): number | null {
  for (const t of orden) if (veredictos.find((v) => v.tope === t)?.cumple) return t;
  return null;
}

export interface OpcionesDecision { calentamiento?: number; validas?: number; total?: number; extras?: string[]; semilla?: number; rng?: Rng }

/** Una sola corrida: recall@20 (pool vigente) de cada tope contra la exacta + latencia con calentamiento. Todo READ ONLY … ROLLBACK. */
export async function medirDecision(c: Cliente, topes: number[], opc: OpcionesDecision = {}) {
  const calentamiento = opc.calentamiento ?? CALENTAMIENTO;
  const validas = opc.validas ?? MUESTRAS_VALIDAS;
  if (!Number.isInteger(calentamiento) || calentamiento < 0) throw new Error('--calentamiento debe ser un entero ≥ 0');
  if (!Number.isInteger(validas) || validas < MUESTRAS_MINIMAS) throw new Error(`--validas debe ser un entero ≥ ${MUESTRAS_MINIMAS}`);
  const semilla = opc.semilla ?? (Date.now() >>> 0);
  const rng = opc.rng ?? mulberry32(semilla);
  const rec = await medirRecall(c, topes);
  const confs = configuraciones(topes).filter((x) => x.clave !== 'rpc' && x.clave !== 'antes');
  const claves = confs.map((x) => x.clave);
  // Conteo del «antes» (pool vigente) para elegir las peores consultas.
  const antes = configuraciones([]).find((x) => x.clave === 'antes')!;
  const vigente = POOLS.find((p) => p.nombre === 'vigente')!;
  const filas: Fila[] = [];
  for (const f of rec.filas) {
    const r = await enLectura(c, antes.ajustes, async () => (await c.query(antes.sql, [f.id, vigente.limite, vigente.vigente])).rows);
    filas.push({ id: f.id, materia: f.materia, conteos: { antes: { general: 0, vigente: r.length } } });
  }
  const consultas = elegirConsultasDecision(filas, opc.extras ?? CONSULTAS_EXTRA_DECISION, PEORES_POR_OMISION, opc.total ?? CONSULTAS_DECISION);
  const plan = planDecision(consultas, claves, calentamiento, validas, rng);
  const muestras: Muestra[] = [];
  let descartadas = 0;
  for (const p of plan) {
    const conf = confs.find((x) => x.clave === p.clave)!;
    const fila = await enLectura(c, conf.ajustes, async () => (await c.query(`EXPLAIN (ANALYZE, FORMAT JSON) ${conf.sql}`, [p.fila.id, 20, true])).rows[0]);
    if (p.descartada) { descartadas++; continue; }
    const j = (Object.values(fila)[0] as Array<{ Plan: { 'Node Type': string; 'Actual Rows': number }; 'Execution Time': number; 'Planning Time'?: number }>)[0];
    muestras.push({
      clave: p.clave, id: p.fila.id, materia: p.fila.materia, ms: Math.round(j['Execution Time'] * 10) / 10,
      planMs: Math.round((j['Planning Time'] ?? 0) * 10) / 10, filas: j.Plan['Actual Rows'], nodoSuperior: j.Plan['Node Type'], orden: p.orden,
    });
  }
  const latencia = resumirDecision(muestras, claves, consultas);
  const veredictos = claves.map((k) => evaluarTope(rec.filas, k, latencia.global.find((g) => g.clave === k)!));
  return { estado: rec.estado, recall: rec.filas, claves, consultas, calentamiento, validas, descartadas, semilla, muestras, latencia, veredictos, decision: decidirTope(veredictos, topes) };
}

export function informeDecision(r: Awaited<ReturnType<typeof medirDecision>>, meta: { destino: string; ref: string; autorizacion?: string; fecha: string; sha?: string }): string {
  const u = UMBRAL_DECISION;
  const l: string[] = [];
  const marca = (b: boolean) => (b ? '✔' : '✘');
  l.push(`# Decisión del tope hnsw.max_scan_tuples · ${meta.fecha}`, '');
  l.push(`**Destino:** ${meta.destino} (\`${meta.ref}\`) · **Autorización:** ${meta.autorizacion?.trim() || '— (local)'}`);
  l.push(`**SHA medido (cabeza del repositorio al ejecutar):** \`${meta.sha ?? 'no disponible'}\``, '');
  l.push('## Criterio declarado antes de medir (CLO y Auditor DevOps, 4-dic-2026)', '');
  l.push(`- recall@20 del pool vigente \`(…, 20, true)\` en las ${r.recall.length} consultas, contra la búsqueda exacta: **promedio ≥ ${u.recallPromedio}** y **ninguna consulta < ${u.recallMinimo}**.`);
  l.push(`- Latencia (\`Execution Time\` del plan, servidor): **mediana ≤ ${u.medianaMs} ms** y **p95 ≤ ${u.p95Ms} ms**, globales sobre las muestras válidas de cada configuración (p95 por rango más cercano). Se muestran además mediana, p95 y máximo por consulta.`);
  l.push(`- Regla: si ${TOPES_DECISION[0]} cumple todo, se queda ${TOPES_DECISION[0]}; si no y ${TOPES_DECISION[1]} cumple todo, se propone ${TOPES_DECISION[1]}; si ninguno, solo se reporta.`, '');
  l.push('## Método', '');
  l.push(`Una sola corrida de scripts/retrieval/remedir-m-hnsw.ts \`--decision\`, cada paso en \`BEGIN TRANSACTION READ ONLY … ROLLBACK\` con \`statement_timeout = ${TIMEOUT}\`. No se escribió nada en la base.`);
  l.push(`- **Recall:** búsqueda exacta con \`SET LOCAL enable_indexscan = off\` (además \`enable_indexonlyscan\` y \`enable_bitmapscan\`), mismos filtros y desempate por id; el plan se comprobó con EXPLAIN sin mencionar el índice HNSW.`);
  l.push(`- **Latencia:** ${r.consultas.length} consultas × ${r.claves.length} configuraciones × (${r.calentamiento} de calentamiento + ${r.validas} válidas) = ${r.muestras.length + r.descartadas} ejecuciones de EXPLAIN (ANALYZE), todas mezcladas en orden aleatorio (semilla \`${r.semilla}\`). En cada consulta y configuración las primeras ${r.calentamiento} ejecuciones en ese orden son de calentamiento y se descartan (${r.descartadas} descartadas; ${r.muestras.length} válidas).`);
  l.push(`- **Consultas de latencia:** las ${PEORES_POR_OMISION} peores del «antes» (menor pool vigente, desempate por id), más las tres pedidas por el CLO; como estas se solapan con las peores, la unión se completó hasta ${r.consultas.length} con las siguientes peores del «antes».`, '');
  l.push('## Estado de la base', '', '| Campo | Valor |', '|---|---|');
  for (const [k, v] of Object.entries(r.estado)) l.push(`| ${k} | ${v ?? '—'} |`);
  l.push('', '## Veredicto', '');
  l.push('| Tope | recall promedio | recall mínimo | mediana | p95 | máximo | Resultado |', '|---|---:|---:|---:|---:|---:|---|');
  for (const v of r.veredictos) {
    l.push(`| ${v.tope} | ${v.recallPromedio} ${marca(v.cumpleRecallPromedio)} | ${v.recallMinimo} ${marca(v.cumpleRecallMinimo)} | ${v.mediana} ms ${marca(v.cumpleMediana)} | ${v.p95} ms ${marca(v.cumpleP95)} | ${v.maximo} ms | **${v.cumple ? 'CUMPLE' : 'NO CUMPLE'}** |`);
  }
  l.push('');
  if (r.decision === null) l.push('**Decisión según la regla: NINGÚN tope cumple todo el criterio. Solo se reporta; no se propone ningún cambio de tope.**', '');
  else if (r.decision === TOPES_DECISION[0]) l.push(`**Decisión según la regla: ${r.decision} cumple todo el criterio; el tope se queda en ${r.decision}.**`, '');
  else l.push(`**Decisión según la regla: ${TOPES_DECISION[0]} no cumple todo y ${r.decision} sí; se propone ${r.decision}.**`, '');
  const excedidas = r.latencia.porConsulta.filter((x) => x.p95 > u.p95Ms);
  l.push(excedidas.length ? `Consultas cuyo p95 supera ${u.p95Ms} ms: ${excedidas.map((x) => `${x.clave} en \`${x.id}\` (${x.p95} ms)`).join('; ')}.` : `Ninguna consulta, por separado, tiene p95 > ${u.p95Ms} ms.`, '');
  l.push('## Latencia global por configuración', '', '| Configuración | Muestras válidas | Mediana | p95 | Máximo |', '|---|---:|---:|---:|---:|');
  for (const g of r.latencia.global) l.push(`| ${g.clave} | ${g.n} | ${g.mediana} ms | ${g.p95} ms | ${g.maximo} ms |`);
  l.push('', '## Latencia por consulta', '', '| Consulta | Materia | Configuración | Muestras | Mediana | p95 | Máximo |', '|---|---|---|---:|---:|---:|---:|');
  for (const x of r.latencia.porConsulta) l.push(`| \`${x.id}\` | ${x.materia} | ${x.clave} | ${x.n} | ${x.mediana} ms | ${x.p95} ms | ${x.maximo} ms |`);
  l.push('', '## Recall@20 por consulta (pool vigente)', '', `| Materia | id | exactos | ${r.claves.join(' | ')} |`, `|---|---|---:|${r.claves.map(() => '---:').join('|')}|`);
  for (const f of r.recall) l.push(`| ${f.materia} | \`${f.id}\` | ${f.exactos} | ${r.claves.map((k) => f.recall[k]).join(' | ')} |`);
  return l.join('\n') + '\n';
}

export function informe(r: Awaited<ReturnType<typeof medir>>, meta: { destino: string; ref: string; autorizacion?: string; fecha: string; sha?: string }): string {
  const l: string[] = [];
  l.push(`# Re-medición M-HNSW · ${meta.fecha}`, '');
  l.push(`**Destino:** ${meta.destino} (\`${meta.ref}\`) · **Autorización:** ${meta.autorizacion?.trim() || '— (local)'}`);
  l.push(`**SHA medido (cabeza del repositorio al ejecutar):** \`${meta.sha ?? 'no disponible'}\``);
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
  l.push('', `## Latencia (EXPLAIN ANALYZE, tiempo de ejecución en el servidor, pool vigente (…, 20, true))`, '');
  l.push(`**Método:** las ${r.peores.length} peores consultas del «antes» (menor pool vigente, desempate por id), ${r.muestrasPorConfiguracion} muestras por consulta y configuración (${r.muestrasLatencia.length} mediciones en total, en **orden aleatorio**, semilla \`${r.semilla}\`). «antes» entra como referencia; \`rpc\` no, porque es la función desplegada hoy. Cada muestra es una transacción \`READ ONLY\` que termina en \`ROLLBACK\`. El tiempo es el \`Execution Time\` del plan: no incluye la planificación ni la red hasta el cliente (la mediana de planificación va aparte).`, '');
  l.push('### Global por configuración', '', '| Configuración | Muestras | Mediana | Peor caso | Planificación (mediana) | Nodo superior del plan |', '|---|---:|---:|---:|---:|---|');
  for (const g of r.latencia.global) l.push(`| ${g.clave} | ${g.n} | ${g.mediana} ms | ${g.peor} ms | ${g.medianaPlanificacion} ms | ${g.nodos.join(', ')} |`);
  l.push('', 'En las configuraciones «después» el nodo superior debe ser `Sort`: es el ORDER BY final por distancia sobre el CTE materializado.', '');
  l.push('### Por consulta (mediana / peor caso)', '', '| Consulta | Materia | Configuración | Muestras | Mediana | Peor caso |', '|---|---|---|---:|---:|---:|');
  for (const x of r.latencia.porConsulta) l.push(`| \`${x.id}\` | ${x.materia} | ${x.clave} | ${x.n} | ${x.mediana} ms | ${x.peor} ms |`);
  l.push('', `## Veredicto frente al umbral del Auditor`, '');
  l.push(`Umbral: pool vigente de ${UMBRALES.pool}/${UMBRALES.pool} en las ${r.filas.length} consultas, **mediana ≤ ${UMBRALES.medianaMs} ms** y **peor caso ≤ ${UMBRALES.peorMs} ms**. Mediana y peor caso son globales: la mediana de todas las muestras de las ${r.peores.length} peores consultas y la muestra más lenta, para cada configuración.`, '');
  l.push('| Configuración | Pool vigente lleno | Mediana | Peor caso | Resultado |', '|---|---:|---:|---:|---|');
  const veredictos = r.latencia.global.filter((g) => g.clave.startsWith('despues_')).map((g) => evaluar(r.filas, g.clave, g));
  for (const v of veredictos) {
    l.push(`| ${v.clave} | ${v.poolLleno}/${v.total} ${v.cumplePool ? '✔' : '✘'} | ${v.mediana} ms ${v.cumpleMediana ? '✔' : '✘'} | ${v.peor} ms ${v.cumplePeor ? '✔' : '✘'} | **${v.cumple ? 'CUMPLE' : 'NO CUMPLE'}** |`);
  }
  const mig = veredictos.find((v) => v.clave === `despues_${TOPE_MIGRACION}`);
  l.push('');
  if (mig) l.push(`**Con \`hnsw.max_scan_tuples = ${TOPE_MIGRACION}\` (el valor de la migración): ${mig.cumple ? 'SE CUMPLE el umbral del Auditor' : 'NO SE CUMPLE el umbral del Auditor'}.**`, '');
  else l.push(`No se midió el tope ${TOPE_MIGRACION} de la migración; no hay veredicto sobre el valor que se propone aplicar.`, '');
  l.push('## Detalle por consulta (general / vigente)', '');
  l.push(`| Materia | id | ${r.confs.map((c) => c.clave).join(' | ')} |`, `|---|---|${r.confs.map(() => '---:').join('|')}|`);
  for (const f of r.filas) l.push(`| ${f.materia} | \`${f.id}\` | ${r.confs.map((c) => `${f.conteos[c.clave].general}/${f.conteos[c.clave].vigente}`).join(' | ')} |`);
  return l.join('\n') + '\n';
}

function arg(nombre: string): string | undefined {
  const i = process.argv.indexOf(`--${nombre}`);
  return i === -1 ? undefined : process.argv[i + 1];
}

/** SHA de la cabeza del repositorio; añade «+ cambios sin confirmar» si hay archivos rastreados modificados. Nunca falla la medición. */
export function shaCabeza(): string | undefined {
  try {
    const sha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    const sucio = execFileSync('git', ['status', '--porcelain', '--untracked-files=no'], { encoding: 'utf8' }).trim() !== '';
    return sucio ? `${sha} (+ cambios sin confirmar en archivos rastreados)` : sha;
  } catch {
    return undefined;
  }
}

/** Fecha (AAAA-MM-DD) en la hora de Honduras (America/Tegucigalpa, UTC−6, sin horario de verano), no en UTC. */
export function fechaHonduras(ahora: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Tegucigalpa', year: 'numeric', month: '2-digit', day: '2-digit' }).format(ahora);
}

async function main(): Promise<void> {
  const destino = arg('destino');
  const ref = arg('ref');
  const autorizacion = arg('autorizacion');
  const url = process.env.DATABASE_URL;
  const errores = validarDestino({ destino, ref, url, autorizacion });
  if (errores.length) throw new Error(errores.join('; '));
  const decision = process.argv.includes('--decision');
  const rpc = process.argv.includes('--rpc');
  const topes = (arg('topes') ?? (decision ? TOPES_DECISION : TOPES_POR_OMISION).join(',')).split(',').map((t) => Number(t.trim()));
  if (topes.some((t) => !Number.isInteger(t) || t < 1)) throw new Error('--topes: enteros positivos separados por comas');
  const numero = (v: string | undefined) => (v === undefined ? undefined : Number(v));
  const muestras = numero(arg('muestras'));
  const peores = numero(arg('peores'));
  const semilla = numero(arg('semilla-orden'));
  const erroresOpc = validarOpciones({ muestras, peores });
  if (semilla !== undefined && !Number.isInteger(semilla)) erroresOpc.push('--semilla-orden debe ser un entero');
  if (erroresOpc.length) throw new Error(erroresOpc.join('; '));
  const fecha = fechaHonduras();
  const recall = process.argv.includes('--recall');
  const salida = arg('salida') ?? (rpc ? `docs/retrieval/MEDICION_RPC_M_HNSW_${arg('etiqueta') ?? 'despues'}_${fecha}.md` : decision ? `docs/retrieval/DECISION_TOPE_M_HNSW_${fecha}.md` : recall ? `docs/retrieval/RECALL_M_HNSW_${fecha}.md` : `docs/retrieval/REMEDICION_M_HNSW_${fecha}.md`);
  console.log(`Re-medición M-HNSW → ${destino} (${ref}); topes ${topes.join(', ')}; muestras ${muestras ?? MUESTRAS_MINIMAS}; peores ${peores ?? PEORES_POR_OMISION}; informe ${salida}`);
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
    if (rpc) {
      const rm = await medirRpc(client, { calentamiento: numero(arg('calentamiento')), validas: numero(arg('validas')), semilla });
      const basePath = arg('comparar');
      const base = basePath ? (JSON.parse(readFileSync(basePath, 'utf8')) as { conteos: ConteoRpc[] }) : undefined;
      const veredicto = evaluarPosaplicacion(rm, base);
      writeFileSync(salida, informeRpc(rm, { destino: destino!, ref: ref!, autorizacion, fecha, sha: shaCabeza(), etiqueta: arg('etiqueta') ?? 'despues' }, basePath ? veredicto : undefined));
      const jm = arg('json');
      if (jm) writeFileSync(jm, JSON.stringify(rm, null, 2));
      console.log(`Listo (rpc): ${rm.conteos.length} consultas; v2 p95 ${veredicto.p95.v2} ms, v3 p95 ${veredicto.p95.v3} ms; informe en ${salida}`);
      if (basePath) { console.log(veredicto.rollback ? `ROLLBACK_INDICADO: ${veredicto.motivos.join('; ')}` : 'SIN_CONDICION_DE_ROLLBACK'); if (veredicto.rollback) process.exitCode = 3; }
      return;
    }
    if (decision) {
      const rd = await medirDecision(client, topes, { semilla });
      writeFileSync(salida, informeDecision(rd, { destino: destino!, ref: ref!, autorizacion, fecha, sha: shaCabeza() }));
      const jd = arg('json');
      if (jd) writeFileSync(jd, JSON.stringify(rd, null, 2));
      console.log(`Listo (decisión): ${rd.consultas.length} consultas de latencia, ${rd.muestras.length} muestras válidas; decisión ${rd.decision ?? 'ninguno cumple'}; informe en ${salida}`);
      return;
    }
    if (recall) {
      const rr = await medirRecall(client, topes);
      writeFileSync(salida, informeRecall(rr, { destino: destino!, ref: ref!, autorizacion, fecha, sha: shaCabeza() }));
      const jr = arg('json');
      if (jr) writeFileSync(jr, JSON.stringify(rr, null, 2));
      console.log(`Listo (recall): ${rr.filas.length} consultas; informe en ${salida}`);
      return;
    }
    const r = await medir(client, topes, { muestras, peores, semilla });
    writeFileSync(salida, informe(r, { destino: destino!, ref: ref!, autorizacion, fecha, sha: shaCabeza() }));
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

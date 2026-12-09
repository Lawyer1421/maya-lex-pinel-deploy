/**
 * scripts/retrieval/remedir-m-hnsw.ts: salvaguardas de destino, solo lectura y fidelidad al método del 29-nov y a la migración
 * 20261202000000. Se ejecuta `medir` de punta a punta contra PGlite (sin pgvector: `vector` mínimo como en tests/sql/*), registrando
 * cada sentencia enviada.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import {
  validarDestino, medir, informe, medirRpc, informeRpc, evaluarPosaplicacion, SQL_RPC3, UMBRAL_POSAPLICACION, type ConteoRpc, medirDecision, informeDecision, percentil, elegirConsultasDecision, planDecision, evaluarTope, decidirTope, resumirDecision, fechaHonduras, UMBRAL_DECISION, TOPES_DECISION, CALENTAMIENTO, MUESTRAS_VALIDAS, CONSULTAS_DECISION, CONSULTAS_EXTRA_DECISION, medirRecall, informeRecall, recallDe, resumirRecall, evaluarRecall, SQL_EXACTA, AJUSTES_EXACTA, UMBRAL_RECALL, resumir, configuraciones, REFS, SQL_ANTES, SQL_DESPUES, SQL_RPC, SQL_BATERIA, SQL_ESTADO, POOLS,
  mulberry32, barajar, mediana, peoresConsultas, planMuestras, resumirLatencias, evaluar, validarOpciones,
  UMBRALES, MUESTRAS_MINIMAS, PEORES_POR_OMISION, TOPES_POR_OMISION, TOPE_MIGRACION,
  type Fila, type Muestra, type LatenciaGlobal, type FilaRecall,
} from '../scripts/retrieval/remedir-m-hnsw';

const MIGRACION = readFileSync(resolve(__dirname, '../supabase/migrations/20261202000000_m_hnsw_iterative_scan.sql'), 'utf8').replace(/\r\n/g, '\n');
const V2_ORIG = readFileSync(resolve(__dirname, '../supabase/migrations/20260925055249_revision_pendiente_instrumentos.sql'), 'utf8').replace(/\r\n/g, '\n');

describe('validarDestino', () => {
  const local = 'postgres://postgres:x@localhost:5432/volcado';
  const stg = `postgres://postgres.${REFS.staging}:x@aws-0-us-east-1.pooler.supabase.com:6543/postgres`;
  const prod = `postgres://postgres.${REFS.prod}:x@aws-0-us-east-1.pooler.supabase.com:6543/postgres`;

  it('acepta un volcado local', () => {
    expect(validarDestino({ destino: 'local', ref: 'localhost', url: local })).toEqual([]);
  });
  it('exige --ref, --destino y DATABASE_URL', () => {
    expect(validarDestino({ destino: 'local', url: local })).toContain('--ref es obligatorio');
    expect(validarDestino({ ref: 'x', url: local })[0]).toMatch(/--destino/);
    expect(validarDestino({ destino: 'local', ref: 'x' })).toContain('DATABASE_URL no está en el entorno');
  });
  it('staging y producción exigen autorización escrita', () => {
    expect(validarDestino({ destino: 'staging', ref: REFS.staging, url: stg }).join()).toMatch(/--autorizacion es obligatoria/);
    expect(validarDestino({ destino: 'prod', ref: REFS.prod, url: prod }).join()).toMatch(/--autorizacion es obligatoria/);
    expect(validarDestino({ destino: 'staging', ref: REFS.staging, url: stg, autorizacion: 'mensaje X del CLO' })).toEqual([]);
  });
  it('rechaza refs cruzados y «local» apuntando a una base real', () => {
    expect(validarDestino({ destino: 'prod', ref: REFS.prod, url: stg, autorizacion: 'x' }).join()).toMatch(/no apunta/);
    expect(validarDestino({ destino: 'staging', ref: REFS.prod, url: prod, autorizacion: 'x' }).join()).toMatch(/el ref de staging/);
    expect(validarDestino({ destino: 'local', ref: REFS.prod, url: prod }).join()).toMatch(/local no puede apuntar/);
  });
});

describe('texto del script', () => {
  const todo = [SQL_ANTES, SQL_DESPUES, SQL_RPC, SQL_BATERIA, SQL_ESTADO].join('\n');

  it('no contiene ninguna sentencia de escritura', () => {
    expect(todo).not.toMatch(/\b(insert|update|delete|truncate|alter|create|drop|grant|revoke|vacuum|reindex|copy)\b/i);
  });
  it('reproduce el método del 29-nov: semilla, 3 por materia, dos pools (25,false) y (20,true)', () => {
    expect(SQL_BATERIA).toMatch(/md5\(id \|\| 'mhnsw'\)/);
    expect(SQL_BATERIA).toMatch(/rn <= 3/);
    expect(SQL_BATERIA).toMatch(/revision_pendiente = false/);
    expect(POOLS).toEqual([{ nombre: 'general', limite: 25, vigente: false }, { nombre: 'vigente', limite: 20, vigente: true }]);
  });
  it('el «antes» y el «después» en línea llevan los mismos filtros, tope y orden que las funciones', () => {
    for (const s of [SQL_ANTES, SQL_DESPUES]) {
      expect(s).toMatch(/b\.revision_pendiente = false/);
      expect(s).toMatch(/b\.es_norma_vigente = true/);
      expect(s).toMatch(/LIMIT least\(\$2::int, 20\)/);
    }
    expect(SQL_DESPUES).toMatch(/AS MATERIALIZED/);
    expect(SQL_DESPUES).toMatch(/ORDER BY c\.distancia \+ 0, c\.id/);
    expect(MIGRACION).toMatch(/ORDER BY c\.distancia \+ 0, c\.id/);
    expect(V2_ORIG).toMatch(/ORDER BY b\.embedding <=> query_embedding\n\s+LIMIT least\(limite, 20\)/);
  });
  it('el vector de consulta va como subconsulta escalar (permite el índice), nunca como JOIN', () => {
    for (const s of [SQL_ANTES, SQL_DESPUES]) {
      expect(s).toMatch(/ORDER BY b\.embedding <=> \(SELECT embedding FROM public\.biblioteca_vectores WHERE id = \$1\)/);
      expect(s).not.toMatch(/\bJOIN\b|biblioteca_vectores b,/i);
    }
  });
  it('«antes» apaga el recorrido iterativo y «después» mide cada tope candidato', () => {
    const c = configuraciones([10000, 5000]);
    expect(c.map((x) => x.clave)).toEqual(['rpc', 'antes', 'despues_10000', 'despues_5000']);
    expect(c[1].ajustes).toEqual(["SET LOCAL hnsw.iterative_scan = 'off'"]);
    expect(c[3].ajustes).toEqual(["SET LOCAL hnsw.iterative_scan = 'relaxed_order'", "SET LOCAL hnsw.max_scan_tuples = '5000'"]);
  });
  it('resumir', () => {
    expect(resumir([20, 0, 3, 20])).toEqual({ promedio: 10.8, menos20: 2, menos5: 2, vacias: 1, minimo: 0 });
  });
  it('el tope por omisión es el de la migración (10 000) y 5 000; el de 20 000 ya no se mide por omisión', () => {
    expect(TOPES_POR_OMISION).toEqual([10000, 5000]);
    expect(TOPE_MIGRACION).toBe(10000);
    const topes = [...MIGRACION.matchAll(/SET hnsw\.max_scan_tuples = '(\d+)'/g)].map((m) => Number(m[1]));
    expect(topes).toEqual([TOPE_MIGRACION]); // C.3.1: la migración configura solo buscar_biblioteca_v3
    expect(MIGRACION).toMatch(/'hnsw\.iterative_scan=relaxed_order', 'hnsw\.max_scan_tuples=10000'/);
    expect(MIGRACION).not.toMatch(/max_scan_tuples\s*=\s*'?20000/);
  });
  it('umbral del Auditor y mínimos de latencia', () => {
    expect(UMBRALES).toEqual({ pool: 20, medianaMs: 150, peorMs: 500 });
    expect(MUESTRAS_MINIMAS).toBe(5);
    expect(PEORES_POR_OMISION).toBe(5);
  });
});

/** Fila de la batería con el pool vigente indicado para cada configuración. */
const fila = (id: string, materia: string, antes: number, extra: Record<string, number> = {}): Fila => ({
  id, materia,
  conteos: { antes: { general: 20, vigente: antes }, ...Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, { general: 20, vigente: v }])) },
});
const muestra = (clave: string, id: string, ms: number, planMs = 1, nodoSuperior = 'Sort'): Muestra => ({ clave, id, materia: 'm', ms, planMs, filas: 20, nodoSuperior, orden: 0 });

describe('latencia: orden aleatorio, mediana, peor caso y veredicto', () => {
  it('mulberry32 es determinista y devuelve valores en [0, 1)', () => {
    const a = mulberry32(42), b = mulberry32(42), c = mulberry32(43);
    const sa = Array.from({ length: 20 }, () => a()), sb = Array.from({ length: 20 }, () => b()), sc = Array.from({ length: 20 }, () => c());
    expect(sa).toEqual(sb);
    expect(sa).not.toEqual(sc);
    for (const v of sa) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); }
  });

  it('barajar devuelve una permutación sin alterar la entrada, reproducible con la misma semilla', () => {
    const entrada = Array.from({ length: 30 }, (_, i) => i);
    const copia = [...entrada];
    const x = barajar(entrada, mulberry32(7));
    expect(entrada).toEqual(copia);
    expect([...x].sort((p, q) => p - q)).toEqual(entrada);
    expect(x).not.toEqual(entrada);
    expect(barajar(entrada, mulberry32(7))).toEqual(x);
    expect(barajar(entrada, mulberry32(8))).not.toEqual(x);
  });

  it('mediana: impar, par (promedia los centrales), un decimal y vacío', () => {
    expect(mediana([5, 1, 9])).toBe(5);
    expect(mediana([4, 1, 3, 2])).toBe(2.5);
    expect(mediana([1, 2, 2, 100, 1000])).toBe(2);
    expect(mediana([1.04, 1.06])).toBe(1.1);
    expect(mediana([])).toBe(0);
  });

  it('peoresConsultas ordena por pool vigente del «antes» y desempata por id', () => {
    const filas = [fila('b', 'm', 0), fila('a', 'm', 0), fila('c', 'm', 20), fila('d', 'm', 3), fila('e', 'm', 12)];
    expect(peoresConsultas(filas, 3).map((f) => f.id)).toEqual(['a', 'b', 'd']);
    expect(peoresConsultas(filas, 99)).toHaveLength(5);
  });

  it('planMuestras: cada consulta × configuración × muestra aparece una vez, en orden barajado y reproducible', () => {
    const peores = ['p1', 'p2', 'p3'].map((id) => fila(id, 'm', 0));
    const claves = ['antes', 'despues_10000', 'despues_5000'];
    const plan = planMuestras(peores, claves, 5, mulberry32(1));
    expect(plan).toHaveLength(3 * 3 * 5);
    for (const f of peores) for (const k of claves) {
      expect(plan.filter((p) => p.fila.id === f.id && p.clave === k).map((p) => p.muestra).sort()).toEqual([1, 2, 3, 4, 5]);
    }
    const ordenado = [...plan].sort((a, b) => a.fila.id.localeCompare(b.fila.id) || claves.indexOf(a.clave) - claves.indexOf(b.clave) || a.muestra - b.muestra);
    expect(plan.map((p) => `${p.fila.id}${p.clave}${p.muestra}`)).not.toEqual(ordenado.map((p) => `${p.fila.id}${p.clave}${p.muestra}`));
    expect(planMuestras(peores, claves, 5, mulberry32(1)).map((p) => `${p.fila.id}${p.clave}${p.muestra}`)).toEqual(plan.map((p) => `${p.fila.id}${p.clave}${p.muestra}`));
  });

  it('resumirLatencias: mediana y peor caso por consulta y global, en el orden de claves y consultas', () => {
    const peores = [fila('p1', 'M1', 0), fila('p2', 'M2', 0)];
    const ms: Muestra[] = [
      muestra('despues_10000', 'p1', 10, 2), muestra('despues_10000', 'p1', 30, 4), muestra('despues_10000', 'p1', 20, 6),
      muestra('despues_10000', 'p2', 100, 1), muestra('despues_10000', 'p2', 50, 1), muestra('despues_10000', 'p2', 200, 1),
      muestra('antes', 'p1', 1, 1, 'Limit'), muestra('antes', 'p2', 3, 1, 'Limit'),
    ];
    const r = resumirLatencias(ms, ['antes', 'despues_10000'], peores);
    expect(r.porConsulta.map((x) => [x.clave, x.id, x.n, x.mediana, x.peor])).toEqual([
      ['antes', 'p1', 1, 1, 1], ['antes', 'p2', 1, 3, 3],
      ['despues_10000', 'p1', 3, 20, 30], ['despues_10000', 'p2', 3, 100, 200],
    ]);
    const g = r.global.find((x) => x.clave === 'despues_10000')!;
    expect([g.n, g.mediana, g.peor, g.medianaPlanificacion, g.nodos]).toEqual([6, 40, 200, 1.5, ['Sort']]);
    expect(r.global.find((x) => x.clave === 'antes')!.nodos).toEqual(['Limit']);
  });

  it('evaluar: cumple solo si el pool vigente llena 20 en TODAS las consultas, mediana ≤ 150 y peor ≤ 500', () => {
    const llenas = [fila('a', 'm', 0, { despues_10000: 20 }), fila('b', 'm', 0, { despues_10000: 20 })];
    const g = (mediana: number, peor: number): LatenciaGlobal => ({ clave: 'despues_10000', n: 25, mediana, peor, medianaPlanificacion: 1, nodos: ['Sort'] });
    expect(evaluar(llenas, 'despues_10000', g(150, 500))).toMatchObject({ cumple: true, poolLleno: 2, total: 2 });
    expect(evaluar(llenas, 'despues_10000', g(150.1, 500))).toMatchObject({ cumple: false, cumpleMediana: false, cumplePeor: true, cumplePool: true });
    expect(evaluar(llenas, 'despues_10000', g(10, 500.1))).toMatchObject({ cumple: false, cumplePeor: false, cumpleMediana: true });
    const unaCorta = [fila('a', 'm', 0, { despues_10000: 20 }), fila('b', 'm', 0, { despues_10000: 19 })];
    expect(evaluar(unaCorta, 'despues_10000', g(10, 10))).toMatchObject({ cumple: false, cumplePool: false, poolLleno: 1, total: 2 });
    expect(evaluar([], 'despues_10000', g(10, 10)).cumple).toBe(false);
    expect(evaluar(llenas, 'despues_10000', { ...g(0, 0), n: 0 }).cumple).toBe(false);
  });

  it('validarOpciones: el mínimo de 5 muestras no se puede bajar', () => {
    expect(validarOpciones({})).toEqual([]);
    expect(validarOpciones({ muestras: 5, peores: 5 })).toEqual([]);
    expect(validarOpciones({ muestras: 4 }).join()).toMatch(/--muestras debe ser un entero ≥ 5/);
    expect(validarOpciones({ muestras: 5.5 }).join()).toMatch(/--muestras/);
    expect(validarOpciones({ peores: 0 }).join()).toMatch(/--peores/);
  });
});

describe('recall@20 contra la búsqueda exacta', () => {
  const f = (id: string, r5: number, r10: number): FilaRecall => ({ id, materia: 'm', exactos: 20, recall: { despues_5000: r5, despues_10000: r10 } });

  it('umbral del Auditor: promedio ≥ 0.95 y mínimo ≥ 0.80', () => {
    expect(UMBRAL_RECALL).toEqual({ promedio: 0.95, minimo: 0.8, k: 20 });
  });
  it('la búsqueda exacta lleva los mismos filtros, desempata por id y apaga los recorridos por índice', () => {
    expect(SQL_EXACTA).toMatch(/es_norma_vigente = true/);
    expect(SQL_EXACTA).toMatch(/revision_pendiente = false/);
    expect(SQL_EXACTA).toContain('<=> (SELECT embedding FROM public.biblioteca_vectores WHERE id = $1), b.id');
    expect(SQL_EXACTA).not.toMatch(/hnsw/i);
    expect(AJUSTES_EXACTA).toContain('SET LOCAL enable_indexscan = off');
  });
  it('recallDe: intersección sobre los exactos; vacío exacto = 1', () => {
    expect(recallDe(['a', 'b', 'c', 'd'], ['a', 'b', 'x', 'y'])).toBe(0.5);
    expect(recallDe(['a', 'b'], ['b', 'a'])).toBe(1);
    expect(recallDe(['a', 'b'], [])).toBe(0);
    expect(recallDe([], ['a'])).toBe(1);
  });
  it('resumirRecall y evaluarRecall: cumple solo con promedio ≥ 0.95 Y mínimo ≥ 0.80', () => {
    const buenas = [f('a', 1, 1), f('b', 0.9, 1), f('c', 1, 1), f('d', 1, 1)];
    expect(resumirRecall(buenas, 'despues_5000')).toMatchObject({ promedio: 0.975, minimo: 0.9, peorId: 'b', bajo080: 0 });
    expect(evaluarRecall(buenas, 'despues_5000').cumple).toBe(true);
    const unaBaja = [f('a', 1, 1), f('b', 0.75, 1), f('c', 1, 1), f('d', 1, 1), f('e', 1, 1), f('g', 1, 1), f('h', 1, 1), f('i', 1, 1), f('j', 1, 1), f('k', 1, 1)];
    expect(evaluarRecall(unaBaja, 'despues_5000')).toMatchObject({ cumplePromedio: true, cumpleMinimo: false, cumple: false, bajo080: 1 });
    const promBajo = [f('a', 0.9, 1), f('b', 0.9, 1), f('c', 0.9, 1)];
    expect(evaluarRecall(promBajo, 'despues_5000')).toMatchObject({ cumplePromedio: false, cumpleMinimo: true, cumple: false });
  });
  it('aborta si el plan «exacto» usa el índice HNSW (no entrega un recall engañoso)', async () => {
    const cliente = {
      query: async (sql: string) => {
        if (/^EXPLAIN/.test(sql)) return { rows: [{ 'QUERY PLAN': [{ Plan: { 'Index Name': 'idx_biblio_hnsw' } }] }] };
        if (sql.includes('FROM c WHERE rn')) return { rows: [{ id: 'x', materia: 'm' }] };
        return { rows: [{}] };
      },
    };
    await expect(medirRecall(cliente, [5000])).rejects.toThrow(/usa el índice HNSW/);
  });
});

describe('decisión del tope: percentil, calentamiento, regla', () => {
  const filas = (n: number): Fila[] => Array.from({ length: n }, (_, i) => ({ id: 'q' + String(i).padStart(2, '0'), materia: 'm', conteos: { antes: { general: 20, vigente: i } } }));
  const rec = (r10: number[], r75: number[]): FilaRecall[] => r10.map((x, i) => ({ id: 'q' + i, materia: 'm', exactos: 20, recall: { despues_10000: x, despues_7500: r75[i] } }));
  const bueno = { n: 160, mediana: 5, p95: 40, maximo: 700 };

  it('umbral y constantes declarados: recall 0.95/0.80, mediana 150, p95 500; 2 de calentamiento, 20 válidas, 8 consultas, topes 10000 y 7500', () => {
    expect(UMBRAL_DECISION).toEqual({ recallPromedio: 0.95, recallMinimo: 0.8, medianaMs: 150, p95Ms: 500 });
    expect([CALENTAMIENTO, MUESTRAS_VALIDAS, CONSULTAS_DECISION, TOPES_DECISION]).toEqual([2, 20, 8, [10000, 7500]]);
    expect(CONSULTAS_EXTRA_DECISION).toHaveLength(3);
  });
  it('percentil por rango más cercano', () => {
    const v = Array.from({ length: 20 }, (_, i) => i + 1);
    expect(percentil(v, 0.95)).toBe(19);
    expect(percentil(v, 1)).toBe(20);
    expect(percentil([5], 0.95)).toBe(5);
    expect(percentil([], 0.95)).toBe(0);
    expect(percentil([30, 10, 20], 0.5)).toBe(20);
  });
  it('elegirConsultasDecision: peores + extras sin repetir y, si se solapan, completa con las siguientes peores hasta el total', () => {
    const f = filas(12);
    const e = elegirConsultasDecision(f, ['q01', 'q09', 'q03'], 5, 8);
    expect(e.map((x) => x.id)).toEqual(['q00', 'q01', 'q02', 'q03', 'q04', 'q09', 'q05', 'q06']);
    expect(elegirConsultasDecision(f, ['nope'], 5, 5).map((x) => x.id)).toEqual(['q00', 'q01', 'q02', 'q03', 'q04']);
  });
  it('planDecision: (2 + 20) ejecuciones por consulta y configuración; exactamente 2 de calentamiento en cada celda; reproducible', () => {
    const cs = filas(3);
    const a = planDecision(cs, ['despues_10000', 'despues_7500'], 2, 20, mulberry32(7));
    expect(a).toHaveLength(3 * 2 * 22);
    expect(a.map((x) => x.orden)).toEqual(Array.from({ length: 132 }, (_, i) => i + 1));
    for (const c of cs) for (const k of ['despues_10000', 'despues_7500']) {
      const celda = a.filter((x) => x.fila.id === c.id && x.clave === k);
      expect(celda).toHaveLength(22);
      expect(celda.filter((x) => x.descartada)).toHaveLength(2);
      expect(celda.slice(0, 2).every((x) => x.descartada)).toBe(true);
    }
    expect(planDecision(cs, ['despues_10000', 'despues_7500'], 2, 20, mulberry32(7)).map((x) => x.fila.id + x.clave)).toEqual(a.map((x) => x.fila.id + x.clave));
  });
  it('resumirDecision: mediana, p95 y máximo por consulta y global', () => {
    const cs = filas(2);
    const m = (id: string, ms: number): Muestra => ({ clave: 'despues_10000', id, materia: 'm', ms, planMs: 0, filas: 20, nodoSuperior: 'Sort', orden: 1 });
    const s = resumirDecision([...Array.from({ length: 20 }, (_, i) => m('q00', i + 1)), m('q01', 100)], ['despues_10000'], cs);
    expect(s.porConsulta[0]).toMatchObject({ id: 'q00', n: 20, mediana: 10.5, p95: 19, maximo: 20 });
    expect(s.porConsulta[1]).toMatchObject({ id: 'q01', n: 1, mediana: 100, p95: 100, maximo: 100 });
    expect(s.global[0]).toMatchObject({ n: 21, maximo: 100 });
  });
  it('evaluarTope exige recall promedio, recall mínimo, mediana y p95 (el máximo NO decide)', () => {
    const ok = Array.from({ length: 10 }, () => 1);
    expect(evaluarTope(rec(ok, ok), 'despues_10000', bueno).cumple).toBe(true);
    const bajo = [...ok.slice(1), 0.75];
    expect(evaluarTope(rec(bajo, ok), 'despues_10000', bueno)).toMatchObject({ cumpleRecallPromedio: true, cumpleRecallMinimo: false, cumple: false });
    expect(evaluarTope(rec(ok, ok), 'despues_10000', { ...bueno, p95: 501 })).toMatchObject({ cumpleP95: false, cumple: false });
    expect(evaluarTope(rec(ok, ok), 'despues_10000', { ...bueno, mediana: 151 })).toMatchObject({ cumpleMediana: false, cumple: false });
    expect(evaluarTope(rec(ok, ok), 'despues_10000', { ...bueno, n: 0 }).cumple).toBe(false);
  });
  it('decidirTope: 10000 si cumple; si no y 7500 cumple, 7500; si ninguno, null', () => {
    const ok = Array.from({ length: 10 }, () => 1);
    const mala = [...ok.slice(1), 0.5];
    const lento = { ...bueno, p95: 900 };
    const v = (r10: number[], r75: number[], g10 = bueno, g75 = bueno) => [evaluarTope(rec(r10, r75), 'despues_10000', g10), evaluarTope(rec(r10, r75), 'despues_7500', g75)];
    expect(decidirTope(v(ok, ok))).toBe(10000);
    expect(decidirTope(v(ok, ok, lento))).toBe(7500);
    expect(decidirTope(v(mala, ok))).toBe(7500);
    expect(decidirTope(v(ok, ok, lento, lento))).toBeNull();
    expect(decidirTope(v(mala, mala))).toBeNull();
  });
  it('fechaHonduras usa UTC−6: las 02:00 UTC del 5-dic siguen siendo el 4-dic', () => {
    expect(fechaHonduras(new Date('2026-12-05T02:00:00Z'))).toBe('2026-12-04');
    expect(fechaHonduras(new Date('2026-12-05T06:00:00Z'))).toBe('2026-12-05');
  });
});

describe('posaplicación: criterio de rollback del CLO', () => {
  const c = (id: string, v2: [number, number], v3: [number, number]): ConteoRpc => ({ id, materia: 'm', conteos: { v2: { general: v2[0], vigente: v2[1] }, v3: { general: v3[0], vigente: v3[1] } } });
  const base = { conteos: [c('a', [20, 5], [20, 5]), c('b', [18, 0], [18, 0])] };
  const g = (p2: number, p3: number) => [{ funcion: 'v2' as const, n: 10, mediana: 5, p95: p2, maximo: p2 }, { funcion: 'v3' as const, n: 10, mediana: 5, p95: p3, maximo: p3 }];
  it('umbral p95 500 ms', () => { expect(UMBRAL_POSAPLICACION.p95Ms).toBe(500); });
  it('sin regresión y p95 ≤ 500: no hay rollback', () => {
    const v = evaluarPosaplicacion({ conteos: [c('a', [20, 20], [20, 20]), c('b', [20, 20], [20, 20])], global: g(40, 500) }, base);
    expect(v).toMatchObject({ rollback: false, motivos: [], regresiones: [] });
  });
  it('(b) una consulta con menos resultados que antes (cualquier función y pool) indica rollback', () => {
    const v = evaluarPosaplicacion({ conteos: [c('a', [20, 20], [20, 4]), c('b', [20, 20], [20, 20])], global: g(10, 10) }, base);
    expect(v.rollback).toBe(true);
    expect(v.regresiones).toEqual(['a v3 vigente: 5 → 4']);
    expect(v.motivos[0].startsWith('(b)')).toBe(true);
  });
  it('(b) consulta ausente después también cuenta como regresión', () => {
    expect(evaluarPosaplicacion({ conteos: [c('a', [20, 20], [20, 20])], global: g(1, 1) }, base).rollback).toBe(true);
  });
  it('(c) p95 > 500 ms de cualquiera de las dos funciones indica rollback; 500 exacto no', () => {
    const ok = [c('a', [20, 20], [20, 20]), c('b', [20, 20], [20, 20])];
    expect(evaluarPosaplicacion({ conteos: ok, global: g(500.1, 1) }, base)).toMatchObject({ rollback: true });
    expect(evaluarPosaplicacion({ conteos: ok, global: g(1, 501) }, base).motivos[0].startsWith('(c) p95 de v3')).toBe(true);
    expect(evaluarPosaplicacion({ conteos: ok, global: g(500, 500) }, base).rollback).toBe(false);
  });
  it('sin línea base solo evalúa el p95', () => {
    expect(evaluarPosaplicacion({ conteos: [c('a', [0, 0], [0, 0])], global: g(1, 1) }).rollback).toBe(false);
  });
});

describe('medir contra PGlite (solo lectura, ROLLBACK siempre)', () => {
  let db: PGlite;
  const enviadas: string[] = [];
  const cliente = {
    query: async (sql: string, params?: unknown[]) => {
      enviadas.push(sql.trim());
      return db.query<Record<string, unknown>>(sql, params as unknown[] | undefined);
    },
  };
  let huella: string;

  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      create domain vector as float8[];
      create function vector_cosine_distance(a float8[], b float8[]) returns float8 language sql immutable as $$
        select 1 - (select sum(x * y) from unnest(a, b) as t(x, y))
                 / (sqrt((select sum(x * x) from unnest(a) x)) * sqrt((select sum(y * y) from unnest(b) y)))
      $$;
      create operator <=> (leftarg = float8[], rightarg = float8[], function = vector_cosine_distance);
      create table public.biblioteca_vectores (
        id text primary key, coleccion text, materia text, contenido text, num_articulo text, fuente text, fuente_tipo text,
        jurisdiccion text, es_norma_vigente boolean, revision_pendiente boolean not null default false, embedding vector
      );
    `);
    const i = V2_ORIG.indexOf('CREATE OR REPLACE FUNCTION public.buscar_biblioteca_v2(');
    await db.exec(V2_ORIG.slice(i, V2_ORIG.indexOf('$function$;', i) + 11));
    let n = 0;
    for (const materia of ['01_PENAL', '02_CIVIL', '03_FAMILIA', '04_LABORAL']) {
      for (let k = 0; k < 6; k++, n++) {
        await db.query(
          `insert into public.biblioteca_vectores (id, coleccion, materia, es_norma_vigente, revision_pendiente, embedding)
           values ($1, 'mayalex_normativos', $2, $3, $4, $5::float8[]::vector)`,
          [`r${String(n).padStart(2, '0')}`, materia, k % 2 === 0, k === 5, `{1,${(n % 7) / 10}}`],
        );
      }
    }
    huella = (await db.query<{ h: string }>(`select md5(string_agg(t::text, '|' order by id)) h from public.biblioteca_vectores t`)).rows[0].h;
  });

  afterAll(async () => {
    await db.close();
  });

  it('mide la batería, escribe el informe y no altera la tabla', async () => {
    const r = await medir(cliente, [10000, 5000], { muestras: 5, peores: 5, semilla: 11 });
    expect(r.filas).toHaveLength(12);
    expect(new Set(r.filas.map((f) => f.materia)).size).toBe(4);
    // 6 filas por materia, 5 visibles; 3 vigentes visibles (k = 0, 2, 4).
    for (const f of r.filas) {
      for (const c of ['rpc', 'antes', 'despues_10000', 'despues_5000']) expect(f.conteos[c]).toEqual({ general: 20, vigente: 12 });
    }
    // Latencia: 5 peores consultas × 3 configuraciones («antes» de referencia, 10 000 y 5 000; «rpc» no) × 5 muestras = 75, en orden aleatorio.
    expect(r.peores).toHaveLength(5);
    expect(r.clavesLatencia).toEqual(['antes', 'despues_10000', 'despues_5000']);
    expect(r.muestrasLatencia).toHaveLength(75);
    expect(r.muestrasLatencia.map((m) => m.orden)).toEqual(Array.from({ length: 75 }, (_, i) => i + 1));
    for (const g of r.latencia.global) expect(g.n).toBe(25);
    expect(r.latencia.global.find((x) => x.clave === 'despues_10000')?.nodos).toEqual(['Sort']);
    expect(r.latencia.porConsulta.filter((x) => x.clave === 'despues_5000')).toHaveLength(5);
    for (const x of r.latencia.porConsulta) { expect(x.n).toBe(5); expect(x.peor).toBeGreaterThanOrEqual(x.mediana); }
    expect(r.semilla).toBe(11);
    const md = informe(r, { destino: 'local', ref: 'pglite', fecha: '2026-12-02', sha: 'abc1234' });
    expect(md).toMatch(/# Re-medición M-HNSW · 2026-12-02/);
    expect(md).toMatch(/\*\*SHA medido \(cabeza del repositorio al ejecutar\):\*\* `abc1234`/);
    expect(md).toMatch(/\| Cuerpo de 20261202000000, relaxed_order, max_scan_tuples = 5000 \| 20 \| 0\/12 \| 12 \| 12\/12 \| 0\/12 \| 0 \| 12 \|/);
    expect(md).toMatch(/### Global por configuración/);
    expect(md).toMatch(/### Por consulta \(mediana \/ peor caso\)/);
    expect(md).toMatch(/\*\*orden aleatorio\*\*, semilla `11`/);
    // El pool vigente de este volcado de prueba solo llega a 12 < 20: el veredicto no puede decir que se cumple.
    expect(md).toMatch(/\| despues_10000 \| 0\/12 ✘ \|/);
    expect(md).toMatch(/\*\*NO CUMPLE\*\*/);
    expect(md).toMatch(/NO SE CUMPLE el umbral del Auditor/);
    expect(md).not.toMatch(/\*\*CUMPLE\*\*/);
    expect(md).not.toMatch(/no lo declara/);
    expect((await db.query<{ h: string }>(`select md5(string_agg(t::text, '|' order by id)) h from public.biblioteca_vectores t`)).rows[0].h).toBe(huella);
  });

  it('rechaza bajar de 5 muestras antes de enviar nada a la base', async () => {
    const antes = enviadas.length;
    await expect(medir(cliente, [10000], { muestras: 4 })).rejects.toThrow(/--muestras debe ser un entero ≥ 5/);
    expect(enviadas.length).toBe(antes);
  });

  it('medirRecall: sin índice HNSW en PGlite el aproximado coincide con el exacto (recall 1) y el informe declara CUMPLE', async () => {
    const rr = await medirRecall(cliente, [10000, 5000]);
    expect(rr.claves).toEqual(['antes', 'despues_10000', 'despues_5000']);
    expect(rr.filas).toHaveLength(12);
    for (const fila of rr.filas) { expect(fila.exactos).toBe(12); for (const k of rr.claves) expect(fila.recall[k]).toBe(1); }
    const md = informeRecall(rr, { destino: 'local', ref: 'pglite', fecha: '2026-12-04', sha: 'abc1234' });
    expect(md).toMatch(/# Recall@20 M-HNSW · 2026-12-04/);
    expect(md).toContain('| despues_5000 | 1 ✔ | 1 ✔ | 0 |');
    expect(md).toContain('Con `hnsw.max_scan_tuples = 5000`: SE CUMPLE');
    expect(md).toContain('| referencia |');
    expect(md).not.toContain('postgres://');
  });

  it('las muestras de latencia son EXPLAIN ANALYZE, todas dentro de transacciones READ ONLY', () => {
    const explain = enviadas.filter((s) => /^EXPLAIN \(ANALYZE, FORMAT JSON\)/.test(s));
    expect(explain).toHaveLength(75);
  });

  it('cada medición abre READ ONLY y cierra con ROLLBACK; solo envía SELECT, EXPLAIN y SET LOCAL', () => {
    expect(enviadas.length).toBeGreaterThan(0);
    const aperturas = enviadas.filter((s) => s === 'BEGIN TRANSACTION READ ONLY').length;
    expect(aperturas).toBe(enviadas.filter((s) => s === 'ROLLBACK').length);
    expect(enviadas.filter((s) => /^COMMIT/i.test(s))).toEqual([]);
    for (const s of enviadas) expect(s).toMatch(/^(BEGIN TRANSACTION READ ONLY|ROLLBACK|SET LOCAL (statement_timeout|hnsw\.|enable_(indexscan|indexonlyscan|bitmapscan) = off)|SELECT|WITH|EXPLAIN \((ANALYZE, )?FORMAT JSON\))/);
  });

  it('medirDecision: una corrida, calentamiento descartado, regla aplicada, solo lectura y sin tocar la tabla', async () => {
    const antes = enviadas.length;
    const rd = await medirDecision(cliente, [10000, 7500], { calentamiento: 2, validas: 5, total: 4, extras: [], semilla: 3 });
    expect(rd.consultas).toHaveLength(4);
    expect(rd.descartadas).toBe(4 * 2 * 2);
    expect(rd.muestras).toHaveLength(4 * 2 * 5);
    expect(rd.latencia.global.map((g) => g.n)).toEqual([20, 20]);
    for (const f of rd.recall) { expect(f.recall.despues_10000).toBe(1); expect(f.recall.despues_7500).toBe(1); }
    expect(rd.decision).toBe(10000);
    const md = informeDecision(rd, { destino: 'local', ref: 'pglite', fecha: '2026-12-04', sha: 'abc1234' });
    expect(md).toContain('# Decisión del tope hnsw.max_scan_tuples · 2026-12-04');
    expect(md).toContain('## Criterio declarado antes de medir');
    expect(md).toContain('el tope se queda en 10000');
    expect(md).toContain('| 7500 | 1 ✔ | 1 ✔ |');
    expect(md).not.toContain('postgres://');
    const nuevas = enviadas.slice(antes);
    expect(nuevas.filter((s) => s === 'BEGIN TRANSACTION READ ONLY').length).toBe(nuevas.filter((s) => s === 'ROLLBACK').length);
    expect(nuevas.filter((s) => /^(INSERT|UPDATE|DELETE|CREATE|DROP|ALTER|COMMIT)/i.test(s))).toEqual([]);
    expect((await db.query<{ h: string }>('select md5(string_agg(t::text, $$|$$ order by id)) h from public.biblioteca_vectores t')).rows[0].h).toBe(huella);
  });


  it('medirRpc: llama v2 y v3 tal como están, sin SET LOCAL de prueba, solo lectura y sin tocar la tabla', async () => {
    await db.exec("do $$ begin if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if; end $$");
    await db.exec('create or replace function public.buscar_biblioteca_v3(q vector, c text, m text, l integer, v boolean, j text) returns table(id text, similarity double precision) language sql stable as $$ select r.id, r.similarity from public.buscar_biblioteca_v2(q, c, m, l, v) r $$');
    const antes = enviadas.length;
    const rm = await medirRpc(cliente, { calentamiento: 2, validas: 5, semilla: 5 });
    expect(rm.conteos).toHaveLength(12);
    for (const f of rm.conteos) { expect(f.conteos.v2).toEqual({ general: 20, vigente: 12 }); expect(f.conteos.v3).toEqual({ general: 20, vigente: 12 }); }
    expect(rm.descartadas).toBe(12 * 2 * 2);
    expect(rm.muestras).toBe(12 * 2 * 5);
    expect(rm.global.map((x) => x.n)).toEqual([60, 60]);
    expect(['true', 'false']).toContain(String(rm.estado.anon_v3));
    const nuevas = enviadas.slice(antes);
    expect(nuevas.filter((s) => /^SET LOCAL (hnsw|enable_)/.test(s))).toEqual([]);
    expect(nuevas.some((s) => s.includes('buscar_biblioteca_v3'))).toBe(true);
    expect(nuevas.filter((s) => s === 'BEGIN TRANSACTION READ ONLY').length).toBe(nuevas.filter((s) => s === 'ROLLBACK').length);
    expect(nuevas.filter((s) => /^(INSERT|UPDATE|DELETE|CREATE|DROP|ALTER|COMMIT|REVOKE|GRANT)/i.test(s))).toEqual([]);
    const md = informeRpc(rm, { destino: 'local', ref: 'pglite', fecha: '2026-12-04', sha: 'abc1234', etiqueta: 'despues' }, evaluarPosaplicacion(rm, { conteos: rm.conteos }));
    expect(md).toContain('Ninguna condición de rollback se cumple');
    expect(md).toContain('sin `SET LOCAL` de prueba');
    expect(SQL_RPC3).toContain("'HN'");
    expect((await db.query<{ h: string }>('select md5(string_agg(t::text, $$|$$ order by id)) h from public.biblioteca_vectores t')).rows[0].h).toBe(huella);
  });

});

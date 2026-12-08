/**
 * Contrato de buscar_biblioteca_v3 tras la corrección M-HNSW (supabase/migrations/20261202000000_m_hnsw_iterative_scan.sql, C.3.1: acotada
 * SOLO a v3) y garantía de que buscar_biblioteca_v2 queda intacta (cuerpo y proconfig), ejecutado contra PostgreSQL REAL (PGlite en memoria).
 *
 * PGlite no trae pgvector: como en tests/sql/buscar-biblioteca-v3.sql.test.ts se declara un `vector` mínimo (dominio sobre float8[] con
 * `<=>` = distancia coseno) y una fila falsa de pg_extension con la versión de pgvector, solo dentro de este PGlite efímero. Sin índice
 * HNSW no se puede reproducir el recorte del pool (eso lo mide scripts/retrieval/remedir-m-hnsw.ts); lo que se prueba aquí es que la
 * corrección no rompe el contrato: filtros, tope de 20, orden final por distancia, parámetros hnsw acotados a la función, falla cerrada,
 * rollback exacto y ninguna escritura sobre biblioteca_vectores.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const leer = (r: string) => readFileSync(resolve(__dirname, '../..', r), 'utf8').replace(/\r\n/g, '\n');
const MIGRACION_REAL = leer('supabase/migrations/20261202000000_m_hnsw_iterative_scan.sql');
// La migración carga pgvector con `PERFORM '[1,2,3]'::vector` (incidente del 8-dic-2026, ver m-hnsw-carga-vector.real.test.ts). El `vector` de
// juguete de este PGlite es un dominio sobre float8[] y no admite ese literal: aquí solo esa línea se cambia por `PERFORM 1;`; el resto del
// archivo es el real. La precarga se prueba con pgvector real en m-hnsw-carga-vector.real.test.ts.
const PRECARGA = "PERFORM '[1,2,3]'::vector;";
if (!MIGRACION_REAL.includes(PRECARGA)) throw new Error('la migración ya no contiene la precarga de pgvector');
const MIGRACION = MIGRACION_REAL.replace(PRECARGA, 'PERFORM 1;');
const ROLLBACK = leer('supabase/rollbacks/20261202000000_m_hnsw_iterative_scan_rollback.sql');
const V2_ORIGINAL_ARCHIVO = leer('supabase/migrations/20260925055249_revision_pendiente_instrumentos.sql');
const V3_ORIGINAL = leer('supabase/migrations/20261115000000_multi_jurisdiction_v3.sql');
const sinComentarios = (s: string) => s.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');

/** Bloque CREATE OR REPLACE FUNCTION … $function$; de una función dentro de un archivo SQL. */
function bloque(sql: string, nombre: string): string {
  const i = sql.indexOf(`CREATE OR REPLACE FUNCTION public.${nombre}(`);
  if (i < 0) throw new Error(`no está ${nombre}`);
  const j = sql.indexOf('$function$;', i);
  return sql.slice(i, j + '$function$;'.length);
}

const MD5 = {
  v2Original: ['ad99a36b16681b09dc5a4a9f054422d6', 'e95fd1648ac74a0ad16b63b6b803dcf1'],
  v3Original: ['4392a97aebc5ae90860a8ed2caa8124e', 'df4381e86356e59ab2b52a61d5ff5a60'],
  v2Nuevo: ['d03fce83812c848e030f54525e938e59', '25df1faa180e8f2f25826acef69fb99f'],
  v3Nuevo: ['014170b079719e734134dee986f7b28b', 'c7a49ac5cb5981bec105c6aed4e283cb'],
};

type Fila = { id: string; embedding: number[]; coleccion?: string; materia?: string; vigente?: boolean; pendiente?: boolean; jurisdiccion?: string | null };

const Q = [1, 0];
// Insertadas en orden NO monótono por distancia, para que un ORDER BY perdido se note.
const FILAS: Fila[] = [
  { id: 'c', embedding: [1, 0.3], vigente: true, materia: 'CIVIL' },
  { id: 'pend-cerca', embedding: [1, 0], vigente: true, pendiente: true },
  { id: 'a', embedding: [1, 0.1], vigente: false, materia: 'PENAL' },
  { id: 'otra-col', embedding: [1, 0], vigente: true, coleccion: 'otra' },
  { id: 'e', embedding: [1, 0.9], vigente: true, materia: 'CIVIL' },
  { id: 'b', embedding: [1, 0.2], vigente: true, materia: 'PENAL' },
  { id: 'd', embedding: [1, 0.5], vigente: false, materia: 'CIVIL' },
  // Empate exacto de distancia: el desempate es por id.
  { id: 'empate-2', embedding: [1, 0.7], vigente: true, materia: 'LAB' },
  { id: 'empate-1', embedding: [1, 0.7], vigente: true, materia: 'LAB' },
];

async function nuevaBase(versionPgvector = '0.8.0'): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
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
    insert into pg_catalog.pg_extension (oid, extname, extowner, extnamespace, extrelocatable, extversion)
      values (999999, 'vector', 10, 2200, false, '${versionPgvector}');
  `);
  // Estado de partida: el de main (v2 de 20260925055249, v3 de 20261115000000 = cuerpo sincronizado en R1).
  await db.exec(bloque(V2_ORIGINAL_ARCHIVO, 'buscar_biblioteca_v2'));
  await db.exec(V3_ORIGINAL);
  for (const f of FILAS) {
    await db.query(
      `insert into public.biblioteca_vectores (id, coleccion, materia, contenido, jurisdiccion, es_norma_vigente, revision_pendiente, embedding)
       values ($1, $2, $3, 'texto', $4, $5, $6, $7::float8[]::vector)`,
      [f.id, f.coleccion ?? 'col', f.materia ?? null, f.jurisdiccion === undefined ? 'HN' : f.jurisdiccion, f.vigente ?? false, f.pendiente ?? false, `{${f.embedding.join(',')}}`],
    );
  }
  return db;
}

async function md5s(db: PGlite) {
  const r = await db.query<{ proname: string; md5: string; proconfig: string[] | null }>(
    `select proname, md5(prosrc) md5, proconfig from pg_proc where proname in ('buscar_biblioteca_v2', 'buscar_biblioteca_v3') order by 1`,
  );
  return { v2: r.rows[0], v3: r.rows[1] };
}

type Res = { id: string; similarity: number };
async function rpc(db: PGlite, v: 'v2' | 'v3', o: { materia?: string | null; limite?: number; vigente?: boolean; q?: number[] } = {}): Promise<Res[]> {
  const extra = v === 'v3' ? ", 'HN'" : '';
  const r = await db.query<Res>(
    `select id, similarity from public.buscar_biblioteca_${v}($1::float8[]::vector, 'col', $2, $3, $4${extra})`,
    [`{${(o.q ?? Q).join(',')}}`, o.materia ?? null, o.limite ?? 20, o.vigente ?? false],
  );
  return r.rows;
}

async function huellaTabla(db: PGlite): Promise<string> {
  const r = await db.query<{ h: string }>(`select md5(string_agg(t::text, '|' order by id)) h from public.biblioteca_vectores t`);
  return r.rows[0].h;
}

let db: PGlite;
let huellaInicial: string;
let md5V2Inicial: string;

beforeAll(async () => {
  db = await nuevaBase();
  const antes = await md5s(db);
  expect(MD5.v2Original).toContain(antes.v2.md5);
  expect(MD5.v3Original).toContain(antes.v3.md5);
  md5V2Inicial = antes.v2.md5;
  huellaInicial = await huellaTabla(db);
  await db.exec(MIGRACION);
});

afterAll(async () => {
  await db.close();
});

describe.each(['v3'] as const)('buscar_biblioteca_%s tras M-HNSW: contrato', (v) => {
  it('excluye revision_pendiente = true y otras colecciones aunque sean las más cercanas', async () => {
    const ids = (await rpc(db, v)).map((r) => r.id);
    expect(ids).not.toContain('pend-cerca');
    expect(ids).not.toContain('otra-col');
  });

  it('el pool vigente solo trae es_norma_vigente = true', async () => {
    const ids = (await rpc(db, v, { vigente: true })).map((r) => r.id);
    expect(ids).toEqual(['b', 'c', 'empate-1', 'empate-2', 'e']);
    expect(ids).not.toContain('a');
    expect(ids).not.toContain('d');
  });

  it('respeta materia', async () => {
    expect((await rpc(db, v, { materia: 'PENAL' })).map((r) => r.id)).toEqual(['a', 'b']);
  });

  it('el orden final es por distancia ascendente (similitud descendente), con desempate por id', async () => {
    const filas = await rpc(db, v);
    expect(filas.map((r) => r.id)).toEqual(['a', 'b', 'c', 'd', 'empate-1', 'empate-2', 'e']);
    for (let i = 1; i < filas.length; i++) expect(filas[i - 1].similarity).toBeGreaterThanOrEqual(filas[i].similarity);
  });

  it('limite corta los más cercanos, no los primeros insertados', async () => {
    expect((await rpc(db, v, { limite: 2 })).map((r) => r.id)).toEqual(['a', 'b']);
  });

  it('el tope sigue siendo 20 aunque se pidan más', async () => {
    const extra = await nuevaBase();
    await extra.exec(MIGRACION);
    for (let i = 0; i < 30; i++) {
      await extra.query(`insert into public.biblioteca_vectores (id, coleccion, jurisdiccion, es_norma_vigente, embedding) values ($1, 'col', 'HN', true, '{1,2}'::float8[]::vector)`, [`x${String(i).padStart(2, '0')}`]);
    }
    expect(await rpc(extra, v, { limite: 100 })).toHaveLength(20);
    expect(await rpc(extra, v, { limite: 100, vigente: true })).toHaveLength(20);
    await extra.close();
  });

  it('los parámetros hnsw quedan acotados a la función: no se filtran a la sesión del llamador', async () => {
    await rpc(db, v);
    const r = await db.query<{ s: string | null; t: string | null }>(
      `select current_setting('hnsw.iterative_scan', true) s, current_setting('hnsw.max_scan_tuples', true) t`,
    );
    expect(r.rows[0].s ?? '').not.toBe('relaxed_order');
    expect(r.rows[0].t ?? '').not.toBe('10000');
  });
});

describe('buscar_biblioteca_v3 tras M-HNSW: jurisdicción y permisos intactos', () => {
  it('una fila de otro país más cercana no entra', async () => {
    const otra = await nuevaBase();
    await otra.exec(MIGRACION);
    await otra.query(`insert into public.biblioteca_vectores (id, coleccion, jurisdiccion, es_norma_vigente, embedding) values ('sv-cerca', 'col', 'SV', true, '{1,0}'::float8[]::vector)`);
    expect((await rpc(otra, 'v3', { limite: 1 })).map((r) => r.id)).toEqual(['a']);
    await otra.close();
  });
  it('rechaza jurisdicción inválida', async () => {
    await expect(db.query(`select * from public.buscar_biblioteca_v3('{1,0}'::float8[]::vector, 'col', null, 5, false, 'hn')`)).rejects.toThrow(/jurisdiccion_filtro inválida/);
  });
  it('solo service_role puede ejecutarla', async () => {
    const firma = 'public.buscar_biblioteca_v3(vector, text, text, integer, boolean, text)';
    const r = await db.query<{ anon: boolean; auth: boolean; svc: boolean }>(
      `select has_function_privilege('anon', '${firma}', 'execute') anon,
              has_function_privilege('authenticated', '${firma}', 'execute') auth,
              has_function_privilege('service_role', '${firma}', 'execute') svc`,
    );
    expect(r.rows[0]).toEqual({ anon: false, auth: false, svc: true });
  });
});

describe('buscar_biblioteca_v2 tras M-HNSW (C.3.1): intacta', () => {
  it('conserva el cuerpo de main y no tiene proconfig ni parámetros hnsw', async () => {
    const m = await md5s(db);
    expect(m.v2.md5).toBe(md5V2Inicial);
    expect(MD5.v2Original).toContain(m.v2.md5);
    expect(m.v2.proconfig).toBeNull();
  });

  it('sigue devolviendo resultados (la migración no la rompe)', async () => {
    expect((await rpc(db, 'v2', { vigente: true })).map((r) => r.id).sort()).toEqual(['b', 'c', 'e', 'empate-1', 'empate-2']);
  });

  it('si v2 está en cualquier otro estado (variante desconocida, o ya con proconfig de la primera versión), la migración la deja EXACTAMENTE como estaba', async () => {
    const otra = await nuevaBase();
    await otra.exec(bloque(V2_ORIGINAL_ARCHIVO, 'buscar_biblioteca_v2').replace('LIMIT least(limite, 20);', 'LIMIT least(limite, 25);').replace('LANGUAGE sql', "LANGUAGE sql SET hnsw.iterative_scan = 'strict_order'"));
    const antes = (await md5s(otra)).v2;
    await otra.exec(MIGRACION);
    const despues = (await md5s(otra)).v2;
    expect(despues.md5).toBe(antes.md5);
    expect(despues.proconfig).toEqual(antes.proconfig);
    expect(despues.proconfig).toEqual(['hnsw.iterative_scan=strict_order']);
    await otra.close();
  });

  it('GUARDA: una versión de la migración que tocara v2 abortaría en la postcondición y no dejaría nada aplicado', async () => {
    const otra = await nuevaBase();
    const v2Distinta = bloque(V2_ORIGINAL_ARCHIVO, 'buscar_biblioteca_v2').replace('LIMIT least(limite, 20);', 'LIMIT least(limite, 19);');
    const tocaV2 = MIGRACION.replace('DO $post$', `${v2Distinta}\n\nDO $post$`);
    expect(tocaV2).not.toBe(MIGRACION);
    await expect(otra.exec(tocaV2)).rejects.toThrow(/buscar_biblioteca_v2 cambió/);
    await otra.exec('ROLLBACK');
    const m = await md5s(otra);
    expect(MD5.v2Original).toContain(m.v2.md5);
    expect(MD5.v3Original).toContain(m.v3.md5);
    await otra.close();
  });
});

describe('migración M-HNSW: huellas, falla cerrada, rollback', () => {
  it('deja v3 con el md5 de prosrc documentado y con search_path + parámetros hnsw en proconfig', async () => {
    const m = await md5s(db);
    expect(MD5.v3Nuevo).toContain(m.v3.md5);
    expect(m.v3.proconfig).toEqual(['search_path=public, pg_temp', 'hnsw.iterative_scan=relaxed_order', 'hnsw.max_scan_tuples=10000']);
  });

  it('no altera ninguna fila de biblioteca_vectores (ni al aplicarse ni al consultarse)', async () => {
    await rpc(db, 'v2', { vigente: true });
    await rpc(db, 'v3');
    expect(await huellaTabla(db)).toBe(huellaInicial);
  });

  it('es idempotente', async () => {
    await db.exec(MIGRACION);
    const m = await md5s(db);
    expect(MD5.v3Nuevo).toContain(m.v3.md5);
    expect(m.v2.md5).toBe(md5V2Inicial);
  });

  it('aborta sin cambiar nada con pgvector anterior a 0.8.0', async () => {
    const vieja = await nuevaBase('0.7.4');
    await expect(vieja.exec(MIGRACION)).rejects.toThrow(/requiere 0\.8\.0/);
    await vieja.exec('ROLLBACK'); // el RAISE deja abierta y abortada la transacción del archivo; nada llegó a COMMIT
    const m = await md5s(vieja);
    expect(MD5.v3Original).toContain(m.v3.md5);
    expect(m.v3.proconfig).toEqual(['search_path=public, pg_temp']);
    await vieja.close();
  });

  it('aborta si v3 está en una variante desconocida', async () => {
    const otra = await nuevaBase();
    await otra.exec(V3_ORIGINAL.replace('LIMIT least(limite, 20);', 'LIMIT least(limite, 25);'));
    await expect(otra.exec(MIGRACION)).rejects.toThrow(/buscar_biblioteca_v3 en estado desconocido/);
    await otra.close();
  });

  it('el rollback restituye v3 exactamente al cuerpo de main, sin parámetros hnsw, deja v2 como estaba, y la migración se puede volver a aplicar', async () => {
    const r = await nuevaBase();
    await r.exec(MIGRACION);
    await r.exec(ROLLBACK);
    const m = await md5s(r);
    expect(m.v2.md5).toBe(md5V2Inicial);
    expect(m.v2.proconfig).toBeNull();
    expect(MD5.v3Original).toContain(m.v3.md5);
    expect(m.v3.proconfig).toEqual(['search_path=public, pg_temp']);
    await r.exec(MIGRACION);
    expect(MD5.v3Nuevo).toContain((await md5s(r)).v3.md5);
    await r.close();
  });

  it('el rollback tampoco toca v2 aunque esté en otro estado', async () => {
    const r = await nuevaBase();
    await r.exec(bloque(V2_ORIGINAL_ARCHIVO, 'buscar_biblioteca_v2').replace('LANGUAGE sql', "LANGUAGE sql SET hnsw.iterative_scan = 'strict_order'"));
    await r.exec(MIGRACION);
    await r.exec(ROLLBACK);
    expect((await md5s(r)).v2.proconfig).toEqual(['hnsw.iterative_scan=strict_order']);
    expect(MD5.v3Original).toContain((await md5s(r)).v3.md5);
    await r.close();
  });
});

describe('migración M-HNSW: texto (guardas estáticas)', () => {
  const sql = sinComentarios(MIGRACION_REAL);
  const v3 = bloque(MIGRACION_REAL, 'buscar_biblioteca_v3');

  it('la migración y el rollback NO recrean ni alteran buscar_biblioteca_v2 (solo la leen para comprobar que no cambió)', () => {
    for (const texto of [sql, sinComentarios(ROLLBACK)]) {
      expect(texto).not.toMatch(/CREATE\s+(OR\s+REPLACE\s+)?FUNCTION\s+(public\.)?buscar_biblioteca_v2/i);
      expect(texto).not.toMatch(/ALTER\s+FUNCTION/i);
      expect(texto).not.toMatch(/(GRANT|REVOKE)[^;]*buscar_biblioteca_v2/i);
    }
    expect(sql.match(/CREATE OR REPLACE FUNCTION/g)).toHaveLength(1);
    expect(sinComentarios(ROLLBACK).match(/CREATE OR REPLACE FUNCTION/g)).toHaveLength(1);
  });

  it.each([['v3', v3]])('%s conserva filtros, tope y orden por distancia', (_n, f) => {
    expect(f).toMatch(/AND b\.revision_pendiente = false/);
    expect(f).toMatch(/AND \(NOT solo_norma_vigente OR b\.es_norma_vigente = true\)/);
    expect(f).toMatch(/WHERE b\.coleccion = coleccion_filtro/);
    expect(f).toMatch(/AND \(materia_filtro IS NULL OR b\.materia = materia_filtro\)/);
    expect(f).toMatch(/ORDER BY b\.embedding <=> query_embedding\s+LIMIT least\(limite, 20\)/);
    expect(f.match(/LIMIT /g)).toHaveLength(1);
    expect(f).toMatch(/AS MATERIALIZED/);
    expect(f).toMatch(/ORDER BY c\.distancia \+ 0, c\.id;/);
    expect(f).toMatch(/SET hnsw\.iterative_scan = 'relaxed_order'/);
    expect(f).toMatch(/SET hnsw\.max_scan_tuples = '\d+'/);
    expect(f).not.toMatch(/SET LOCAL/);
  });

  it('v3 conserva el filtro de jurisdicción y su search_path', () => {
    expect(v3).toMatch(/AND b\.jurisdiccion = jurisdiccion_filtro/);
    expect(v3).toMatch(/SET search_path = public, pg_temp/);
  });

  it('no toca datos, tablas, índices ni resolver_articulo_exacto', () => {
    expect(sql).not.toMatch(/\b(insert|update|delete|truncate|alter\s+table|create\s+table|create\s+index|drop|reindex)\b/i);
    expect(sql).not.toMatch(/resolver_articulo_exacto/);
    expect(sinComentarios(ROLLBACK)).not.toMatch(/\b(insert|update|delete|truncate|alter\s+table|create\s+index|drop)\b/i);
  });

  it('no usa strict_order ni sube ef_search como solución', () => {
    expect(sql).not.toMatch(/strict_order|ef_search/);
  });
});

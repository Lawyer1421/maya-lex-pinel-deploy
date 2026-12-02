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
  validarDestino, medir, informe, resumir, configuraciones, REFS, SQL_ANTES, SQL_DESPUES, SQL_RPC, SQL_BATERIA, SQL_ESTADO, POOLS,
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
    const c = configuraciones([20000, 5000]);
    expect(c.map((x) => x.clave)).toEqual(['rpc', 'antes', 'despues_20000', 'despues_5000']);
    expect(c[1].ajustes).toEqual(["SET LOCAL hnsw.iterative_scan = 'off'"]);
    expect(c[3].ajustes).toEqual(["SET LOCAL hnsw.iterative_scan = 'relaxed_order'", "SET LOCAL hnsw.max_scan_tuples = '5000'"]);
  });
  it('resumir', () => {
    expect(resumir([20, 0, 3, 20])).toEqual({ promedio: 10.8, menos20: 2, menos5: 2, vacias: 1, minimo: 0 });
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
    const r = await medir(cliente, [20000, 5000]);
    expect(r.filas).toHaveLength(12);
    expect(new Set(r.filas.map((f) => f.materia)).size).toBe(4);
    // 6 filas por materia, 5 visibles; 3 vigentes visibles (k = 0, 2, 4).
    for (const f of r.filas) {
      for (const c of ['rpc', 'antes', 'despues_20000', 'despues_5000']) expect(f.conteos[c]).toEqual({ general: 20, vigente: 12 });
    }
    expect(r.latencias.map((x) => x.clave)).toEqual(['rpc', 'antes', 'despues_20000', 'despues_5000']);
    expect(r.latencias.find((x) => x.clave === 'despues_20000')?.nodoSuperior).toBe('Sort');
    const md = informe(r, { destino: 'local', ref: 'pglite', fecha: '2026-12-02' });
    expect(md).toMatch(/# Re-medición M-HNSW · 2026-12-02/);
    expect(md).toMatch(/\| Cuerpo de 20261202000000, relaxed_order, max_scan_tuples = 5000 \| 20 \| 0\/12 \| 12 \| 12\/12 \| 0\/12 \| 0 \| 12 \|/);
    expect(md).toMatch(/no lo declara/);
    expect((await db.query<{ h: string }>(`select md5(string_agg(t::text, '|' order by id)) h from public.biblioteca_vectores t`)).rows[0].h).toBe(huella);
  });

  it('cada medición abre READ ONLY y cierra con ROLLBACK; solo envía SELECT, EXPLAIN y SET LOCAL', () => {
    expect(enviadas.length).toBeGreaterThan(0);
    const aperturas = enviadas.filter((s) => s === 'BEGIN TRANSACTION READ ONLY').length;
    expect(aperturas).toBe(enviadas.filter((s) => s === 'ROLLBACK').length);
    expect(enviadas.filter((s) => /^COMMIT/i.test(s))).toEqual([]);
    for (const s of enviadas) expect(s).toMatch(/^(BEGIN TRANSACTION READ ONLY|ROLLBACK|SET LOCAL (statement_timeout|hnsw\.)|SELECT|WITH|EXPLAIN \(ANALYZE, FORMAT JSON\))/);
  });
});

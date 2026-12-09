/**
 * Carga de pgvector antes de `CREATE OR REPLACE FUNCTION … SET hnsw.*` (supabase/migrations/20261202000000_m_hnsw_iterative_scan.sql).
 *
 * Incidente del 8-dic-2026 al aplicar la migración en producción: psql en sesión nueva, rol `postgres` de Supabase (NO superusuario) →
 *   ERROR: permission denied to set parameter "hnsw.iterative_scan"
 * Causa: PostgreSQL 15+ valida las cláusulas SET de una función al crearla; si la biblioteca de pgvector aún no está cargada en esa sesión,
 * `hnsw.*` es un parámetro desconocido (marcador de posición) y solo un superusuario, o quien tenga GRANT SET ON PARAMETER, puede fijarlo.
 * Con la biblioteca cargada son parámetros normales (context = user). La migración fuerza la carga con `PERFORM '[1,2,3]'::vector`.
 *
 * Estas pruebas usan pgvector REAL (@electric-sql/pglite-pgvector, no el `vector` de juguete de m-hnsw-iterative-scan.sql.test.ts), un rol
 * NO superusuario y una SESIÓN NUEVA por prueba (se reabre un directorio de datos ya preparado: la biblioteca no está cargada al abrir).
 * Limitación: PGlite trae PostgreSQL 18 y pgvector 0.8.x, producción PostgreSQL 17.6 y pgvector 0.8.0; la regla es del núcleo de PostgreSQL.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { vector } from '@electric-sql/pglite-pgvector';
import { readFileSync, mkdtempSync, cpSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';

const leer = (r: string) => readFileSync(resolve(__dirname, '../..', r), 'utf8').replace(/\r\n/g, '\n');
const MIGRACION = leer('supabase/migrations/20261202000000_m_hnsw_iterative_scan.sql');
const ROLLBACK = leer('supabase/rollbacks/20261202000000_m_hnsw_iterative_scan_rollback.sql');
const V2_ORIGINAL_ARCHIVO = leer('supabase/migrations/20260925055249_revision_pendiente_instrumentos.sql');
const V3_ORIGINAL = leer('supabase/migrations/20261115000000_multi_jurisdiction_v3.sql');
const PRECARGA = "PERFORM '[1,2,3]'::vector;";
const sinComentarios = (s: string) => s.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');

const MD5_NUEVO = { v3: '014170b079719e734134dee986f7b28b' };
const MD5_V2_ORIGINAL = 'ad99a36b16681b09dc5a4a9f054422d6'; // v2 de 20260925055249 (LF): la migración C.3.1 no la toca
const ERROR_PERMISO = 'permission denied to set parameter "hnsw.iterative_scan"';

function bloque(sql: string, nombre: string): string {
  const i = sql.indexOf(`CREATE OR REPLACE FUNCTION public.${nombre}(`);
  const j = sql.indexOf('$function$;', i);
  return sql.slice(i, j + '$function$;'.length);
}

const FUNCION_PRUEBA = `CREATE OR REPLACE FUNCTION public.f_prueba(q vector) RETURNS integer LANGUAGE sql STABLE
  SET hnsw.iterative_scan = 'relaxed_order' SET hnsw.max_scan_tuples = '10000' AS $f$ SELECT vector_dims(q) $f$`;

const NOMBRES_HNSW = "select name, context from pg_settings where name like 'hnsw.%' order by name";

let plantilla: string;
const dirs: string[] = [];

/** Sesión NUEVA (la biblioteca de pgvector no está cargada) como el rol operador, que no es superusuario. */
async function sesionNueva(): Promise<PGlite> {
  const dir = mkdtempSync(join(tmpdir(), 'mhnsw-sesion-'));
  dirs.push(dir);
  cpSync(plantilla, dir, { recursive: true });
  const db = new PGlite(dir, { extensions: { vector } });
  await db.waitReady;
  await db.exec('SET ROLE operador');
  return db;
}

beforeAll(async () => {
  plantilla = mkdtempSync(join(tmpdir(), 'mhnsw-plantilla-'));
  dirs.push(plantilla);
  const db = new PGlite(plantilla, { extensions: { vector } });
  await db.exec(`
    create extension vector;
    create role anon; create role authenticated; create role service_role;
    create role operador nosuperuser login; grant all on schema public to operador;
  `);
  // Estado de partida de producción: v2 de 20260925055249 y v3 de 20261115000000, propiedad del rol no superusuario.
  await db.exec('set role operador');
  await db.exec(`create table public.biblioteca_vectores (
    id text primary key, coleccion text, materia text, contenido text, num_articulo text, fuente text, fuente_tipo text,
    jurisdiccion text, es_norma_vigente boolean, revision_pendiente boolean not null default false, embedding vector(3))`);
  await db.exec(bloque(V2_ORIGINAL_ARCHIVO, 'buscar_biblioteca_v2'));
  await db.exec(V3_ORIGINAL);
  await db.exec('reset role');
  await db.close();
}, 180_000);

afterAll(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

describe('carga de pgvector antes de SET hnsw.* (incidente del 8-dic-2026)', () => {
  it('el rol de prueba no es superusuario y la sesión nueva no conoce hnsw.*', async () => {
    const db = await sesionNueva();
    expect((await db.query<{ rolsuper: boolean }>('select rolsuper from pg_roles where rolname = current_user')).rows[0].rolsuper).toBe(false);
    expect((await db.query(NOMBRES_HNSW)).rows).toEqual([]);
    await db.close();
  }, 120_000);

  it('REPRODUCE EL FALLO: en sesión nueva, sin cargar vector, CREATE FUNCTION … SET hnsw.* da «permission denied»', async () => {
    const db = await sesionNueva();
    await expect(db.exec(FUNCION_PRUEBA)).rejects.toThrow(ERROR_PERMISO);
    await db.close();
  }, 120_000);

  it('tras SELECT \'[1,2,3]\'::vector los cuatro hnsw.* existen con context = user y el mismo CREATE FUNCTION funciona', async () => {
    const db = await sesionNueva();
    await db.query("select '[1,2,3]'::vector");
    const r = (await db.query<{ name: string; context: string }>(NOMBRES_HNSW)).rows;
    expect(r.map((x) => x.name)).toEqual(['hnsw.ef_search', 'hnsw.iterative_scan', 'hnsw.max_scan_tuples', 'hnsw.scan_mem_multiplier']);
    for (const x of r) expect(x.context).toBe('user');
    await db.exec(FUNCION_PRUEBA);
    expect((await db.query<{ proconfig: string[] }>("select proconfig from pg_proc where proname = 'f_prueba'")).rows[0].proconfig)
      .toEqual(['hnsw.iterative_scan=relaxed_order', 'hnsw.max_scan_tuples=10000']);
    await db.close();
  }, 120_000);

  it('LA MIGRACIÓN SIN LA PRECARGA falla igual que en producción (la prueba detecta que se quite la línea)', async () => {
    expect(MIGRACION).toContain(PRECARGA);
    const db = await sesionNueva();
    await expect(db.exec(MIGRACION.replace(PRECARGA, 'PERFORM 1;'))).rejects.toThrow(ERROR_PERMISO);
    // La transacción de la migración queda abortada: v2 y v3 siguen intactas.
    await db.exec('rollback').catch(() => {});
    expect((await db.query<{ p: string[] | null }>("select proconfig p from pg_proc where proname = 'buscar_biblioteca_v2'")).rows[0].p).toBeNull();
    expect((await db.query<{ p: string[] | null }>("select proconfig p from pg_proc where proname = 'buscar_biblioteca_v3'")).rows[0].p).toEqual(['search_path=public, pg_temp']);
    await db.close();
  }, 120_000);

  it('LA MIGRACIÓN CON LA PRECARGA se aplica en sesión nueva como no superusuario, con los md5 esperados y sin permisos nuevos', async () => {
    const db = await sesionNueva();
    const md5 = (n: string) => `select md5(prosrc) m, proconfig c from pg_proc where proname = '${n}'`;
    const v2Antes = (await db.query<{ m: string; c: string[] | null }>(md5('buscar_biblioteca_v2'))).rows[0];
    expect(v2Antes.m).toBe(MD5_V2_ORIGINAL);
    await db.exec(MIGRACION);
    const v2 = (await db.query<{ m: string; c: string[] | null }>(md5('buscar_biblioteca_v2'))).rows[0];
    const v3 = (await db.query<{ m: string; c: string[] }>(md5('buscar_biblioteca_v3'))).rows[0];
    // C.3.1: v3 queda configurada; v2 NO se toca (mismo cuerpo, sin proconfig).
    expect(v3.m).toBe(MD5_NUEVO.v3);
    expect(v3.c).toEqual(['search_path=public, pg_temp', 'hnsw.iterative_scan=relaxed_order', 'hnsw.max_scan_tuples=10000']);
    expect(v2.m).toBe(MD5_V2_ORIGINAL);
    expect(v2.c).toBeNull();
    expect((await db.query<{ p: boolean }>("select has_function_privilege('anon', 'public.buscar_biblioteca_v3(vector, text, text, integer, boolean, text)', 'EXECUTE') p")).rows[0].p).toBe(false);
    expect((await db.query<{ n: number }>('select count(*)::int n from pg_parameter_acl')).rows[0].n).toBe(0);
    await db.close();
  }, 120_000);

  it('EL ROLLBACK, como no superusuario tras aplicar la migración: v3 vuelve a su cuerpo original sin hnsw.* y v2 sigue intacta', async () => {
    const db = await sesionNueva();
    await db.exec(MIGRACION);
    await db.exec(ROLLBACK);
    const fila = (n: string) => `select md5(prosrc) m, proconfig c from pg_proc where proname = '${n}'`;
    const v3 = (await db.query<{ m: string; c: string[] }>(fila('buscar_biblioteca_v3'))).rows[0];
    const v2 = (await db.query<{ m: string; c: string[] | null }>(fila('buscar_biblioteca_v2'))).rows[0];
    expect(v3.m).toBe('4392a97aebc5ae90860a8ed2caa8124e');
    expect(v3.c).toEqual(['search_path=public, pg_temp']);
    expect(v2.m).toBe(MD5_V2_ORIGINAL);
    expect(v2.c).toBeNull();
    await db.close();
  }, 120_000);

  it('la precarga está en el bloque DO previo, antes del primer CREATE OR REPLACE FUNCTION, y es código (no comentario)', () => {
    const codigo = sinComentarios(MIGRACION);
    const iPrecarga = codigo.indexOf(PRECARGA);
    const iDo = codigo.indexOf('DO $pre$');
    const iFin = codigo.indexOf('$pre$;');
    const iCreate = codigo.indexOf('CREATE OR REPLACE FUNCTION');
    expect(iDo).toBeGreaterThanOrEqual(0);
    expect(iPrecarga).toBeGreaterThan(iDo);
    expect(iPrecarga).toBeLessThan(iFin);
    expect(iFin).toBeLessThan(iCreate);
    expect(codigo.split(PRECARGA)).toHaveLength(2);
    // Prohibido (decisión del CLO): nada de ALTER ROLE / ALTER DATABASE … SET hnsw.*.
    expect(codigo).not.toMatch(/ALTER\s+(ROLE|DATABASE|USER)/i);
  });
});

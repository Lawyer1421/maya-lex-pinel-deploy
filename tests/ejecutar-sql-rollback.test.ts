/**
 * Pruebas de scripts/olas/ejecutar-sql.ts: modo normal y ruta auditada --rollback (orden t1041u).
 * Cero red y cero credenciales: repositorio sintético en un directorio temporal y un cliente SQL falso.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  ORDEN_INVERSO, SONDEOS_APLICADO, SQL_HUELLA_V5, ejecutarRollback, planificar, planificarRollback, tieneContratoTransaccional,
  type Archivo, type Cliente, type Manifiesto, type PlanRollback,
} from '../scripts/olas/ejecutar-sql';

const REF_PROD = 'thgrhueckkjdutjvcufp';
const REF_STG = 'aicakncgtuiiuomflkqj';
// URL de prueba armada por partes (host inexistente, sin contraseña): el usuario lleva el ref, como el del pooler.
const URL_PROD = ['postgres' + 'ql:', '', `u.${REF_PROD}${String.fromCharCode(64)}host.invalid/db`].join('/');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const FRASE = (p: string) => `AUTORIZO ROLLBACK PASO2C ${p}`;
const PASOS = ['3', '4a', '4b', '4c'] as const;
const MIG = 'BEGIN;\nSELECT 1;\nCOMMIT;\n';

let raiz: string;
let manifiesto: Manifiesto;
const rutaRb = (p: string) => `supabase/rollbacks/rb_${p}.sql`;
const sqlRb = (p: string) => `-- rollback ${p}\nBEGIN;\nSELECT 'paso:${p}';\nCOMMIT;\n`;

function escribir(rel: string, contenido: string) {
  const abs = join(raiz, rel);
  mkdirSync(join(abs, '..'), { recursive: true });
  writeFileSync(abs, contenido, 'utf8');
}
function pliego(linea3 = '**Estado:** PASO2C FIRMADA'): string {
  return `# Pliego\n\n${linea3}\n\n${[...PASOS.map((p) => sha(sqlRb(p))), sha(MIG)].join('\n')}\n`;
}
function construir(): Manifiesto {
  const rb: Archivo[] = PASOS.map((p) => ({
    ruta: `../rollbacks/rb_${p}.sql`, bytes: Buffer.byteLength(sqlRb(p)), sha256: sha(sqlRb(p)), destino: 'prod', orden: 99, requiereFirma: false,
    paso: p, ordenRollback: 4 - PASOS.indexOf(p), requiereFirmaRollback: FRASE(p),
  }));
  const mig = MIG;
  return {
    ola: 'T', ingest_batch: 'T', pliego: 'docs/pliego.md', firma: 'PASO2C FIRMADA', refs: { staging: REF_STG, prod: REF_PROD },
    archivos: [{ ruta: '../migrations/m3.sql', bytes: Buffer.byteLength(mig), sha256: sha(mig), destino: 'prod', orden: 1, requiereFirma: true }, ...rb],
  };
}
const base = (paso: string, extra: Partial<Parameters<typeof planificarRollback>[0]> = {}) => ({
  manifiesto, dirManifiesto: join(raiz, 'supabase/manifiestos'), raiz, destino: 'prod' as const, ref: REF_PROD, url: URL_PROD,
  archivos: [rutaRb(paso)], reporte: 'docs/pliego.md', confirmacion: FRASE(paso), ...extra,
});

beforeAll(() => {
  raiz = mkdtempSync(join(tmpdir(), 'ejecutar-sql-test-'));
  escribir('supabase/migrations/m3.sql', MIG);
  for (const p of PASOS) escribir(rutaRb(p), sqlRb(p));
  escribir('docs/pliego.md', pliego());
  manifiesto = construir();
});
afterAll(() => rmSync(raiz, { recursive: true, force: true }));

/** Cliente falso: estado vivo por paso (true = aplicado), V5 configurable y registro de SQL ejecutado. */
function falso(opts: { v5?: number; aplicado?: Record<string, boolean>; existe?: boolean } = {}) {
  const estado: Record<string, boolean> = { '4c': true, '4b': true, '4a': true, ...(opts.aplicado ?? {}) };
  const ejecutado: string[] = [];
  const cliente: Cliente = {
    async query(sql: string) {
      if (sql === SQL_HUELLA_V5) return { rows: [{ n: opts.v5 ?? 360 }] };
      if (sql === 'BEGIN READ ONLY' || sql === 'ROLLBACK') return { rows: [] };
      const k = Object.keys(SONDEOS_APLICADO).find((x) => SONDEOS_APLICADO[x] === sql);
      if (k) return { rows: [{ existe: opts.existe ?? true, aplicado: estado[k] }] };
      ejecutado.push(sql);
      const m = /paso:(\w+)/.exec(sql);
      if (m) estado[m[1]] = false;
      return { rows: [] };
    },
  };
  return { cliente, estado, ejecutado };
}
const plan = (p: string): PlanRollback => planificarRollback(base(p));

describe('modo normal', () => {
  it('rechaza un archivo de supabase/rollbacks/ en un paso ejecutable', () => {
    const m: Manifiesto = { ...manifiesto, archivos: [{ ...manifiesto.archivos[1], orden: 1 }] };
    expect(() => planificar({ manifiesto: m, dirManifiesto: join(raiz, 'supabase/manifiestos'), raiz, destino: 'prod', ref: REF_PROD, url: URL_PROD, desde: 0, hasta: 98 }))
      .toThrow(/rechaza archivos de supabase\/rollbacks/);
  });
  it('permite la migración y nunca ejecuta los rollbacks de orden 99', () => {
    const r = planificar({ manifiesto, dirManifiesto: join(raiz, 'supabase/manifiestos'), raiz, destino: 'prod', ref: REF_PROD, url: URL_PROD, desde: 0, hasta: 98 });
    expect(r.map((a) => a.ruta)).toEqual(['../migrations/m3.sql']);
  });
});

describe('--rollback: candados estáticos', () => {
  it('rechaza un archivo de supabase/migrations/', () => {
    expect(() => planificarRollback(base('3', { archivos: ['supabase/migrations/m3.sql'] }))).toThrow(/solo admite archivos de supabase\/rollbacks/);
  });
  it('rechaza una ruta que escapa de supabase/rollbacks/', () => {
    expect(() => planificarRollback(base('3', { archivos: ['supabase/rollbacks/../migrations/m3.sql'] }))).toThrow(/solo admite/);
  });
  it('rechaza un rollback que no consta en el manifiesto', () => {
    escribir('supabase/rollbacks/otro.sql', 'BEGIN;\nSELECT 1;\nCOMMIT;\n');
    expect(() => planificarRollback(base('3', { archivos: ['supabase/rollbacks/otro.sql'] }))).toThrow(/no consta en el manifiesto/);
  });
  it('rechaza un archivo cuya huella difiere del manifiesto', () => {
    const m = structuredClone(manifiesto);
    m.archivos.find((a) => a.paso === '4a')!.sha256 = '0'.repeat(64);
    expect(() => planificarRollback({ ...base('4a'), manifiesto: m })).toThrow(/huella distinta/);
  });
  it('rechaza más de un archivo por corrida (y ninguno)', () => {
    expect(() => planificarRollback(base('4c', { archivos: [rutaRb('4c'), rutaRb('4b')] }))).toThrow(/exactamente 1/);
    expect(() => planificarRollback(base('4c', { archivos: [] }))).toThrow(/exactamente 1/);
  });
  it('rechaza un manifiesto cuya secuencia no es 4c → 4b → 4a → 3', () => {
    const m = structuredClone(manifiesto);
    m.archivos.find((a) => a.paso === '4c')!.ordenRollback = 2;
    m.archivos.find((a) => a.paso === '4b')!.ordenRollback = 1;
    expect(() => planificarRollback({ ...base('4c'), manifiesto: m })).toThrow(/secuencia inversa/);
  });
  it('rechaza un SQL sin BEGIN; … COMMIT;', () => {
    const sql = 'SELECT 1;\n';
    escribir('supabase/rollbacks/rb_sinbegin.sql', sql);
    const m = structuredClone(manifiesto);
    m.archivos.find((a) => a.paso === '4c')!.ruta = '../rollbacks/rb_sinbegin.sql';
    m.archivos.find((a) => a.paso === '4c')!.bytes = Buffer.byteLength(sql);
    m.archivos.find((a) => a.paso === '4c')!.sha256 = sha(sql);
    expect(() => planificarRollback({ ...base('4c', { archivos: ['supabase/rollbacks/rb_sinbegin.sql'] }), manifiesto: m })).toThrow(/contrato transaccional/);
    expect(tieneContratoTransaccional('-- c\nBEGIN;\nX;\nCOMMIT;')).toBe(true);
    expect(tieneContratoTransaccional('BEGIN;\nX;\nROLLBACK;')).toBe(false);
  });
  it('rechaza si el pliego dice PENDIENTE, no tiene la firma en la línea 3 o no es el del manifiesto', () => {
    escribir('docs/pliego.md', pliego('**Estado:** PASO2C PENDIENTE DE FIRMA DEL CLO'));
    expect(() => planificarRollback(base('4c'))).toThrow(/no está firmado/);
    escribir('docs/pliego.md', `# Pliego\n**Estado:** PASO2C FIRMADA\n\n${PASOS.map((p) => sha(sqlRb(p))).join('\n')}\n`);
    expect(() => planificarRollback(base('4c'))).toThrow(/no está firmado/);
    escribir('docs/pliego.md', pliego());
    escribir('docs/otro.md', pliego());
    expect(() => planificarRollback(base('4c', { reporte: 'docs/otro.md' }))).toThrow(/no es el pliego del manifiesto/);
    expect(() => planificarRollback(base('4c', { reporte: undefined }))).toThrow(/--reporte/);
  });
  it('rechaza si el pliego firmado no cita la huella del rollback', () => {
    escribir('docs/pliego.md', '# Pliego\n\n**Estado:** PASO2C FIRMADA\n');
    expect(() => planificarRollback(base('4c'))).toThrow(/no cita la huella/);
    escribir('docs/pliego.md', pliego());
  });
  it('rechaza si falta --confirmacion-clo o no es la frase literal del manifiesto', () => {
    expect(() => planificarRollback(base('4c', { confirmacion: undefined }))).toThrow(/confirmacion-clo/);
    expect(() => planificarRollback(base('4c', { confirmacion: 'si' }))).toThrow(/confirmacion-clo/);
    expect(() => planificarRollback(base('4c', { confirmacion: FRASE('4b') }))).toThrow(/confirmacion-clo/);
  });
  it('conserva la validación del ref y de la URL del destino', () => {
    expect(() => planificarRollback(base('4c', { ref: REF_STG }))).toThrow(/no es el de prod/);
    expect(() => planificarRollback(base('4c', { url: URL_PROD.replace(REF_PROD, REF_STG) }))).toThrow(/no apunta|otro destino/);
  });
});

describe('--rollback: estado vivo y ejecución', () => {
  it('rechaza si falla la huella de producción (360 filas V5) y no ejecuta nada', async () => {
    const f = falso({ v5: 359, aplicado: { '4c': false } });
    await expect(ejecutarRollback(f.cliente, 'prod', plan('4b'))).rejects.toThrow(/no parece producción/);
    expect(f.ejecutado).toEqual([]);
  });
  it.each([['4b', '4c'], ['4a', '4b'], ['3', '4a']])('rechaza revertir %s mientras %s siga aplicado (orden inverso por estado de BD)', async (paso, posterior) => {
    const f = falso({ aplicado: { '4c': false, '4b': false, '4a': false, [posterior]: true } });
    await expect(ejecutarRollback(f.cliente, 'prod', plan(paso))).rejects.toThrow(new RegExp(`orden inverso violado.*${paso}.*${posterior}`));
    expect(f.ejecutado).toEqual([]);
  });
  it('falla cerrado si no puede comprobar el estado vivo del paso posterior', async () => {
    const f = falso({ existe: false, aplicado: { '4c': false } });
    await expect(ejecutarRollback(f.cliente, 'prod', plan('4b'))).rejects.toThrow(/falla cerrado/);
    expect(f.ejecutado).toEqual([]);
  });
  it('permite y ejecuta 4c → 4b → 4a → 3, un archivo por corrida', async () => {
    const f = falso();
    for (const p of ORDEN_INVERSO) await ejecutarRollback(f.cliente, 'prod', plan(p), () => undefined);
    expect(f.ejecutado).toEqual(ORDEN_INVERSO.map((p) => sqlRb(p)));
    expect(f.estado).toMatchObject({ '4c': false, '4b': false, '4a': false });
  });
  it('rechaza ejecutar fuera de orden aunque cada archivo sea válido (3 antes que 4c)', async () => {
    const f = falso();
    await expect(ejecutarRollback(f.cliente, 'prod', plan('3'))).rejects.toThrow(/orden inverso violado/);
    expect(f.ejecutado).toEqual([]);
  });
});

describe('manifiesto real de PASO2C', () => {
  const ROOT = process.cwd();
  const man: Manifiesto = JSON.parse(readFileSync(join(ROOT, 'supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json'), 'utf8'));
  const lf = (rel: string) => readFileSync(join(ROOT, 'supabase/manifiestos', rel)).toString('utf8').replace(/\r\n/g, '\n');

  it('cada huella coincide con el archivo (bytes LF) y los rollbacks declaran 4c → 4b → 4a → 3 con su frase', () => {
    for (const a of man.archivos) {
      const t = lf(a.ruta);
      expect(Buffer.byteLength(t), a.ruta).toBe(a.bytes);
      expect(sha(t), a.ruta).toBe(a.sha256);
    }
    const rb = man.archivos.filter((a) => a.ordenRollback !== undefined).sort((a, b) => a.ordenRollback! - b.ordenRollback!);
    expect(rb.map((a) => a.paso)).toEqual([...ORDEN_INVERSO]);
    for (const a of rb) {
      expect(a.orden).toBe(99);
      expect(a.requiereFirmaRollback).toBe(FRASE(a.paso!));
      expect(tieneContratoTransaccional(lf(a.ruta)), a.ruta).toBe(true);
    }
  });
  it('las 7 huellas inmutables siguen idénticas', () => {
    const inmutables: Record<string, string> = {
      '20261211120000_paso3_luna_search_path.sql': '7218726617af1af2cb67b68eb0b79e044a1d9015e7c7b67b3f69652f2a10bb6e',
      '20261211120100_paso4a_harden_functions_execute.sql': '4b34d4cb025e782218c2adab51a87b03fd6a8a5804452278f21c57aa3291bb71',
      '20261211120200_paso4b_harden_tables_view_defaults.sql': 'ca8373c77730affc3a197ebe62363456647888cc01ae6b22f2f01945acf7101f',
      '20261211120300_paso4c_harden_auditor_devops_ro.sql': '9999b6c6dfa6c1977782eceab2d9092ac638f79af9889b6a3ca4a584fc61c030',
      '20261211120100_paso4a_harden_functions_execute_rollback.sql': '9c10ce2b662f0b5f8038ea0faf75621141b82281f36122fb97da79d5cf70bfbe',
      '20261211120200_paso4b_harden_tables_view_defaults_rollback.sql': 'bb2912aaea8eaa9579e1b1b990b5336d6e237ad645767f6f659d4631ae1ac750',
      '20261211120300_paso4c_harden_auditor_devops_ro_rollback.sql': 'b719898e3985964b421a6357040d1bb9164bb4ce3f2eaa9ec93a0ced6b1f3799',
    };
    for (const [nombre, h] of Object.entries(inmutables)) {
      const a = man.archivos.find((x) => x.ruta.endsWith(nombre));
      expect(a?.sha256, nombre).toBe(h);
    }
  });
  it('el pliego del manifiesto trae la firma en la línea 3 y cita las 8 huellas', () => {
    const t = readFileSync(join(ROOT, man.pliego), 'utf8').replace(/\r\n/g, '\n');
    expect(t.split('\n')[2]).toBe(`**Estado:** ${man.firma}`);
    for (const a of man.archivos) expect(t.includes(a.sha256), a.ruta).toBe(true);
  });
});

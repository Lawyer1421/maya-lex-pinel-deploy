/**
 * scripts/olas/ejecutar-sql.ts
 * Ejecutor de terminal segura de un paquete de ola. Lo invocan los envoltorios ejecutar_<destino>.ps1; no se usa el SQL Editor web.
 *
 * Antes de conectar, y abortando sin escribir nada si algo falla:
 *   1. DATABASE_URL viene SOLO del entorno (el .ps1 la pide oculta y la borra al terminar); nunca se imprime;
 *   2. el host o el usuario de la URL contienen el project ref esperado (--ref) y ese ref es el del destino en el manifiesto;
 *   3. cada SQL del rango tiene exactamente los bytes y el sha256 del manifiesto;
 *   4. si algún paso tiene requiereFirma: la línea «**Estado:**» del pliego abre con la fórmula de firma del manifiesto (por omisión
 *      «D1–D8 FIRMADAS»; los dictámenes de corrección usan, p. ej., «C1 FIRMADA») y el pliego cita el sha256 completo de cada uno de esos SQL.
 * Después, ya conectado, comprueba con SQL que la base no es la del otro destino (presencia/ausencia de los lotes V5 de 2026-11-21), y corre
 * cada archivo en orden: cada uno trae su BEGIN/COMMIT y falla cerrado; el primer error detiene la secuencia.
 *
 * Uso: npx tsx scripts/olas/ejecutar-sql.ts --manifiesto <ruta> --destino staging|prod --ref <ref> [--desde N] [--hasta M] [--simular]
 *
 * MODO NORMAL: rechaza con error cualquier archivo bajo supabase/rollbacks/ que figure en un paso ejecutable (orden distinto de 99) y no admite
 * --archivo, --reporte ni --confirmacion-clo. Los pasos de orden 99 (rollbacks) nunca se ejecutan en este modo.
 *
 * MODO --rollback (ruta auditada de rollback; un solo archivo por corrida):
 *   npx tsx scripts/olas/ejecutar-sql.ts --rollback --manifiesto <ruta> --destino prod --ref <ref> --archivo supabase/rollbacks/<archivo>.sql
 *       --reporte <pliego firmado> --confirmacion-clo "<frase literal del manifiesto>" [--simular]
 * Candados, todos obligatorios y previos a escribir nada:
 *   1. el archivo está bajo supabase/rollbacks/ (se rechazan supabase/migrations/ y cualquier otra ruta) y su ruta y huella SHA-256 (bytes LF)
 *      constan exactamente en el manifiesto;
 *   2. exactamente un --archivo por corrida;
 *   3. orden inverso 4c → 4b → 4a → 3: el manifiesto declara esa secuencia (paso/ordenRollback) y, ya conectado y ANTES de abrir la transacción,
 *      una comprobación en solo lectura del estado vivo impide revertir un paso mientras siga aplicado el posterior;
 *   4. confirmación no trivial del CLO: la línea 3 del pliego firmado dice exactamente «**Estado:** <firma del manifiesto>» y --confirmacion-clo
 *      coincide con la frase literal requiereFirmaRollback del archivo en el manifiesto;
 *   5. se conservan los controles del modo normal (DATABASE_URL solo del entorno, ref del destino, huella de 360 filas V5 de producción)
 *      y se exige el contrato transaccional BEGIN; … COMMIT; en el archivo SQL.
 */
import { readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { createHash } from 'node:crypto';

const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');

/** `paso`, `ordenRollback` (1 = primero en revertirse) y `requiereFirmaRollback` (frase literal de --confirmacion-clo) solo los llevan los rollbacks. */
export interface Archivo { ruta: string; bytes: number; sha256: string; destino: 'staging' | 'prod'; orden: number; requiereFirma: boolean; paso?: string; ordenRollback?: number; requiereFirmaRollback?: string }
/** `firma`: fórmula que debe abrir la línea «**Estado:**» del pliego; por omisión «D1–D8 FIRMADAS» (paquetes de ola). */
export interface Manifiesto { ola: string; ingest_batch: string; pliego: string; firma?: string; refs: { staging: string; prod: string }; archivos: Archivo[] }

const FIRMA_OLA = 'D1–D8 FIRMADAS';
/** Secuencia obligatoria de reversión: inversa de la aplicación 3 → 4a → 4b → 4c. */
export const ORDEN_INVERSO = ['4c', '4b', '4a', '3'] as const;

const aSlash = (x: string) => x.split('\\').join('/');

/** Un archivo está «bajo supabase/rollbacks/» si su ruta normalizada tiene ese directorio como padre inmediato. */
export function esRutaRollback(abs: string): boolean {
  return /\/supabase\/rollbacks\/[^/]+$/.test(aSlash(resolve(abs)));
}

/** Contrato transaccional: tras quitar comentarios `--` y líneas vacías, la primera sentencia es BEGIN; y la última COMMIT;. */
export function tieneContratoTransaccional(sql: string): boolean {
  const l = sql.replace(/\r\n/g, '\n').split('\n').map((x) => x.trim()).filter((x) => x && !x.startsWith('--'));
  return l.length >= 2 && /^BEGIN;$/i.test(l[0]) && /^COMMIT;$/i.test(l[l.length - 1]);
}

export function refDeUrl(url: string): string[] {
  const u = new URL(url);
  return [u.hostname, decodeURIComponent(u.username)];
}

/** El pliego está firmado si y solo si su línea de estado empieza por «**Estado:** <fórmula>» (por omisión «D1–D8 FIRMADAS»). */
export function estaFirmado(pliego: string, formula: string = FIRMA_OLA): boolean {
  const f = formula.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^\\*\\*Estado:\\*\\*\\s*\\**${f}(?![\\p{L}\\p{N}])`, 'mu').test(pliego);
}

/** Comprobaciones de destino compartidas por ambos modos (ref del manifiesto y de la URL; la URL no puede contener el ref del otro destino). */
function validarDestino(m: Manifiesto, destino: 'staging' | 'prod', ref: string, url: string): void {
  if (m.refs[destino] !== ref) throw new Error(`el ref ${ref} no es el de ${destino} en el manifiesto (${m.refs[destino]})`);
  const otro = destino === 'prod' ? m.refs.staging : m.refs.prod;
  const partes = refDeUrl(url);
  if (!partes.some((x) => x.includes(ref))) throw new Error(`DATABASE_URL no apunta a ${ref} (host/usuario no lo contienen)`);
  if (partes.some((x) => x.includes(otro))) throw new Error(`DATABASE_URL contiene el ref del otro destino (${otro})`);
}

export function planificar(p: { manifiesto: Manifiesto; dirManifiesto: string; raiz: string; destino: 'staging' | 'prod'; ref: string; url: string; desde: number; hasta: number }): Array<Archivo & { sql: string }> {
  const { manifiesto: m } = p;
  validarDestino(m, p.destino, p.ref, p.url);
  const pasos = m.archivos.filter((a) => a.destino === p.destino && a.orden >= p.desde && a.orden <= p.hasta && a.orden !== 99).sort((a, b) => a.orden - b.orden);
  if (pasos.length === 0) throw new Error('ningún paso en el rango pedido');
  const enRollbacks = pasos.filter((a) => esRutaRollback(join(p.dirManifiesto, a.ruta)));
  if (enRollbacks.length) throw new Error(`el modo normal rechaza archivos de supabase/rollbacks/ (${enRollbacks.map((a) => a.ruta).join(', ')}); usar --rollback con orden literal del CLO`);
  const cargados = pasos.map((a) => {
    const buf = readFileSync(join(p.dirManifiesto, a.ruta));
    if (buf.length !== a.bytes || sha(buf) !== a.sha256) throw new Error(`${a.ruta}: huella distinta del manifiesto (¿editado o convertido a CRLF?)`);
    return { ...a, sql: buf.toString('utf8') };
  });
  const conFirma = cargados.filter((a) => a.requiereFirma);
  if (conFirma.length > 0) {
    let pliego: string;
    try { pliego = readFileSync(resolve(p.raiz, m.pliego), 'utf8'); } catch { throw new Error(`no se encuentra el pliego ${m.pliego}`); }
    // La firma se lee SOLO en la línea «**Estado:**» (no en cualquier parte: las instrucciones del pliego mencionan la frase).
    const formula = m.firma ?? FIRMA_OLA;
    if (!estaFirmado(pliego, formula)) throw new Error(`el pliego ${m.pliego} no está firmado (la línea «**Estado:**» no dice «${formula}»)`);
    const sinCitar = conFirma.filter((a) => !pliego.includes(a.sha256));
    if (sinCitar.length) throw new Error(`el pliego firmado no cita la huella de: ${sinCitar.map((a) => a.ruta).join(', ')}`);
  }
  return cargados;
}

export interface PlanRollback { archivo: Archivo & { sql: string }; paso: string }

/** Candados estáticos del modo --rollback (no tocan la base). Un solo archivo; ruta y huella del manifiesto; contrato transaccional; pliego firmado; frase del CLO. */
export function planificarRollback(p: { manifiesto: Manifiesto; dirManifiesto: string; raiz: string; destino: 'staging' | 'prod'; ref: string; url: string; archivos: string[]; reporte?: string; confirmacion?: string }): PlanRollback {
  const m = p.manifiesto;
  if (p.archivos.length !== 1) throw new Error(`--rollback exige exactamente 1 --archivo por corrida (recibidos: ${p.archivos.length})`);
  validarDestino(m, p.destino, p.ref, p.url);

  const abs = resolve(p.raiz, p.archivos[0]);
  const rel = aSlash(relative(p.raiz, abs));
  if (!/^supabase\/rollbacks\/[^/]+\.sql$/.test(rel)) throw new Error(`--rollback solo admite archivos de supabase/rollbacks/ (recibido: ${p.archivos[0]})`);

  // El manifiesto declara la secuencia inversa completa: 4c → 4b → 4a → 3, numerada 1..4.
  const secuencia = m.archivos.filter((a) => a.ordenRollback !== undefined).sort((a, b) => (a.ordenRollback as number) - (b.ordenRollback as number));
  if (secuencia.map((a) => a.paso).join(',') !== ORDEN_INVERSO.join(',') || secuencia.some((a, i) => a.ordenRollback !== i + 1)) {
    throw new Error(`el manifiesto no declara la secuencia inversa ${ORDEN_INVERSO.join(' → ')} (paso/ordenRollback)`);
  }
  if (secuencia.some((a) => !esRutaRollback(join(p.dirManifiesto, a.ruta)))) throw new Error('el manifiesto declara como rollback un archivo fuera de supabase/rollbacks/');

  const e = m.archivos.find((a) => resolve(p.dirManifiesto, a.ruta) === abs);
  if (!e) throw new Error(`${rel}: no consta en el manifiesto`);
  if (e.ordenRollback === undefined || !e.paso || !e.requiereFirmaRollback) throw new Error(`${rel}: el manifiesto no lo declara como rollback (paso/ordenRollback/requiereFirmaRollback)`);
  if (e.destino !== p.destino) throw new Error(`${rel}: el manifiesto lo declara para ${e.destino}, no para ${p.destino}`);

  let buf: Buffer;
  try { buf = readFileSync(abs); } catch { throw new Error(`${rel}: no se puede leer`); }
  if (buf.length !== e.bytes || sha(buf) !== e.sha256) throw new Error(`${rel}: huella distinta del manifiesto (¿editado o convertido a CRLF?)`);
  const sql = buf.toString('utf8');
  if (!tieneContratoTransaccional(sql)) throw new Error(`${rel}: falta el contrato transaccional BEGIN; … COMMIT;`);

  // Pliego firmado: debe ser el del manifiesto, con la firma exacta en su línea 3, y citar la huella de este rollback.
  if (!p.reporte) throw new Error('--rollback exige --reporte (pliego firmado)');
  if (resolve(p.raiz, p.reporte) !== resolve(p.raiz, m.pliego)) throw new Error(`--reporte no es el pliego del manifiesto (${m.pliego})`);
  if (!m.firma) throw new Error('el manifiesto no declara la fórmula de firma');
  let pliego: string;
  try { pliego = readFileSync(resolve(p.raiz, p.reporte), 'utf8'); } catch { throw new Error(`no se encuentra el pliego ${p.reporte}`); }
  const linea3 = pliego.replace(/\r\n/g, '\n').split('\n')[2];
  if (linea3 !== `**Estado:** ${m.firma}`) throw new Error(`el pliego no está firmado (su línea 3 no dice exactamente «**Estado:** ${m.firma}»)`);
  if (!pliego.includes(e.sha256)) throw new Error('el pliego firmado no cita la huella de este rollback');

  if (p.confirmacion === undefined || p.confirmacion !== e.requiereFirmaRollback) throw new Error('falta --confirmacion-clo o no coincide con la frase literal del manifiesto para este rollback');
  return { archivo: { ...e, sql }, paso: e.paso };
}

export interface Cliente { query(sql: string): Promise<{ rows: Array<Record<string, unknown>> }> }

/** Huella de la base: prod tiene los 360 V5 del 2026-11-21; staging los tiene en V4. Distingue destinos aunque la URL fuera un alias. */
export const SQL_HUELLA_V5 = `SELECT count(*)::int AS n FROM public.biblioteca_vectores WHERE ingest_batch IN ('A03_CODIGO_NINEZ_01','A04_D35_2013_01','PILOTO_D284_2013_01') AND metadata->>'estado_v' = 'V5'`;

export async function verificarHuellaDestino(client: Cliente, destino: 'staging' | 'prod'): Promise<void> {
  const r = await client.query(SQL_HUELLA_V5);
  const v5 = r.rows[0].n as number;
  if (destino === 'prod' && v5 !== 360) throw new Error(`la base conectada no parece producción (V5 del 2026-11-21: ${v5} ≠ 360)`);
  if (destino === 'staging' && v5 !== 0) throw new Error(`la base conectada no parece staging (tiene ${v5} filas V5)`);
}

/** Sondeos de solo lectura: ¿sigue aplicado el paso indicado? `existe` = la base trae el objeto sondeado; `aplicado` = el endurecimiento sigue vigente. */
export const SONDEOS_APLICADO: Record<string, string> = {
  '4c': `SELECT (SELECT count(*) FROM pg_roles WHERE rolname = 'auditor_devops_ro') = 1 AS existe,
  coalesce((SELECT NOT rolcanlogin FROM pg_roles WHERE rolname = 'auditor_devops_ro'), false) AS aplicado`,
  '4b': `SELECT to_regclass('public.v_biblio_posible_anon_erronea') IS NOT NULL AS existe,
  coalesce((SELECT 'security_invoker=true' = ANY (c.reloptions) FROM pg_class c WHERE c.oid = to_regclass('public.v_biblio_posible_anon_erronea')), false) AS aplicado`,
  '4a': `SELECT to_regprocedure('public.buscar_biblioteca_v2(public.vector,text,text,integer,boolean)') IS NOT NULL AS existe,
  coalesce((SELECT NOT EXISTS (SELECT 1 FROM aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a WHERE a.grantee = 0)
            FROM pg_proc p WHERE p.oid = to_regprocedure('public.buscar_biblioteca_v2(public.vector,text,text,integer,boolean)')), false) AS aplicado`,
};

/**
 * Orden inverso contra el estado vivo, en solo lectura y ANTES de abrir la transacción del rollback:
 * no se revierte un paso mientras siga aplicado el posterior (4b exige 4c revertido; 4a exige 4b revertido; 3 exige 4a revertido).
 */
export async function verificarOrdenInversoVivo(client: Cliente, paso: string): Promise<void> {
  const i = (ORDEN_INVERSO as readonly string[]).indexOf(paso);
  if (i === -1) throw new Error(`paso de rollback desconocido: ${paso}`);
  if (i === 0) return;
  const posterior = ORDEN_INVERSO[i - 1];
  await client.query('BEGIN READ ONLY');
  try {
    const r = await client.query(SONDEOS_APLICADO[posterior]);
    const fila = r.rows[0] as { existe?: boolean; aplicado?: boolean } | undefined;
    if (!fila || fila.existe !== true) throw new Error(`no se puede comprobar el estado vivo del paso ${posterior}; se aborta (falla cerrado)`);
    if (fila.aplicado === true) throw new Error(`orden inverso violado: no se puede revertir el paso ${paso} mientras el paso ${posterior} siga aplicado (secuencia ${ORDEN_INVERSO.join(' → ')})`);
  } finally {
    try { await client.query('ROLLBACK'); } catch { /* ya cerrada */ }
  }
}

/** Ya conectado: huella del destino, orden inverso vivo y, solo entonces, el SQL del rollback (que trae su propio BEGIN/COMMIT y falla cerrado). */
export async function ejecutarRollback(client: Cliente, destino: 'staging' | 'prod', plan: PlanRollback, log: (s: string) => void = console.log): Promise<void> {
  await verificarHuellaDestino(client, destino);
  await verificarOrdenInversoVivo(client, plan.paso);
  log(`→ ${plan.archivo.ruta}`);
  await client.query(plan.archivo.sql);
}

function args(nombre: string): string[] {
  const out: string[] = [];
  process.argv.forEach((x, i) => { if (x === `--${nombre}` && process.argv[i + 1] !== undefined) out.push(process.argv[i + 1]); });
  return out;
}
const arg = (nombre: string): string | undefined => args(nombre)[0];

async function main(): Promise<void> {
  const rutaManifiesto = arg('manifiesto');
  const destino = arg('destino') as 'staging' | 'prod' | undefined;
  const ref = arg('ref');
  const rollback = process.argv.includes('--rollback');
  if (!rutaManifiesto || (destino !== 'staging' && destino !== 'prod') || !ref) throw new Error('uso: ver cabecera del archivo');
  if (!rollback && (args('archivo').length || arg('reporte') !== undefined || arg('confirmacion-clo') !== undefined)) {
    throw new Error('--archivo, --reporte y --confirmacion-clo solo existen en modo --rollback');
  }
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL no está en el entorno (el .ps1 la solicita oculta)');
  const manifiesto: Manifiesto = JSON.parse(readFileSync(rutaManifiesto, 'utf8'));
  const dirManifiesto = dirname(resolve(rutaManifiesto));

  let plan: PlanRollback | undefined;
  let pasos: Array<Archivo & { sql: string }> = [];
  if (rollback) {
    plan = planificarRollback({ manifiesto, dirManifiesto, raiz: process.cwd(), destino, ref, url, archivos: args('archivo'), reporte: arg('reporte'), confirmacion: arg('confirmacion-clo') });
    console.log(`Rollback ${manifiesto.ola} · paso ${plan.paso} → ${destino} (${ref}):`);
    console.log(`  ${plan.archivo.ruta}  sha256 ${plan.archivo.sha256}  [firma y confirmación del CLO verificadas]`);
  } else {
    pasos = planificar({ manifiesto, dirManifiesto, raiz: process.cwd(), destino, ref, url, desde: Number(arg('desde') ?? 0), hasta: Number(arg('hasta') ?? 98) });
    console.log(`Plan ${manifiesto.ola} · ${manifiesto.ingest_batch} → ${destino} (${ref}):`);
    for (const a of pasos) console.log(`  ${a.orden}. ${a.ruta}  sha256 ${a.sha256}${a.requiereFirma ? '  [firma CLO verificada]' : ''}`);
  }
  if (process.argv.includes('--simular')) { console.log('--simular: no se conecta.'); return; }

  const { Client } = await import('pg');
  const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: false }, statement_timeout: 600_000 });
  client.on('notice', (n) => console.log(`  NOTICE: ${n.message}`));
  await client.connect();
  try {
    if (plan) {
      await ejecutarRollback(client as unknown as Cliente, destino, plan);
      return;
    }
    await verificarHuellaDestino(client as unknown as Cliente, destino);
    for (const a of pasos) {
      console.log(`→ ${a.ruta}`);
      const res = await client.query(a.sql);
      const ultimos = (Array.isArray(res) ? res : [res]).filter((x) => x.rows && x.rows.length > 0);
      for (const x of ultimos) console.table(x.rows);
    }
  } catch (e) {
    try { await client.query('ROLLBACK'); } catch { /* sin transacción abierta */ }
    throw e;
  } finally {
    await client.end();
  }
}

if (process.argv[1]?.endsWith('ejecutar-sql.ts')) {
  main().catch((e) => { console.error(`ABORTADO: ${e instanceof Error ? e.message : String(e)}`); process.exit(1); });
}

/**
 * PR216-H02 — validación final OFFLINE de Luna con filas REALES archivadas de producción (sin red, sin Supabase remoto, sin OpenAI real).
 *
 *  A. Incidente del art. 351 constitucional, diez etapas, POR LA RUTA REAL POST /api/chat (buscarRAG real → buscarArticuloExacto real →
 *     resolverArticuloExacto real → clasificador CLO real → motor Luna real), con Supabase y OpenAI simulados.
 *  B. Matriz de las 20 fuentes V5 archivadas por el motor Luna real con cliente simulado.
 *  C. Negativas: decretos inventados, instrumentos incorrectos, artículos inexistentes, jurisdicciones incompatibles y citas sin respaldo.
 * R4 NUNCA se desactiva ni se omite: es la misma `mencionesNoValidadas` del motor.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { FragmentoRAG } from '@/lib/legal-retrieval/types';
import { anotarFragmentosClo, instrumentIdDeFragmento, mencionesNoValidadas, resumenEvidenciaClo } from '@/lib/legal-retrieval/clo-guards';
import { diagnosticarNormId } from '@/lib/legal-retrieval/instrument-alias';
import { detectarArticuloExacto, resolverArticuloExacto } from '@/lib/legal-retrieval/exact-resolver';
import { objetivosDeConsulta } from '@/lib/legal-retrieval/r3-objetivos';
import { citasValidadasDeLuna } from '@/lib/luna/citas';
import { crearMotorLuna } from '@/lib/luna/engine';
import type { ClienteLuna } from '@/lib/luna/adapter';
import type { ContadorCostos } from '@/lib/luna/cost-counter';
import { FX, filaExacta, real, type FilaReal } from './fixtures/identidad-reales';

const ORIGINAL_ENV = { ...process.env };
const CON_351 = real('OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:351');
const PREGUNTA_351 = '¿Qué dispone el artículo 351 de la Constitución de la República?';

// ── Motor Luna con cliente simulado ────────────────────────────────────────────────────────────────────────────────────────────────────────
type Claim = { claim_id: string; text: string; citations: Array<{ chunk_id: string; support: string }> };
function motorConSalida(salida: { decision: string; abstention_reason?: string | null; claims: Claim[] }) {
  const create = vi.fn().mockResolvedValue({ output_text: JSON.stringify({ abstention_reason: null, ...salida }), usage: { input_tokens: 900, output_tokens: 120 } });
  const cliente: ClienteLuna = { responses: { create }, models: { retrieve: vi.fn().mockImplementation(async (id: string) => ({ id })) } };
  const contador: ContadorCostos = { global: true, reservar: async () => true, liquidar: async () => {} };
  const registros: Array<{ estado: string; motivo?: string | null; motivoR3?: string }> = [];
  const m = crearMotorLuna({ env: { NODE_ENV: 'test', LUNA_ENABLED: '1' }, crearCliente: () => cliente, registrar: (r) => { registros.push(r as never); }, contador });
  return { m, create, registros };
}
const anotarSellado = (f: FragmentoRAG): FragmentoRAG => anotarFragmentosClo([f])[0];
const claimDe = (f: { id?: string; contenido: string }, texto = f.contenido): Claim => ({ claim_id: 'c1', text: texto, citations: [{ chunk_id: f.id as string, support: 'DIRECT' }] });
const entradaLuna = (pregunta: string, fragmentos: FragmentoRAG[]) => ({ queryId: 'q-h02', pregunta, fragmentos, tier: 'free' as const, retrievalState: 'EXACT_SUCCESS' as const });

beforeEach(() => { process.env.OPENAI_API_KEY = 'sk-test-fake'; });
afterEach(() => { process.env = { ...ORIGINAL_ENV }; });

// ── A. Art. 351: diez etapas por la ruta real POST /api/chat ───────────────────────────────────────────────────────────────────────────────
/** Supabase simulado que aplica en memoria los filtros `.eq()` de la consulta exacta sobre las filas reales archivadas (sin red). */
function supabaseSimulado(filas: FilaReal[]) {
  const mk = (filtros: Array<[string, unknown]>): any => ({
    select: () => mk(filtros),
    eq: (c: string, v: unknown) => mk([...filtros, [c, v]]),
    in: () => mk(filtros), or: () => mk(filtros), order: () => mk(filtros), limit: () => mk(filtros), range: () => mk(filtros),
    then: (res: (v: { data: unknown[]; error: null }) => void) => {
      const data = filas
        .map((r) => ({ ...r, revision_pendiente: false }))
        .filter((r) => filtros.every(([c, v]) => (r as unknown as Record<string, unknown>)[c] === v));
      res({ data, error: null });
    },
  });
  return { from: () => mk([]), rpc: () => mk([]) };
}
function leerSSE(raw: string) {
  return raw.split('\n\n').filter((c) => c.startsWith('data: ')).map((c) => JSON.parse(c.slice('data: '.length)));
}
async function consultarPorLaRuta(pregunta: string, filas: FilaReal[], respuestaLuna: unknown) {
  vi.resetModules();
  process.env.LUNA_ENABLED = '1'; process.env.OPENAI_API_KEY = 'sk-test-fake'; process.env.LUNA_COST_COUNTER = 'local_canary_only';
  process.env.ANTHROPIC_API_KEY = 'fake-key'; process.env.LLM_PROVIDER = 'anthropic';
  process.env.RAG_BACKEND = 'supabase'; process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://supabase.invalid'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'fake';
  const openaiCreate = vi.fn().mockResolvedValue({ output_text: JSON.stringify(respuestaLuna), usage: { input_tokens: 800, output_tokens: 90 } });
  const anthropicCreate = vi.fn().mockImplementation(async () => (async function* () {
    yield { type: 'message_start', message: { usage: { input_tokens: 1 } } };
    yield { type: 'content_block_start', content_block: { type: 'text' } };
    yield { type: 'content_block_delta', delta: { type: 'text_delta', text: 'RESPALDO' } };
    yield { type: 'message_stop' };
  })());
  vi.doMock('openai', () => ({ default: class { responses = { create: openaiCreate }; models = { retrieve: async (id: string) => ({ id }) }; } }));
  vi.doMock('@anthropic-ai/sdk', () => ({ default: class { static APIError = class extends Error {}; messages = { create: anthropicCreate }; } }));
  vi.doMock('next/server', async () => ({ ...(await vi.importActual<typeof import('next/server')>('next/server')), after: (fn: () => unknown) => { fn(); } }));
  const permitido = { allowed: true, remaining: 2, tier: 'free', resetAt: new Date().toISOString() };
  vi.doMock('@/lib/rate-limit', () => ({
    checkRateLimit: vi.fn().mockResolvedValue(permitido), reserveRateLimit: vi.fn().mockResolvedValue(permitido), incrementRateLimit: vi.fn().mockResolvedValue(undefined),
    releaseRateLimit: vi.fn().mockResolvedValue(undefined), checkAndIncrementRateLimit: vi.fn().mockResolvedValue(permitido),
    RateLimitStoreError: class extends Error { code = 'STORE_ERROR'; }, esFalloProveedorQueDevuelveCuota: () => false, esFalloOpenRouterQueDevuelveCuota: () => false,
    getUserIdentifierVerificado: vi.fn().mockResolvedValue('ip:test'), getVerifiedEmail: vi.fn().mockResolvedValue(null), getUserIdentifier: vi.fn().mockReturnValue('ip:test'),
    buildUserIdentifierFromEmail: (e: string) => `email:${e}`,
  }));
  vi.doMock('@/lib/flags', () => ({ isFlagEnabledForUser: vi.fn().mockImplementation(async (f: string) => f === 'flag_luna_responses') }));
  vi.doMock('@/lib/analytics/logger', () => ({ logConsulta: vi.fn().mockResolvedValue(undefined), hashUsuario: vi.fn().mockReturnValue('h') }));
  vi.doMock('@/lib/websearch/tavily', () => ({ buscarWeb: vi.fn(), formatearContextoWeb: vi.fn().mockReturnValue(''), AVISO_BUSQUEDA_FALLIDA: '' }));
  vi.doMock('@/lib/self-learning/buscar-plantilla', () => ({ buscarPlantilla: vi.fn().mockResolvedValue([]), formatearContextoPlantilla: vi.fn().mockReturnValue('') }));
  vi.doMock('@/lib/supabase', async () => ({ ...(await vi.importActual<typeof import('@/lib/supabase')>('@/lib/supabase')), createServerSupabaseClient: () => supabaseSimulado(filas) }));
  const resultadosRag: Array<{ fragmentos: FragmentoRAG[]; outcome?: { state?: string } }> = [];
  vi.doMock('@/lib/rag/search', async () => {
    const actual = await vi.importActual<typeof import('@/lib/rag/search')>('@/lib/rag/search');
    return { ...actual, buscarRAG: async (...a: Parameters<typeof actual.buscarRAG>) => { const r = await actual.buscarRAG(...a); resultadosRag.push(r as never); return r; } };
  });
  const { POST } = await import('@/app/api/chat/route');
  const res = await POST({ json: async () => ({ messages: [{ role: 'user', content: pregunta }], mode: 'analisis', luna: { modalidad: 'consulta_juridica_general', aceptado: true, aviso_version: '2026-10-29.v1' } }) } as any);
  const crudo = await res.text();
  const eventos = leerSSE(crudo);
  return { eventos, done: eventos.find((e) => e.type === 'done'), texto: eventos.filter((e) => e.type === 'text').map((e) => e.text).join(''), openaiCreate, anthropicCreate, resultadosRag };
}

describe('A. Art. 351 constitucional: las diez etapas con la fila real archivada', () => {
  const claimOk = { decision: 'ANSWER', abstention_reason: null, claims: [{ claim_id: 'c1', text: CON_351.contenido, citations: [{ chunk_id: CON_351.id, support: 'DIRECT' }] }] };

  it('etapas 1–5 con las funciones reales: consulta, recuperación EXACT, identidad canónica, PRIMARY y Evidence Gate', () => {
    const det = detectarArticuloExacto(PREGUNTA_351);
    expect(det, 'etapa 1: la consulta se reconoce como artículo exacto').toMatchObject({ numero: '351', instrumento: 'CONSTITUCION' });
    const r = resolverArticuloExacto([filaExacta(CON_351)], '351', 'CONSTITUCION', 'HN');
    expect(r.ambiguo).toBe(false);
    expect(r.fragmentos, 'etapa 2: recuperación EXACT').toHaveLength(1);
    const f = r.fragmentos[0];
    expect(f.id).toBe(CON_351.id);
    const d = diagnosticarNormId(f.norm_id as string, { jurisdiccionFila: f.jurisdiccion, objetivo: 'HN', instrumentoPorFuente: 'CONSTITUCION' });
    expect(d, 'etapa 3: identidad canónica válida (alias HN:CONSTITUCION_REPUBLICA → CONSTITUCION, id original conservado)').toMatchObject({ ok: true, original: 'HN:CONSTITUCION_REPUBLICA', instrumento: 'CONSTITUCION', viaAlias: true });
    expect(f, 'etapa 4: PRIMARY').toMatchObject({ rol_evidencia: 'PRIMARY', instrument_id: 'CONSTITUCION', bloqueos_clo: [] });
    expect(resumenEvidenciaClo(r.fragmentos, {}, objetivosDeConsulta(PREGUNTA_351)).suficiente, 'etapa 5: Evidence Gate').toBe(true);
  });

  it('etapas 6–9 con el motor Luna real y cliente simulado: r.estado === ANSWER, R4 satisfecha, cita correcta y verificable', async () => {
    const f = resolverArticuloExacto([filaExacta(CON_351)], '351', 'CONSTITUCION', 'HN').fragmentos[0];
    const { m, create } = motorConSalida(claimOk);
    const r = await m.responder(entradaLuna(PREGUNTA_351, [f]));
    expect(create, 'etapa 6: cliente OpenAI simulado invocado una vez').toHaveBeenCalledTimes(1);
    const cuerpo = create.mock.calls[0][0];
    expect(cuerpo.store).toBe(false);
    expect(JSON.parse(cuerpo.input).evidence.map((e: { chunk_id: string }) => e.chunk_id)).toEqual([CON_351.id]);
    expect(r.estado, 'etapa 8').toBe('ANSWER');
    if (r.estado !== 'ANSWER') return;
    expect(mencionesNoValidadas(r.texto, [f]), 'etapa 7: R4 satisfactoria sobre el texto final').toEqual([]);
    expect(r.texto).toMatch(/art\. 351/);
    expect(r.chunkIdsValidados, 'etapa 9: la cita es el fragmento 351 recuperado').toEqual([CON_351.id]);
    expect(citasValidadasDeLuna([f], r.chunkIdsValidados)).toEqual([{ articulo: '351', texto: CON_351.contenido, fuente: CON_351.fuente, vigente: true, hash: f.hash }]);
  });

  it('las diez etapas por la ruta real POST /api/chat: recuperación EXACT real, Luna aplicada y entrega SSE con la cita', async () => {
    const { eventos, done, texto, openaiCreate, anthropicCreate, resultadosRag } = await consultarPorLaRuta(PREGUNTA_351, FX.filas, claimOk);
    expect(eventos.map((e) => e.type), 'etapa 10: el usuario recibe texto y cierre por SSE').toEqual(['status', 'text', 'done']);
    expect(openaiCreate).toHaveBeenCalledTimes(1);
    expect(anthropicCreate).not.toHaveBeenCalled();
    expect(done.luna).toBe('aplicada');
    expect(done.model).toBe('gpt-6-luna');
    expect(resultadosRag, 'etapa 2: buscarRAG real devolvió recuperación EXACT').toHaveLength(1);
    expect(resultadosRag[0].outcome?.state).toBe('EXACT_SUCCESS');
    expect(resultadosRag[0].fragmentos[0]).toMatchObject({ id: CON_351.id, rol_evidencia: 'PRIMARY', norm_id: 'HN:CONSTITUCION_REPUBLICA' });
    expect(texto).toContain(CON_351.contenido.slice(0, 40));
    expect(texto).toMatch(/art\. 351/);
    expect(done.citas).toHaveLength(1);
    expect(done.citas[0]).toMatchObject({ articulo: '351', texto: CON_351.contenido, vigente: true });
    expect(done.citas[0].fuente).toBe(CON_351.fuente);
  });
});

// ── B. Matriz de las 20 fuentes V5 archivadas ──────────────────────────────────────────────────────────────────────────────────────────────
const NOTARIADO_RESTRINGIDOS = new Set(['11', '17', '27', '72', '72-A', '73', '84', '87', '93']);
/** Una fila vigente, con texto sustantivo y no restringida, de cada lote archivado (la que el generador de la fixture dejó como muestra). */
function muestraDe(carpeta: string): FilaReal {
  const c = FX.filas.filter((f) => f.lote === carpeta && f.es_norma_vigente && !/^derogad/i.test(f.contenido.trim()) && (carpeta !== 'ola10-not' || !NOTARIADO_RESTRINGIDOS.has(f.num_articulo)));
  if (c.length === 0) throw new Error(`sin fila de muestra en ${carpeta}`);
  return c[0];
}
const nombreCorto = (fuente: string) => fuente.replace(/\s*\(.*$/, '');

/**
 * Resultado esperado por fuente (documentado, no oculto). ANSWER = recuperación EXACT → identidad → PRIMARY → Evidence Gate → Luna ANSWER con R4 activa.
 * Los demás son BARRERAS fail-closed PREEXISTENTES y ajenas a la identidad canónica (ver el PR, riesgos residuales): el test exige que sigan
 * cerrando por esa causa; si una mejora futura las abre, el test falla para que se actualice esta tabla con decisión del CLO.
 */
const SOLO_ENCABEZADO = new Set(['ola1-cpp', 'ola10-not', 'ola11-adop']); // V5 sin «Artículo N.», fuera de la allowlist: con el encabezado llegan a ANSWER
const ENCABEZADO_Y_ROTULO = new Set(['ola4-cc']); // además, el rótulo («Decreto del Poder Ejecutivo del 8 de febrero de 1906») no pasa R4
const R4_ROTULO = new Set(['ola12-la', 'ola12-ljc', 'ola13-lpa', 'ola13-rlmun', 'ola14-lgap']); // R4 MENCION_NO_VALIDADA: el rótulo nombra un instrumento fuera de la tabla de alias de R4
const OTRAS_BARRERAS = new Set(['ola12-loat', 'ola15-lgm', 'ola16-rrgm']); // privacidad / R3-R4 sobre el nombre largo o las menciones internas del texto
const sinExactaLote = (c: string) => SOLO_ENCABEZADO.has(c) || ENCABEZADO_Y_ROTULO.has(c);
const llegaAAnswer = (c: string) => !ENCABEZADO_Y_ROTULO.has(c) && !R4_ROTULO.has(c) && !OTRAS_BARRERAS.has(c);

describe('B. Matriz de las 20 fuentes V5 archivadas: exacta → identidad → PRIMARY → Evidence Gate → Luna (R4 activa)', () => {
  it('la fixture contiene las 20 fuentes V5 archivadas', () => { expect(FX.lotes).toHaveLength(20); });
  it('8 fuentes llegan a ANSWER por la ruta exacta actual, 3 más con el encabezado «Artículo N.», y 9 cierran fail-closed por causas documentadas; ninguna cierra por identidad', () => {
    expect(FX.lotes.filter((l) => llegaAAnswer(l.carpeta) && !sinExactaLote(l.carpeta))).toHaveLength(8);
    expect(FX.lotes.filter((l) => llegaAAnswer(l.carpeta) && sinExactaLote(l.carpeta))).toHaveLength(3);
    expect(FX.lotes.filter((l) => !llegaAAnswer(l.carpeta))).toHaveLength(9);
  });
  it.each(FX.lotes.map((l) => [l.carpeta, l.normId] as const))('%s (%s)', async (carpeta, normId) => {
    const lote = FX.lotes.find((l) => l.carpeta === carpeta)!;
    const fila0 = muestraDe(carpeta);
    const sinExacta = sinExactaLote(carpeta);
    // Fuentes V5 sin «Artículo N.»: hoy la ruta exacta no las devuelve (brecha preexistente, fuera de la allowlist). Se demuestra además que, con el
    // encabezado, TODO lo demás (identidad, PRIMARY, gate, Luna, R4, cita) funciona: el único obstáculo restante no es de identidad.
    const fila: FilaReal = sinExacta ? { ...fila0, contenido: `Artículo ${fila0.num_articulo}. ${fila0.contenido}` } : fila0;
    const inst = instrumentIdDeFragmento({ fuente: lote.fuente });
    expect(inst, 'el instrumento se identifica por la fuente real').not.toBeNull();
    const pregunta = `¿Qué dispone el artículo ${fila.num_articulo} del ${nombreCorto(lote.fuente)}?`;
    const det = detectarArticuloExacto(pregunta);
    expect(det?.numero, 'etapa 1').toBe(fila.num_articulo);
    if (sinExacta) expect(resolverArticuloExacto([filaExacta(fila0)], fila0.num_articulo, (det?.instrumento ?? inst) as never, 'HN').fragmentos, `etapa 2: ${carpeta} sin encabezado no se recupera (brecha preexistente)`).toEqual([]);
    const r = resolverArticuloExacto([filaExacta(fila)], fila.num_articulo, (det?.instrumento ?? inst) as never, 'HN');
    expect(r.fragmentos, `etapa 2 (recuperación EXACT) ${normId}`).toHaveLength(1);
    const f = r.fragmentos[0];
    // Identidad (lo que corrige este PR): válida y PRIMARY en TODAS las fuentes recuperables.
    expect(diagnosticarNormId(f.norm_id as string, { jurisdiccionFila: 'HN', objetivo: 'HN', instrumentoPorFuente: inst }).ok, `etapa 3: identidad ${f.norm_id}`).toBe(true);
    expect(f.rol_evidencia, `etapa 4: ${(f.bloqueos_clo ?? []).join(',')}`).toBe('PRIMARY');
    expect(resumenEvidenciaClo(r.fragmentos, {}, objetivosDeConsulta(pregunta)).suficiente, 'etapa 5: Evidence Gate').toBe(true);
    const { m, create, registros } = motorConSalida({ decision: 'ANSWER', claims: [claimDe(f)] });
    const out = await m.responder(entradaLuna(pregunta, r.fragmentos));
    if (!llegaAAnswer(carpeta)) {
      expect(out.estado, `${carpeta}: barrera fail-closed esperada (R4/R3/privacidad, no identidad)`).not.toBe('ANSWER');
      expect(['ABSTAIN', 'SKIPPED']).toContain(out.estado);
      return;
    }
    expect(create, 'etapa 6').toHaveBeenCalledTimes(1);
    expect(out.estado, `etapa 8 (${JSON.stringify(registros.at(-1))})`).toBe('ANSWER');
    if (out.estado !== 'ANSWER') return;
    expect(mencionesNoValidadas(out.texto, r.fragmentos), 'etapa 7: R4').toEqual([]);
    expect(citasValidadasDeLuna(r.fragmentos, out.chunkIdsValidados).map((c) => c.articulo), 'etapa 9').toEqual([fila.num_articulo]);
  });
});

// ── C. Negativas: R4 y las barreras de identidad siguen activas ────────────────────────────────────────────────────────────────────────────
describe('C. Negativas: ninguna se convierte en ANSWER', () => {
  const f351 = () => resolverArticuloExacto([filaExacta(CON_351)], '351', 'CONSTITUCION', 'HN').fragmentos[0];
  const responder = async (pregunta: string, fragmentos: FragmentoRAG[], claims: Claim[]) => {
    const { m, create } = motorConSalida({ decision: 'ANSWER', claims });
    return { r: await m.responder(entradaLuna(pregunta, fragmentos)), create };
  };

  it('decreto inventado en la respuesta del modelo → R4 abstiene (el decreto de la fuente real sigue aceptado, el inventado no)', async () => {
    const f = f351();
    const { r } = await responder(PREGUNTA_351, [f], [claimDe(f, `${CON_351.contenido} Conforme al Decreto No. 999-2030 y al Decreto No. 13 de 1982.`)]);
    expect(r.estado).toBe('ABSTAIN');
    expect(mencionesNoValidadas('Conforme al Decreto No. 999-2030.', [f])).toContain('INSTRUMENTO_DESCONOCIDO');
    expect(mencionesNoValidadas('Conforme al Decreto No. 13.', [f]), 'prefijo numérico de un decreto real no es ese decreto').toContain('INSTRUMENTO_DESCONOCIDO');
    expect(mencionesNoValidadas('Conforme al Decreto No. 1310.', [f])).toContain('INSTRUMENTO_DESCONOCIDO');
  });
  it('el decreto impreso en la fuente solo se acepta si la fuente pertenece a un fragmento ELEGIBLE (PRIMARY)', () => {
    const noElegible = { ...f351(), es_norma_vigente: false };
    expect(mencionesNoValidadas('Decreto No. 131 de 1982', [f351()])).toEqual([]);
    expect(mencionesNoValidadas('Decreto No. 131 de 1982', [noElegible]).length).toBeGreaterThan(0);
    expect(mencionesNoValidadas('Decreto No. 131 de 1982', []).length).toBeGreaterThan(0);
  });
  it('instrumento incorrecto: citar el Código Civil con evidencia de la Constitución → abstención', async () => {
    const f = f351();
    const { r } = await responder(PREGUNTA_351, [f], [claimDe(f, `${CON_351.contenido} Véase el artículo 351 del Código Civil.`)]);
    expect(r.estado).toBe('ABSTAIN');
  });
  it('artículo inexistente: la consulta pide el 9999 y ninguna fila lo respalda → sin fragmentos y Luna no se invoca', async () => {
    expect(resolverArticuloExacto([filaExacta(CON_351)], '9999', 'CONSTITUCION', 'HN').fragmentos).toEqual([]);
    const { m, create } = motorConSalida({ decision: 'ANSWER', claims: [claimDe(CON_351)] });
    const r = await m.responder(entradaLuna('¿Qué dispone el artículo 9999 de la Constitución de la República?', []));
    expect(create).not.toHaveBeenCalled();
    expect(r.estado).toBe('SKIPPED');
  });
  it('el modelo cita un artículo que no está en la evidencia (el 14) → abstención o descarte, nunca ANSWER con esa cita', async () => {
    const f = f351();
    const { r } = await responder(PREGUNTA_351, [f], [claimDe(f, `${CON_351.contenido} Ver artículo 14.`)]);
    expect(r.estado).not.toBe('ANSWER');
  });
  it.each([['SV'], ['GT'], ['CR'], ['NI'], ['PA']])('jurisdicción incompatible (%s): la fila hondureña no sirve y Luna no se invoca', async (pais) => {
    expect(resolverArticuloExacto([filaExacta(CON_351)], '351', 'CONSTITUCION', pais as never).fragmentos).toEqual([]);
    const f = { ...f351(), jurisdiccion: pais } as FragmentoRAG;
    const { m, create } = motorConSalida({ decision: 'ANSWER', claims: [claimDe(f)] });
    const r = await m.responder(entradaLuna(PREGUNTA_351, [anotarSellado(f)]));
    expect(create).not.toHaveBeenCalled();
    expect(r).toMatchObject({ estado: 'SKIPPED' });
  });
  it('cita sin respaldo: chunk_id inexistente, soporte INDIRECT y cita a un fragmento CONTEXT → nunca ANSWER con cita validada', async () => {
    const f = f351();
    const contexto = { ...f, id: 'ctx-1', es_norma_vigente: false } as FragmentoRAG;
    for (const claims of [
      [{ claim_id: 'c1', text: CON_351.contenido, citations: [{ chunk_id: 'inventado', support: 'DIRECT' }] }],
      [{ claim_id: 'c1', text: CON_351.contenido, citations: [{ chunk_id: f.id as string, support: 'INDIRECT' }] }],
      [{ claim_id: 'c1', text: CON_351.contenido, citations: [{ chunk_id: 'ctx-1', support: 'DIRECT' }] }],
    ] as Claim[][]) {
      const { r } = await responder(PREGUNTA_351, [f, contexto], claims);
      if (r.estado === 'ANSWER') expect(r.chunkIdsValidados).toEqual([f.id]); // si respondiera, solo con el PRIMARY real
      else expect(['ABSTAIN', 'ERROR', 'SKIPPED']).toContain(r.estado);
      if (r.estado === 'ANSWER') throw new Error('una cita sin respaldo no puede producir ANSWER');
    }
  });
  it('identidad rota (alias con fuente ajena, id inventado, país extranjero) → evidencia no acreditada y Luna no se invoca', async () => {
    for (const x of [
      { fuente: 'Código Civil de Honduras (Decreto del Poder Ejecutivo del 8 de febrero de 1906)' },
      { norm_id: 'HN:INVENTADO', metadata_clo: { norm_id: 'HN:INVENTADO' } },
      { norm_id: 'hn:constitucion_republica', metadata_clo: { norm_id: 'hn:constitucion_republica' } },
      { norm_id: 'SV:CONSTITUCION_REPUBLICA', metadata_clo: { norm_id: 'SV:CONSTITUCION_REPUBLICA' } },
    ]) {
      const f = anotarSellado({ ...f351(), ...x } as FragmentoRAG);
      const { m, create } = motorConSalida({ decision: 'ANSWER', claims: [claimDe(f)] });
      const r = await m.responder(entradaLuna(PREGUNTA_351, [f]));
      expect(create).not.toHaveBeenCalled();
      expect(r).toMatchObject({ estado: 'SKIPPED', motivo: 'EVIDENCIA_NO_ACREDITADA' });
    }
  });
});

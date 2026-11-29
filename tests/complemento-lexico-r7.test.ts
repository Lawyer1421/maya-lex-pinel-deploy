/**
 * Reserva R7 de la OLA 15 (complemento léxico por instrumento, lib/legal-retrieval/complemento-lexico.ts). Las filas son las 87 firmadas y
 * cargadas (`construir()`); la medición antes/después completa está en scripts/olas/medir-r7-lgm.ts y en el informe R7 del expediente.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aplicarComplemento, elegirComplemento, epigrafe, instrumentoDelTema, puntuarLexico } from '@/lib/legal-retrieval/complemento-lexico';
import { construir, ID_47, ID_47_HIST, FUENTE } from '../scripts/olas/ola15-lgm';

const LGM = 'LEY_GARANTIAS_MOBILIARIAS';
const todas = construir().map((a) => a.fila);
const vigentes = todas.filter((f) => f.clasificacion.vigencia === 'VIGENTE');

describe('complemento léxico (funciones puras)', () => {
  it('el tema activa el instrumento; otras consultas no', () => {
    expect(instrumentoDelTema('¿Quién administra el Registro de Garantías Mobiliarias?')).toBe(LGM);
    expect(instrumentoDelTema('¿qué es una garantia mobiliaria?')).toBe(LGM);
    expect(instrumentoDelTema('¿Quién administra el Registro de la Propiedad?')).toBeNull();
    expect(instrumentoDelTema('requisitos de la hipoteca')).toBeNull();
    expect(instrumentoDelTema('cualquier cosa', [LGM])).toBe(LGM);
  });

  it('epígrafe del art. 47 de 2016 y del de 2010', () => {
    expect(epigrafe(todas.find((f) => f.id === ID_47)!.contenido)).toBe('ADMINISTRADOR DEL REGISTRO');
    expect(epigrafe(todas.find((f) => f.id === ID_47_HIST)!.contenido)).toBe('ADMINISTRACIÓN DEL REGISTRO');
    expect(epigrafe('ARTÍCULO 84.- Las normas contenidas en la presente Ley…')).toBe('');
  });

  it.each([
    '¿Quién administra el Registro de Garantías Mobiliarias?',
    '¿Qué institución administra el Registro de Garantías Mobiliarias en Honduras?',
    '¿Quién determina las tasas registrales del Registro de Garantías Mobiliarias y en qué se invierten?',
    '¿Debe existir una base de datos común nacional para las inscripciones de garantías mobiliarias?',
  ])('«%s» → complemento = art. 47 vigente (nunca el de 2010: solo se puntúan vigentes)', (q) => {
    expect(elegirComplemento(q, LGM, vigentes)?.id).toBe(ID_47);
  });

  it('sin al menos 2 raíces en común no hay complemento', () => {
    expect(elegirComplemento('¿Qué dice la Ley de Garantías Mobiliarias?', LGM, vigentes)).toBeNull();
    expect(puntuarLexico('garantías mobiliarias', vigentes, ['garantias', 'mobiliarias'])).toEqual([]);
  });

  it('solo ocupa el último lugar, nunca duplica y no toca los k−1 primeros', () => {
    const f = (id: string) => ({ id });
    expect(aplicarComplemento([f('a'), f('b'), f('c'), f('d'), f('e')], f('x'), 5).map((x) => x.id)).toEqual(['a', 'b', 'c', 'd', 'x']);
    expect(aplicarComplemento([f('a'), f('x'), f('c')], f('x'), 5).map((x) => x.id)).toEqual(['a', 'x', 'c']);
    // Con menos de k finales ocupa un lugar libre: no sustituye a nadie.
    expect(aplicarComplemento([f('a'), f('b')], f('x'), 5).map((x) => x.id)).toEqual(['a', 'b', 'x']);
    expect(aplicarComplemento([f('a')], null, 5).map((x) => x.id)).toEqual(['a']);
  });
});

// ─── Integración en la ruta semántica real (buscarRAG → buscarEnSupabase) con un cliente Supabase falso ───
const ORIGINAL_ENV = { ...process.env };
const filaDb = (id: string) => {
  const f = todas.find((x) => x.id === id)!;
  return { id: f.id, contenido: f.contenido, num_articulo: f.num_articulo, fuente: f.fuente, fuente_tipo: f.fuente_tipo, jurisdiccion: 'HN',
    es_norma_vigente: f.clasificacion.vigencia === 'VIGENTE', materia: f.materia, metadata: { ...f.metadata, ...(f.clasificacion.rol ? { rol: f.clasificacion.rol } : {}) } };
};
/** Pool semántico medido para la pregunta 1 (sin el art. 47): los cinco primeros del lote. */
const POOL = ['41', '43', '14', '15', '39', '8', '42'].map((n) => ({ ...filaDb(`OLA15_LGM_2016_01:${LGM}:${n}`), similarity: 0.85 }));

function clienteFalso(opts: { fromFalla?: boolean } = {}) {
  const deInstrumento = vigentes.map((f) => filaDb(f.id));
  const q = { select: () => q, eq: () => q, then: (ok: (v: unknown) => void) => ok({ data: deInstrumento, error: null }) };
  return {
    rpc: vi.fn(async () => ({ data: POOL, error: null })),
    from: vi.fn(() => { if (opts.fromFalla) throw new Error('red'); return q; }),
  };
}

// Higiene: process.env y el registro de mocks se comparten entre archivos del mismo worker. Solo se tocan y se restauran estas claves, y
// los mocks se deshacen al terminar cada prueba (sin reasignar process.env).
const CLAVES_ENV = ['RAG_BACKEND', 'NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'RAG_COMPLEMENTO_LEXICO'] as const;
beforeEach(() => {
  vi.resetModules();
  process.env.RAG_BACKEND = 'supabase';
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'fake-key';
  delete process.env.RAG_COMPLEMENTO_LEXICO;
});
afterEach(() => {
  for (const k of CLAVES_ENV) { if (ORIGINAL_ENV[k] === undefined) delete process.env[k]; else process.env[k] = ORIGINAL_ENV[k]; }
  vi.doUnmock('@/lib/supabase');
  vi.doUnmock('@/lib/rag/embed');
  vi.resetModules();
});

async function buscar(q: string, cliente: ReturnType<typeof clienteFalso>) {
  vi.doMock('@/lib/supabase', () => ({ createServerSupabaseClient: () => cliente }));
  vi.doMock('@/lib/rag/embed', () => ({ embedQuery: vi.fn().mockResolvedValue(new Array(384).fill(0.01)) }));
  const { buscarRAG } = await import('@/lib/rag/search');
  return buscarRAG(q, 5, 'mayalex_normativos');
}

describe('complemento léxico en buscarRAG (ruta semántica)', () => {
  const Q = '¿Quién administra el Registro de Garantías Mobiliarias?';

  it('pone el art. 47 vigente en el 5.º lugar, como PRIMARY, sin mover los cuatro primeros', async () => {
    const r = await buscar(Q, clienteFalso());
    expect(r.fragmentos.map((f) => (f.id ?? '').split(':').pop())).toEqual(['41', '43', '14', '15', '47']);
    const f47 = r.fragmentos[4];
    expect(f47.fuente).toBe(FUENTE);
    expect(f47.rol_evidencia).toBe('PRIMARY');
    expect(r.fragmentos.some((f) => f.id === ID_47_HIST)).toBe(false);
  });

  it('RAG_COMPLEMENTO_LEXICO=off lo apaga (resultado semántico intacto)', async () => {
    process.env.RAG_COMPLEMENTO_LEXICO = 'off';
    const cliente = clienteFalso();
    const r = await buscar(Q, cliente);
    expect(r.fragmentos.map((f) => (f.id ?? '').split(':').pop())).toEqual(['41', '43', '14', '15', '39']);
    expect(cliente.from).not.toHaveBeenCalled();
  });

  it('si la lectura de las filas falla, degrada al resultado semántico sin error', async () => {
    const r = await buscar(Q, clienteFalso({ fromFalla: true }));
    expect(r.fragmentos.map((f) => (f.id ?? '').split(':').pop())).toEqual(['41', '43', '14', '15', '39']);
  });

  it('una consulta ajena al tema no consulta las filas del instrumento', async () => {
    const cliente = clienteFalso();
    await buscar('¿Cuáles son los requisitos para adoptar en Honduras?', cliente);
    expect(cliente.from).not.toHaveBeenCalled();
  });
});

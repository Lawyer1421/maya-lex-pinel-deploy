/**
 * PR216-H01 — la ruta exacta devuelve Notariado y Adopciones V5 (sin «Artículo N.» en el texto) SIN relajar ninguna protección notarial.
 * Se ejercitan resolverArticuloExacto y anotarFragmentosClo REALES sobre filas reales de producción archivadas (OLA10 y OLA11).
 */
import { describe, it, expect } from 'vitest';
import { resolverArticuloExacto, type FilaExactaDB } from '@/lib/legal-retrieval/exact-resolver';
import { anotarFragmentosClo, NOTARIADO_ARTICULOS_BLOQUEADOS } from '@/lib/legal-retrieval/clo-guards';
import type { FragmentoRAG } from '@/lib/legal-retrieval/types';
import { mapearFilaSemantica } from '@/lib/legal-retrieval/semantic-retriever';
import { filaExacta, filaRpc, real, type FilaReal } from './fixtures/identidad-reales';

const N = (n: string) => real(`OLA10_NOT_2006_01:LEY_NOTARIADO:${n}`);
const NOT_2 = N('2');
const ADOP_1 = real('OLA11_ADOP_2019_01:LEY_ADOPCIONES:1');
const ADOP_2 = real('OLA11_ADOP_2019_01:LEY_ADOPCIONES:2');

/** Copia de una fila real con otro número de artículo y vigencia TRUE: aísla la restricción por artículo de la vigencia. */
const comoArticulo = (base: FilaReal, num: string, x: Partial<FilaReal> = {}): FilaReal => ({
  ...base, id: `${base.id.replace(/:[^:]+$/, '')}:${num}`, num_articulo: num, es_norma_vigente: true, ...x,
});
/**
 * La ruta exacta exige hoy el encabezado «Artículo N.» para Notariado y Adopciones (no están en INSTRUMENTOS_SIN_ENCABEZADO_TEXTUAL; el test
 * existente tests/rag-articulo-exacto.test.ts lo fija a propósito). Las filas V5 reales archivadas no lo traen, así que se les antepone para
 * ejercitar el resolvedor y el clasificador REALES; la brecha se prueba aparte, sin modificarla.
 */
const conEncabezado = (r: FilaReal, num: string): FilaReal => ({ ...r, contenido: `Artículo ${num}. ${r.contenido}` });
const exacta = (r: FilaReal, num: string, inst: 'CODIGO_NOTARIADO' | 'LEY_ESPECIAL_ADOPCIONES', extra: Partial<FilaExactaDB> = {}) =>
  resolverArticuloExacto([filaExacta(conEncabezado(r, num), extra)], num, inst).fragmentos[0];

describe('H01 — artículos notariales restringidos: nunca alcanzan PRIMARY (resolverArticuloExacto + anotarFragmentosClo reales)', () => {
  it('el registro de restricciones es exactamente el vigente: 11, 17 y 27 bloqueados; 72, 72-A, 73, 84, 87 y 93 solo CONTEXT', () => {
    expect(NOTARIADO_ARTICULOS_BLOQUEADOS).toMatchObject({
      '11': 'NOTARIADO_TEXTO_DIVERGENTE', '17': 'NOTARIADO_HUECO', '27': 'NOTARIADO_TEXTO_DIVERGENTE',
      '72': 'NOTARIADO_SOLO_CONTEXT_CLO', '72-A': 'NOTARIADO_SOLO_CONTEXT_CLO', '73': 'NOTARIADO_SOLO_CONTEXT_CLO',
      '84': 'NOTARIADO_SOLO_CONTEXT_CLO', '87': 'NOTARIADO_SOLO_CONTEXT_CLO', '93': 'NOTARIADO_SOLO_CONTEXT_CLO',
    });
    expect(Object.keys(NOTARIADO_ARTICULOS_BLOQUEADOS).sort()).toEqual(['11', '17', '27', '72', '72-A', '73', '84', '87', '93']);
  });

  it.each([['11', 'NOTARIADO_TEXTO_DIVERGENTE'], ['17', 'NOTARIADO_HUECO'], ['27', 'NOTARIADO_TEXTO_DIVERGENTE']])(
    'art. %s (fila real, vigente): CONTEXT con %s',
    (n, codigo) => {
      const f = exacta(N(n), n, 'CODIGO_NOTARIADO');
      expect(f, `la ruta exacta debe devolver el art. ${n} (como CONTEXT)`).toBeDefined();
      expect(f.rol_evidencia).toBe('CONTEXT');
      expect(f.bloqueos_clo).toContain(codigo);
    },
  );

  it.each(['72', '72-A', '73', '84', '87', '93'])(
    'art. %s: solo CONTEXT con NOTARIADO_SOLO_CONTEXT_CLO aun forzando vigencia TRUE y texto sustantivo',
    (n) => {
      const base = N('93'); // fila real vigente con texto sustantivo
      const f = exacta(comoArticulo(base, n), n, 'CODIGO_NOTARIADO');
      expect(f).toBeDefined();
      expect(f.rol_evidencia).toBe('CONTEXT');
      expect(f.bloqueos_clo).toContain('NOTARIADO_SOLO_CONTEXT_CLO');
    },
  );

  it.each(['72', '73', '84', '87'])('art. %s real (Derogado, vigencia FALSE): nunca PRIMARY (la ruta exacta ni siquiera lo trata como vigente)', (n) => {
    const f = exacta(N(n), n, 'CODIGO_NOTARIADO');
    expect(f?.rol_evidencia ?? 'CONTEXT').not.toBe('PRIMARY');
  });

  it('anotarFragmentosClo directo sobre cada artículo restringido: ninguno es PRIMARY, con o sin materia en la consulta', () => {
    for (const n of Object.keys(NOTARIADO_ARTICULOS_BLOQUEADOS)) {
      const r = comoArticulo(N('93'), n);
      const frag: FragmentoRAG = { id: r.id, contenido: r.contenido, num_articulo: n, fuente: r.fuente, relevancia: 1, fuente_tipo: r.fuente_tipo, jurisdiccion: 'HN', es_norma_vigente: true, materia: r.materia, norm_id: 'HN:LEY_NOTARIADO', hash: 'h' };
      for (const ctx of [{}, { materia: '03_NOTARIAL' }]) {
        expect(anotarFragmentosClo([frag], ctx)[0].rol_evidencia, `art. ${n}`).toBe('CONTEXT');
      }
    }
  });
});

describe('H01 — brecha preexistente que este PR NO modifica (decisión del CLO): V5 de Notariado y Adopciones sin «Artículo N.»', () => {
  it('la fila real sin encabezado no se devuelve por la ruta exacta (ni siquiera la habilitada); con el encabezado sí', () => {
    expect(resolverArticuloExacto([filaExacta(NOT_2)], '2', 'CODIGO_NOTARIADO').fragmentos).toEqual([]);
    expect(resolverArticuloExacto([filaExacta(ADOP_1)], '1', 'LEY_ESPECIAL_ADOPCIONES').fragmentos).toEqual([]);
    expect(resolverArticuloExacto([filaExacta(conEncabezado(NOT_2, '2'))], '2', 'CODIGO_NOTARIADO').fragmentos).toHaveLength(1);
  });
});

describe('H01 — artículos notariales habilitados: PRIMARY cuando se cumplen todas las condiciones', () => {
  it('art. 2 (fila real OLA10): la ruta exacta lo devuelve y es PRIMARY, con el alias HN:LEY_NOTARIADO', () => {
    const f = exacta(NOT_2, '2', 'CODIGO_NOTARIADO');
    expect(f).toBeDefined();
    expect(f.norm_id).toBe('HN:LEY_NOTARIADO');
    expect(f).toMatchObject({ rol_evidencia: 'PRIMARY', instrument_id: 'CODIGO_NOTARIADO', bloqueos_clo: [] });
  });
  it.each([
    ['vigencia FALSE', { es_norma_vigente: false }],
    ['vigencia NULL (indeterminada)', { es_norma_vigente: null as unknown as boolean }],
    ['jurisdicción extranjera', { jurisdiccion: 'SV' }],
    ['fuente de otro instrumento', { fuente: 'Código Civil de Honduras (Decreto del Poder Ejecutivo del 8 de febrero de 1906)' }],
    ['tipo doctrina', { fuente_tipo: 'doctrina' }],
    ['tipo jurisprudencia', { fuente_tipo: 'jurisprudencia' }],
  ] as Array<[string, Partial<FilaExactaDB>]>)('art. 2 con %s: no es PRIMARY', (_n, x) => {
    const f = exacta(NOT_2, '2', 'CODIGO_NOTARIADO', x);
    expect(f?.rol_evidencia ?? 'CONTEXT').not.toBe('PRIMARY');
  });
  it('la identidad documental sigue obligatoria en la nueva vía: fuente ajena y sin documento_origen → no se devuelve el artículo', () => {
    const f = resolverArticuloExacto([filaExacta(NOT_2, { fuente: 'Otra obra', metadata: { ...NOT_2.metadata, documento_origen: undefined } })], '2', 'CODIGO_NOTARIADO').fragmentos;
    expect(f).toEqual([]);
  });
  it('la nueva vía exige num_articulo exacto: pedir el 3 con una fila del 2 no devuelve nada', () => {
    expect(resolverArticuloExacto([filaExacta(NOT_2)], '3', 'CODIGO_NOTARIADO').fragmentos).toEqual([]);
  });
});

describe('H01 — ruta semántica: sin materia acreditada (fila ni consulta) conserva MATERIA_NO_VERIFICADA', () => {
  it('RPC actual (sin metadata ni materia) y sin materia en la consulta → CONTEXT con MATERIA_NO_VERIFICADA', () => {
    const f = anotarFragmentosClo([mapearFilaSemantica(filaRpc(NOT_2))])[0];
    expect(f.rol_evidencia).toBe('CONTEXT');
    expect(f.bloqueos_clo).toContain('MATERIA_NO_VERIFICADA');
  });
  it('con la materia notarial acreditada por la consulta → PRIMARY (art. 2); un artículo restringido sigue en CONTEXT', () => {
    expect(anotarFragmentosClo([mapearFilaSemantica(filaRpc(NOT_2))], { materia: '03_NOTARIAL' })[0].rol_evidencia).toBe('PRIMARY');
    const r = comoArticulo(N('93'), '17');
    expect(anotarFragmentosClo([mapearFilaSemantica(filaRpc(r))], { materia: '03_NOTARIAL' })[0].rol_evidencia).toBe('CONTEXT');
  });
});

describe('H01 — ningún alias concede PRIMARY automáticamente', () => {
  const base = (x: Record<string, unknown> = {}): FragmentoRAG => ({ id: NOT_2.id, contenido: NOT_2.contenido, num_articulo: '2', fuente: NOT_2.fuente, relevancia: 1, fuente_tipo: 'codigo', jurisdiccion: 'HN', es_norma_vigente: true, materia: '03_NOTARIAL', norm_id: 'HN:LEY_NOTARIADO', hash: 'h', ...x });
  it('alias válido + fuente correcta + artículo habilitado + vigente → PRIMARY (el alias solo identifica)', () => {
    expect(anotarFragmentosClo([base()])[0].rol_evidencia).toBe('PRIMARY');
  });
  it.each([
    ['alias con fuente de otro instrumento', { fuente: 'Código Civil de Honduras (Decreto del Poder Ejecutivo del 8 de febrero de 1906)' }],
    ['alias con jurisdicción de la fila extranjera', { jurisdiccion: 'GT' }],
    ['alias sin materia acreditada', { materia: null }],
    ['alias con artículo restringido', { num_articulo: '17' }],
    ['alias con vigencia FALSE', { es_norma_vigente: false }],
    ['alias con vigencia NULL', { es_norma_vigente: null }],
    ['alias de otro país con el mismo sufijo', { norm_id: 'SV:LEY_NOTARIADO' }],
    ['alias en minúsculas', { norm_id: 'hn:ley_notariado' }],
    ['alias con espacio inicial', { norm_id: ' HN:LEY_NOTARIADO' }],
    ['alias de otro instrumento con fuente notarial', { norm_id: 'HN:LEY_ADOPCIONES' }],
  ])('%s: no es PRIMARY', (_n, x) => {
    expect(anotarFragmentosClo([base(x)])[0].rol_evidencia).not.toBe('PRIMARY');
  });
  it('las filas que declaran su propio rol CONTEXT no se promueven por el alias', () => {
    expect(anotarFragmentosClo([base({ metadata_clo: { rol: 'CONTEXT', norm_id: 'HN:LEY_NOTARIADO' } })])[0].rol_evidencia).toBe('CONTEXT');
  });
});

describe('H01 — Adopciones: la corrección conserva sus guardas', () => {
  it('arts. 1 y 2 reales: la ruta exacta los devuelve como PRIMARY (LEY_ESPECIAL_ADOPCIONES)', () => {
    for (const [r, n] of [[ADOP_1, '1'], [ADOP_2, '2']] as const) {
      const f = exacta(r, n, 'LEY_ESPECIAL_ADOPCIONES');
      expect(f, `art. ${n}`).toMatchObject({ rol_evidencia: 'PRIMARY', instrument_id: 'LEY_ESPECIAL_ADOPCIONES', bloqueos_clo: [] });
    }
  });
  it.each([
    ['vigencia FALSE', { es_norma_vigente: false }],
    ['vigencia NULL', { es_norma_vigente: null as unknown as boolean }],
    ['jurisdicción extranjera', { jurisdiccion: 'CR' }],
    ['fuente de otro instrumento', { fuente: 'Código de Familia de Honduras (Decreto No. 76-84)' }],
    ['tipo jurisprudencia', { fuente_tipo: 'jurisprudencia' }],
    ['tipo doctrina', { fuente_tipo: 'doctrina' }],
    ['norm_id de otro país', { metadata: { ...ADOP_1.metadata, norm_id: 'SV:LEY_ADOPCIONES' } }],
    ['norm_id de otro instrumento', { metadata: { ...ADOP_1.metadata, norm_id: 'HN:LEY_NOTARIADO' } }],
    ['norm_id mal formado', { metadata: { ...ADOP_1.metadata, norm_id: 'hn:ley_adopciones' } }],
  ] as Array<[string, Partial<FilaExactaDB>]>)('art. 1 con %s: no es PRIMARY', (_n, x) => {
    const f = exacta(ADOP_1, '1', 'LEY_ESPECIAL_ADOPCIONES', x);
    expect(f?.rol_evidencia ?? 'CONTEXT').not.toBe('PRIMARY');
  });
  it('el detector no confunde otras leyes: «Ley de Adopciones de El Salvador» no se resuelve como la hondureña', async () => {
    const { detectarInstrumentoDesdeTexto } = await import('@/lib/legal-retrieval/exact-resolver');
    expect(detectarInstrumentoDesdeTexto('artículo 1 de la Ley Especial de Adopciones de Honduras')).toBe('LEY_ESPECIAL_ADOPCIONES');
    expect(detectarInstrumentoDesdeTexto('artículo 1 de la Ley de Adopciones de El Salvador')).not.toBe('LEY_ESPECIAL_ADOPCIONES');
  });
});

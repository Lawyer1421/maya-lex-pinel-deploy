/**
 * PR216-H03 — forma del identificador y aislamiento país-calificado. Sin red ni base de datos.
 * Un id mal formado (minúsculas, espacios, prefijo inválido) NUNCA se descarta en silencio como «id legado»: se diagnostica y bloquea.
 */
import { describe, it, expect } from 'vitest';
import { anotarFragmentosClo } from '@/lib/legal-retrieval/clo-guards';
import { diagnosticarNormId, motivosIdentidad, pareceIdPaisCalificado, ALIAS_NORM_ID } from '@/lib/legal-retrieval/instrument-alias';
import { JURISDICCIONES_V3 } from '@/lib/legal-retrieval/instrument-ref';
import type { FragmentoRAG } from '@/lib/legal-retrieval/types';
import { real } from './fixtures/identidad-reales';

const PAISES = ['HN', 'SV', 'GT', 'CR', 'NI', 'PA'] as const;
const ctx = (pais: string | null, fila: unknown = pais, fuente: string | null = null) => ({ jurisdiccionFila: fila, objetivo: pais as never, instrumentoPorFuente: fuente });
const CON_351 = real('OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:351');
const frag = (x: Record<string, unknown> = {}): FragmentoRAG => ({
  id: CON_351.id, contenido: CON_351.contenido, num_articulo: '351', fuente: CON_351.fuente, relevancia: 1, fuente_tipo: 'codigo', jurisdiccion: 'HN',
  es_norma_vigente: true, materia: CON_351.materia, norm_id: 'HN:CONSTITUCION_REPUBLICA', hash: 'h', ...x,
});

describe('H03 — el conjunto de países v3 es el esperado', () => {
  it('HN, SV, GT, CR, NI y PA', () => { expect([...JURISDICCIONES_V3].sort()).toEqual([...PAISES].sort()); });
});

describe('H03 — identificadores mal formados: se reconocen como país-calificados y se rechazan', () => {
  it.each([
    ['minúsculas', 'hn:constitucion_republica'],
    ['prefijo en minúsculas, nombre en mayúsculas', 'hn:CONSTITUCION_REPUBLICA'],
    ['espacio inicial', ' HN:CONSTITUCION_REPUBLICA'],
    ['espacio final', 'HN:CONSTITUCION_REPUBLICA '],
    ['espacio tras los dos puntos', 'HN: CONSTITUCION_REPUBLICA'],
    ['espacio antes de los dos puntos', 'HN :CONSTITUCION_REPUBLICA'],
    ['dos veces dos puntos', 'HN::CONSTITUCION_REPUBLICA'],
    ['sin nombre', 'HN:'],
    ['nombre que empieza por dígito', 'HN:1CONSTITUCION'],
    ['guion en vez de guion bajo', 'HN:CONSTITUCION-REPUBLICA'],
    ['prefijo de tres letras', 'HND:CONSTITUCION_REPUBLICA'],
    ['salto de línea', 'HN:CONSTITUCION_REPUBLICA\n'],
  ])('%s → ID_MAL_FORMADO', (_n, id) => {
    expect(pareceIdPaisCalificado(id)).toBe(true);
    expect(diagnosticarNormId(id, ctx('HN', 'HN', 'CONSTITUCION'))).toMatchObject({ ok: false, original: id, motivo: 'ID_MAL_FORMADO' });
    expect(motivosIdentidad([id], ctx('HN', 'HN', 'CONSTITUCION'))).toContain('ID_MAL_FORMADO');
  });
  it('prefijos inválidos con forma correcta (XX, ZZ, UK) → PAIS_INCONSISTENTE, y no son un instrumento hondureño', () => {
    for (const p of ['XX', 'ZZ', 'UK', 'US', 'MX']) {
      expect(diagnosticarNormId(`${p}:CONSTITUCION`, ctx('HN', 'HN', 'CONSTITUCION'))).toMatchObject({ ok: false, motivo: 'PAIS_INCONSISTENTE' });
    }
  });
  it('los ids legados SIN prefijo no se tratan como país-calificados (compatibilidad): CODIGO_CIVIL, vacío, no cadena', () => {
    for (const v of ['CODIGO_CIVIL', '', null, undefined, 42, {}]) expect(pareceIdPaisCalificado(v)).toBe(false);
    expect(motivosIdentidad(['CODIGO_CIVIL', null, undefined], ctx('HN'))).toEqual([]);
  });
});

describe('H03 — por el clasificador CLO real: un id mal formado en cualquiera de los tres campos bloquea PRIMARY', () => {
  it('control: el id almacenado real y bien formado es PRIMARY', () => {
    expect(anotarFragmentosClo([frag()])[0]).toMatchObject({ rol_evidencia: 'PRIMARY', bloqueos_clo: [] });
  });
  const malos = ['hn:constitucion_republica', ' HN:CONSTITUCION_REPUBLICA', 'HN:CONSTITUCION_REPUBLICA ', 'HND:CONSTITUCION_REPUBLICA', 'XX:CONSTITUCION'];
  it.each(malos)('%j en norm_id del fragmento → CONTEXT', (id) => {
    expect(anotarFragmentosClo([frag({ norm_id: id })])[0].rol_evidencia).toBe('CONTEXT');
  });
  it.each(malos)('%j en metadata_clo.norm_id → CONTEXT', (id) => {
    expect(anotarFragmentosClo([frag({ metadata_clo: { norm_id: id } })])[0].rol_evidencia).toBe('CONTEXT');
  });
  it.each(malos)('%j en metadata.norm_id (fila) → CONTEXT', (id) => {
    expect(anotarFragmentosClo([frag({ metadata: { norm_id: id } })])[0].rol_evidencia).toBe('CONTEXT');
  });
  it('incompatibilidad entre campos del mismo fragmento: con fuente que identifica otro instrumento → FUENTE_INCOMPATIBLE; con fuente neutra → IDENTIFICADORES_CONTRADICTORIOS', () => {
    const a = anotarFragmentosClo([frag({ norm_id: 'HN:CONSTITUCION_REPUBLICA', metadata_clo: { norm_id: 'HN:CODIGO_CIVIL' } })])[0];
    expect(a.rol_evidencia).toBe('CONTEXT');
    expect(a.bloqueos_clo).toContain('IDENTIDAD_FUENTE_INCOMPATIBLE');
    const b = anotarFragmentosClo([frag({ fuente: 'Compilación sin identidad catalogada', norm_id: 'HN:CODIGO_PENAL', metadata_clo: { norm_id: 'HN:CODIGO_CIVIL' } })])[0];
    expect(b.rol_evidencia).toBe('CONTEXT');
    expect(b.bloqueos_clo).toContain('IDENTIDAD_IDENTIFICADORES_CONTRADICTORIOS');
  });
});

describe('H03 — aislamiento HN/SV/GT/CR/NI/PA', () => {
  const pares = PAISES.flatMap((a) => PAISES.filter((b) => b !== a).map((b) => [a, b] as const));
  it('30 pares: un id del país A en una fila/consulta del país B es PAIS_INCONSISTENTE', () => {
    expect(pares).toHaveLength(30);
    for (const [a, b] of pares) {
      expect(diagnosticarNormId(`${a}:CONSTITUCION`, ctx(b, b)), `${a} en ${b}`).toMatchObject({ ok: false, motivo: 'PAIS_INCONSISTENTE' });
    }
  });
  it('el país de la fila y el de la consulta deben coincidir con el del id (cualquiera de los dos distinto bloquea)', () => {
    for (const p of PAISES) {
      const otro = PAISES.find((x) => x !== p)!;
      expect(diagnosticarNormId(`${p}:CONSTITUCION`, ctx(p, otro))).toMatchObject({ ok: false, motivo: 'PAIS_INCONSISTENTE' });
      expect(diagnosticarNormId(`${p}:CONSTITUCION`, ctx(otro, p))).toMatchObject({ ok: false, motivo: 'PAIS_INCONSISTENTE' });
      expect(diagnosticarNormId(`${p}:CONSTITUCION`, ctx(p, p)).ok).toBe(true);
    }
  });
  it('país ausente, nulo o inválido en la fila o en la consulta → PAIS_INCONSISTENTE', () => {
    for (const fila of [null, '', 'hn', 'HND', 42]) {
      expect(diagnosticarNormId('HN:CONSTITUCION', ctx('HN', fila)), String(fila)).toMatchObject({ ok: false, motivo: 'PAIS_INCONSISTENTE' });
    }
    expect(diagnosticarNormId('HN:CONSTITUCION', ctx(null, 'HN'))).toMatchObject({ ok: false, motivo: 'PAIS_INCONSISTENTE' });
  });
  it('los alias son SOLO hondureños: el mismo nombre almacenado con otro país no se resuelve', () => {
    expect(Object.keys(ALIAS_NORM_ID).every((k) => k.startsWith('HN:'))).toBe(true);
    for (const p of PAISES.filter((x) => x !== 'HN')) {
      for (const nombre of ['CONSTITUCION_REPUBLICA', 'LEY_NOTARIADO', 'LEY_ADOPCIONES']) {
        expect(diagnosticarNormId(`${p}:${nombre}`, ctx(p, p, 'CONSTITUCION')), `${p}:${nombre}`).toMatchObject({ ok: false, motivo: 'INSTRUMENTO_DESCONOCIDO' });
      }
    }
  });
  it('por el clasificador real: una fila hondureña consultada como otro país, o una fila extranjera con id hondureño, no son PRIMARY', () => {
    for (const p of PAISES.filter((x) => x !== 'HN')) {
      expect(anotarFragmentosClo([frag()], { jurisdiccionObjetivo: p })[0].rol_evidencia, `consulta ${p}`).toBe('CONTEXT');
      expect(anotarFragmentosClo([frag({ jurisdiccion: p })])[0].rol_evidencia, `fila ${p}`).toBe('CONTEXT');
    }
  });
});

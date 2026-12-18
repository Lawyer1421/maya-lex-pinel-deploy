/**
 * Identidad canónica del corpus (corrección P1 del 2026-12-18; consulta e585c4f1…, art. 351 constitucional).
 * Usa filas REALES de producción archivadas (tests/fixtures/identidad-filas-produccion.json, extraídas de
 * docs/corpus/produccion-ejecutada/<ola>/01_datos_prod.sql + 03_activacion_v5_prod.sql). Sin red, sin base de datos y sin modelos.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import type { FragmentoRAG } from '@/lib/legal-retrieval/types';
import { clasificarFragmentoClo, instrumentIdDeFragmento, resumenEvidenciaClo } from '@/lib/legal-retrieval/clo-guards';
import { ALIAS_NORM_ID, diagnosticarNormId, motivosIdentidad } from '@/lib/legal-retrieval/instrument-alias';
import { parsearInstrumentRef } from '@/lib/legal-retrieval/instrument-ref';
import { detectarInstrumentoDesdeTexto, resolverArticuloExacto, type FilaExactaDB } from '@/lib/legal-retrieval/exact-resolver';
import { mapearFilaSemantica } from '@/lib/legal-retrieval/semantic-retriever';
import { objetivosDeConsulta } from '@/lib/legal-retrieval/r3-objetivos';
import { crearMotorLuna } from '@/lib/luna/engine';
import type { ClienteLuna } from '@/lib/luna/adapter';
import type { ContadorCostos } from '@/lib/luna/cost-counter';
import { LOTES_SOLO_CONTEXT_PENDIENTES } from './fixtures/lotes-identidad-pendientes';

interface FilaReal {
  id: string; lote: string; coleccion: string; materia: string; contenido: string; num_articulo: string; fuente: string;
  metadata: Record<string, unknown>; jurisdiccion: string; fuente_tipo: string; instrumento_id: string; es_norma_vigente: boolean;
}
interface LoteReal {
  carpeta: string; ingestBatch: string; normId: string; instrumentoIdColumna: string; fuente: string; fuenteTipo: string; materia: string;
  jurisdiccion: string; filas: number; sha256Datos: string;
}
const RAIZ = join(__dirname, '..');
const FX = JSON.parse(readFileSync(join(__dirname, 'fixtures', 'identidad-filas-produccion.json'), 'utf8')) as { lotes: LoteReal[]; filas: FilaReal[] };
const real = (id: string): FilaReal => {
  const r = FX.filas.find((x) => x.id === id);
  if (!r) throw new Error(`fila de producción archivada no encontrada: ${id}`);
  return r;
};

const CON_351 = real('OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:351');
const CON_1 = real('OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:1');
const CON_14 = real('OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:14');
const CON_200_DEROGADO = real('OLA3_CON_2021_01:CONSTITUCION_REPUBLICA:200');
const NOT_2 = real('OLA10_NOT_2006_01:LEY_NOTARIADO:2');
const NOT_11 = real('OLA10_NOT_2006_01:LEY_NOTARIADO:11');
const NOT_17 = real('OLA10_NOT_2006_01:LEY_NOTARIADO:17');
const NOT_72_DEROGADO = real('OLA10_NOT_2006_01:LEY_NOTARIADO:72');
const ADOP_1 = real('OLA11_ADOP_2019_01:LEY_ADOPCIONES:1');
const ADOP_2 = real('OLA11_ADOP_2019_01:LEY_ADOPCIONES:2');

/** Fila de la base tal como la lee la búsqueda exacta (search.ts). */
const filaExacta = (r: FilaReal, x: Partial<FilaExactaDB> = {}): FilaExactaDB => ({
  id: r.id, contenido: r.contenido, num_articulo: r.num_articulo, fuente: r.fuente, fuente_tipo: r.fuente_tipo, jurisdiccion: r.jurisdiccion,
  es_norma_vigente: r.es_norma_vigente, materia: r.materia, metadata: r.metadata, ...x,
});
/** Fragmento tal como lo arma exact-resolver.ts (norm_id y metadata_clo desde la metadata de la fila; con materia). */
const fragmentoExacto = (r: FilaReal, x: Partial<FragmentoRAG> = {}): FragmentoRAG => ({
  id: r.id, contenido: r.contenido, num_articulo: r.num_articulo, fuente: r.fuente, relevancia: 1, fuente_tipo: r.fuente_tipo, jurisdiccion: r.jurisdiccion,
  es_norma_vigente: r.es_norma_vigente, materia: r.materia, norm_id: r.metadata.norm_id as string,
  metadata_clo: { rol: r.metadata.rol, desplazado_por: r.metadata.desplazado_por, elegible_primary: r.metadata.elegible_primary, norm_id: r.metadata.norm_id },
  hash: 'h', ...x,
});
/** Fila de la RPC semántica tal como la devuelve hoy buscar_biblioteca_v3: 8 columnas, SIN metadata ni materia. */
const filaRpc = (r: FilaReal) => ({
  id: r.id, contenido: r.contenido, num_articulo: r.num_articulo, fuente: r.fuente, fuente_tipo: r.fuente_tipo, jurisdiccion: r.jurisdiccion,
  es_norma_vigente: r.es_norma_vigente, similarity: 0.8,
});
const rolDe = (f: FragmentoRAG, ctx = {}) => clasificarFragmentoClo(f, ctx);

describe('anclaje a los datos reales archivados', () => {
  it('cada lote del fixture coincide con su SQL de producción archivado (huella SHA-256 con saltos LF) y con el inventario de filas', () => {
    expect(FX.lotes.length).toBeGreaterThanOrEqual(20);
    for (const l of FX.lotes) {
      const bytes = readFileSync(join(RAIZ, 'docs/corpus/produccion-ejecutada', l.carpeta, '01_datos_prod.sql'));
      const lf = Buffer.from(bytes.toString('latin1').replace(/\r\n/g, '\n'), 'latin1');
      expect(createHash('sha256').update(lf).digest('hex'), l.carpeta).toBe(l.sha256Datos);
    }
    const por = Object.fromEntries(FX.lotes.map((l) => [l.carpeta, l.filas]));
    expect(por['ola3-con']).toBe(381);
    expect(por['ola10-not']).toBe(94);
    expect(por['ola11-adop']).toBe(64);
  });
  it('las filas reales conservan los identificadores almacenados que motivaron el defecto', () => {
    expect(CON_351.metadata.norm_id).toBe('HN:CONSTITUCION_REPUBLICA');
    expect(CON_351.instrumento_id).toBe('CONSTITUCION_REPUBLICA');
    expect(NOT_2.metadata.norm_id).toBe('HN:LEY_NOTARIADO');
    expect(NOT_2.materia).toBe('03_NOTARIAL');
    expect(ADOP_1.metadata.norm_id).toBe('HN:LEY_ADOPCIONES');
  });
});

describe('registro cerrado de alias (instrument-alias.ts)', () => {
  it('contiene exactamente los tres alias autorizados, todos con prefijo país y apuntando al catálogo', () => {
    expect(ALIAS_NORM_ID).toEqual({
      'HN:CONSTITUCION_REPUBLICA': 'CONSTITUCION',
      'HN:LEY_NOTARIADO': 'CODIGO_NOTARIADO',
      'HN:LEY_ADOPCIONES': 'LEY_ESPECIAL_ADOPCIONES',
    });
    for (const [alias, canonico] of Object.entries(ALIAS_NORM_ID)) {
      expect(alias).toMatch(/^HN:/);
      expect(parsearInstrumentRef(`HN:${canonico}`).ok).toBe(true);
      expect(parsearInstrumentRef(alias)).toMatchObject({ ok: false, motivo: 'INSTRUMENTO_DESCONOCIDO' }); // el catálogo estricto no cambia
    }
  });
  it('LEY_ESPECIAL_ADOPCIONES pertenece al catálogo compartido y el detector exacto la reconoce', () => {
    expect(parsearInstrumentRef('HN:LEY_ESPECIAL_ADOPCIONES')).toMatchObject({ ok: true, pais: 'HN', instrumento: 'LEY_ESPECIAL_ADOPCIONES' });
    expect(parsearInstrumentRef('SV:LEY_ESPECIAL_ADOPCIONES')).toMatchObject({ ok: true, pais: 'SV' });
    expect(detectarInstrumentoDesdeTexto('¿Qué dice el artículo 5 de la Ley Especial de Adopciones?')).toBe('LEY_ESPECIAL_ADOPCIONES');
    expect(detectarInstrumentoDesdeTexto('artículo 5 de la Ley de Adopciones')).toBe('LEY_ESPECIAL_ADOPCIONES');
    expect(detectarInstrumentoDesdeTexto('artículo 5 de la Ley de Adopciones de España')).toBeNull();
    expect(instrumentIdDeFragmento({ fuente: ADOP_1.fuente })).toBe('LEY_ESPECIAL_ADOPCIONES');
  });
  it('preserva el identificador original y devuelve el canónico', () => {
    const d = diagnosticarNormId('HN:CONSTITUCION_REPUBLICA', { jurisdiccionFila: 'HN', objetivo: 'HN', instrumentoPorFuente: 'CONSTITUCION' });
    expect(d).toMatchObject({ ok: true, original: 'HN:CONSTITUCION_REPUBLICA', ref: 'HN:CONSTITUCION', viaAlias: true });
  });
  it('un alias no existe para otro país: SV:CONSTITUCION_REPUBLICA se rechaza por país o por desconocido', () => {
    expect(diagnosticarNormId('SV:CONSTITUCION_REPUBLICA', { jurisdiccionFila: 'SV', objetivo: 'SV', instrumentoPorFuente: 'CONSTITUCION' })).toMatchObject({ ok: false, motivo: 'INSTRUMENTO_DESCONOCIDO' });
    expect(diagnosticarNormId('SV:CONSTITUCION_REPUBLICA', { jurisdiccionFila: 'HN', objetivo: 'HN', instrumentoPorFuente: 'CONSTITUCION' })).toMatchObject({ ok: false, motivo: 'PAIS_INCONSISTENTE' });
  });
  it('motivos diferenciados', () => {
    const ctx = { jurisdiccionFila: 'HN', objetivo: 'HN' as const, instrumentoPorFuente: 'CODIGO_CIVIL' };
    expect(diagnosticarNormId('HN:CODIGO_CIVIL', ctx).ok).toBe(true);
    expect(diagnosticarNormId('HN:INVENTADO', ctx)).toMatchObject({ motivo: 'INSTRUMENTO_DESCONOCIDO' });
    expect(diagnosticarNormId('HN:codigo_civil', ctx)).toMatchObject({ motivo: 'ID_MAL_FORMADO' });
    expect(diagnosticarNormId('HN:CODIGO_CIVIL:EXTRA', ctx)).toMatchObject({ motivo: 'ID_MAL_FORMADO' });
    expect(diagnosticarNormId('BZ:CODIGO_CIVIL', ctx)).toMatchObject({ motivo: 'PAIS_INCONSISTENTE' });
    expect(diagnosticarNormId('SV:CODIGO_CIVIL', ctx)).toMatchObject({ motivo: 'PAIS_INCONSISTENTE' });
    expect(diagnosticarNormId('HN:CODIGO_PENAL', ctx)).toMatchObject({ motivo: 'FUENTE_INCOMPATIBLE' });
    expect(diagnosticarNormId('HN:CODIGO_CIVIL', { ...ctx, jurisdiccionFila: null })).toMatchObject({ motivo: 'PAIS_INCONSISTENTE' });
    expect(diagnosticarNormId('HN:CODIGO_CIVIL', { ...ctx, objetivo: null })).toMatchObject({ motivo: 'PAIS_INCONSISTENTE' });
    expect(motivosIdentidad(['HN:CODIGO_CIVIL', 'HN:CODIGO_PENAL'], { ...ctx, instrumentoPorFuente: null })).toEqual(['IDENTIFICADORES_CONTRADICTORIOS']);
    expect(motivosIdentidad(['HN_CODIGO_CIVIL_1906', undefined, 'mayalex_normativos:x'], ctx)).toEqual([]); // ids legados sin prefijo ISO no cuentan
  });
});

describe('casos positivos con filas reales (clasificador CLO)', () => {
  it.each([[CON_351], [CON_1], [CON_14]])('Constitución %# (%s): PRIMARY, sin bloqueos, identificador original intacto', (r) => {
    const f = fragmentoExacto(r);
    expect(rolDe(f)).toMatchObject({ instrumentId: 'CONSTITUCION', rol: 'PRIMARY', bloqueos: [] });
    expect(f.norm_id).toBe('HN:CONSTITUCION_REPUBLICA');
  });
  it.each([[ADOP_1], [ADOP_2]])('Ley Especial de Adopciones (%#): PRIMARY', (r) => {
    expect(rolDe(fragmentoExacto(r))).toMatchObject({ instrumentId: 'LEY_ESPECIAL_ADOPCIONES', rol: 'PRIMARY', bloqueos: [] });
  });
  it('Código del Notariado con materia 03_NOTARIAL y artículo elegible: PRIMARY en la ruta exacta', () => {
    expect(rolDe(fragmentoExacto(NOT_2))).toMatchObject({ instrumentId: 'CODIGO_NOTARIADO', rol: 'PRIMARY', bloqueos: [] });
  });
  it('MATERIA_NO_VERIFICADA es una restricción EFECTIVA solo donde la ruta no conoce la materia (RPC semántica), no un artefacto', () => {
    const sinMateria = mapearFilaSemantica(filaRpc(NOT_2));
    expect(rolDe(sinMateria)).toMatchObject({ rol: 'CONTEXT', bloqueos: ['MATERIA_NO_VERIFICADA'] });
    expect(rolDe(sinMateria, { materia: '03_NOTARIAL' })).toMatchObject({ rol: 'PRIMARY', bloqueos: [] });
  });
});

describe('casos negativos: los controles jurídicos se conservan', () => {
  it('norma derogada (vigencia FALSE): CONTEXT, aunque el alias sea válido', () => {
    expect(CON_200_DEROGADO.es_norma_vigente).toBe(false);
    expect(rolDe(fragmentoExacto(CON_200_DEROGADO))).toMatchObject({ rol: 'CONTEXT', bloqueos: ['VIGENCIA_FALSE_EXCLUIDA'] });
    expect(rolDe(fragmentoExacto(NOT_72_DEROGADO)).bloqueos).toContain('VIGENCIA_FALSE_EXCLUIDA');
  });
  it('vigencia indeterminada (NULL): CONTEXT; un alias no la acredita', () => {
    expect(rolDe(fragmentoExacto(CON_351, { es_norma_vigente: null })).bloqueos).toEqual(['VIGENCIA_NO_ACREDITADA']);
    expect(rolDe(fragmentoExacto(CON_351, { es_norma_vigente: undefined })).bloqueos).toEqual(['VIGENCIA_NO_ACREDITADA']);
  });
  it('artículos notariales expresamente bloqueados siguen como CONTEXT', () => {
    expect(rolDe(fragmentoExacto(NOT_17))).toMatchObject({ rol: 'CONTEXT', bloqueos: ['NOTARIADO_HUECO'] });
    expect(rolDe(fragmentoExacto(NOT_11))).toMatchObject({ rol: 'CONTEXT', bloqueos: ['NOTARIADO_TEXTO_DIVERGENTE'] });
  });
  it('identificador hondureño con jurisdicción extranjera', () => {
    expect(rolDe(fragmentoExacto(CON_351, { jurisdiccion: 'SV' })).bloqueos).toEqual(expect.arrayContaining(['IDENTIDAD_PAIS_INCONSISTENTE', 'JURISDICCION_NO_HONDURENA']));
    expect(rolDe(fragmentoExacto(CON_351, { jurisdiccion: null })).bloqueos).toContain('IDENTIDAD_PAIS_INCONSISTENTE');
    expect(rolDe(fragmentoExacto(CON_351, { jurisdiccion: 'XX' })).rol).toBe('CONTEXT');
  });
  it('identificador extranjero con artículo hondureño', () => {
    const f = fragmentoExacto(CON_351, { norm_id: 'SV:CONSTITUCION_REPUBLICA', metadata_clo: { norm_id: 'SV:CONSTITUCION_REPUBLICA' } });
    expect(rolDe(f)).toMatchObject({ rol: 'CONTEXT', bloqueos: ['IDENTIDAD_PAIS_INCONSISTENTE'] });
  });
  it('país objetivo distinto del del identificador: el alias hondureño no sirve para una consulta salvadoreña', () => {
    expect(rolDe(fragmentoExacto(CON_351), { jurisdiccionObjetivo: 'SV' })).toMatchObject({ rol: 'CONTEXT' });
    expect(rolDe(fragmentoExacto(CON_351), { jurisdiccionObjetivo: 'SV' }).bloqueos).toContain('IDENTIDAD_PAIS_INCONSISTENTE');
  });
  it('alias válido asociado a fuente incorrecta', () => {
    const otraFuente = 'Código Civil de Honduras (Decreto del Poder Ejecutivo del 8 de febrero de 1906)';
    const c = rolDe(fragmentoExacto(CON_351, { fuente: otraFuente }));
    expect(c.rol).toBe('CONTEXT');
    expect(c.bloqueos).toContain('IDENTIDAD_FUENTE_INCOMPATIBLE');
    expect(c.instrumentId).toBe('CODIGO_CIVIL'); // la identidad la da la fuente, nunca el alias
  });
  it('un alias nunca confiere identidad ni PRIMARY por sí mismo', () => {
    const sinFuenteIdentificable = fragmentoExacto(CON_351, { fuente: 'Compilación sin título' });
    const c = rolDe(sinFuenteIdentificable);
    expect(c.instrumentId).toBeNull();
    expect(c.rol).toBe('CONTEXT');
    expect(c.bloqueos).toEqual(expect.arrayContaining(['SIN_INSTRUMENT_ID', 'IDENTIDAD_FUENTE_INCOMPATIBLE']));
  });
  it('instrumento desconocido y formato inválido siguen bloqueados, con causa propia', () => {
    expect(rolDe(fragmentoExacto(CON_351, { norm_id: 'HN:INVENTADO', metadata_clo: { norm_id: 'HN:INVENTADO' } }))).toMatchObject({ rol: 'CONTEXT', bloqueos: ['IDENTIDAD_INSTRUMENTO_DESCONOCIDO'] });
    expect(rolDe(fragmentoExacto(CON_351, { norm_id: 'HN:constitucion', metadata_clo: { norm_id: 'HN:constitucion' } }))).toMatchObject({ rol: 'CONTEXT', bloqueos: ['IDENTIDAD_ID_MAL_FORMADO'] });
  });
  it('metadata contradictoria e identificadores incompatibles entre campos del mismo fragmento', () => {
    const f = fragmentoExacto(CON_351, { norm_id: 'HN:CONSTITUCION_REPUBLICA', metadata_clo: { norm_id: 'HN:CODIGO_CIVIL' } });
    expect(rolDe(f)).toMatchObject({ rol: 'CONTEXT' });
    expect(rolDe(f).bloqueos).toEqual(expect.arrayContaining(['IDENTIDAD_FUENTE_INCOMPATIBLE']));
    const g = fragmentoExacto(CON_351, { norm_id: 'HN:CODIGO_CIVIL', metadata_clo: { norm_id: 'HN:CODIGO_PENAL' }, fuente: 'Documento sin identidad' });
    expect(rolDe(g).bloqueos).toContain('IDENTIDAD_IDENTIFICADORES_CONTRADICTORIOS');
    const h = fragmentoExacto(CON_351, { norm_id: 'HN:CONSTITUCION_REPUBLICA', metadata_clo: { norm_id: 'SV:CONSTITUCION_REPUBLICA' } });
    expect(rolDe(h).bloqueos).toContain('IDENTIDAD_PAIS_INCONSISTENTE');
  });
  it('metadata que declara rol CONTEXT o norma desplazada sigue degradando', () => {
    expect(rolDe(fragmentoExacto(CON_351, { metadata_clo: { norm_id: 'HN:CONSTITUCION_REPUBLICA', rol: 'CONTEXT' } })).bloqueos).toEqual(['ROL_DECLARADO_CONTEXT']);
    expect(rolDe(fragmentoExacto(CON_351, { metadata_clo: { norm_id: 'HN:CONSTITUCION_REPUBLICA', desplazado_por: 'D.1' } })).bloqueos).toEqual(['NORMA_DESPLAZADA']);
  });
  it('doctrina y jurisprudencia con identificador alias siguen siendo solo CONTEXT', () => {
    const doctrina = fragmentoExacto(CON_351, { fuente: 'Comentario a la Constitución de la República de Honduras', fuente_tipo: 'doctrina' });
    expect(rolDe(doctrina)).toMatchObject({ tipoFuente: 'DOCTRINA', rol: 'CONTEXT' });
    expect(rolDe(doctrina).bloqueos).toContain('DOCTRINA_NO_ES_NORMA');
    const sentencia = fragmentoExacto(CON_351, { fuente: 'Sentencia de la Sala de lo Constitucional', fuente_tipo: 'sentencia' });
    expect(rolDe(sentencia)).toMatchObject({ tipoFuente: 'JURISPRUDENCIA', rol: 'CONTEXT' });
    expect(rolDe(sentencia).bloqueos).toContain('SENTENCIA_NO_ES_NORMA');
  });
  it('lote pendiente de registro (OLA 17 y 18): sigue solo CONTEXT con causas diferenciadas', () => {
    for (const p of LOTES_SOLO_CONTEXT_PENDIENTES) {
      const c = rolDe({ id: `${p.ingestBatch}:x:1`, contenido: 'x', num_articulo: '1', fuente: p.fuente, relevancia: 1, fuente_tipo: 'codigo', jurisdiccion: 'HN', es_norma_vigente: true, norm_id: p.normId, hash: 'h' });
      expect(c, p.ingestBatch).toMatchObject({ instrumentId: null, rol: 'CONTEXT' });
      expect(c.bloqueos).toEqual(['SIN_INSTRUMENT_ID', 'IDENTIDAD_INSTRUMENTO_DESCONOCIDO']);
    }
  });
});

describe('cada ruta de recuperación, por separado', () => {
  it('exacta: resolverArticuloExacto con la fila real (art. 351) devuelve PRIMARY', () => {
    const r = resolverArticuloExacto([filaExacta(CON_351)], '351', 'CONSTITUCION', 'HN');
    expect(r.ambiguo).toBe(false);
    expect(r.fragmentos).toHaveLength(1);
    expect(r.fragmentos[0]).toMatchObject({ id: CON_351.id, rol_evidencia: 'PRIMARY', bloqueos_clo: [] });
  });
  it('exacta: Notariado con materia (art. 2 PRIMARY; art. 17 bloqueado) y Adopciones', () => {
    // El resolvedor exacto exige encabezado «Artículo N» o permitir-lista SIN_ENCABEZADO; Notariado y Adopciones V5 no lo tienen y no están en
    // la lista (brecha preexistente, ajena a la identidad: ver PR, riesgos residuales). Se verifica la clasificación CLO del fragmento tal como
    // lo arma el resolvedor (norm_id y metadata_clo desde metadata, con materia).
    expect(rolDe(fragmentoExacto(NOT_2))).toMatchObject({ rol: 'PRIMARY', bloqueos: [] });
    expect(rolDe(fragmentoExacto(NOT_17))).toMatchObject({ rol: 'CONTEXT', bloqueos: ['NOTARIADO_HUECO'] });
    expect(rolDe(fragmentoExacto(ADOP_1))).toMatchObject({ rol: 'PRIMARY', bloqueos: [] });
  });
  it('exacta: la fuente incorrecta con el mismo alias no se acepta (no hay candidato PRIMARY)', () => {
    const r = resolverArticuloExacto([filaExacta(CON_351, { fuente: 'Código Civil de Honduras (Decreto del Poder Ejecutivo del 8 de febrero de 1906)' })], '351', 'CONSTITUCION');
    expect(r.fragmentos.every((f) => f.rol_evidencia !== 'PRIMARY')).toBe(true);
  });
  it('semántica RPC actual (8 columnas, sin metadata): PRIMARY y sin cambio de comportamiento', () => {
    expect(rolDe(mapearFilaSemantica(filaRpc(CON_351)))).toMatchObject({ instrumentId: 'CONSTITUCION', rol: 'PRIMARY', bloqueos: [] });
    expect(rolDe(mapearFilaSemantica(filaRpc(ADOP_1)))).toMatchObject({ rol: 'PRIMARY' });
  });
  it('semántica RPC ampliada con metadata_clo (propuesta no aplicada): ya no degrada filas con ids almacenados', () => {
    const m = { rol: undefined, desplazado_por: undefined, elegible_primary: undefined, norm_id: CON_351.metadata.norm_id, p21: undefined };
    expect(rolDe(mapearFilaSemantica({ ...filaRpc(CON_351), metadata_clo: m }))).toMatchObject({ rol: 'PRIMARY', bloqueos: [] });
    expect(rolDe(mapearFilaSemantica({ ...filaRpc(CON_351), metadata_clo: { ...m, norm_id: 'SV:CONSTITUCION_REPUBLICA' } })).bloqueos).toContain('IDENTIDAD_PAIS_INCONSISTENTE');
  });
  it('directa por instrumento_id (forma que arma conComplementoLexico: metadata_clo con rol y norm_id)', () => {
    const f = mapearFilaSemantica({ ...filaRpc(ADOP_1), metadata_clo: { rol: ADOP_1.metadata.rol, norm_id: ADOP_1.metadata.norm_id } });
    expect(rolDe(f)).toMatchObject({ instrumentId: 'LEY_ESPECIAL_ADOPCIONES', rol: 'PRIMARY' });
  });
  it('Evidence Gate (R3): evidencia suficiente con la fila real; insuficiente con identidad incompatible', () => {
    const objetivos = objetivosDeConsulta('¿Qué dispone el artículo 351 de la Constitución de la República?');
    expect(resumenEvidenciaClo([fragmentoExacto(CON_351)], {}, objetivos).suficiente).toBe(true);
    expect(resumenEvidenciaClo([fragmentoExacto(CON_351, { fuente: 'Código Civil de Honduras (Decreto del Poder Ejecutivo del 8 de febrero de 1906)' })], {}, objetivos).suficiente).toBe(false);
    expect(resumenEvidenciaClo([fragmentoExacto(CON_351, { jurisdiccion: 'SV' })], {}, objetivos).suficiente).toBe(false);
  });
});

describe('entrada al motor Luna (mocks offline, sin red ni modelos)', () => {
  beforeEach(() => { process.env.OPENAI_API_KEY = 'sk-test-fake'; });
  afterEach(() => { delete process.env.OPENAI_API_KEY; });
  const PREGUNTA = '¿Qué dispone el artículo 351 de la Constitución de la República?';
  function motor() {
    const create = vi.fn().mockResolvedValue({
      output_text: JSON.stringify({ decision: 'ANSWER', abstention_reason: null, claims: [{ claim_id: 'c1', text: CON_351.contenido, citations: [{ chunk_id: CON_351.id, support: 'DIRECT' }] }] }),
      usage: { input_tokens: 900, output_tokens: 120 },
    });
    const cliente: ClienteLuna = { responses: { create }, models: { retrieve: vi.fn().mockImplementation(async (id: string) => ({ id })) } };
    const contador: ContadorCostos = { global: true, reservar: async () => true, liquidar: async () => {} };
    const m = crearMotorLuna({ env: { NODE_ENV: 'test', LUNA_ENABLED: '1' }, crearCliente: () => cliente, registrar: () => {}, contador });
    return { m, create };
  }
  const entrada = (fragmentos: FragmentoRAG[]) => ({ queryId: 'q-351', pregunta: PREGUNTA, fragmentos, tier: 'free' as const, retrievalState: 'EXACT_SUCCESS' as const });

  it('con la fila real del art. 351 la evidencia se acredita y el motor llega al cliente simulado', async () => {
    const { m, create } = motor();
    await m.responder(entrada([fragmentoExacto(CON_351)]));
    expect(create).toHaveBeenCalledTimes(1);
  });
  it('con identidad incompatible (alias sobre fuente ajena) o país distinto, Luna no llama al cliente', async () => {
    for (const f of [
      fragmentoExacto(CON_351, { fuente: 'Código Civil de Honduras (Decreto del Poder Ejecutivo del 8 de febrero de 1906)' }),
      fragmentoExacto(CON_351, { jurisdiccion: 'SV' }),
      fragmentoExacto(CON_351, { norm_id: 'HN:INVENTADO', metadata_clo: { norm_id: 'HN:INVENTADO' } }),
    ]) {
      const { m, create } = motor();
      const r = await m.responder(entrada([f]));
      expect(create).not.toHaveBeenCalled();
      expect(r).toMatchObject({ estado: 'SKIPPED', motivo: 'EVIDENCIA_NO_ACREDITADA' });
    }
  });
});

describe('contrato de identificadores (prevención de futuras incidencias)', () => {
  const DIR = join(RAIZ, 'docs/corpus/produccion-ejecutada');
  /** Todos los `norm_id` país-calificados que cargan los SQL de producción archivados, con la primera `fuente` que los acompaña. */
  function normIdsArchivados(): Array<{ carpeta: string; normId: string; fuente: string }> {
    const out: Array<{ carpeta: string; normId: string; fuente: string }> = [];
    for (const carpeta of readdirSync(DIR).filter((d) => existsSync(join(DIR, d, '01_datos_prod.sql')))) {
      const sql = readFileSync(join(DIR, carpeta, '01_datos_prod.sql'), 'utf8');
      const m = /'((?:[^']|'')*)','\{"norm_id":"([A-Z]{2}:[^"]*)"/.exec(sql);
      if (m) out.push({ carpeta, normId: m[2], fuente: m[1].replace(/''/g, "'") });
      const distintos = new Set([...sql.matchAll(/"norm_id":"([^"]*)"/g)].map((x) => x[1]));
      expect([...distintos], `${carpeta}: un lote debe cargar un solo norm_id`).toHaveLength(1);
    }
    return out;
  }
  const pendientes = new Set(LOTES_SOLO_CONTEXT_PENDIENTES.map((p) => p.normId));
  const contexto = (normId: string, fuente: string) => ({ jurisdiccionFila: 'HN', objetivo: 'HN' as const, instrumentoPorFuente: instrumentIdDeFragmento({ fuente }), normId });

  it('todo norm_id de un SQL de producción archivado está registrado (catálogo o alias) o figura como pendiente SOLO-CONTEXT', () => {
    const archivados = normIdsArchivados();
    expect(archivados.length).toBeGreaterThanOrEqual(20);
    const sinRegistrar = archivados.filter((a) => !pendientes.has(a.normId) && !diagnosticarNormId(a.normId, contexto(a.normId, a.fuente)).ok);
    expect(
      sinRegistrar,
      'Identificador nuevo sin registrar: registre el instrumento (o su alias) según docs/retrieval/PROCEDIMIENTO_REGISTRO_INSTRUMENTOS_POR_JURISDICCION.md '
        + 'o, si el CLO autorizó cargarlo solo como CONTEXT, declárelo en tests/fixtures/lotes-identidad-pendientes.ts.',
    ).toEqual([]);
  });
  it('los lotes habilitados para PRIMARY clasifican como PRIMARY con su fuente real', () => {
    for (const a of normIdsArchivados().filter((x) => !pendientes.has(x.normId))) {
      const lote = FX.lotes.find((l) => l.carpeta === a.carpeta);
      expect(lote, `${a.carpeta}: falta en tests/fixtures/identidad-filas-produccion.json`).toBeDefined();
      const c = clasificarFragmentoClo({ id: `${a.carpeta}:1`, num_articulo: '1', fuente: a.fuente, fuente_tipo: lote!.fuenteTipo, jurisdiccion: 'HN', es_norma_vigente: true, materia: lote!.materia, norm_id: a.normId });
      expect(c, `${a.carpeta} ${a.normId}`).toMatchObject({ rol: 'PRIMARY', bloqueos: [] });
    }
  });
  it('la lista de pendientes no se vuelve obsoleta: un lote ya registrado debe retirarse de ella', () => {
    for (const p of LOTES_SOLO_CONTEXT_PENDIENTES) {
      expect(p.motivo.length, p.ingestBatch).toBeGreaterThan(20);
      expect(p.referencia, p.ingestBatch).toMatch(/^docs\//);
      const d = diagnosticarNormId(p.normId, { jurisdiccionFila: 'HN', objetivo: 'HN', instrumentoPorFuente: instrumentIdDeFragmento({ fuente: p.fuente }) });
      expect(d.ok, `${p.ingestBatch} ya está registrado: retírelo de tests/fixtures/lotes-identidad-pendientes.ts`).toBe(false);
    }
  });
  it('los lotes pendientes no se confunden con lotes habilitados', () => {
    const habilitados = new Set(normIdsArchivados().map((a) => a.normId).filter((n) => !pendientes.has(n)));
    for (const p of LOTES_SOLO_CONTEXT_PENDIENTES) expect(habilitados.has(p.normId)).toBe(false);
  });
});

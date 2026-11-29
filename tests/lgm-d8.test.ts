/**
 * D8 de la OLA 15 (PLIEGO_D5_D8_LGM_OLA15.md, firmado el 2026-11-28; cerrada en producción en su §10): la Ley de Garantías Mobiliarias
 * (D.182-2009) entra al catálogo de identidad, al guardián CLO, al gate y al buscador por nombre (reserva R6).
 *
 * Las filas NO son de ejemplo: se reconstruyen con `construir()` (scripts/olas/ola15-lgm.ts) desde los archivos versionados y firmados
 * (texto D1 84effbdb…, art. 47 de 2016 c71439bc…, matriz 15bece35…) y se les aplica la metadata que dejó el P3 en producción. La huella
 * del lote se compara con la del paquete cargado (rows.jsonl a2e4a11e…; md5 id|hash e9af934c…, la misma de staging y producción).
 */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  detectarArticuloExacto, detectarIdentidadesDesdeTexto, detectarInstrumentoDesdeTexto, resolverArticuloExacto, tieneEncabezadoArticulo,
  type FilaExactaDB,
} from '@/lib/legal-retrieval/exact-resolver';
import { identidadDeFuente } from '@/lib/legal-retrieval/instrument-identity';
import { clasificarIntencionInstrumental, elegibilidadSemantica, IDENTIFICADORES_DOCUMENTALES, IDENTIFICADORES_REFORMADORES } from '@/lib/legal-retrieval/instrument-gate';
import { clasificarFragmentoClo, INSTRUMENTOS_SOLO_CONTEXT, instrumentIdDeFragmento, textoNombraInstrumento } from '@/lib/legal-retrieval/clo-guards';
import { parsearInstrumentRef } from '@/lib/legal-retrieval/instrument-ref';
import { construir, ID_47, ID_47_HIST, FUENTE } from '../scripts/olas/ola15-lgm';
import type { FilaOla } from '../scripts/olas/paquete-ola';

const LGM = 'LEY_GARANTIAS_MOBILIARIAS' as const;
const filas: FilaOla[] = construir().map((a) => a.fila);

/** Metadata de la fila tal como quedó en producción tras el P3 (sqlClasificar de paquete-ola.ts). */
function metadataV5(f: FilaOla): Record<string, unknown> {
  const k = f.clasificacion;
  return {
    ...f.metadata, estado_v: 'V5', vigencia: k.vigencia === 'VIGENTE' ? 'TRUE_PRESUNTA' : 'DEROGADO', revision_pendiente: false, motivo_rol: k.motivo,
    adjudicacion: 'PLIEGO_D5_D8_LGM_OLA15.md (D1–D8)', promocion_fecha: '2026-11-28', promocion_ola: 'OLA15', ...(k.rol ? { rol: k.rol } : {}),
  };
}
const comoFilaExacta = (f: FilaOla): FilaExactaDB => ({
  id: f.id, contenido: f.contenido, num_articulo: f.num_articulo, fuente: f.fuente, fuente_tipo: f.fuente_tipo, jurisdiccion: f.jurisdiccion,
  es_norma_vigente: f.clasificacion.vigencia === 'VIGENTE', materia: f.materia, metadata: metadataV5(f),
});
const vigentes = filas.filter((f) => f.clasificacion.vigencia === 'VIGENTE');
const historica = filas.find((f) => f.id === ID_47_HIST)!;

describe('lote de la OLA 15: determinista e idéntico al cargado', () => {
  it('las 87 filas reconstruidas son byte a byte las del paquete firmado y cargado', () => {
    const jsonl = filas.map((f) => JSON.stringify(f)).join('\n') + '\n';
    expect(createHash('sha256').update(jsonl).digest('hex')).toBe('a2e4a11e384b69050af3758460ad2ed8531b1e998b1e16fc462c562dddd89b79');
    // Misma huella que se verificó en staging (§9) y en producción (§10): md5 de id|hash ordenado en «C».
    const lote = filas.map((f) => `${f.id}|${f.hash_contenido}`).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)).join('\n');
    expect(createHash('md5').update(lote).digest('hex')).toBe('e9af934c1bf5c90c42761519f82d95c3');
    expect([filas.length, vigentes.length]).toEqual([87, 86]);
  });
});

describe('identidad de la LGM (D8, reserva R6)', () => {
  it('es un instrumento del catálogo, país-calificado, sin bloqueo de instrumento', () => {
    expect(identidadDeFuente(FUENTE)).toBe(LGM);
    expect(parsearInstrumentRef(`HN:${LGM}`)).toMatchObject({ ok: true, instrumento: LGM });
    expect(INSTRUMENTOS_SOLO_CONTEXT[LGM]).toBeUndefined();
    expect(IDENTIFICADORES_DOCUMENTALES[LGM]).toEqual(['182-2009']);
    expect(IDENTIFICADORES_REFORMADORES[LGM]).toEqual(['50-2016']);
  });

  it('las 86 filas vigentes pasan a citables (PRIMARY, sin bloqueos)', () => {
    const roles = vigentes.map((f) => { const c = clasificarFragmentoClo(comoFilaExacta(f)); return [f.num_articulo, c.instrumentId, c.rol, c.bloqueos.join(',')]; });
    expect(roles.filter(([, id, rol, b]) => id !== LGM || rol !== 'PRIMARY' || b !== '')).toEqual([]);
    expect(roles).toHaveLength(86);
  });

  it('la fila histórica del art. 47 de 2010 sigue excluida por no vigente, aunque ya se reconozca su instrumento', () => {
    const c = clasificarFragmentoClo(comoFilaExacta(historica));
    expect(c).toMatchObject({ instrumentId: LGM, rol: 'CONTEXT' });
    expect(c.bloqueos).toEqual(expect.arrayContaining(['VIGENCIA_FALSE_EXCLUIDA', 'ROL_DECLARADO_CONTEXT']));
    expect(c.bloqueos).not.toContain('SIN_INSTRUMENT_ID');
  });

  it('las 86 vigentes llevan su encabezado «ARTÍCULO N.-» (la ruta exacta no necesita la lista sin encabezado)', () => {
    expect(vigentes.filter((f) => !tieneEncabezadoArticulo(f.contenido, f.num_articulo)).map((f) => f.num_articulo)).toEqual([]);
  });

  it('«art. 47 de la LGM» por la ruta exacta → solo el texto de 2016, PRIMARY', () => {
    const d = detectarArticuloExacto('¿Qué dice el artículo 47 de la Ley de Garantías Mobiliarias?')!;
    expect(d).toMatchObject({ numero: '47', instrumento: LGM });
    // search.ts solo trae filas vigentes (es_norma_vigente = true): la histórica no llega.
    const candidatas = vigentes.filter((f) => f.num_articulo === d.numero).map(comoFilaExacta);
    const r = resolverArticuloExacto(candidatas, d.numero, d.instrumento, 'HN');
    expect(r.fragmentos.map((f) => [f.id, f.rol_evidencia])).toEqual([[ID_47, 'PRIMARY']]);
    expect(r.fragmentos[0].contenido).toMatch(/^ARTÍCULO 47\.- ADMINISTRADOR DEL REGISTRO\.- El Registro debe ser administrado por el Instituto de la Propiedad/);
  });

  it('defensa en profundidad: aunque llegaran las dos versiones, la de 2010 nunca sale como fundamento', () => {
    const r = resolverArticuloExacto([comoFilaExacta(historica), ...vigentes.filter((f) => f.num_articulo === '47').map(comoFilaExacta)], '47', LGM, 'HN');
    for (const f of r.fragmentos) if (f.id === ID_47_HIST) expect(f.rol_evidencia).toBe('CONTEXT');
  });

  it('cada número 1–86 resuelve a su propia fila vigente', () => {
    for (let n = 1; n <= 86; n++) {
      const r = resolverArticuloExacto(vigentes.filter((f) => f.num_articulo === String(n)).map(comoFilaExacta), String(n), LGM, 'HN');
      expect(r.fragmentos.map((f) => [f.id, f.rol_evidencia]), `art. ${n}`).toEqual([[`OLA15_LGM_2016_01:${LGM}:${n}`, 'PRIMARY']]);
    }
  });
});

describe('detector y gate: la LGM por nombre, sin homónimas ni su Reglamento', () => {
  it.each([
    'artículo 47 de la Ley de Garantías Mobiliarias',
    'art. 47 Ley de Garantias Mobiliarias',
    'según la LEY DE GARANTÍAS MOBILIARIAS, ¿quién administra el Registro?',
    'artículo 47 de la Ley de Garantías Mobiliarias de Honduras',
  ])('«%s» → LGM', (q) => {
    expect(detectarInstrumentoDesdeTexto(q)).toBe(LGM);
    expect(clasificarIntencionInstrumental(q)).toMatchObject({ estado: 'SPECIFIC_RESOLVED', identidades: [LGM] });
  });

  it.each([
    'artículo 47 de la Ley de Garantías Mobiliarias de Guatemala',
    'artículo 47 de la Ley de Garantías Mobiliarias de El Salvador',
    'artículo 47 de la Ley de Garantías Mobiliarias de la República de Colombia',
    'artículo 47 de la Ley de Garantías Mobiliarias en México',
    'artículo 47 de la Ley de Garantías Mobiliarias salvadoreña',
  ])('homónima extranjera «%s» → sin identidad (fail-close)', (q) => {
    expect(detectarInstrumentoDesdeTexto(q)).toBeNull();
    expect(clasificarIntencionInstrumental(q).estado).toBe('SPECIFIC_UNRESOLVED');
  });

  it.each([
    'artículo 10 del Reglamento de la Ley de Garantías Mobiliarias',
    'artículo 10 del Reglamento a la Ley de Garantías Mobiliarias',
    'artículo 10 del Reglamento General de la Ley de Garantías Mobiliarias',
    'artículo 10 del Reglamento según la Ley de Garantías Mobiliarias',
    'artículo 10 del Reglamento del Registro de Garantías Mobiliarias',
  ])('su Reglamento (Acuerdo 2074-2010) «%s» no es la Ley: desde el D8 de la OLA 16 resuelve al Reglamento', (q) => {
    expect(detectarIdentidadesDesdeTexto(q).map((i) => i.instrumento)).not.toContain(LGM);
    // Antes del D8 de la OLA 16 (Reglamento sin cargar) quedaba SPECIFIC_UNRESOLVED; ahora el Reglamento está cargado y registrado.
    expect(clasificarIntencionInstrumental(q)).toMatchObject({ estado: 'SPECIFIC_RESOLVED', identidades: ['REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS'] });
  });

  it('la Ley Modelo Interamericana (OEA) y las fuentes que no son la ley no toman su identidad', () => {
    expect(detectarInstrumentoDesdeTexto('artículo 47 de la Ley Modelo Interamericana sobre Garantías Mobiliarias')).toBeNull();
    // La fuente del Reglamento no es la Ley: desde el D8 de la OLA 16 tiene su propia identidad.
    expect(identidadDeFuente('Reglamento del Registro de Garantías Mobiliarias (Acuerdo No. 2074-2010)')).toBe('REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS');
    for (const fuente of [
      'Ley Modelo Interamericana sobre Garantías Mobiliarias (OEA, 2002)',
      'Ley de Garantías Mobiliarias de Guatemala (Decreto 51-2007)',
      'Comentario a la Ley de Garantías Mobiliarias',
    ]) {
      expect(identidadDeFuente(fuente), fuente).not.toBe(LGM);
      expect(instrumentIdDeFragmento({ fuente }), fuente).toBeNull();
    }
  });

  it('el D.182-2009 identifica la LGM; el D.50-2016 solo es coherente si se nombra la LGM, nunca la identifica solo', () => {
    expect(clasificarIntencionInstrumental('artículo 47 del Decreto 182-2009')).toMatchObject({ estado: 'SPECIFIC_RESOLVED', identidades: [LGM] });
    expect(clasificarIntencionInstrumental('artículo 47 de la Ley de Garantías Mobiliarias, reformado por el Decreto 50-2016'))
      .toMatchObject({ estado: 'SPECIFIC_RESOLVED', identidades: [LGM] });
    // El D.50-2016 regula sobre todo materia tributaria y vehicular: su art. 2 no es el art. 2 de la LGM.
    const solo = clasificarIntencionInstrumental('artículo 2 del Decreto 50-2016');
    expect(solo.estado).toBe('SPECIFIC_UNRESOLVED');
    expect(solo.identidades).not.toContain(LGM);
  });

  it('con la LGM nombrada, la búsqueda semántica solo admite sus filas', () => {
    const elegible = elegibilidadSemantica(clasificarIntencionInstrumental('¿qué dice la Ley de Garantías Mobiliarias sobre el Registro?'));
    expect(elegible(FUENTE)).toBe(true);
    expect(elegible('Ley de Propiedad de Honduras (Decreto No. 82-2004)')).toBe(false);
  });

  it('respuestas: citar la LGM es nombrar la LGM, no la Ley de Propiedad', () => {
    const t = 'Conforme al artículo 47 de la Ley de Garantías Mobiliarias, el Registro lo administra el Instituto de la Propiedad.';
    expect(textoNombraInstrumento(t, LGM)).toBe(true);
    expect(textoNombraInstrumento(t, 'LEY_PROPIEDAD')).toBe(false);
  });
});

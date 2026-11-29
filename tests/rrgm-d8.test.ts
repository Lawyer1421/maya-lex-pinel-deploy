/**
 * D8 de la OLA 16 (PLIEGO_D5_D8_RRGM_OLA16.md, firmado el 2026-11-29; cerrada en producción en su §10): el Reglamento del Registro de
 * Garantías Mobiliarias (Acuerdo No. 2074-2010, reformado por el Acuerdo No. 001-2020) entra al catálogo de identidad, al guardián CLO, al
 * gate y al buscador por nombre (reserva R4). Cierra además el hallazgo B-R7-RGM de la OLA 15 (complemento léxico R7).
 *
 * Las filas NO son de ejemplo: se reconstruyen con `construir()` (scripts/olas/ola16-rrgm.ts) desde los archivos versionados y firmados
 * (texto D1 a2c75b4f…, artículos consolidados 03926d41…, matriz bb25ff37…, constancias 4d75138b…) y se les aplica la metadata que dejó el
 * P3 en producción. La huella del lote se compara con la del paquete cargado (rows.jsonl 80758f76…; md5 id|hash 98d1c213…, la misma de
 * staging y producción).
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  detectarArticuloExacto, detectarIdentidadesDesdeTexto, detectarInstrumentoDesdeTexto, resolverArticuloExacto, tieneEncabezadoArticulo,
  type FilaExactaDB,
} from '@/lib/legal-retrieval/exact-resolver';
import { identidadDeFuente } from '@/lib/legal-retrieval/instrument-identity';
import { clasificarIntencionInstrumental, elegibilidadSemantica, IDENTIFICADORES_DOCUMENTALES, IDENTIFICADORES_REFORMADORES } from '@/lib/legal-retrieval/instrument-gate';
import { clasificarFragmentoClo, INSTRUMENTOS_SOLO_CONTEXT, instrumentIdDeFragmento, textoNombraInstrumento } from '@/lib/legal-retrieval/clo-guards';
import { parsearInstrumentRef } from '@/lib/legal-retrieval/instrument-ref';
import { COMPLEMENTO_LEXICO, elegirComplemento, epigrafe, instrumentoDelTema, raices } from '@/lib/legal-retrieval/complemento-lexico';
import { construir, FUENTE, IDS_HISTORICOS } from '../scripts/olas/ola16-rrgm';
import { construir as construirLgm, FUENTE as FUENTE_LGM } from '../scripts/olas/ola15-lgm';
import type { FilaOla } from '../scripts/olas/paquete-ola';

const RRGM = 'REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS' as const;
const LGM = 'LEY_GARANTIAS_MOBILIARIAS' as const;
// Sin rehacer la consolidación desde el PDF (no versionado): el texto de 2020 sale del archivo firmado y versionado, con su huella verificada.
const filas: FilaOla[] = construir({ rehacerConsolidacion: false }).map((a) => a.fila);
const ID = (n: number | string) => `OLA16_RRGM_2020_01:${RRGM}:${n}`;

/** Metadata de la fila tal como quedó en producción tras el P3 (sqlClasificar de paquete-ola.ts). */
function metadataV5(f: FilaOla): Record<string, unknown> {
  const k = f.clasificacion;
  return {
    ...f.metadata, estado_v: 'V5', vigencia: k.vigencia === 'VIGENTE' ? 'TRUE_PRESUNTA' : 'DEROGADO', revision_pendiente: false, motivo_rol: k.motivo,
    adjudicacion: 'PLIEGO_D5_D8_RRGM_OLA16.md (D1–D8)', promocion_fecha: '2026-11-29', promocion_ola: 'OLA16', ...(k.rol ? { rol: k.rol } : {}),
  };
}
const comoFilaExacta = (f: FilaOla): FilaExactaDB => ({
  id: f.id, contenido: f.contenido, num_articulo: f.num_articulo, fuente: f.fuente, fuente_tipo: f.fuente_tipo, jurisdiccion: f.jurisdiccion,
  es_norma_vigente: f.clasificacion.vigencia === 'VIGENTE', materia: f.materia, metadata: metadataV5(f),
});
const vigentes = filas.filter((f) => f.clasificacion.vigencia === 'VIGENTE');
const historicas = filas.filter((f) => IDS_HISTORICOS.includes(f.id));

describe('lote de la OLA 16: determinista e idéntico al cargado', () => {
  it('las 32 filas reconstruidas son byte a byte las del paquete firmado y cargado', () => {
    const jsonl = filas.map((f) => JSON.stringify(f)).join('\n') + '\n';
    expect(createHash('sha256').update(jsonl).digest('hex')).toBe('80758f76abe8da5da9bc3d5e3cb98d0d4b191cb1f0126a23652ae6608f58df1c');
    // Misma huella que se verificó en staging (§9) y en producción (§10): md5 de id|hash ordenado en «C».
    const lote = filas.map((f) => `${f.id}|${f.hash_contenido}`).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)).join('\n');
    expect(createHash('md5').update(lote).digest('hex')).toBe('98d1c21331457e1c08cc526cef3848db');
    expect([filas.length, vigentes.length, historicas.length]).toEqual([32, 28, 4]);
  });
});

describe('identidad del Reglamento (D8, reserva R4)', () => {
  it('es un instrumento del catálogo, país-calificado, sin bloqueo de instrumento', () => {
    expect(identidadDeFuente(FUENTE)).toBe(RRGM);
    expect(instrumentIdDeFragmento({ fuente: FUENTE })).toBe(RRGM);
    expect(parsearInstrumentRef(`HN:${RRGM}`)).toMatchObject({ ok: true, instrumento: RRGM });
    expect(INSTRUMENTOS_SOLO_CONTEXT[RRGM]).toBeUndefined();
    expect(IDENTIFICADORES_DOCUMENTALES[RRGM]).toEqual(['2074-2010']);
    expect(IDENTIFICADORES_REFORMADORES[RRGM]).toEqual(['001-2020']);
  });

  it('las 28 filas vigentes (1 al 28) pasan a citables: PRIMARY, sin bloqueos', () => {
    const roles = vigentes.map((f) => { const c = clasificarFragmentoClo(comoFilaExacta(f)); return [f.num_articulo, c.instrumentId, c.rol, c.bloqueos.join(',')]; });
    expect(roles.filter(([, id, rol, b]) => id !== RRGM || rol !== 'PRIMARY' || b !== '')).toEqual([]);
    expect(roles.map(([n]) => Number(n)).sort((a, b) => a - b)).toEqual(Array.from({ length: 28 }, (_, i) => i + 1));
  });

  it('las 4 filas históricas de 2011 siguen excluidas por no vigentes, aunque ya se reconozca su instrumento', () => {
    expect(historicas.map((f) => f.id).sort()).toEqual([ID('11-TEXTO-2011'), ID('2-TEXTO-2011'), ID('5-TEXTO-2011'), ID('9-TEXTO-2011')]);
    for (const h of historicas) {
      const c = clasificarFragmentoClo(comoFilaExacta(h));
      expect(c, h.id).toMatchObject({ instrumentId: RRGM, rol: 'CONTEXT' });
      expect(c.bloqueos).toEqual(expect.arrayContaining(['VIGENCIA_FALSE_EXCLUIDA', 'ROL_DECLARADO_CONTEXT']));
      expect(c.bloqueos).not.toContain('SIN_INSTRUMENT_ID');
    }
  });

  it('las 28 vigentes llevan su encabezado «Artículo N.» (la ruta exacta no necesita la lista sin encabezado)', () => {
    expect(vigentes.filter((f) => !tieneEncabezadoArticulo(f.contenido, f.num_articulo)).map((f) => f.num_articulo)).toEqual([]);
  });

  it('cada número 1–28 resuelve a su propia fila vigente, PRIMARY', () => {
    for (let n = 1; n <= 28; n++) {
      const r = resolverArticuloExacto(vigentes.filter((f) => f.num_articulo === String(n)).map(comoFilaExacta), String(n), RRGM, 'HN');
      expect(r.fragmentos.map((f) => [f.id, f.rol_evidencia]), `art. ${n}`).toEqual([[ID(n), 'PRIMARY']]);
    }
  });

  it('los arts. 2, 5, 9 y 11 resuelven al texto consolidado de 2020 (Acuerdo 001-2020)', () => {
    const texto = (n: number) => {
      const d = detectarArticuloExacto(`¿Qué dice el artículo ${n} del Reglamento del Registro de Garantías Mobiliarias?`)!;
      expect(d).toMatchObject({ numero: String(n), instrumento: RRGM });
      const r = resolverArticuloExacto(vigentes.filter((f) => f.num_articulo === d.numero).map(comoFilaExacta), d.numero, d.instrumento, 'HN');
      expect(r.fragmentos.map((f) => [f.id, f.rol_evidencia])).toEqual([[ID(n), 'PRIMARY']]);
      return r.fragmentos[0].contenido;
    };
    expect(texto(2)).toMatch(/\(l\) Número DIRRSAC: Es el número asignado a una asociación civil/);
    expect(texto(2)).not.toMatch(/URSAC\)|Dirección Ejecutiva de Ingresos/);
    expect(texto(5)).toMatch(/el Formulario Registral de Cesión, deberán presentarse al Registro/);
    expect(texto(9)).toMatch(/^Artículo 9\. Identificación del Deudor Garante – Comerciante Social, Asociación Civil u Otro\./);
    expect(texto(9)).toMatch(/\(iii\) Cuando el deudor garante sea un tipo de persona jurídica no comprendida/);
    expect(texto(11)).toMatch(/el Número DIRRSAC según se define en el Artículo 2\(l\)/);
  });

  it('defensa en profundidad: aunque llegaran las dos versiones, la de 2011 nunca sale como fundamento', () => {
    for (const n of [2, 5, 9, 11]) {
      const dos = filas.filter((f) => f.num_articulo === String(n)).map(comoFilaExacta);
      expect(dos).toHaveLength(2);
      const r = resolverArticuloExacto(dos, String(n), RRGM, 'HN');
      for (const f of r.fragmentos) if (f.id === ID(`${n}-TEXTO-2011`)) expect(f.rol_evidencia, f.id).toBe('CONTEXT');
      expect(r.fragmentos.filter((f) => f.rol_evidencia === 'PRIMARY').map((f) => f.id)).toEqual([ID(n)]);
    }
  });
});

describe('detector y gate: el Reglamento por nombre y por su acuerdo, sin la Ley ni homónimos extranjeros', () => {
  it.each([
    'artículo 9 del Reglamento del Registro de Garantías Mobiliarias',
    'art. 9 Reglamento de Registro de Garantias Mobiliarias',
    'según el REGLAMENTO DEL REGISTRO DE GARANTÍAS MOBILIARIAS, ¿qué es el número DIRRSAC?',
    'artículo 5 del Reglamento de la Ley de Garantías Mobiliarias',
    'artículo 5 del Reglamento General de la Ley de Garantías Mobiliarias',
    'artículo 9 del Reglamento del Registro de Garantías Mobiliarias de Honduras',
  ])('«%s» → Reglamento', (q) => {
    expect(detectarInstrumentoDesdeTexto(q)).toBe(RRGM);
    expect(clasificarIntencionInstrumental(q)).toMatchObject({ estado: 'SPECIFIC_RESOLVED', identidades: [RRGM] });
  });

  it('el Acuerdo 2074-2010 identifica el Reglamento; el Acuerdo 001-2020 solo es coherente si se nombra el Reglamento', () => {
    expect(clasificarIntencionInstrumental('artículo 26 del Acuerdo 2074-2010')).toMatchObject({ estado: 'SPECIFIC_RESOLVED', identidades: [RRGM] });
    expect(clasificarIntencionInstrumental('artículo 2 del Reglamento del Registro de Garantías Mobiliarias, reformado por el Acuerdo 001-2020'))
      .toMatchObject({ estado: 'SPECIFIC_RESOLVED', identidades: [RRGM] });
    // El Acuerdo 001-2020 también reforma el Anexo A e instruye a la CCIT: su art. 2 no es el art. 2 del Reglamento.
    const solo = clasificarIntencionInstrumental('artículo 2 del Acuerdo 001-2020');
    expect(solo.estado).toBe('SPECIFIC_UNRESOLVED');
    expect(solo.identidades).not.toContain(RRGM);
  });

  it('la Ley de Garantías Mobiliarias sigue siendo la Ley, y el Reglamento nunca la Ley', () => {
    expect(detectarInstrumentoDesdeTexto('artículo 47 de la Ley de Garantías Mobiliarias')).toBe(LGM);
    expect(clasificarIntencionInstrumental('artículo 47 del Decreto 182-2009')).toMatchObject({ estado: 'SPECIFIC_RESOLVED', identidades: [LGM] });
    expect(detectarIdentidadesDesdeTexto('artículo 9 del Reglamento del Registro de Garantías Mobiliarias').map((i) => i.instrumento)).not.toContain(LGM);
    expect(detectarIdentidadesDesdeTexto('artículo 47 de la Ley de Garantías Mobiliarias').map((i) => i.instrumento)).not.toContain(RRGM);
    expect(identidadDeFuente(FUENTE_LGM)).toBe(LGM);
  });

  it.each([
    'artículo 9 del Reglamento del Registro de Garantías Mobiliarias de Guatemala',
    'artículo 9 del Reglamento del Registro de Garantías Mobiliarias de El Salvador',
    'artículo 5 del Reglamento de la Ley de Garantías Mobiliarias de la República de Colombia',
    'artículo 9 del Reglamento del Registro de Garantías Mobiliarias en México',
  ])('reglamento extranjero «%s» → sin identidad (fail-close)', (q) => {
    expect(detectarInstrumentoDesdeTexto(q)).toBeNull();
    expect(clasificarIntencionInstrumental(q).estado).toBe('SPECIFIC_UNRESOLVED');
  });

  it('las fuentes que no son el Reglamento no toman su identidad', () => {
    for (const fuente of [
      'Reglamento del Registro de Garantías Mobiliarias de Guatemala (Acuerdo Gubernativo 56-2009)',
      'Comentario al Reglamento del Registro de Garantías Mobiliarias',
      'Ley de Garantías Mobiliarias de Honduras (Decreto No. 182-2009)',
      'Acuerdo No. 001-2020 (La Gaceta 35,166)',
    ]) {
      expect(identidadDeFuente(fuente), fuente).not.toBe(RRGM);
      expect(instrumentIdDeFragmento({ fuente }), fuente).not.toBe(RRGM);
    }
  });

  it('con el Reglamento nombrado, la búsqueda semántica solo admite sus filas (no las de la Ley)', () => {
    const elegible = elegibilidadSemantica(clasificarIntencionInstrumental('¿qué dice el Reglamento del Registro de Garantías Mobiliarias sobre la cesión?'));
    expect(elegible(FUENTE)).toBe(true);
    expect(elegible(FUENTE_LGM)).toBe(false);
  });

  it('respuestas: citar el Reglamento no es nombrar la Ley, y citar la Ley no es nombrar el Reglamento', () => {
    const r = 'Conforme al artículo 5 del Reglamento de la Ley de Garantías Mobiliarias, el formulario de cesión lo autoriza el acreedor.';
    expect(textoNombraInstrumento(r, RRGM)).toBe(true);
    expect(textoNombraInstrumento(r, LGM)).toBe(false);
    const l = 'Conforme al artículo 47 de la Ley de Garantías Mobiliarias, el Registro lo administra el Instituto de la Propiedad.';
    expect(textoNombraInstrumento(l, LGM)).toBe(true);
    expect(textoNombraInstrumento(l, RRGM)).toBe(false);
  });
});

describe('B-R7-RGM (OLA 15): el complemento léxico de la Ley ya no responde preguntas sobre el Reglamento', () => {
  const lgmVigentes = construirLgm().map((a) => a.fila).filter((f) => f.clasificacion.vigencia === 'VIGENTE');
  // Las dos preguntas del hallazgo (pliego de la OLA 15, §11.4, nota 1): en main recibían el art. 54 de la Ley («REGLAS ADICIONALES…»).
  const SOBRE_REGLAMENTO = [
    '¿Qué establece el reglamento sobre las tasas del registro de garantías mobiliarias?',
    '¿Cuánto cuesta inscribir en el Registro de Garantías Mobiliarias según su reglamento?',
  ];

  it.each(SOBRE_REGLAMENTO)('«%s» → tema del Reglamento, nunca de la Ley', (q) => {
    expect(instrumentoDelTema(q)).toBe(RRGM);
    expect(instrumentoDelTema(q)).not.toBe(LGM);
  });

  it.each(SOBRE_REGLAMENTO)('«%s» → el complemento, si lo hay, es una fila vigente del Reglamento', (q) => {
    const e = elegirComplemento(q, instrumentoDelTema(q)!, vigentes);
    if (e) expect(e.id.startsWith('OLA16_RRGM_2020_01:') && !IDS_HISTORICOS.includes(e.id)).toBe(true);
  });

  it('una pregunta abierta sobre el formulario de cesión del Reglamento recibe un artículo del Reglamento', () => {
    const q = '¿Qué dice el reglamento de garantías mobiliarias sobre el formulario registral de cesión?';
    expect(instrumentoDelTema(q)).toBe(RRGM);
    expect(elegirComplemento(q, RRGM, vigentes)?.id).toMatch(/^OLA16_RRGM_2020_01:REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS:\d+$/);
  });

  it('la Ley se abstiene si la consulta nombra un reglamento; sus preguntas propias no cambian (R7 de la OLA 15)', () => {
    expect(COMPLEMENTO_LEXICO[LGM].excluye?.test('reglamento del registro de garantias mobiliarias')).toBe(true);
    expect(instrumentoDelTema('¿Quién administra el Registro de Garantías Mobiliarias?')).toBe(LGM);
    expect(elegirComplemento('¿Quién administra el Registro de Garantías Mobiliarias?', LGM, lgmVigentes)?.id).toBe('OLA15_LGM_2016_01:LEY_GARANTIAS_MOBILIARIAS:47');
    expect(instrumentoDelTema('¿Qué reglas de prelación tienen las garantías mobiliarias?')).toBe(LGM);
  });

  it('«reglamento» ya no aporta la raíz «regla» (que coincidía con «REGLAS» del art. 54 de la Ley y del art. 13 del Reglamento)', () => {
    expect(raices('el reglamento y los reglamentos')).toEqual([]);
    expect(raices('reglas adicionales')).toEqual(['regla', 'adici']);
  });

  it('epígrafes: los del Reglamento («Artículo N. Título.») se reconocen; los de la Ley no cambian', () => {
    const contenido = (n: number) => vigentes.find((f) => f.num_articulo === String(n))!.contenido;
    expect(epigrafe(contenido(26))).toBe('Derechos de Registro');
    expect(epigrafe(contenido(5))).toBe('Personas Autorizadas para Presentar los Formularios Registrales');
    expect(epigrafe(contenido(28))).toBe('');  // «Artículo 28.- El presente reglamento…»: sin epígrafe
    expect(vigentes.filter((f) => f.num_articulo !== '28' && epigrafe(f.contenido) === '').map((f) => f.num_articulo)).toEqual([]);
    const lgm54 = lgmVigentes.find((f) => f.num_articulo === '54')!.contenido;
    expect(epigrafe(lgm54)).toBe('REGLAS ADICIONALES SOBRE LA PRELACIÓN DE LAS GARANTÍAS MOBILIARIAS');
    expect(epigrafe('ARTÍCULO 3.- El presente artículo no tiene epígrafe.')).toBe('');
  });
});

describe('control de paquetes firmados', () => {
  it('verificar-firmadas incluye la OLA 16 (16 paquetes)', () => {
    const s = readFileSync('scripts/olas/verificar-firmadas.ts', 'utf8');
    expect(s).toMatch(/construir as construirRrgm/);
    expect(s).toMatch(/OLA16 RRGM/);
  });
});

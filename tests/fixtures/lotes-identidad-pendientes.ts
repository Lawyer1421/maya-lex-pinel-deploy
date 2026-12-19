/**
 * tests/fixtures/lotes-identidad-pendientes.ts
 * Lotes V5 YA CARGADOS en producción cuyo identificador `metadata.norm_id` todavía NO está registrado en el catálogo de identidad.
 * Son los únicos habilitados para CONTEXT únicamente (la aplicación los degrada a CONTEXT con SIN_INSTRUMENT_ID más IDENTIDAD_INSTRUMENTO_DESCONOCIDO)
 * hasta que una orden posterior del CLO ordene su registro (R4 / D8). Los demás lotes deben estar registrados y poder ser PRIMARY.
 *
 * La prueba de contrato (tests/identidad-canonica-corpus.test.ts) falla si:
 *  · aparece un `norm_id` en un SQL de producción archivado que no esté registrado NI figure aquí (identificador nuevo sin registrar);
 *  · un lote de esta lista ya quedó registrado (hay que borrarlo de aquí: ya no es «solo CONTEXT»).
 * Los lotes históricos pendientes NO bloquean el CI mientras estén declarados aquí con su motivo.
 *
 * Fuente de los datos: docs/corpus/fase2/2026-12-02-hn-inquilinato-ola17/ y 2026-12-08-hn-ola18-d1/ (pliegos D5–D8 firmados el 2026-12-08 y
 * 2026-12-09) y out/ola17-linq, out/ola18-ljca (paquetes locales; `out/` no se versiona).
 */
export interface LotePendienteRegistro {
  ingestBatch: string;
  normId: string;
  fuente: string;
  filasProduccion: number;
  motivo: string;
  referencia: string;
}

export const LOTES_SOLO_CONTEXT_PENDIENTES: readonly LotePendienteRegistro[] = Object.freeze([
  {
    ingestBatch: 'OLA17_LI_1966_01',
    normId: 'HN:LEY_INQUILINATO',
    fuente: 'Ley de Inquilinato de Honduras (Decreto Legislativo No. 50, 1966)',
    filasProduccion: 100,
    motivo: 'D1–D8 firmadas (2026-12-08) y carga en producción (2026-12-09); el registro técnico del instrumento (R4/D8 de código) está pendiente de orden del CLO.',
    referencia: 'docs/corpus/fase2/2026-12-02-hn-inquilinato-ola17/PLIEGO_D5_D8_INQUILINATO_OLA17_BORRADOR.md (H7)',
  },
  {
    ingestBatch: 'OLA18_JCA_1987_01',
    normId: 'HN:LEY_JURISDICCION_CONTENCIOSO_ADMINISTRATIVO',
    fuente: 'Ley de la Jurisdicción de lo Contencioso Administrativo de Honduras (Decreto No. 189-87)',
    filasProduccion: 145,
    motivo: 'D1–D8 firmadas (2026-12-09) y carga en producción (2026-12-10); el registro técnico del instrumento (R4/D8 de código) está pendiente de orden del CLO.',
    referencia: 'docs/corpus/fase2/2026-12-08-hn-ola18-d1/PLIEGO_D5_D8_JCA_OLA18_BORRADOR.md',
  },
]);

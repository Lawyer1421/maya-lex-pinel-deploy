/**
 * Ayudas compartidas de las pruebas de identidad: filas REALES de producción archivadas (identidad-filas-produccion.json, extraídas de
 * docs/corpus/produccion-ejecutada/<ola>/01_datos_prod.sql + 03_activacion_v5_prod.sql). Sin red, sin base de datos y sin modelos.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { FragmentoRAG } from '@/lib/legal-retrieval/types';
import type { FilaExactaDB } from '@/lib/legal-retrieval/exact-resolver';

export interface FilaReal {
  id: string; lote: string; coleccion: string; materia: string; contenido: string; num_articulo: string; fuente: string;
  metadata: Record<string, unknown>; jurisdiccion: string; fuente_tipo: string; instrumento_id: string; es_norma_vigente: boolean;
}
export interface LoteReal {
  carpeta: string; ingestBatch: string; normId: string; instrumentoIdColumna: string; fuente: string; fuenteTipo: string; materia: string;
  jurisdiccion: string; filas: number; sha256Datos: string;
}
export const FX = JSON.parse(readFileSync(join(__dirname, 'identidad-filas-produccion.json'), 'utf8')) as { lotes: LoteReal[]; filas: FilaReal[] };

export const real = (id: string): FilaReal => {
  const r = FX.filas.find((x) => x.id === id);
  if (!r) throw new Error(`fila de producción archivada no encontrada: ${id}`);
  return r;
};
export const filasDeLote = (carpeta: string): FilaReal[] => FX.filas.filter((f) => f.lote === carpeta);

/** Fila de la base tal como la lee la búsqueda exacta (search.ts). */
export const filaExacta = (r: FilaReal, x: Partial<FilaExactaDB> = {}): FilaExactaDB => ({
  id: r.id, contenido: r.contenido, num_articulo: r.num_articulo, fuente: r.fuente, fuente_tipo: r.fuente_tipo, jurisdiccion: r.jurisdiccion,
  es_norma_vigente: r.es_norma_vigente, materia: r.materia, metadata: r.metadata, ...x,
});
/** Fragmento tal como lo arma exact-resolver.ts (norm_id y metadata_clo desde la metadata de la fila; con materia). */
export const fragmentoExacto = (r: FilaReal, x: Partial<FragmentoRAG> = {}): FragmentoRAG => ({
  id: r.id, contenido: r.contenido, num_articulo: r.num_articulo, fuente: r.fuente, relevancia: 1, fuente_tipo: r.fuente_tipo, jurisdiccion: r.jurisdiccion,
  es_norma_vigente: r.es_norma_vigente, materia: r.materia, norm_id: r.metadata.norm_id as string,
  metadata_clo: { rol: r.metadata.rol, desplazado_por: r.metadata.desplazado_por, elegible_primary: r.metadata.elegible_primary, norm_id: r.metadata.norm_id },
  hash: 'h', ...x,
});
/** Fila de la RPC semántica tal como la devuelve hoy buscar_biblioteca_v3: 8 columnas, SIN metadata ni materia. */
export const filaRpc = (r: FilaReal) => ({
  id: r.id, contenido: r.contenido, num_articulo: r.num_articulo, fuente: r.fuente, fuente_tipo: r.fuente_tipo, jurisdiccion: r.jurisdiccion,
  es_norma_vigente: r.es_norma_vigente, similarity: 0.8,
});

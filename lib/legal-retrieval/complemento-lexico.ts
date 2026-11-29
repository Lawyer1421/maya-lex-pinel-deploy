/**
 * lib/legal-retrieval/complemento-lexico.ts
 * Reserva R7 de la OLA 15 (PLIEGO_D5_D8_LGM_OLA15.md, 2026-11-28): complemento léxico por instrumento para preguntas abiertas, sin número de
 * artículo.
 *
 * Problema medido en producción (solo lectura, 2026-11-28): con multilingual-e5-small, ante «¿Quién administra el Registro de Garantías
 * Mobiliarias?», el art. 47 vigente (D.50-2016, «ADMINISTRADOR DEL REGISTRO») queda en la posición 63 del pool vigente y fuera de los 20
 * candidatos de la RPC; todos los primeros puestos son otros artículos de la misma ley (41, 42, 15…), con similitudes casi iguales (0.83–0.85).
 * Restringir la búsqueda al instrumento no lo arregla: la competencia está DENTRO de la ley. El epígrafe y el texto sí nombran lo que se
 * pregunta.
 *
 * Ajuste (solo código, sin tocar embeddings ni la base; reversible con RAG_COMPLEMENTO_LEXICO=off o quitando el instrumento de
 * COMPLEMENTO_LEXICO):
 *  1. si la consulta trata del tema de un instrumento habilitado (p. ej. «garantías mobiliarias»), se puntúan léxicamente sus filas VIGENTES
 *     (epígrafe ×3 + texto, ponderado por idf dentro del instrumento; raíces de 5 letras, sin tildes ni palabras vacías ni las palabras del
 *     tema, que están en todas sus filas);
 *  2. si la mejor fila comparte al menos 2 raíces distintas con la consulta y no está ya entre los k finales, ocupa el ÚLTIMO lugar (k): nunca
 *     desplaza a los k−1 primeros de la búsqueda semántica (o del reranker).
 * El complemento pasa después por los mismos filtros y salvaguardas CLO que cualquier otro fragmento; no confiere identidad ni rol.
 *
 * Hallazgo B-R7-RGM de la OLA 15, cerrado en el D8 de la OLA 16 (2026-11-29). Las preguntas abiertas sobre el Reglamento del Registro de
 * Garantías Mobiliarias («¿qué establece el reglamento sobre las tasas del registro de garantías mobiliarias?») activaban el tema de la Ley y
 * recibían su art. 54, porque la raíz «regla» de «reglamento» coincidía con «REGLAS» de su epígrafe. Ahora:
 *  - el Reglamento (OLA 16, cargado) tiene su propio complemento, que se evalúa antes y exige que la consulta nombre el reglamento;
 *  - el de la Ley se abstiene (`excluye`) cuando la consulta nombra un reglamento: nunca responde con la Ley una pregunta sobre el Reglamento;
 *  - «reglamento(s)» es palabra vacía: no aporta la raíz «regla» (que también está en «Reglas Adicionales…», art. 13 del Reglamento);
 *  - los epígrafes del Reglamento («Artículo 26. Derechos de Registro.», en mayúsculas iniciales) se reconocen como tales.
 */
import type { FragmentoRAG } from './types';

/** Instrumentos con complemento léxico y el tema que lo activa (texto normalizado: minúsculas, sin tildes). */
export interface TemaComplemento {
  /** La consulta trata del tema del instrumento. */
  tema: RegExp;
  /** Si además coincide, el complemento de este instrumento se abstiene (la consulta es de otro instrumento del mismo tema). */
  excluye?: RegExp;
  /** Palabras del tema: están en todas sus filas y no puntúan. */
  palabrasTema: readonly string[];
}
const GM = String.raw`\bgarantias?\s+mobiliarias?\b`;
/** Orden: el más específico primero (el Reglamento antes que la Ley del mismo tema). */
export const COMPLEMENTO_LEXICO: Readonly<Record<string, TemaComplemento>> = Object.freeze({
  REGLAMENTO_REGISTRO_GARANTIAS_MOBILIARIAS: {
    tema: new RegExp(String.raw`\breglamentos?\b[\s\S]*${GM}|${GM}[\s\S]*\breglamentos?\b`),
    palabrasTema: ['garantia', 'garantias', 'mobiliaria', 'mobiliarias', 'registro', 'registros'],
  },
  LEY_GARANTIAS_MOBILIARIAS: { tema: new RegExp(GM), excluye: /\breglament/, palabrasTema: ['garantia', 'garantias', 'mobiliaria', 'mobiliarias'] },
});

export const complementoLexicoHabilitado = (): boolean => (process.env.RAG_COMPLEMENTO_LEXICO ?? '').trim().toLowerCase() !== 'off';

const normalizar = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Palabras vacías del español jurídico frecuente (normalizadas). Incluye «ley» y «articulo»: están en todas las filas. */
const VACIAS: ReadonlySet<string> = new Set(('que quien quienes cual cuales como cuando donde cuanto cuanta para por sobre entre desde hasta '
  + 'segun ante bajo contra este esta estos estas ese esa esos esas aquel cada todo toda todos todas otro otra otros otras mismo misma '
  + 'puede pueden debe deben tiene tienen hace hacen esta estan sera seran haber sido estar existir existe '
  + 'ley leyes articulo articulos presente honduras hondureno hondurena dice dicen establece regula '
  // B-R7-RGM: «reglamento» nombra el instrumento, no el contenido; su raíz «regla» coincidía con «REGLAS» del art. 54 de la Ley.
  + 'reglamento reglamentos').split(/\s+/));

const RAIZ = 5;
/** Raíces de las palabras significativas de un texto (≥ 4 letras, sin vacías ni palabras del tema). */
export function raices(texto: string, excluir: readonly string[] = []): string[] {
  const fuera = new Set(excluir);
  return normalizar(texto).split(/[^a-z0-9ñ]+/).filter((w) => w.length >= 4 && !VACIAS.has(w) && !fuera.has(w)).map((w) => w.slice(0, RAIZ));
}

/**
 * Epígrafe del artículo, hasta el primer punto. Vacío si no lo tiene.
 *  - «ARTÍCULO N.-» (la Ley de Garantías Mobiliarias): el título debe ir en mayúsculas (sin cambios desde la OLA 15);
 *  - «Artículo N.» (el Reglamento del Registro, OLA 16): el título va en mayúsculas iniciales («Personas Autorizadas para Presentar los
 *    Formularios Registrales»): toda palabra de 5 letras o más empieza por mayúscula. «Artículo 28.- El presente reglamento…» no tiene.
 */
export function epigrafe(contenido: string): string {
  const m = /^\s*(ART[IÍ]CULO|Art[ií]culo)\s+\d+(?:-[A-Z])?\s*\.?-?\s*([^.]{3,160})\./u.exec(contenido);
  if (!m) return '';
  if (m[1] === m[1].toUpperCase()) return m[2] === m[2].toUpperCase() ? m[2] : '';
  const largas = m[2].split(/[^\p{L}]+/u).filter((w) => w.length >= 5);
  return largas.length > 0 && largas.every((w) => /^\p{Lu}/u.test(w)) ? m[2] : '';
}

/** Puntuación de la fila en la posición `indice` de la lista de entrada. */
export interface PuntuacionLexica { indice: number; puntos: number; coincidencias: number }

/** Puntúa las filas de un instrumento contra la consulta. Determinista: empates por orden de entrada. */
export function puntuarLexico(consulta: string, filas: ReadonlyArray<Pick<FragmentoRAG, 'contenido'>>, palabrasTema: readonly string[]): PuntuacionLexica[] {
  const q = [...new Set(raices(consulta, palabrasTema))];
  if (q.length === 0 || filas.length === 0) return [];
  const docs = filas.map((f, indice) => ({ indice, epi: new Set(raices(epigrafe(f.contenido), palabrasTema)), tf: frecuencias(raices(f.contenido, palabrasTema)) }));
  const idf = new Map(q.map((t) => [t, Math.log((docs.length + 1) / (docs.filter((d) => d.tf.has(t)).length + 0.5))]));
  return docs.map((d) => {
    let puntos = 0, coincidencias = 0;
    for (const t of q) {
      const tf = d.tf.get(t) ?? 0;
      if (tf === 0 && !d.epi.has(t)) continue;
      coincidencias++;
      puntos += idf.get(t)! * ((d.epi.has(t) ? 3 : 0) + Math.log(1 + tf));
    }
    return { indice: d.indice, puntos, coincidencias };
  });
}

function frecuencias(xs: readonly string[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1);
  return m;
}

/** Instrumento habilitado cuyo tema menciona la consulta (o el que ya resolvió el gate), o null. */
export function instrumentoDelTema(consulta: string, identidades: readonly string[] = []): string | null {
  for (const id of identidades) if (COMPLEMENTO_LEXICO[id]) return id;
  const n = normalizar(consulta);
  for (const [id, { tema, excluye }] of Object.entries(COMPLEMENTO_LEXICO)) if (tema.test(n) && !excluye?.test(n)) return id;
  return null;
}

/** Mejor fila léxica del instrumento, si comparte al menos `minimo` raíces distintas con la consulta. */
export function elegirComplemento<T extends Pick<FragmentoRAG, 'contenido'>>(consulta: string, instrumento: string, filas: readonly T[], minimo = 2): T | null {
  const cfg = COMPLEMENTO_LEXICO[instrumento];
  if (!cfg) return null;
  const p = puntuarLexico(consulta, filas, cfg.palabrasTema);
  let mejor: PuntuacionLexica | null = null;
  for (const x of p) if (x.coincidencias >= minimo && (!mejor || x.puntos > mejor.puntos)) mejor = x;
  return mejor ? filas[mejor.indice] : null;
}

/** Inserta el complemento en el lugar k (último) si no está ya entre los finales. Nunca toca los k−1 primeros. */
export function aplicarComplemento<T extends { id?: string }>(finales: readonly T[], complemento: T | null, k: number): T[] {
  if (!complemento || k < 2 || finales.some((f) => f === complemento || (f.id !== undefined && f.id === complemento.id))) return [...finales];
  return [...finales.slice(0, k - 1), complemento];
}

/**
 * lib/legal-retrieval/instrument-alias.ts
 * Registro CERRADO de alias de identificadores almacenados (`metadata.norm_id`) y diagnóstico diferenciado de la identidad país-calificada
 * de una fila. Módulo puro, sin acceso a datos.
 *
 * Por qué existe (auditoría del 2026-12-18, consulta e585c4f1…, art. 351 constitucional): las ingestas de las OLA 3, 10 y 11 (2026-11-24/25)
 * almacenaron `norm_id = HN:CONSTITUCION_REPUBLICA | HN:LEY_NOTARIADO | HN:LEY_ADOPCIONES`, nombres que el catálogo de identidad
 * (instrument-identity.ts) nunca registró (`CONSTITUCION`, `CODIGO_NOTARIADO`, `LEY_ESPECIAL_ADOPCIONES`). El guardián de país trataba
 * «instrumento desconocido» como «país inconsistente» y degradaba esas filas a CONTEXT en las rutas que leen la metadata de la fila
 * (búsqueda exacta y complemento por `instrumento_id`).
 *
 * Reglas (todas fail-closed; ninguna promueve a PRIMARY):
 *  · El identificador ALMACENADO no se reescribe ni se pierde: el diagnóstico devuelve `original` tal cual.
 *  · Un alias es una entrada EXPLÍCITA, con clave país-calificada completa (`HN:…`), nunca un patrón ni un valor por defecto. Un instrumento
 *    desconocido, o un alias de otro país (`SV:CONSTITUCION_REPUBLICA`), sigue rechazado.
 *  · El país se valida PRIMERO y por igualdad exacta contra la jurisdicción de la fila y el objetivo de la consulta.
 *  · Un alias solo se acepta si la fuente documental real de la fila identifica exactamente el mismo instrumento canónico (verificación
 *    cruzada). Un id canónico se rechaza si la fuente real identifica OTRO instrumento.
 *  · Aceptar una identidad solo RETIRA un bloqueo falso; el rol PRIMARY lo siguen decidiendo la fuente, la vigencia, el tipo de fuente, la
 *    metadata y los demás guardianes de clo-guards.ts.
 *
 * Procedimiento para registrar instrumentos nuevos por jurisdicción: docs/retrieval/PROCEDIMIENTO_REGISTRO_INSTRUMENTOS_POR_JURISDICCION.md.
 */
import { esInstrumentoNormalizado, esJurisdiccionV3, type InstrumentRef, type JurisdiccionV3 } from './instrument-ref';
import type { InstrumentoNormalizado } from './instrument-identity';

/**
 * Alias de ids almacenados → instrumento canónico del catálogo. Clave: `<ISO2>:<id almacenado>`. Cada entrada corresponde a un lote ya cargado
 * en producción (ver tests/fixtures/identidad-filas-produccion.json). Para añadir un alias hace falta la orden del CLO y su prueba de regresión.
 */
export const ALIAS_NORM_ID: Readonly<Record<string, InstrumentoNormalizado>> = Object.freeze({
  // OLA3_CON_2021_01 (381 filas): «Constitución de la República de Honduras (Decreto No. 131 de 1982)».
  'HN:CONSTITUCION_REPUBLICA': 'CONSTITUCION',
  // OLA10_NOT_2006_01 (94 filas): «Código del Notariado de Honduras (Decreto No. 353-2005)». No es la «Ley Notarial»: ese nombre no es alias.
  'HN:LEY_NOTARIADO': 'CODIGO_NOTARIADO',
  // OLA11_ADOP_2019_01 (64 filas): «Ley Especial de Adopciones de Honduras (Decreto No. 102-2018)».
  'HN:LEY_ADOPCIONES': 'LEY_ESPECIAL_ADOPCIONES',
});

export type MotivoIdentidad =
  /** El país del id no es el de la fila, no es el de la consulta o no pertenece al conjunto cerrado de v3. */
  | 'PAIS_INCONSISTENTE'
  /** País correcto, pero el instrumento no está en el catálogo ni es un alias registrado. */
  | 'INSTRUMENTO_DESCONOCIDO'
  /** El valor empieza con un código de país pero no tiene la forma `<ISO2>:<INSTRUMENTO>` (mayúsculas, un solo `:`). */
  | 'ID_MAL_FORMADO'
  /** El id (o su alias) no coincide con el instrumento que declara la fuente documental real de la fila. */
  | 'FUENTE_INCOMPATIBLE'
  /** Varios identificadores del mismo fragmento resuelven a instrumentos distintos. */
  | 'IDENTIFICADORES_CONTRADICTORIOS';

export type DiagnosticoNormId =
  | { ok: true; original: string; ref: InstrumentRef; pais: JurisdiccionV3; instrumento: InstrumentoNormalizado; viaAlias: boolean }
  | { ok: false; original: string; motivo: MotivoIdentidad };

export interface ContextoIdentidad {
  /** Columna `jurisdiccion` de la fila (valor crudo). */
  jurisdiccionFila: unknown;
  /** País objetivo efectivo de la consulta (`null` = valor sellado fuera de v3: ningún país coincide). */
  objetivo: JurisdiccionV3 | null;
  /** Instrumento que declara la fuente documental real de la fila (`fuente` o `documento_origen`), o null si no identifica ninguno. */
  instrumentoPorFuente: string | null;
}

const RE_FORMATO = /^([A-Z]{2}):([A-Z][A-Z0-9_]*)$/;

/**
 * ¿El valor «parece» un identificador país-calificado? Sí si empieza (tras blancos) por 2–3 letras de CUALQUIER caja seguidas de `:`
 * («HN:», «hn:», « HN:», «HND:», «XX:»). Así un id con minúsculas, espacio inicial o prefijo inválido NO se descarta en silencio como «id legado»:
 * llega al diagnóstico y se rechaza como ID_MAL_FORMADO o PAIS_INCONSISTENTE (PR216-H03). Los ids legados sin prefijo (`CODIGO_CIVIL`) no cuentan.
 */
export const pareceIdPaisCalificado = (v: unknown): v is string => typeof v === 'string' && /^\s*[A-Za-z]{2,3}\s*:/.test(v);

/** Instrumento canónico de un nombre almacenado: el propio nombre si es del catálogo, o su alias registrado para ese país. Null si ninguno. */
export function instrumentoCanonicoDeNombre(pais: string, nombre: string): InstrumentoNormalizado | null {
  if (esInstrumentoNormalizado(nombre)) return nombre;
  return Object.prototype.hasOwnProperty.call(ALIAS_NORM_ID, `${pais}:${nombre}`) ? ALIAS_NORM_ID[`${pais}:${nombre}`] : null;
}

/** Diagnostica UN identificador. Nunca lanza. El orden de las comprobaciones es parte del contrato: forma → país → instrumento → fuente. */
export function diagnosticarNormId(original: string, ctx: ContextoIdentidad): DiagnosticoNormId {
  const m = RE_FORMATO.exec(original);
  if (!m) return { ok: false, original, motivo: 'ID_MAL_FORMADO' };
  const [, pais, nombre] = m;
  if (!esJurisdiccionV3(pais) || pais !== ctx.objetivo || typeof ctx.jurisdiccionFila !== 'string' || ctx.jurisdiccionFila !== pais) {
    return { ok: false, original, motivo: 'PAIS_INCONSISTENTE' };
  }
  const instrumento = instrumentoCanonicoDeNombre(pais, nombre);
  if (instrumento === null) return { ok: false, original, motivo: 'INSTRUMENTO_DESCONOCIDO' };
  const viaAlias = nombre !== instrumento;
  // Verificación cruzada con la fuente real. Un alias exige confirmación positiva; un id canónico solo se rechaza si la fuente dice otra cosa.
  if (viaAlias ? ctx.instrumentoPorFuente !== instrumento : ctx.instrumentoPorFuente !== null && ctx.instrumentoPorFuente !== instrumento) {
    return { ok: false, original, motivo: 'FUENTE_INCOMPATIBLE' };
  }
  return { ok: true, original, ref: `${pais}:${instrumento}` as InstrumentRef, pais, instrumento, viaAlias };
}

/**
 * Diagnóstico de TODOS los identificadores país-calificados de un fragmento (`norm_id` del fragmento, de su metadata y de `metadata_clo`).
 * Devuelve los motivos de rechazo sin repetir y en orden estable; vacío = identidad aceptable (o sin identificadores país-calificados).
 * Si cada id es válido pero resuelven a instrumentos distintos → IDENTIFICADORES_CONTRADICTORIOS.
 */
export function motivosIdentidad(candidatos: readonly unknown[], ctx: ContextoIdentidad): MotivoIdentidad[] {
  const ids = candidatos.filter(pareceIdPaisCalificado);
  const motivos = new Set<MotivoIdentidad>();
  const resueltos = new Set<string>();
  for (const id of ids) {
    const d = diagnosticarNormId(id, ctx);
    if (d.ok) resueltos.add(d.instrumento);
    else motivos.add(d.motivo);
  }
  if (resueltos.size > 1) motivos.add('IDENTIFICADORES_CONTRADICTORIOS');
  return [...motivos];
}

/**
 * C3-e (dictamen DICTAMEN_CORRECCION_C3_LGM.md, firmado el 2026-11-29; cerrado en producción en su §9): el paquete firmado de la OLA 15 más las
 * 13 ediciones de C3 reproduce EXACTAMENTE las huellas del manifiesto firmado (342811c6…) y la huella de lote que hay en staging y producción
 * (5527070f…). Los insumos firmados de la OLA 15 (matriz 15bece35…, texto D1 84effbdb…, paquete a2e4a11e…) siguen intactos.
 *
 * Las filas no son de ejemplo: las reconstruye `construir()` (scripts/olas/ola15-lgm.ts) desde los archivos versionados y firmados, sin `out/`.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { construir, FIRMADAS } from '../scripts/olas/ola15-lgm';
import { SHA_D1 } from '../scripts/olas/ola15-lgm-matriz';
import { aplicarC3, CONSERVADAS, DIR, EDICIONES, LOTE_MD5_POST_C3, LOTE_MD5_PRE, loteMd5Post, MANIFIESTO_C3 } from '../scripts/olas/correccion-c3-lgm-ocr';
import type { FilaOla } from '../scripts/olas/paquete-ola';

const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const filasOla15: FilaOla[] = construir().map((a) => a.fila);
const manifiestoTexto = readFileSync(`${DIR}/manifiesto.json`, 'utf8').replace(/\r\n/g, '\n');
const manifiesto = JSON.parse(manifiestoTexto) as { lote_md5_pre: string; lote_md5_post: string; filas: Array<{ id: string; articulo: string; sha_anterior: string; sha_nuevo: string }> };
const { filas, lotePre } = aplicarC3(filasOla15);

describe('insumos firmados de la OLA 15: intactos', () => {
  it('el paquete reconstruido sigue siendo el firmado y cargado (a2e4a11e…), con su matriz y su texto D1', () => {
    const jsonl = filasOla15.map((f) => JSON.stringify(f)).join('\n') + '\n';
    expect(sha(jsonl)).toBe('a2e4a11e384b69050af3758460ad2ed8531b1e998b1e16fc462c562dddd89b79');
    expect(FIRMADAS.matriz).toBe('15bece3565e2c5c5db92f37b4e7cb1bf0d0d7ef4c3d31d159dd45dc23bed6cb4');
    expect(SHA_D1).toBe('84effbdbe0855e103e606fea191989a6f656413648a64cd05e5992578ebfdba1');
  });
});

describe('C3-e: OLA 15 + C3 = lo firmado y lo que hay en producción', () => {
  it('el manifiesto versionado es el firmado (342811c6…)', () => {
    expect(sha(manifiestoTexto)).toBe(MANIFIESTO_C3);
    expect([manifiesto.lote_md5_pre, manifiesto.lote_md5_post]).toEqual([LOTE_MD5_PRE, LOTE_MD5_POST_C3]);
  });

  it('las 13 ediciones dan las 11 huellas del manifiesto y la huella de lote 5527070f…', () => {
    expect(EDICIONES).toHaveLength(13);
    expect(filas.map((f) => Number(f.art)).sort((a, b) => a - b)).toEqual([5, 13, 17, 35, 42, 43, 53, 55, 58, 62, 75]);
    expect(filas.map((f) => [f.id, f.pre, f.post])).toEqual(manifiesto.filas.map((m) => [m.id, m.sha_anterior, m.sha_nuevo]));
    expect(loteMd5Post(filas, lotePre)).toBe('5527070f71c6f7962bbcc50ccdc77f93');
  });

  it('el texto corregido es el impreso: sin residuos de OCR en las 11 filas', () => {
    const f42 = filas.find((f) => f.art === '42')!;
    expect(f42.contenido).toContain('que se limitará únicamente a la verificación por parte de los registradores');
    for (const f of filas) expect(f.contenido, f.id).not.toMatch(/\b(?:ala|enel|Enel|delos|conla|Silos)\b|\p{L} [.:;] \p{L}/u);
    expect(filas.find((f) => f.art === '62')!.contenido).toMatch(/1\) Si los bienes[\s\S]*2\) Si los bienes/);
  });

  it('C3-b: el art. 80 conserva «entrada en vigencias», impreso así en los tres testigos', () => {
    expect(CONSERVADAS.map((c) => c.art)).toEqual(['80']);
    const a80 = filasOla15.find((f) => f.num_articulo_norm === '80')!;
    expect(a80.contenido).toContain('entrada en vigencias de la');
    expect(filas.some((f) => f.art === '80')).toBe(false);
  });

  it('falla cerrado: si una fila ya no está en el estado auditado (p. ej. ya corregida), aplicarC3 no la toca y aborta', () => {
    const alterado = filasOla15.map((f) => (f.num_articulo_norm === '42' ? { ...f, contenido: f.contenido.replace(' . ala ', ' a la ') } : f));
    expect(() => aplicarC3(alterado)).toThrow();
  });

  it('verificar-firmadas incluye el control OLA 15 + C3', () => {
    const s = readFileSync('scripts/olas/verificar-firmadas.ts', 'utf8');
    expect(s).toMatch(/OLA15 LGM \+ C3/);
    expect(s).toMatch(/aplicarC3\(construirLgm\(\)/);
  });
});

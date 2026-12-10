#!/usr/bin/env python3
"""Fusion LOCAL «con lote» del Top-25 exacto - OLA 18 (OLA18_JCA_1987_01). SOLO LECTURA: no toca ninguna base.

Entradas (todas ya capturadas en solo lectura):
  - salida del SQL TOP25_EXACTO_PRECARGA_OLA18.sql (top-25 exacto sin lote + matriz de similitudes entre consultas, de pgvector);
  - embeddings de las 30 consultas testigo (obtenidos de la propia biblioteca en BEGIN READ ONLY);
  - out/ola18-ljca/paquete/prod/02_embeddings_prod.sql (145 vectores de 384 dim, literales de 6 decimales: lo que se cargaria);
  - out/ola18-ljca/paquete/prod/03_activacion_v5_prod.sql (que ids quedan es_norma_vigente = true / false).
Metodo: para cada consulta se calcula la similitud coseno de cada una de las 133 filas OLA 18 vigentes (las 12 derogadas CONTEXT no entran al pool
vigente) y se fusiona con el top-25 exacto sin lote. Es exacto: toda fila del top-25 con lote esta o bien en el top-25 sin lote o bien entre las 133 del lote.
Validacion: el coseno local entre las 30 consultas se compara con pares_sim de pgvector (435 pares).
Uso: python TOP25_EXACTO_PRECARGA_OLA18_FUSION_LOCAL.py <crudo_top25.json> <vec30.json> <paquete_prod_dir> <salida.json>
"""
import json, math, re, sys


def parse_vec(s):
    return [float(x) for x in s.strip().strip('[]').split(',')]


def cos(a, b):
    d = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    return d / (na * nb)


def main(crudo, vec30, pdir, salida):
    top = json.load(open(crudo, encoding='utf8'))
    vq = json.load(open(vec30, encoding='utf8'))['v']
    emb_sql = open(pdir + '/02_embeddings_prod.sql', encoding='utf8').read()
    act_sql = open(pdir + '/03_activacion_v5_prod.sql', encoding='utf8').read()

    lote = {}
    for m in re.finditer(r"SET embedding = '(\[[^\]]+\])'::vector\(384\) WHERE id = '([^']+)'", emb_sql):
        lote[m.group(2)] = parse_vec(m.group(1))
    assert len(lote) == 145 and all(len(v) == 384 for v in lote.values()), len(lote)

    falsos = set()
    for p in act_sql.split('UPDATE public.biblioteca_vectores SET ')[1:]:
        if p.startswith('revision_pendiente = false, es_norma_vigente = false'):
            w = p[p.index('WHERE'):p.index(';\n')]
            falsos |= set(re.findall(r"'(OLA18_JCA_1987_01:[^']+)'", w))
    vigentes = sorted(i for i in lote if i not in falsos)
    assert len(falsos) == 12 and len(vigentes) == 133, (len(falsos), len(vigentes))

    consultas = [(e['n'], e['q'], e['r']) for e in top['top25']]
    qv = {n: parse_vec(vq[q]) for n, q, _ in consultas}

    # validacion numerica contra pgvector
    dif = [abs(cos(qv[a], qv[b]) - s) for a, b, s in top['pares_sim']]
    val = {'pares': len(dif), 'max_abs_dif': max(dif), 'media_abs_dif': sum(dif) / len(dif)}

    res = []
    for n, q, r in consultas:
        sin = [(rk, i, s) for rk, i, s in r]
        nuevos = [(i, cos(qv[n], lote[i])) for i in vigentes]
        todos = [(i, s) for _, i, s in sin] + nuevos
        todos.sort(key=lambda t: (-t[1], t[0]))
        con = [(k + 1, i, s) for k, (i, s) in enumerate(todos[:25])]
        rk_sin = {i: rk for rk, i, _ in sin}
        rk_con = {i: rk for rk, i, _ in con}
        sim_sin = {i: s for _, i, s in sin}
        entran = [{'id': i, 'rango_despues': rk, 'sim': s} for rk, i, s in con if i not in rk_sin]
        salen = [{'id': i, 'rango_antes': rk, 'sim': s} for rk, i, s in sin if i not in rk_con]
        desplazan = [{'id': i, 'rango_antes': rk_sin[i], 'rango_despues': rk_con[i], 'sim': s}
                     for _, i, s in con if i in rk_sin and rk_sin[i] != rk_con[i]]
        # margen: separacion minima de un nuevo respecto de sus vecinos inmediatos en el top-25 con lote
        mejor_lote = sorted(nuevos, key=lambda t: -t[1])[:3]
        res.append({
            'n': n, 'q': q,
            'sin_lote': [[rk, i, s] for rk, i, s in sin],
            'con_lote': [[rk, i, s] for rk, i, s in con],
            'entran': entran, 'salen': salen, 'desplazan': desplazan,
            'sim_rango25_sin': sin[-1][2], 'sim_rango25_con': con[-1][2],
            'mejores_3_lote': [{'id': i, 'sim': s} for i, s in mejor_lote],
            'cambia': bool(entran or salen or desplazan),
        })
    out = {'validacion_numerica': val, 'n_vigentes_lote': len(vigentes), 'n_derogadas_excluidas': len(falsos),
           'derogadas_excluidas': sorted(falsos), 'resultados': res}
    json.dump(out, open(salida, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
    print(json.dumps(val), 'cambian:', sum(1 for x in res if x['cambia']), 'de', len(res))


if __name__ == '__main__':
    main(*sys.argv[1:5])

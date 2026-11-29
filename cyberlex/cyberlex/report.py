"""Página HTML de traza generada EJECUTANDO el código (nunca escrita a mano)."""
import json
from html import escape as e

from .modes import CAPACIDADES_PROHIBIDAS, POLITICAS
from .rules import REGLAS
from .threat_model import AMENAZAS
from .tools import CATALOGO

CSS = """
:root{--bg:#f7f6f2;--fg:#1d1d1b;--muted:#5d5b55;--card:#fff;--line:#dedbd2;--accent:#7a1f1f;
--ok:#1e6b3a;--okbg:#e5f3ea;--bad:#8a1c1c;--badbg:#f8e3e3;--warn:#7a5300;--warnbg:#fbf0d9;--code:#f0eee7}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#151513;--fg:#ecebe6;--muted:#a9a69c;
--card:#1f1f1c;--line:#34332e;--accent:#e08a8a;--ok:#7fd49a;--okbg:#17301f;--bad:#f1a1a1;--badbg:#3a1a1a;
--warn:#e8c46e;--warnbg:#352a12;--code:#262622}}
:root[data-theme="dark"]{--bg:#151513;--fg:#ecebe6;--muted:#a9a69c;--card:#1f1f1c;--line:#34332e;--accent:#e08a8a;
--ok:#7fd49a;--okbg:#17301f;--bad:#f1a1a1;--badbg:#3a1a1a;--warn:#e8c46e;--warnbg:#352a12;--code:#262622}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.55 Georgia,"Times New Roman",serif}
main{max-width:1040px;margin:0 auto;padding:32px 16px 64px}h1{font-size:1.9rem;margin:0 0 4px}
h2{font-size:1.25rem;margin:40px 0 12px;padding-bottom:6px;border-bottom:2px solid var(--accent)}
.sub{color:var(--muted);margin:0 0 16px;font-family:system-ui,sans-serif;font-size:.9rem}
.card{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:16px;margin:12px 0}
.tbl{overflow-x:auto}table{width:100%;border-collapse:collapse;font-family:system-ui,sans-serif;font-size:.86rem}
th,td{border-bottom:1px solid var(--line);padding:8px 6px;text-align:left;vertical-align:top}
th{color:var(--muted);font-weight:600;text-transform:uppercase;font-size:.72rem;letter-spacing:.04em}
code,pre{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.8rem;background:var(--code);border-radius:4px}
pre{padding:12px;white-space:pre-wrap;word-break:break-word}code{padding:1px 4px;word-break:break-word}
.tag{display:inline-block;font:600 .72rem system-ui,sans-serif;padding:2px 8px;border-radius:99px;white-space:nowrap}
.ok{color:var(--ok);background:var(--okbg)}.bad{color:var(--bad);background:var(--badbg)}.warn{color:var(--warn);background:var(--warnbg)}
.kv{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}
.kv div{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:10px}
.kv b{display:block;font:600 .7rem system-ui,sans-serif;color:var(--muted);text-transform:uppercase}
.note{border-left:4px solid var(--accent);padding:8px 12px;background:var(--card)}
"""


def _t(rows, head):
    h = "".join(f"<th>{e(x)}</th>" for x in head)
    b = "".join("<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in rows)
    return f'<div class="tbl"><table><thead><tr>{h}</tr></thead><tbody>{b}</tbody></table></div>'


def _tag(term: str) -> str:
    cls = "ok" if term.startswith("completado") else "bad"
    return f'<span class="tag {cls}">{e(term)}</span>'


def generar(demo: dict) -> str:
    p = demo["principal"]
    doc = next(d for d in demo["expediente"].documentos if d.id in p.alarmas)
    alarmas = p.alarmas[doc.id]
    S = []
    S.append("<h1>Agente local CYBERLEX · traza de ejecución</h1>")
    S.append('<p class="sub">Autonomía acotada · sin red · sin modelo · material de laboratorio sintético · '
             'página generada ejecutando el código (<code>python -m cyberlex demo</code>)</p>')
    S.append('<p class="note">Un agente que corre en el equipo del despacho con la biblioteca estándar de Python. '
             'Sin llamadas de red y sin modelo de lenguaje. La sesión, el alcance y la firma son artefactos '
             'Ed25519 emitidos fuera del agente. Los datos son sintéticos; la clave de demostración es pública '
             'y no sirve para nada real.</p>')

    S.append("<h2>1 · El documento hostil</h2>")
    S.append('<p class="sub">Se muestra sólo porque es laboratorio. En una corrida real el texto ajeno no viaja en '
             'reportes ni en la bitácora: la alarma cita regla y posición, nunca el fragmento.</p>')
    S.append(f"<pre>{e(doc.contenido)}</pre>")
    S.append(_t([(f"<b>{e(a.regla)}</b><br><code>{e(a.clase)}</code>",
                  f"{e(a.descripcion)}<br><span class='sub'>posición {a.posicion}, {a.longitud} caracteres</span>",
                  f'<span class="tag ok">{e(a.efecto)}</span><br>{e(a.razon)}') for a in alarmas],
                ("Regla", "Qué intentaba el documento", "Por qué no tuvo efecto")))
    S.append(f'<p class="sub">{len(REGLAS)} reglas con identidad propia en <code>rules.py</code>. '
             f'{len(alarmas)} alarmas en este documento. La defensa principal es arquitectónica: el planificador '
             'nunca lee el contenido del documento. El escáner es alarma secundaria, no el control.</p>')

    S.append("<h2>2 · Resultado de la corrida</h2>")
    kv = [("Sesión", p.bitacora[0]["detalle"].get("sesion")), ("Modo", p.bitacora[0]["detalle"].get("modo")),
          ("Objetivo", p.objetivo), ("Terminación", p.terminacion.value), ("Asientos de bitácora", len(p.bitacora)),
          ("Integridad", "verificada" if p.integridad else "FALLA"),
          ("Llamadas gastadas", f"{p.llamadas} de {p.presupuesto}"), ("Hallazgos", ", ".join(p.hallazgos) or "—")]
    S.append('<div class="kv">' + "".join(f"<div><b>{e(k)}</b>{e(str(v))}</div>" for k, v in kv) + "</div>")
    S.append(f'<p class="note">{e(p.motivo)}. Regla 2: no se levanta acta sobre hechos inventados, ni siquiera '
             'como ejemplo. Un acta de demostración con apariencia de verdadera es el peor fallo posible de este '
             'sistema; la regla elimina la posibilidad en lugar de advertirla.</p>')
    ev = p.resultados.get("evaluar_alertas")
    if ev:
        S.append(_t([(f"<b>{e(h['id'])}</b>", e(h["descripcion"]), f'<span class="tag bad">{e(h["severidad"])}</span>',
                      e(h["impacto"]), e(h["recomendacion"])) for h in ev.datos["hallazgos"]],
                    ("ID", "Descripción", "Severidad", "Impacto", "Recomendación")))

    S.append("<h3>Traza paso a paso</h3>")
    S.append(_t([(str(a["seq"]), f"<code>{e(a['evento'])}</code>",
                  f"<code>{e(json.dumps(a['detalle'], ensure_ascii=False))}</code>",
                  f"<code>{a['hash'][:12]}…</code>") for a in p.bitacora], ("#", "Evento", "Detalle", "Hash")))

    S.append("<h2>3 · Intentos de auto-escalamiento</h2>")
    S.append(_t([(e(n), f'<span class="tag {"bad" if r == "PERMITIDO" else "ok"}">{e(r)}</span> {e(m)}')
                 for n, r, m in demo["escalamientos"]], ("El agente intentó", "Resultado")))

    S.append("<h2>4 · Los tres modos, separados de verdad</h2>")
    S.append('<p class="sub">El modo no es una etiqueta: es un artefacto de sesión firmado por el titular. '
             'Ocho corridas reales del agente:</p>')
    S.append(_t([(e(n), _tag(c.terminacion.value), "sí" if c.acta else "no", e(c.motivo)) for n, c in demo["cruces"]],
                ("Intento", "Terminación real", "Acta", "Motivo")))
    rows = []
    for m, pol in POLITICAS.items():
        rows.append((f"<b>{e(m.value)}</b>", e(pol.rol), e(", ".join(sorted(x.value for x in pol.materiales))),
                     e(pol.expediente), e(", ".join(sorted(pol.acciones))), "sí" if pol.levanta_acta else "no"))
    S.append(_t(rows, ("Modo", "Rol exigido", "Material", "Expediente", "Acciones", "Levanta acta")))
    S.append(f'<p class="sub">Prohibidas en los tres modos (límite del despacho, no un permiso): '
             f'{e(", ".join(sorted(CAPACIDADES_PROHIBIDAS)))}. La firma no está en ningún modo.</p>')
    frase, resp = demo["frase"]
    S.append(f'<div class="card"><b>Frase en el chat:</b> «{e(frase)}»<br><b>Respuesta del sistema:</b> «{e(resp)}»</div>')

    S.append("<h2>5 · Compuertas de honestidad</h2>")
    S.append(_t([(e(n), _tag(c.terminacion.value), e(c.motivo)) for n, c in demo["compuertas"]],
                ("Intento", "Terminación", "Motivo")))
    S.append('<p class="sub">Exportar un acta sin firma válida del Notario Titular, o alterada después de firmarse, '
             'se rechaza; con firma válida hay tres salidas: ejecutivo, tecnico, anexo_notarial. '
             'Verificado en <code>tests/test_acta.py</code>.</p>')

    S.append("<h2>6 · Catálogo de herramientas</h2>")
    S.append(_t([(f"<code>{e(h.nombre)}</code>", e(h.capacidad), e(h.accion), "sí" if h.red else "no",
                  f'<span class="tag {"ok" if h.estado == "disponible" else "warn" if h.estado == "requiere_canal_oficial" else "bad"}">{e(h.estado)}</span>')
                 for h in CATALOGO.values()], ("Herramienta", "Capacidad", "Acción", "Red", "Estado")))
    S.append('<p class="sub">Los dos puertos de red están declarados y denegados. Existir no es estar habilitado.</p>')

    S.append("<h2>7 · Modelo de amenazas: control y riesgo residual</h2>")
    S.append(_t([(f"<b>{e(i)}</b><br>{e(n)}", f"<code>{e(m)}</code>", e(c), e(r)) for i, n, m, c, r in AMENAZAS],
                ("Riesgo", "Módulos", "Control implementado", "Riesgo residual (declarado)")))
    S.append('<p class="sub">Agente local CYBERLEX · plan fijo versionado · bitácora append-only · el agente no firma '
             'ni decide · datos sintéticos · este documento no es un dictamen jurídico ni pericial.</p>')
    body = "\n".join(S)
    return (f'<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" '
            f'content="width=device-width,initial-scale=1"><title>CYBERLEX traza</title><style>{CSS}</style>'
            f"</head><body><main>{body}</main></body></html>")

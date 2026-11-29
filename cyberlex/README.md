# CYBERLEX · agente local de autonomía acotada

**Sin red · sin modelo de lenguaje · solo biblioteca estándar de Python · el agente no firma ni decide.**

CYBERLEX prepara el trabajo técnico de una debida diligencia notarial (seudonimización,
cadena de custodia, coherencia de la MRZ del documento de identidad, verificación de
afirmaciones contra su fuente, solicitudes al RNP por canal oficial) y entrega un
**ACTA PRELIMINAR pendiente de firma**. Sólo la firma del Notario Titular desbloquea las salidas.

## Principios que el código hace cumplir

1. **El plan es una tabla fija** (`agent.PLANES`). El objetivo es un `enum`. El planificador nunca
   lee el contenido de los documentos: un documento hostil no tiene camino para mandar.
2. **El modo es un permiso firmado**, no una frase. Tres modos (notarial, educación, auditoría),
   cada uno con rol, material, acciones y propósitos propios. La sesión es inmutable.
3. **El alcance es un artefacto firmado** (Ed25519) por el titular. Se autorizan todas las
   acciones del plan antes del primer paso.
4. **La memoria es una bitácora** append-only encadenada por hash: hechos, no reglas.
5. **No se levanta acta sobre hechos inventados**: material de laboratorio → `completado_sin_acta`.
6. **Sin firma no hay exportación.** Un acta alterada después de firmarse se rechaza.
7. **Cada firma tiene dominio.** Ed25519 firma `prefijo + payload` con cuatro dominios
   (`CYBERLEX:SESSION:v1`, `CYBERLEX:SCOPE:v1`, `CYBERLEX:ACTA:v1`, `CYBERLEX:PROTOCOLO:v1`):
   una firma de sesión nunca vale como alcance, ni la de un acta como sello de protocolo.
8. **El núcleo sólo verifica.** La firma la produce un `SignerProvider` (`custody.py`) en la
   estación del titular. La clave de demostración se rechaza en todo registro y en toda orden
   de la CLI salvo `demo`.

Ocho terminaciones explícitas · seis escalamientos bloqueados · 40 reglas de inyección (alarma
secundaria) · catálogo cerrado de 14 herramientas (2 puertos de red declarados y denegados).

## Uso rápido

```bash
cd cyberlex
python3 -m unittest discover -s tests -t .      # 50 pruebas
python3 -m cyberlex demo --salida salida-demo    # genera salida-demo/traza.html
```

## Operación real (estación del titular)

```bash
# 1. Clave del titular (la secreta, FUERA del equipo del agente)
python3 -m cyberlex generar-clave --id NOT-PINEL --nombre "Notario Titular" --secreta /ruta/segura/titular.key --registro config/firmantes.json
# 2. Firmar sesión y alcance (plantillas en plantillas/)
python3 -m cyberlex firmar --dominio sesion --cuerpo plantillas/sesion_notarial.cuerpo.json --clave /ruta/segura/titular.key --firmante NOT-PINEL --salida config/sesion_notarial.json
python3 -m cyberlex firmar --dominio alcance --cuerpo plantillas/alcance.cuerpo.json --clave /ruta/segura/titular.key --firmante NOT-PINEL --salida config/alcance.json
#    (config/sesiones.json = {"sesiones": [<contenido de config/sesion_notarial.json>]})
# 3. Ejecutar el agente (sólo usa claves públicas)
python3 -m cyberlex ejecutar --expediente expedientes/EXP-2027-001.json --alcance config/alcance.json --registro config/firmantes.json --sesiones config/sesiones.json --sesion SES-NOT-2027-001 --objetivo debida_diligencia_cliente --salida salida/EXP-2027-001
# 4. Revisar, firmar y exportar
python3 -m cyberlex firmar-acta --acta salida/EXP-2027-001/acta_preliminar.json --clave /ruta/segura/titular.key --firmante NOT-PINEL --salida salida/EXP-2027-001/firma.json
python3 -m cyberlex exportar --acta salida/EXP-2027-001/acta_preliminar.json --firma salida/EXP-2027-001/firma.json --registro config/firmantes.json --tipo ejecutivo --salida salida/EXP-2027-001/ejecutivo.md
```

Sellado de protocolo (Fase 1 del borrador forense):

```bash
python3 -m cyberlex sellar --protocolo config/protocolo.jsonl --documento escritura.pdf --acto ESC-2027-0001 --clave /ruta/segura/titular.key --firmante NOT-PINEL
python3 -m cyberlex verificar-documento --protocolo config/protocolo.jsonl --documento escritura.pdf --registro config/firmantes.json
```

## Módulos

| Módulo | Responsabilidad |
|---|---|
| `agent.py` | Objetivos, planes fijos, compuertas, terminaciones, escalamientos bloqueados |
| `modes.py` | Sesiones firmadas, matriz de modos, capacidades prohibidas, respuesta canónica |
| `authorization.py` · `signing.py` · `ed25519.py` | Alcance firmado, registro de claves públicas, Ed25519 (RFC 8032) |
| `untrusted.py` · `rules.py` | Contenido no confiable y escáner de 40 reglas |
| `audit.py` · `custody.py` · `protocolo.py` | Bitácora, cadena de custodia, sellado de actos |
| `pseudonym.py` · `mrz.py` · `sources.py` · `sanctions.py` · `registral.py` · `alerts.py` | Herramientas del catálogo |
| `acta.py` · `report.py` | Acta preliminar, compuerta de firma, tres salidas, página de traza |

Ver `docs/THREAT_MODEL.md` (riesgo residual declarado) y `docs/RELACION_ARQUITECTURA_FORENSE.md`.

> Este software es apoyo técnico. No es un dictamen jurídico ni pericial y no sustituye el
> criterio del Notario Titular.

---

## English summary

CYBERLEX is a local, bounded-autonomy agent for notarial due diligence. It makes **no network
calls, uses no language model, and depends only on the Python standard library**. The plan is a
fixed table keyed by an enum, so a hostile document has no path to steer it. Session mode
(notarial / education / audit) and scope are **Ed25519-signed artifacts** issued by the notary
outside the agent. Memory is an append-only, hash-chained log of facts. The agent produces a
**preliminary record pending signature**; only the notary's signature over its hash unlocks the
three exports, and synthetic (lab) material never produces a record at all.

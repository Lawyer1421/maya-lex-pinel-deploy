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
python3 -m unittest discover -s tests -t .      # 80 pruebas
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

## Frontera física de custodia: firma en dos tiempos (recomendado)

La clave privada del titular **nunca** está en el equipo del agente. Entre los dos
equipos sólo viajan dos archivos JSON, por medio extraíble:

```
 EQUIPO DEL AGENTE (verify-only)              EQUIPO DE FIRMA (aislado, o token PKCS#11)
 ─────────────────────────────────            ──────────────────────────────────────────
 cyberlex preparar-firma-acta ──► solicitud.json ──► cyberlex-sign firmar-solicitud
                                                      (muestra el resumen, pide confirmación,
                                                       firma con dominio, autoverifica)
 cyberlex aplicar-firma-acta  ◄── sobre.json     ◄──┘
   valida request_id, dominio, firmante, payload_sha256 RECALCULADO desde el acta,
   clave registrada (nunca la demo) y firma Ed25519 → firma.json → exportar
```

```bash
# Una sola vez, en el equipo de firma: exportar la pública para el registro del agente
cyberlex-sign exportar-publica --clave /media/usb/titular.key --id NOT-PINEL --nombre "Notario Titular" --salida firmante.json
# Equipo del agente (tiempo 1)
python3 -m cyberlex preparar-firma-acta --acta salida/EXP-2027-001/acta_preliminar.json --firmante NOT-PINEL --salida /media/usb/solicitud.json
# Equipo de firma
cyberlex-sign firmar-solicitud --solicitud /media/usb/solicitud.json --clave /media/usb/titular.key --salida /media/usb/sobre.json
# Equipo del agente (tiempo 2)
python3 -m cyberlex aplicar-firma-acta --acta salida/EXP-2027-001/acta_preliminar.json --solicitud /media/usb/solicitud.json --sobre /media/usb/sobre.json --registro config/firmantes.json --salida salida/EXP-2027-001/firma.json
```

Lo mismo para sesiones y alcances (`preparar-firma --dominio sesion|alcance` → `aplicar-firma`) y
para el protocolo (`preparar-sellar` → `aplicar-sellar`). Con token o HSM: `pip install 'cyberlex[pkcs11]'`
y `cyberlex-sign firmar-solicitud --pkcs11-modulo /ruta/modulo.so --token NOTARIA --etiqueta-clave titular`
(el PIN se pide por teclado o se lee de `CYBERLEX_PKCS11_PIN`, nunca como argumento).
Las órdenes directas `firmar`, `firmar-acta` y `sellar` se conservan por compatibilidad, pero
exigen la clave secreta en el mismo equipo.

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
| `solicitudes.py` | Firma en dos tiempos: esquema de SolicitudFirma y SobreFirmado, preparar y aplicar (verify-only) |
| `../cyberlex_signer/` | Paquete hermano del equipo de firma: `AirGappedFileSigner`, `Pkcs11HardwareSigner`, orden `cyberlex-sign` |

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

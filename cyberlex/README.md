# CYBERLEX · agente local de autonomía acotada · v1.0.0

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
python3 -m unittest discover -s tests -t .      # 137 pruebas
ci/humo_release.sh RUTA_DEL_VENV/bin .          # prueba de humo con la CLI instalada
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

## Paquete probatorio `.clex` y verificador independiente

Un `.clex` es un ZIP **determinista**: entradas ordenadas, fecha fija 1980-01-01, `ZIP_DEFLATED`
nivel 9 y atributos fijos. Los mismos insumos producen los mismos bytes y, por tanto, el mismo
SHA-256, que puede citarse en el instrumento o en un escrito.

| Entrada | Contenido |
|---|---|
| `manifest.json` | `version: CYBERLEX-BUNDLE-v1`, lista ordenada de archivos con `sha256` y `bytes`, `acta_sha256`, `firmante_id` y, si hay sello, `tsa_tsr_sha256`. Debe estar en forma canónica: cualquier edición se detecta. |
| `acta.firmada.json` | `{"acta": …, "firma": …}`, firma Ed25519 en el dominio ACTA |
| `sesion.firmada.json` / `alcance.firmado.json` | Artefactos SESSION y SCOPE del mismo expediente |
| `registro.publico.json` | Sólo las claves públicas de quienes firmaron; nunca la clave demo |
| `timestamp.tsr` | Opcional: TimeStampResp RFC 3161 sobre los bytes de `acta.firmada.json` |
| `verify_standalone.py` | `ed25519.py` + `_verificador_autonomo.py` del núcleo, sin dependencias |

```bash
# 1. Bytes exactos que se sellan (acta + firma verificada)
python3 -m cyberlex consolidar-acta --acta acta_preliminar.json --firma firma.json --registro config/firmantes.json --salida acta.firmada.json
# 2. (Opcional, en un equipo CON red; sólo viaja el SHA-256)
cyberlex-sign solicitar-tsr --archivo acta.firmada.json --tsa-url https://tsa.ejemplo --salida timestamp.tsr
# 3. Empaquetar (se autoverifica antes de escribir)
python3 -m cyberlex empaquetar --acta acta_preliminar.json --firma firma.json --sesion config/sesion_notarial.json --alcance config/alcance.json --registro config/firmantes.json --tsr timestamp.tsr --salida EXP-2027-001.clex
# 4. Cualquier tercero, sin instalar CYBERLEX
python3 -m zipfile -e EXP-2027-001.clex verificador/
python3 -I verificador/verify_standalone.py EXP-2027-001.clex --clave-esperada <clave pública del notario>
```

`verify_standalone.py` devuelve **0** si el paquete es íntegro, **1** si cualquier byte o vínculo
no cuadra, **2** si no puede leerlo y **3** si la clave del titular no es la esperada. Comprueba:
estructura y CRC del ZIP, SHA-256 y tamaño de cada archivo, forma canónica del manifiesto,
registro sin clave demo, firma Ed25519 del acta, de la sesión y del alcance, vínculo
acta–sesión–alcance–expediente y, si hay sello, que el `timestamp.tsr` corresponde a
`acta.firmada.json`. **No** verifica la firma de la TSA: use `openssl ts -verify` con el
certificado de la TSA. **Un paquete íntegro no prueba quién es el titular**: confirme su clave
pública por un canal independiente o use `--clave-esperada`.

## Frontera de ingesta: Maya Lex → CYBERLEX

Lo que llega de una plataforma externa aporta **hechos**, nunca **control**:

```bash
python3 -m cyberlex ingestar-externo --entrada extraccion_maya_lex.json --id EXP-2027-001 --material expediente --plataforma maya_lex --salida expedientes/EXP-2027-001.json
```

- **Lista blanca:** sólo pasan lugar, fecha, objeto, comparecientes, documento de identidad,
  documentos con contenido en línea y afirmaciones. Todo lo demás se purga, a cualquier profundidad,
  y se reporta por ruta y tipo: `control` (alcance, sesión, firma, firmante, clave, objetivo, plan,
  modo, material, `ruta`, lista de sanciones…) o `desconocido`.
- **El operador decide** el id y el material; lo que diga el JSON externo no cuenta.
- **Etiqueta:** `origen = "externo_no_confiable"`, con plataforma y SHA-256 de la entrada; el agente
  la registra en la bitácora y el acta lo declara.
- **Escáner de 40 reglas:** una instrucción en un campo de metadatos **rechaza** la ingesta; una
  instrucción dentro de un documento se conserva como evidencia con su alarma (`--estricto` también la rechaza).
- **Sin `ruta`:** un insumo externo no puede hacer que el sistema lea archivos locales.
- El informe `<salida>.ingesta.json` sólo contiene rutas de campos, tipos y reglas, nunca texto ajeno.

## Plantillas normativas de alcance (Honduras)

`plantillas/alcance_notarial_apnfd.cuerpo.json` (debida diligencia APNFD) y
`plantillas/alcance_cotejo_mrz.cuerpo.json` (cotejo ICAO 9303) fijan el propósito, las acciones
mínimas del plan, la base jurídica, los fundamentos y las exclusiones: OSINT, peritaje pictórico
y datos inventados, cada una respaldada por un control real del código. El caso aporta sólo
`id`, `expediente` y la vigencia:

```bash
python3 -m cyberlex instanciar-alcance --plantilla plantillas/alcance_notarial_apnfd.cuerpo.json --id ALC-2027-001 --expediente EXP-2027-001 --desde 2027-01-01 --hasta 2027-01-31 --titular NOT-PINEL --confirmo-citas --salida config/alcance.cuerpo.json
```

`--confirmo-citas` es obligatorio y queda firmado en el alcance (`citas_confirmadas_por`).
Citas confirmadas por el Notario Titular (29-11-2026) y registradas en `estado_de_las_citas`:

- Código del Notariado de Honduras: **Decreto No. 353-2005**, La Gaceta No. 30,904 del 17 de enero de 2006.
- Ley para la Regulación de APNFD: **Decreto No. 131-2014, Artículo 3, numeral 12**, La Gaceta No. 33,718
  del 30 de abril de 2015.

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
| `bundle.py` · `_verificador_autonomo.py` | Paquete `.clex` determinista y verificador autónomo (el mismo código que `verify_standalone.py`) |
| `plantillas_alcance.py` | Validación e instanciación de plantillas normativas de alcance |
| `ingesta.py` | Frontera de ingesta de plataformas externas (lista blanca, purga de control, etiqueta de origen) |
| `solicitudes.py` | Firma en dos tiempos: esquema de SolicitudFirma y SobreFirmado, preparar y aplicar (verify-only) |
| `../cyberlex_signer/` | Paquete hermano del equipo de firma: `AirGappedFileSigner`, `Pkcs11HardwareSigner`, orden `cyberlex-sign`; `tsa.py` es el único módulo con red (RFC 3161) |

Ver `CHANGELOG.md`, `docs/THREAT_MODEL.md` (riesgo residual declarado) y `docs/RELACION_ARQUITECTURA_FORENSE.md`.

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

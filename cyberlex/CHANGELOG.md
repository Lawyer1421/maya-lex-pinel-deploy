# Changelog · CYBERLEX

Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) · Versionado: [SemVer](https://semver.org/lang/es/).

## [1.0.0] — 2026-11-29

Primera versión estable. Agente local de debida diligencia notarial: **sin red, sin modelo de
lenguaje, cero dependencias de terceros en el núcleo**, con la firma reservada al Notario Titular.

### Arquitectura

**Núcleo determinista offline (`cyberlex/`)**
- Plan fijo por objetivo (`enum`); el planificador nunca lee el contenido de los documentos.
- Tres modos firmados e inmutables (notarial, educación, auditoría); la compuerta de modo corre
  antes que la de alcance. Cinco objetivos, ocho terminaciones explícitas, seis escalamientos bloqueados.
- Alcance firmado fuera del agente; todas las acciones del plan se autorizan antes del primer paso;
  presupuesto duro de llamadas.
- Bitácora append-only encadenada por hash (hechos, no reglas; rechaza texto ajeno) y cadena de
  custodia (ISO/IEC 27037, RFC 3227).
- Herramientas: seudonimización, MRZ ICAO 9303 (validado con el espécimen oficial), verificación de
  afirmaciones contra su fuente, cotejo contra la exportación oficial de listas, solicitud al RNP
  por canal oficial. Catálogo cerrado: los dos puertos de red están declarados y denegados.
- 40 reglas de inyección como alarma secundaria. No se levanta acta sobre material de laboratorio.

**Ed25519 con separación de dominio**
- Ed25519 puro (RFC 8032, vector de prueba oficial). Cuatro dominios versionados:
  `CYBERLEX:SESSION:v1`, `CYBERLEX:SCOPE:v1`, `CYBERLEX:ACTA:v1`, `CYBERLEX:PROTOCOLO:v1`.
- La clave de demostración se rechaza en todo registro y en toda orden de producción.

**Custodia externa (`cyberlex_signer/`)**
- Firma en dos tiempos: `preparar-*` → SolicitudFirma → `cyberlex-sign` → SobreFirmado → `aplicar-*`.
  El núcleo es verify-only y no importa al firmante.
- `AirGappedFileSigner` (archivo 0600 en medio extraíble) y `Pkcs11HardwareSigner` (token o HSM,
  `CKM_EDDSA`, dependencia opcional `cyberlex[pkcs11]`), ambos con autoverificación.

**Paquete probatorio `.clex`**
- ZIP determinista (mismos insumos, mismo SHA-256) con manifiesto canónico, acta, sesión y alcance
  firmados, registro público filtrado y `verify_standalone.py`: el verificador del núcleo + Ed25519
  puro, ejecutable por terceros sin instalar nada (exit 0/1/2/3, `--clave-esperada`).

**Puente RFC 3161**
- `cyberlex-sign solicitar-tsr`: TimeStampReq DER SHA-256 con nonce; valida estado, huella y nonce.
  Único módulo con red del proyecto, fuera del núcleo y confinado por pruebas.

**Frontera de ingesta (Maya Lex → CYBERLEX)**
- `cyberlex ingestar-externo`: lista blanca por estructura; purga a cualquier profundidad los campos
  de control (alcance, sesión, firma, firmante, clave, objetivo, plan, material, ruta…); el operador
  decide id y material; etiqueta `origen = "externo_no_confiable"`, que el agente registra en la
  bitácora y el acta. Una instrucción en metadatos rechaza la ingesta; en documentos queda como
  evidencia con su alarma (`--estricto` también la rechaza).

**Plantillas normativas (Honduras)**
- `alcance_notarial_apnfd` y `alcance_cotejo_mrz`, con exclusiones (OSINT, peritaje pictórico, datos
  inventados) respaldadas por controles del código y `--confirmo-citas` firmado en el alcance.

### Seguridad
- `expediente.desde_dict` ya no lee archivos fuera de la carpeta del expediente (`ruta` contenida).
- Un expediente externo no puede aportar listas oficiales ni bitácoras previas.
- La CLI responde con código 2 y un mensaje claro ante archivos ausentes o JSON inválido, sin trazas.

### Calidad
- 137 pruebas (unitarias, frontera física, análisis estático, paquete, RFC 3161, plantillas, ingesta).
- CI: suite en Python 3.10 y 3.13; instalación limpia en venv aislado con comprobación de cero
  dependencias obligatorias; prueba de humo de la CLI instalada (`ci/humo_release.sh`).

### Citas normativas (confirmadas por el Notario Titular, 2026-11-29)
- Código del Notariado de Honduras: Decreto No. 353-2005, La Gaceta No. 30,904 del 17 de enero de 2006.
- Ley para la Regulación de APNFD: Decreto No. 131-2014, Artículo 3, numeral 12, La Gaceta No. 33,718
  del 30 de abril de 2015.
- Plantillas `alcance_notarial_apnfd@2` y `alcance_cotejo_mrz@2` actualizadas con estas referencias.

### Pendiente de verificación por el titular
- `Pkcs11HardwareSigner` se probó con un doble de PKCS#11, no con un token físico.
- La firma X.509 de la TSA se verifica fuera (`openssl ts -verify`).

## [0.1.0] — 2026-11-29

Prototipo inicial: agente local, modos, alcance, bitácora, MRZ, acta preliminar y página de traza.

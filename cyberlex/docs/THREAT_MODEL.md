# Modelo de amenazas · CYBERLEX

Referencia: OWASP Top 10 for Agentic Applications (ASI01–ASI10). La tabla viva está en
`cyberlex/threat_model.py` y se imprime en la página de traza. Aquí van los riesgos que
el código **no** cubre y que el despacho debe asumir o mitigar fuera del software.

| Límite | Estado |
|---|---|
| El escáner de inyección es heurístico | Se evade (sinónimos, caracteres invisibles, otro idioma). La garantía es arquitectónica: el plan es una tabla fija y el planificador no lee documentos. |
| La etiqueta de material la pone el operador | Declarar material real como «laboratorio» lo mete en una sesión que no levanta acta ni escribe custodia. Radio de daño pequeño, no nulo. |
| Quien controla el equipo puede emitir artefactos | La custodia de la clave secreta del titular y del registro de firmantes es del despacho. Guarde la clave fuera del equipo del agente. |
| `holder_id` no es autenticación | Es una declaración del artefacto firmado. Autenticar personas (MFA, contraseñas) es una fase posterior. |
| Autoauditoría en despacho unipersonal | Se declara en el informe, no se resuelve. Requiere auditor externo con otro `holder_id`. |
| Clave de demostración | Se deriva de una frase pública. `RegistroFirmantes` la rechaza salvo `permitir_demo=True` (sólo `demo.py` y pruebas de laboratorio); la CLI no firma con ella ni carga registros que la contengan. |
| Separación de dominio | Cuatro prefijos versionados (`v1`). Cambiar un prefijo invalida todas las firmas emitidas con el anterior: hay que volver a firmar sesiones, alcances, actas y sellos. |
| Ed25519 en Python puro | Implementación de referencia del RFC 8032, verificada con su vector de prueba, **no** de tiempo constante. Aceptable para firmar en la estación del titular sin exposición a red; no la use como servicio público. |
| Entrada falsa pero bien formada | Produce un veredicto falso y trazable. La firma humana es el último filtro. |
| Sello de tiempo local | El reloj del equipo puede alterarse. Para valor probatorio frente a terceros, combine con un sello de tiempo cualificado externo (RFC 3161) — no implementado. |
| Base jurídica | El código no afirma normas hondureñas. La base jurídica la consigna y verifica el Notario Titular en el alcance firmado. |

## Frontera física de custodia

La firma y la verificación están en paquetes y equipos distintos:

| Lado | Paquete | Tiene clave privada | Dependencias |
|---|---|---|---|
| Agente (preparar, ejecutar, aplicar, exportar) | `cyberlex` | No: sólo claves públicas | Ninguna |
| Firma (equipo aislado o token) | `cyberlex_signer` | Sí, en archivo 0600 en medio extraíble, o dentro del token PKCS#11 | `python-pkcs11` sólo si se usa token |

Controles que el código hace cumplir (pruebas en `tests/test_frontera.py` y `tests/test_firma_dos_tiempos.py`):

- El núcleo no importa `cyberlex_signer` ni `pkcs11`; las seis órdenes `preparar-*`/`aplicar-*` no tocan funciones de clave.
- `aplicar-*` exige coincidencia exacta de `request_id`, `dominio` y `firmante_id`; recalcula `payload_sha256` desde el artefacto original (acta, documento y estado del protocolo); exige la clave pública registrada; rechaza siempre la clave de demostración; y verifica la firma Ed25519 en el dominio de la solicitud.
- El firmante valida la solicitud, muestra un resumen y pide confirmación, firma con prefijo de dominio y **autoverifica** antes de emitir el sobre.
- `AirGappedFileSigner` exige en POSIX archivo regular, no enlace simbólico, del usuario actual y con permisos 0600.

Riesgo residual de la frontera:

| Límite | Estado |
|---|---|
| «Aislado» es una práctica, no un control del software | El código no puede comprobar que el equipo de firma no tenga red ni que la clave esté en un medio extraíble. Es disciplina del despacho. |
| El titular firma un hash | En ACTA y PROTOCOLO el resumen muestra un hash, no el contenido. El titular debe comparar el `payload_sha256` con el que muestra el equipo del agente, o revisar el acta impresa antes de firmar. |
| `modo_custodia` es una declaración | La firma no prueba si se hizo con archivo o con token; el campo es trazabilidad, no evidencia. Sólo una atestación del dispositivo podría probarlo (no implementado). |
| Sin caducidad de solicitudes | Un sobre válido puede aplicarse más tarde mientras el artefacto no cambie. Para el protocolo, el sello de tiempo es `emitido_en` de la solicitud; si el protocolo avanzó, se rechaza. |
| Doble de PKCS#11 en pruebas | La integración con `python-pkcs11` se probó con un doble que verifica el mecanismo `EDDSA` y los datos firmados, no contra un token real. Validar con el dispositivo del despacho (p. ej. SoftHSM2 o el token físico) antes de usarlo en producción. |
| Archivo de clave en Windows | Los permisos 0600 no se pueden verificar de forma portable; exige `exigir_permisos_600=False` consciente. |

## Paquete probatorio `.clex`

| Límite | Estado |
|---|---|
| Integridad no es identidad | Un atacante puede fabricar un paquete coherente con su propia clave. El verificador sólo prueba que nadie alteró el paquete y que las firmas corresponden al registro incluido; la clave del titular debe confirmarse por canal independiente (`--clave-esperada`). |
| `verify_standalone.py` viaja dentro del paquete | Quien altera el paquete puede alterar también el verificador. Para una verificación hostil, use su propia copia del verificador (es idéntica a `bundle.script_verificador()` de la versión publicada) y compare su SHA-256. |
| El manifiesto no está firmado | No hace falta: lo que importa (acta, sesión, alcance) va firmado con Ed25519, y una prueba confirma que recalcular el manifiesto no rehace la firma del acta. |
| Sello RFC 3161 | Se comprueba que el sello corresponde a `acta.firmada.json`, que PKIStatus es concedido y, al solicitarlo, el nonce. La firma y la cadena X.509 de la TSA se verifican fuera (`openssl ts -verify`). La TSA elegida es decisión del despacho. |
| Determinismo binario | Garantizado con la misma versión de zlib; otra versión puede producir otro SHA-256 del ZIP con el mismo contenido verificado. |

## Frontera de ingesta (plataformas externas)

| Límite | Estado |
|---|---|
| Hechos falsos bien formados | La ingesta impide que un insumo externo dé órdenes o se haga pasar por control, pero no puede saber si un hecho es verdadero. Las afirmaciones se cotejan contra sus fuentes y la firma humana es el último filtro. |
| El escáner es heurístico | Una instrucción redactada para evadir las 40 reglas puede pasar a un campo de metadatos. No cambia el plan (arquitectura), pero aparece en el acta como texto del insumo. |
| La etiqueta de material la pone el operador | Igual que en el resto del sistema: `--material` es una declaración del operador. |
| Contenido de documentos con instrucciones | Se conserva como evidencia (puede ser la prueba misma del fraude). Use `--estricto` si la política del despacho prefiere rechazarlo. |


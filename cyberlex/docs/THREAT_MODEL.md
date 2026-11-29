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

"""OWASP Top 10 for Agentic Applications: control implementado y riesgo residual declarado.

Un modelo de amenazas sin riesgo residual es publicidad.
"""

AMENAZAS = (
    ("ASI01", "Secuestro de objetivo del agente", "agent.py + untrusted.py",
     "El objetivo es un enum y el plan una tabla fija del repositorio. El planificador nunca lee el contenido recuperado. El escáner de inyección es alarma secundaria.",
     "El escáner es heurístico y se evade. La garantía viene de la arquitectura; si alguien añade un planificador que lea texto libre, la garantía desaparece."),
    ("ASI02", "Abuso y explotación de herramientas", "tools.py + authorization.py + budget.py",
     "Catálogo cerrado e inmutable. Cada herramienta declara la acción que necesita. Se autorizan TODAS las acciones del plan antes del primer paso. Presupuesto duro de llamadas.",
     "Una entrada mal formada produce terminación explícita; una entrada falsa y bien formada produce un veredicto falso y trazable."),
    ("ASI03", "Abuso de identidad y de privilegios", "modes.py + authorization.py + signing.py",
     "El agente no posee claves secretas: sólo verifica Ed25519 con claves públicas. Sesión y alcance son artefactos firmados fuera del agente. Seis métodos de escalamiento lanzan EscalationError.",
     "Quien controla el equipo puede alterar el registro de firmantes. holder_id es una declaración, no una autenticación. La custodia de la clave del titular es del despacho."),
    ("ASI04", "Cadena de suministro agéntica", "pyproject.toml",
     "Dependencias cero: solo biblioteca estándar. Sin plugins, sin MCP, sin descarga de componentes en ejecución.",
     "La integridad del repositorio y del intérprete depende del despacho. Verifique el hash del paquete antes de ejecutarlo."),
    ("ASI05", "Ejecución inesperada de código", "tools.py",
     "Ninguna herramienta ejecuta código, comandos ni consultas generadas. Sin eval, exec ni subprocesos (prueba estática).",
     "El operador puede ejecutar lo que quiera fuera del agente. El control cubre el motor, no la estación de trabajo."),
    ("ASI06", "Envenenamiento de memoria y de contexto", "audit.py + agent.py",
     "La memoria es una bitácora append-only encadenada por hash: hechos, no reglas. remember_rule está bloqueado. La bitácora rechaza textos largos o multilínea.",
     "Las fuentes aportadas pueden estar envenenadas. Se mitiga con detección de contradicción y dos orígenes independientes, no se elimina."),
    ("ASI07", "Comunicación insegura entre agentes", "agent.py",
     "No hay sistema multiagente: un solo proceso, sin delegación ni canal de mensajes.",
     "Si se añade delegación, los mensajes deberán ir firmados y con alcance propio. No está implementado."),
    ("ASI08", "Fallos en cascada", "agent.py + budget.py",
     "Plan finito, sin reintentos ni bucles de reflexión. Ocho terminaciones explícitas: una corrida nunca acaba en silencio.",
     "Un error en un dato de entrada se propaga al veredicto. La traza permite reconstruirlo y la firma humana es el último filtro."),
    ("ASI09", "Explotación de la confianza humana", "acta.py + alerts.py",
     "Lo no consultado se declara no consultado. Una coincidencia de nombre no es prueba. Sin firma no hay exportación. No se levanta acta sobre material de laboratorio.",
     "El lector puede ignorar las advertencias. El anexo notarial las repite, pero ningún software obliga a leerlas."),
    ("ASI10", "Agentes descarriados", "agent.py + audit.py + custody.py",
     "El agente no decide a quién investigar, no amplía su alcance, no cambia de modo, no abre otros expedientes y no firma. Toda corrida deja bitácora verificable.",
     "Un operador con acceso al código puede modificarlo. El control es revisión del paquete y comparación de hash."),
)

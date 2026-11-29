"""ASI04/ASI05: sin dependencias de terceros, sin red, sin ejecución de código.

Recorre TODO el paquete (`rglob`, incluidos subpaquetes futuros) y prohíbe:
- importar módulos de red, procesos o carga dinámica;
- llamar eval/exec/compile/__import__ por nombre;
- llamar atributos peligrosos de `os` (system, popen, spawn*, exec*, posix_spawn*,
  fork*) y de `builtins` (eval, exec, compile, __import__), incluidos alias
  (`import os as o`), `from os import system` y `getattr(os, "system")`.

Límite declarado: un análisis estático no ve código construido en tiempo de
ejecución; la prueba `test_sin_red` complementa esto bloqueando sockets.
"""
import ast
import unittest
from pathlib import Path

PAQUETE = Path(__file__).resolve().parent.parent / "cyberlex"
PROHIBIDOS = {"socket", "ssl", "http", "urllib", "ftplib", "smtplib", "subprocess", "requests", "asyncio",
              "multiprocessing", "ctypes", "pickle", "importlib"}
NOMBRES_PELIGROSOS = {"eval", "exec", "compile", "__import__"}
BUILTINS_PELIGROSOS = {"eval", "exec", "compile", "__import__"}
OS_EXACTOS = {"system", "popen", "fork", "forkpty", "startfile"}
OS_PREFIJOS = ("spawn", "exec", "posix_spawn")


def _os_peligroso(attr: str) -> bool:
    return attr in OS_EXACTOS or attr.startswith(OS_PREFIJOS)


def _atributo_peligroso(modulo: str, attr: str) -> bool:
    return (modulo == "os" and _os_peligroso(attr)) or (modulo == "builtins" and attr in BUILTINS_PELIGROSOS)


def violaciones(codigo: str, nombre: str = "<codigo>") -> list:
    """Devuelve la lista de violaciones encontradas en `codigo`."""
    arbol = ast.parse(codigo)
    alias = {}  # nombre local -> módulo vigilado ("os" | "builtins")
    for n in ast.walk(arbol):
        if isinstance(n, ast.Import):
            for a in n.names:
                if a.name in ("os", "builtins"):
                    alias[a.asname or a.name] = a.name
    v = []
    for n in ast.walk(arbol):
        if isinstance(n, ast.Import):
            for a in n.names:
                if a.name.split(".")[0] in PROHIBIDOS:
                    v.append(f"{nombre}: import {a.name}")
        elif isinstance(n, ast.ImportFrom) and n.level == 0:
            mod = (n.module or "").split(".")[0]
            if mod in PROHIBIDOS:
                v.append(f"{nombre}: from {n.module}")
            for a in n.names:
                if _atributo_peligroso(n.module or "", a.name):
                    v.append(f"{nombre}: from {n.module} import {a.name}")
        elif isinstance(n, ast.Call):
            f = n.func
            if isinstance(f, ast.Name) and f.id in NOMBRES_PELIGROSOS:
                v.append(f"{nombre}: {f.id}()")
            elif isinstance(f, ast.Attribute) and isinstance(f.value, ast.Name) and f.value.id in alias:
                if _atributo_peligroso(alias[f.value.id], f.attr):
                    v.append(f"{nombre}: {f.value.id}.{f.attr}()")
            elif (isinstance(f, ast.Name) and f.id == "getattr" and len(n.args) >= 2
                  and isinstance(n.args[0], ast.Name) and n.args[0].id in alias
                  and isinstance(n.args[1], ast.Constant) and isinstance(n.args[1].value, str)
                  and _atributo_peligroso(alias[n.args[0].id], n.args[1].value)):
                v.append(f"{nombre}: getattr({n.args[0].id}, {n.args[1].value!r})")
    return v


class TestEstatico(unittest.TestCase):
    def test_paquete_sin_violaciones(self):
        archivos = sorted(PAQUETE.rglob("*.py"))
        self.assertGreater(len(archivos), 20)
        todas = []
        for f in archivos:
            todas += violaciones(f.read_text(encoding="utf-8"), str(f.relative_to(PAQUETE)))
        self.assertEqual(todas, [])

    def test_el_detector_detecta(self):
        """La prueba no es vacua: cada patrón prohibido se detecta."""
        malos = [
            "import socket", "from urllib import request", "eval('1')", "exec('x=1')", "__import__('os')",
            "import os\nos.system('ls')", "import os\nos.popen('ls')", "import os\nos.spawnl(0, 'x')",
            "import os\nos.execv('x', [])", "import os\nos.execvpe('x', [], {})", "import os\nos.posix_spawn('x', [], {})",
            "import os\nos.fork()", "import os as o\no.system('ls')", "from os import system",
            "import os\ngetattr(os, 'popen')('ls')", "import builtins\nbuiltins.eval('1')",
            "import builtins\nbuiltins.exec('x=1')", "import builtins as b\nb.compile('1', '', 'eval')",
        ]
        for codigo in malos:
            with self.subTest(codigo=codigo):
                self.assertTrue(violaciones(codigo), codigo)

    def test_usos_legitimos_no_se_marcan(self):
        for codigo in ("import os\nos.urandom(32)", "import os\nos.open('x', os.O_RDONLY)",
                       "import os\nos.fdopen(3)", "import re\nre.compile('x')", "x.exec_plan()"):
            with self.subTest(codigo=codigo):
                self.assertEqual(violaciones(codigo), [])

    def test_agente_no_importa_firma_de_actas(self):
        src = (PAQUETE / "agent.py").read_text(encoding="utf-8")
        self.assertNotIn("firmar_acta", src)
        self.assertNotIn("ed25519.sign", src)
        self.assertNotIn("sign_domain", src)
        self.assertNotIn("ClaveLocalEd25519", src)

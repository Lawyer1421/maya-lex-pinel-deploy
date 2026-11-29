"""ASI04/ASI05: sin dependencias de terceros, sin red, sin ejecución de código."""
import ast
import unittest
from pathlib import Path

PAQUETE = Path(__file__).resolve().parent.parent / "cyberlex"
PROHIBIDOS = {"socket", "ssl", "http", "urllib", "ftplib", "smtplib", "subprocess", "requests", "asyncio",
              "multiprocessing", "ctypes", "pickle", "importlib"}


class TestEstatico(unittest.TestCase):
    def test_sin_imports_prohibidos_ni_eval(self):
        for f in PAQUETE.glob("*.py"):
            arbol = ast.parse(f.read_text(encoding="utf-8"))
            for n in ast.walk(arbol):
                if isinstance(n, ast.Import):
                    for a in n.names:
                        self.assertNotIn(a.name.split(".")[0], PROHIBIDOS, f"{f.name}: import {a.name}")
                elif isinstance(n, ast.ImportFrom) and n.level == 0:
                    self.assertNotIn((n.module or "").split(".")[0], PROHIBIDOS, f"{f.name}: from {n.module}")
                elif isinstance(n, ast.Call) and isinstance(n.func, ast.Name):
                    self.assertNotIn(n.func.id, {"eval", "exec", "compile", "__import__"}, f"{f.name}: {n.func.id}()")

    def test_agente_no_importa_firma_de_actas(self):
        src = (PAQUETE / "agent.py").read_text(encoding="utf-8")
        self.assertNotIn("firmar_acta", src)
        self.assertNotIn("ed25519.sign", src)

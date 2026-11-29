"""Frontera física de custodia: el núcleo verify-only no conoce al firmante."""
import ast
import sys
import unittest
from pathlib import Path

from tests.test_estatico import violaciones

RAIZ = Path(__file__).resolve().parent.parent
NUCLEO = RAIZ / "cyberlex"
FIRMANTE = RAIZ / "cyberlex_signer"
SECRETOS = {"ClaveLocalEd25519", "_clave", "sign_domain", "generate_secret", "firmar_acta", "firmar"}


def _modulos_importados(arbol):
    for n in ast.walk(arbol):
        if isinstance(n, ast.Import):
            yield from (a.name for a in n.names)
        elif isinstance(n, ast.ImportFrom) and n.module:
            yield n.module


def _nombres(nodo):
    for n in ast.walk(nodo):
        if isinstance(n, ast.Name):
            yield n.id
        elif isinstance(n, ast.Attribute):
            yield n.attr


class TestFrontera(unittest.TestCase):
    def test_nucleo_no_importa_al_firmante_ni_pkcs11(self):
        for f in NUCLEO.rglob("*.py"):
            for m in _modulos_importados(ast.parse(f.read_text(encoding="utf-8"))):
                with self.subTest(archivo=f.name, modulo=m):
                    self.assertFalse(m.split(".")[0] in ("cyberlex_signer", "pkcs11"))

    def test_solicitudes_es_verify_only(self):
        nombres = set(_nombres(ast.parse((NUCLEO / "solicitudes.py").read_text(encoding="utf-8"))))
        self.assertFalse(nombres & SECRETOS, nombres & SECRETOS)
        self.assertNotIn("sign", nombres)

    def test_ordenes_preparar_y_aplicar_no_leen_claves(self):
        arbol = ast.parse((NUCLEO / "cli.py").read_text(encoding="utf-8"))
        funciones = [n for n in arbol.body if isinstance(n, ast.FunctionDef)
                     and n.name.startswith(("cmd_preparar", "cmd_aplicar"))]
        self.assertEqual(len(funciones), 6)
        for fn in funciones:
            with self.subTest(funcion=fn.name):
                self.assertFalse(set(_nombres(fn)) & SECRETOS)

    # Excepción única y explícita: el puente RFC 3161 necesita red. Nada más del firmante, y nada del núcleo.
    RED_PERMITIDA = {"tsa.py": {"tsa.py: import urllib.request"}}

    def test_firmante_sin_red_ni_ejecucion(self):
        todas = []
        for f in FIRMANTE.rglob("*.py"):
            v = violaciones(f.read_text(encoding="utf-8"), f.name)
            todas += [x for x in v if x not in self.RED_PERMITIDA.get(f.name, set())]
        self.assertEqual(todas, [])

    def test_la_excepcion_de_red_es_exacta(self):
        """tsa.py sólo puede importar urllib.request; si cambia, esta prueba obliga a revisarlo."""
        v = violaciones((FIRMANTE / "tsa.py").read_text(encoding="utf-8"), "tsa.py")
        self.assertEqual(set(v), self.RED_PERMITIDA["tsa.py"])

    def test_nucleo_no_importa_red(self):
        for f in NUCLEO.rglob("*.py"):
            for m in _modulos_importados(ast.parse(f.read_text(encoding="utf-8"))):
                with self.subTest(archivo=f.name, modulo=m):
                    self.assertNotIn(m.split(".")[0], ("urllib", "socket", "http", "ssl", "requests"))

    def test_importar_el_firmante_no_carga_el_puente_tsa(self):
        src = (FIRMANTE / "__init__.py").read_text(encoding="utf-8")
        self.assertNotIn("tsa", src)

    def test_firmante_cumple_el_contrato(self):
        from cyberlex.custody import SignerProvider
        from cyberlex_signer import AirGappedFileSigner, Pkcs11HardwareSigner
        for cls in (AirGappedFileSigner, Pkcs11HardwareSigner):
            for metodo in ("public_key_bytes", "sign_domain"):
                self.assertTrue(callable(getattr(cls, metodo)))
        self.assertIsInstance(Pkcs11HardwareSigner("m", "t", "p", "k"), SignerProvider)

    def test_importar_el_firmante_no_carga_pkcs11(self):
        import cyberlex_signer  # noqa: F401
        self.assertNotIn("pkcs11", sys.modules)

    def test_nucleo_sin_dependencias(self):
        texto = (RAIZ / "pyproject.toml").read_text(encoding="utf-8")
        self.assertIn("dependencies = []", texto)
        self.assertIn('pkcs11 = ["python-pkcs11>=0.7.0"]', texto)


class TestVersion(unittest.TestCase):
    def test_version_unica(self):
        import cyberlex
        texto = (RAIZ / "pyproject.toml").read_text(encoding="utf-8")
        self.assertIn(f'version = "{cyberlex.__version__}"', texto)
        self.assertEqual(cyberlex.__version__, "1.0.0")

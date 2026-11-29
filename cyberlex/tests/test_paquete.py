"""Paquete probatorio .clex: determinismo binario y verificador autónomo real."""
import contextlib
import hashlib
import io
import json
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

from cyberlex import _verificador_autonomo as va, bundle, canon, cli, demo
from cyberlex.errors import BundleError
from cyberlex.signing import Firmante, RegistroFirmantes
from tests import fixtures_paquete as fx


def _rehacer_zip(datos: bytes, nombre: str, transformar) -> bytes:
    """Reempaqueta con un miembro modificado (ZIP válido, CRC correcto): prueba la lógica, no sólo el CRC."""
    zin = zipfile.ZipFile(io.BytesIO(datos))
    archivos = {i.filename: zin.read(i) for i in zin.infolist()}
    archivos[nombre] = transformar(archivos[nombre])
    return bundle._zip_determinista(archivos)


def _un_byte(b: bytes, pos: int = None) -> bytes:
    b = bytearray(b)
    i = len(b) // 2 if pos is None else pos
    b[i] = ord("0") if b[i] != ord("0") else ord("1")
    return bytes(b)


class TestPaquete(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.acta, cls.firma, cls.sesion, cls.alcance, cls.registro = fx.insumos()
        cls.datos = bundle.construir(cls.acta, cls.firma, cls.sesion, cls.alcance, cls.registro)
        cls._tmp = tempfile.TemporaryDirectory()
        cls.d = Path(cls._tmp.name)
        cls.clex = cls.d / "paquete.clex"
        cls.clex.write_bytes(cls.datos)
        with zipfile.ZipFile(cls.clex) as z:
            (cls.d / "verificador").mkdir()
            z.extract("verify_standalone.py", cls.d / "verificador")
        cls.script = cls.d / "verificador" / "verify_standalone.py"

    @classmethod
    def tearDownClass(cls):
        cls._tmp.cleanup()

    def correr(self, paquete, *extra):
        r = subprocess.run([sys.executable, "-I", str(self.script), str(paquete), *extra],
                           capture_output=True, text=True, timeout=120)
        return r.returncode, r.stdout + r.stderr

    # (a) Determinismo binario ---------------------------------------------------
    def test_a_mismos_insumos_mismo_sha256(self):
        otra = bundle.construir(self.acta, self.firma, self.sesion, self.alcance, self.registro)
        self.assertEqual(hashlib.sha256(otra).hexdigest(), hashlib.sha256(self.datos).hexdigest())

    def test_a_cli_empaquetar_dos_veces(self):
        for n, v in (("acta.json", self.acta), ("firma.json", self.firma), ("sesion.json", self.sesion),
                     ("alcance.json", self.alcance), ("reg.json", self.registro.a_dict())):
            (self.d / n).write_text(json.dumps(v, ensure_ascii=False))
        shas = []
        for i in (1, 2):
            salida = self.d / f"cli{i}.clex"
            with contextlib.redirect_stdout(io.StringIO()):
                codigo = cli.main(["empaquetar", "--acta", str(self.d / "acta.json"), "--firma", str(self.d / "firma.json"),
                                   "--sesion", str(self.d / "sesion.json"), "--alcance", str(self.d / "alcance.json"),
                                   "--registro", str(self.d / "reg.json"), "--salida", str(salida)])
            self.assertEqual(codigo, 0)
            shas.append(hashlib.sha256(salida.read_bytes()).hexdigest())
        self.assertEqual(shas[0], shas[1])
        self.assertEqual(shas[0], hashlib.sha256(self.datos).hexdigest())

    def test_estructura_zip_determinista(self):
        with zipfile.ZipFile(io.BytesIO(self.datos)) as z:
            infos = z.infolist()
        nombres = [i.filename for i in infos]
        self.assertEqual(nombres, sorted(nombres))
        self.assertEqual(set(nombres), {"manifest.json", "acta.firmada.json", "alcance.firmado.json",
                                        "sesion.firmada.json", "registro.publico.json", "verify_standalone.py"})
        for i in infos:
            self.assertEqual(i.date_time, (1980, 1, 1, 0, 0, 0))
            self.assertEqual(i.compress_type, zipfile.ZIP_DEFLATED)

    def test_manifiesto_y_registro_filtrado(self):
        with zipfile.ZipFile(io.BytesIO(self.datos)) as z:
            m = json.loads(z.read("manifest.json"))
            reg = json.loads(z.read("registro.publico.json"))
        self.assertEqual(m["version"], "CYBERLEX-BUNDLE-v1")
        self.assertEqual(m["firmante_id"], fx.TIT)
        self.assertEqual([a["nombre"] for a in m["archivos"]], sorted(a["nombre"] for a in m["archivos"]))
        self.assertNotIn("tsa_tsr_sha256", m)
        self.assertEqual([f["id"] for f in reg["firmantes"]], [fx.TIT])  # "AJENO" no firmó nada: no entra

    # (b) Verificador autónomo real ---------------------------------------------
    def test_b_paquete_valido_exit_0(self):
        codigo, salida = self.correr(self.clex)
        self.assertEqual(codigo, 0, salida)
        self.assertIn("RESULTADO: ÍNTEGRO", salida)
        self.assertIn("[AVISO]", salida)

    def test_b_un_byte_alterado_en_acta_firmada(self):
        alterado = self.d / "acta_alterada.clex"
        alterado.write_bytes(_rehacer_zip(self.datos, "acta.firmada.json", _un_byte))
        codigo, salida = self.correr(alterado)
        self.assertNotEqual(codigo, 0, salida)
        self.assertIn("NO ÍNTEGRO", salida)

    def test_b_un_byte_alterado_en_manifest(self):
        def cambiar_hash(b):
            i = b.index(b'"sha256": "') + len(b'"sha256": "')
            return _un_byte(b, i)
        for nombre, transformar in (("manifest-hash", cambiar_hash), ("manifest-espacio", lambda b: b.replace(b"\n", b" \n", 1))):
            with self.subTest(caso=nombre):
                alterado = self.d / f"{nombre}.clex"
                alterado.write_bytes(_rehacer_zip(self.datos, "manifest.json", transformar))
                codigo, salida = self.correr(alterado)
                self.assertNotEqual(codigo, 0, salida)

    def test_b_un_byte_alterado_en_el_zip_crudo(self):
        for pos in (40, len(self.datos) // 2, len(self.datos) - 30):
            with self.subTest(pos=pos):
                alterado = self.d / f"crudo{pos}.clex"
                alterado.write_bytes(_un_byte(self.datos, pos))
                codigo, salida = self.correr(alterado)
                self.assertNotEqual(codigo, 0, salida)

    def test_b_acta_y_manifiesto_alterados_de_forma_coherente(self):
        """Quien recalcula el manifiesto no puede rehacer la firma Ed25519 del acta."""
        acta = dict(self.acta, resumen="0 hallazgo(s).")
        zin = zipfile.ZipFile(io.BytesIO(self.datos))
        archivos = {i.filename: zin.read(i) for i in zin.infolist()}
        archivos["acta.firmada.json"] = bundle.acta_firmada_bytes(acta, self.firma)
        m = json.loads(archivos["manifest.json"])
        m["archivos"] = [{"nombre": n, "sha256": va.sha256_hex(d), "bytes": len(d)}
                         for n, d in sorted(archivos.items()) if n != "manifest.json"]
        m["acta_sha256"] = canon.sha256_obj(acta)
        archivos["manifest.json"] = va.serializar(m)
        alterado = self.d / "coherente.clex"
        alterado.write_bytes(bundle._zip_determinista(archivos))
        codigo, salida = self.correr(alterado)
        self.assertEqual(codigo, 1, salida)
        self.assertIn("la firma no corresponde al acta", salida)

    def test_b_entrada_extra(self):
        zin = zipfile.ZipFile(io.BytesIO(self.datos))
        archivos = {i.filename: zin.read(i) for i in zin.infolist()}
        archivos["nota.txt"] = b"x"
        alterado = self.d / "extra.clex"
        alterado.write_bytes(bundle._zip_determinista(archivos))
        self.assertEqual(self.correr(alterado)[0], 1)

    def test_clave_esperada(self):
        pk = fx.ClaveLocalEd25519(fx.SECRETA).public_key_bytes().hex()
        self.assertEqual(self.correr(self.clex, "--clave-esperada", pk)[0], 0)
        self.assertEqual(self.correr(self.clex, "--clave-esperada", "00" * 32)[0], 3)

    def test_uso_incorrecto_exit_2(self):
        self.assertEqual(self.correr(self.d / "no-existe.clex")[0], 2)

    def test_cli_verificar_paquete_usa_el_mismo_codigo(self):
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(cli.main(["verificar-paquete", "--paquete", str(self.clex)]), 0)
        alterado = self.d / "cli_alterado.clex"
        alterado.write_bytes(_rehacer_zip(self.datos, "acta.firmada.json", _un_byte))
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(cli.main(["verificar-paquete", "--paquete", str(alterado)]), 1)

    def test_script_es_codigo_del_nucleo(self):
        texto = self.script.read_text(encoding="utf-8")
        self.assertIn('VERSION = "CYBERLEX-BUNDLE-v1"', texto)
        self.assertIn("def verify(public: bytes, msg: bytes, signature: bytes)", texto)
        self.assertEqual(self.script.read_bytes(), bundle.script_verificador())

    def test_constantes_del_verificador_alineadas(self):
        self.assertEqual(va.DOMINIOS, dict(canon.DOMINIOS))
        self.assertEqual(va.CLAVE_DEMO_PUBLICA_HEX, demo.CLAVE_DEMO_PUBLICA.hex())

    # Rechazos al empaquetar ------------------------------------------------------
    def test_no_empaqueta_acta_sin_firma_valida(self):
        with self.assertRaises(BundleError):
            bundle.construir(dict(self.acta, resumen="x"), self.firma, self.sesion, self.alcance, self.registro)

    def test_no_empaqueta_sesion_como_alcance(self):
        with self.assertRaises(BundleError):
            bundle.construir(self.acta, self.firma, self.sesion, self.sesion, self.registro)

    def test_no_empaqueta_con_clave_demo(self):
        reg = RegistroFirmantes([Firmante(demo.TITULAR, "notario_titular", "demo", demo.CLAVE_DEMO_PUBLICA)],
                                permitir_demo=True)
        from cyberlex.acta import firmar_acta
        f = firmar_acta(self.acta, demo.PROVEEDOR_DEMO, demo.TITULAR)
        with self.assertRaises(BundleError):
            bundle.construir(self.acta, f, demo._sesion("SES-NOT-2027-001", "notarial", "notario_titular",
                                                        "LAB-2027-001"), demo.alcance(), reg)


class TestPaqueteConSello(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from tests.test_tsa import tsr_falso
        cls.acta, cls.firma, cls.sesion, cls.alcance, cls.registro = fx.insumos()
        cls.acta_firmada = bundle.acta_firmada_bytes(cls.acta, cls.firma)
        cls.tsr = tsr_falso(hashlib.sha256(cls.acta_firmada).digest(), nonce=7)
        cls.datos = bundle.construir(cls.acta, cls.firma, cls.sesion, cls.alcance, cls.registro, cls.tsr)

    def test_paquete_con_tsr_verifica(self):
        informe = va.verificar_bytes(self.datos)
        self.assertTrue(any("RFC 3161" in x for x in informe))
        with zipfile.ZipFile(io.BytesIO(self.datos)) as z:
            m = json.loads(z.read("manifest.json"))
        self.assertEqual(m["tsa_tsr_sha256"], va.sha256_hex(self.tsr))

    def test_tsr_de_otro_archivo_rechazado(self):
        otro = __import__("tests.test_tsa", fromlist=["tsr_falso"]).tsr_falso(b"\x11" * 32, nonce=7)
        with self.assertRaises(BundleError):
            bundle.construir(self.acta, self.firma, self.sesion, self.alcance, self.registro, otro)

    def test_tsr_alterado_en_el_paquete(self):
        alterado = _rehacer_zip(self.datos, "timestamp.tsr", lambda b: _un_byte(b, len(b) - 3))
        with self.assertRaises(va.Falla):
            va.verificar_bytes(alterado)

import unittest

from cyberlex import ed25519, mrz


class TestEd25519(unittest.TestCase):
    # RFC 8032, sección 7.1, TEST 1
    SK = bytes.fromhex("9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60")
    PK = "d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a"
    SIG = ("e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46b"
           "d25bf5f0595bbe24655141438e7a100b")

    def test_vector_rfc8032(self):
        self.assertEqual(ed25519.public_key(self.SK).hex(), self.PK)
        self.assertEqual(ed25519.sign(self.SK, b"").hex(), self.SIG)
        self.assertTrue(ed25519.verify(bytes.fromhex(self.PK), b"", bytes.fromhex(self.SIG)))

    def test_mensaje_alterado(self):
        sig = ed25519.sign(self.SK, b"acta")
        self.assertFalse(ed25519.verify(ed25519.public_key(self.SK), b"actb", sig))


class TestMRZ(unittest.TestCase):
    ESPECIMEN = ["P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<", "L898902C36UTO7408122F1204159ZE184226B<<<<<10"]

    def test_digitos_especimen_icao(self):
        self.assertEqual(mrz.digito_control("L898902C3"), 6)
        self.assertEqual(mrz.digito_control("740812"), 2)
        self.assertEqual(mrz.digito_control("120415"), 9)
        self.assertTrue(all(mrz.analizar(self.ESPECIMEN)["controles"].values()))

    def test_constructor_reproduce_especimen(self):
        self.assertEqual(mrz.construir_td3("UTO", "ERIKSSON", "ANNA MARIA", "L898902C3", "UTO", "1974-08-12",
                                           "F", "2012-04-15", "ZE184226B"), self.ESPECIMEN)

    def test_digito_alterado(self):
        l2 = self.ESPECIMEN[1][:19] + "3" + self.ESPECIMEN[1][20:]
        r = mrz.coherencia([self.ESPECIMEN[0], l2], {})
        self.assertFalse(r["todo_ok"])
        self.assertIn("fecha_nacimiento", r["fallos"])

    def test_discrepancia_visual_sin_valores(self):
        r = mrz.coherencia(self.ESPECIMEN, {"fecha_nacimiento": "1974-08-13", "apellidos": "Eriksson"})
        self.assertTrue(r["todo_ok"])
        self.assertEqual(r["discrepancias_visuales"], ["fecha_nacimiento"])


import contextlib
import io
import json
import tempfile
from pathlib import Path

from cyberlex import canon, cli, demo
from cyberlex.custody import SignerProvider
from cyberlex.errors import DemoKeyRejected
from cyberlex.signing import ClaveLocalEd25519, Firmante, RegistroFirmantes, firmar, verificar, verificar_dominio

CLAVE_PRUEBA = bytes(range(32))  # clave no-demo, sólo para pruebas


def _registro_prueba():
    return RegistroFirmantes([Firmante("NOT-T", "notario_titular", "Titular de prueba",
                                       ClaveLocalEd25519(CLAVE_PRUEBA).public_key_bytes())])


class TestSeparacionDeDominio(unittest.TestCase):
    CUERPO = {"session_id": "S-1", "mode": "notarial", "case_ref": "EXP-1"}

    def test_firma_de_session_falla_como_scope(self):
        """(a) Una firma emitida en el dominio SESSION no verifica como SCOPE."""
        reg = _registro_prueba()
        art = firmar(self.CUERPO, ClaveLocalEd25519(CLAVE_PRUEBA), "NOT-T", dominio="SESSION")
        self.assertIsNotNone(verificar(art, reg, ("notario_titular",), dominio="SESSION"))
        self.assertIsNone(verificar(art, reg, ("notario_titular",), dominio="SCOPE"))
        # Reetiquetar el artefacto no ayuda: la firma cubre el prefijo SESSION.
        reetiquetado = dict(art, dominio="SCOPE")
        self.assertIsNone(verificar(reetiquetado, reg, ("notario_titular",), dominio="SCOPE"))
        # Y a nivel de bytes crudos, la misma firma tampoco verifica en SCOPE.
        pk = ClaveLocalEd25519(CLAVE_PRUEBA).public_key_bytes()
        sig = bytes.fromhex(art["firma"])
        self.assertFalse(verificar_dominio(pk, "SCOPE", canon.canonical(self.CUERPO), sig))

    def test_acta_y_protocolo_no_se_cruzan(self):
        h = "ab" * 32
        p = ClaveLocalEd25519(CLAVE_PRUEBA)
        sig = p.sign_domain("ACTA", canon.payload_hash(h))
        self.assertTrue(verificar_dominio(p.public_key_bytes(), "ACTA", canon.payload_hash(h), sig))
        self.assertFalse(verificar_dominio(p.public_key_bytes(), "PROTOCOLO", canon.payload_hash(h), sig))

    def test_prefijos_exactos_y_sin_ambiguedad(self):
        self.assertEqual(canon.DOMINIOS["SESSION"], b"CYBERLEX:SESSION:v1\x00")
        self.assertEqual(canon.DOMINIOS["SCOPE"], b"CYBERLEX:SCOPE:v1\x00")
        self.assertEqual(canon.DOMINIOS["ACTA"], b"CYBERLEX:ACTA:v1\x00")
        self.assertEqual(canon.DOMINIOS["PROTOCOLO"], b"CYBERLEX:PROTOCOLO:v1\x00")
        prefijos = list(canon.DOMINIOS.values())
        for a in prefijos:
            for b in prefijos:
                if a is not b:
                    self.assertFalse(b.startswith(a))

    def test_dominio_obligatorio_y_valido(self):
        p = ClaveLocalEd25519(CLAVE_PRUEBA)
        with self.assertRaises(TypeError):
            firmar(self.CUERPO, p, "NOT-T")  # sin dominio
        with self.assertRaises(ValueError):
            firmar(self.CUERPO, p, "NOT-T", dominio="ACTA")  # no es dominio de artefacto
        with self.assertRaises(ValueError):
            p.sign_domain("OTRO", b"x")
        with self.assertRaises(ValueError):
            canon.payload_hash("no-es-un-hash")

    def test_signer_provider(self):
        p = ClaveLocalEd25519(CLAVE_PRUEBA)
        self.assertIsInstance(p, SignerProvider)
        self.assertEqual(len(p.public_key_bytes()), 32)
        self.assertEqual(len(p.sign_domain("SCOPE", b"{}")), 64)
        self.assertNotIn(CLAVE_PRUEBA.hex(), repr(p))


class TestClaveDemo(unittest.TestCase):
    def test_demo_publica_rechazada_sin_permiso(self):
        """(b) CLAVE_DEMO_PUBLICA se rechaza cuando permitir_demo=False (valor por defecto)."""
        firmante = Firmante("NOT-PINEL", "notario_titular", "x", demo.CLAVE_DEMO_PUBLICA)
        with self.assertRaises(DemoKeyRejected):
            RegistroFirmantes([firmante])
        with self.assertRaises(DemoKeyRejected):
            RegistroFirmantes([firmante], permitir_demo=False)
        with self.assertRaises(DemoKeyRejected):
            RegistroFirmantes.desde_dict({"firmantes": [{"id": "X", "rol": "notario_titular", "nombre": "x",
                                                         "clave_publica": demo.CLAVE_DEMO_PUBLICA.hex()}]})
        # Con permiso explícito (laboratorio) sí se admite.
        self.assertTrue(RegistroFirmantes([firmante], permitir_demo=True).permite_demo)
        self.assertTrue(demo.registro().permite_demo)

    def test_cli_rechaza_demo_en_produccion(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            (d / "reg.json").write_text(json.dumps(demo.registro().a_dict()))
            (d / "acta.json").write_text("{}")
            (d / "doc.bin").write_bytes(b"x")
            (d / "demo.key").write_text(demo.CLAVE_DEMO.hex())
            (d / "cuerpo.json").write_text("{}")
            ordenes = {
                "ejecutar": ["ejecutar", "--expediente", "e", "--alcance", "a", "--registro", str(d / "reg.json"),
                             "--sesiones", "s", "--sesion", "S", "--objetivo", "debida_diligencia_cliente",
                             "--salida", str(d / "out")],
                "exportar": ["exportar", "--acta", str(d / "acta.json"), "--registro", str(d / "reg.json"),
                             "--tipo", "ejecutivo", "--salida", str(d / "x.md")],
                "verificar-documento": ["verificar-documento", "--protocolo", str(d / "p.jsonl"),
                                        "--documento", str(d / "doc.bin"), "--registro", str(d / "reg.json")],
                "firmar (clave demo)": ["firmar", "--cuerpo", str(d / "cuerpo.json"), "--clave", str(d / "demo.key"),
                                        "--firmante", "NOT-PINEL", "--dominio", "sesion", "--salida", str(d / "f.json")],
            }
            for nombre, argv in ordenes.items():
                with self.subTest(orden=nombre):
                    err = io.StringIO()
                    with contextlib.redirect_stderr(err), contextlib.redirect_stdout(io.StringIO()):
                        codigo = cli.main(argv)
                    self.assertEqual(codigo, 2)
                    self.assertIn("DemoKeyRejected", err.getvalue())
            self.assertFalse((d / "x.md").exists())
            self.assertFalse((d / "f.json").exists())

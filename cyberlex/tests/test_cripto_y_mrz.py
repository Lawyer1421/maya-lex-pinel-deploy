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

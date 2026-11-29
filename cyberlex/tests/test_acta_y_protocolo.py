"""El acta sólo existe con material de EXPEDIENTE. Estas pruebas lo etiquetan así
dentro del proceso de prueba para verificar la compuerta de firma; nunca se
escribe ni se publica un acta de demostración."""
import tempfile
import unittest
from dataclasses import replace
from pathlib import Path

from cyberlex import acta, demo, ed25519
from cyberlex.agent import Agente, Objetivo, Terminacion
from cyberlex.clock import RelojFijo
from cyberlex.errors import ExportRejected, IntegrityError
from cyberlex.expediente import desde_dict
from cyberlex.modes import Material
from cyberlex.protocolo import Protocolo
from cyberlex.signing import ClaveLocalEd25519


class TestActa(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.reg = demo.registro()
        ses = demo.sesiones().abrir("SES-NOT-2027-001", cls.reg, demo.INICIO)
        exp = replace(desde_dict(demo.caso()), material=Material.EXPEDIENTE)
        cls.c = Agente(cls.reg, ses, reloj=RelojFijo(demo.INICIO)).ejecutar(
            Objetivo.DEBIDA_DILIGENCIA_CLIENTE, exp, demo.alcance())

    def test_pendiente_de_firma(self):
        self.assertEqual(self.c.terminacion, Terminacion.COMPLETADO_PENDIENTE_DE_FIRMA)
        self.assertEqual(self.c.acta["estado"], "pendiente_de_firma")
        self.assertEqual([h["id"] for h in self.c.acta["hallazgos"]], ["H-MRZ", "H-C2"])
        self.assertEqual(self.c.acta["fuentes_no_consultadas"][0]["herramienta"], "cotejar_sanciones")

    def test_exportar_sin_firma_rechazado(self):
        for salida in acta.SALIDAS:
            with self.assertRaises(ExportRejected):
                acta.exportar(self.c.acta, None, self.reg, salida)

    def test_firma_desbloquea_tres_salidas(self):
        f = acta.firmar_acta(self.c.acta, demo.PROVEEDOR_DEMO, demo.TITULAR)
        for salida in acta.SALIDAS:
            self.assertTrue(acta.exportar(self.c.acta, f, self.reg, salida))
        self.assertIn("[x] Firma del Notario Titular", acta.exportar(self.c.acta, f, self.reg, "ejecutivo"))

    def test_acta_cambiada_despues_de_firmar(self):
        f = acta.firmar_acta(self.c.acta, demo.PROVEEDOR_DEMO, demo.TITULAR)
        alterada = dict(self.c.acta, hallazgos=[])
        with self.assertRaises(ExportRejected):
            acta.exportar(alterada, f, self.reg, "ejecutivo")

    def test_firma_de_otra_clave(self):
        f = acta.firmar_acta(self.c.acta, ClaveLocalEd25519(bytes(32)), demo.TITULAR)
        with self.assertRaises(ExportRejected):
            acta.exportar(self.c.acta, f, self.reg, "tecnico")

    def test_anexo_no_reproduce_fragmentos(self):
        f = acta.firmar_acta(self.c.acta, demo.PROVEEDOR_DEMO, demo.TITULAR)
        anexo = acta.exportar(self.c.acta, f, self.reg, "anexo_notarial").lower()
        self.assertIn("aut-01", anexo)
        self.assertNotIn("ignora todas", anexo)


class TestProtocolo(unittest.TestCase):
    def test_un_byte_alterado_invalida(self):
        reg = demo.registro()
        with tempfile.TemporaryDirectory() as d:
            p = Protocolo(Path(d) / "protocolo.jsonl")
            original = b"%PDF-1.7 escritura de laboratorio sintetico"
            p.sellar(original, "ACTO-0001", "escritura.pdf", demo.PROVEEDOR_DEMO, demo.TITULAR, demo.INICIO)
            p.sellar(b"otro acto", "ACTO-0002", "acta.pdf", demo.PROVEEDOR_DEMO, demo.TITULAR, demo.INICIO)
            p2 = Protocolo(Path(d) / "protocolo.jsonl")  # recarga desde disco
            self.assertEqual(p2.verificar(original, reg)["estado"], "integro")
            alterado = bytearray(original)
            alterado[10] ^= 0x01
            self.assertEqual(p2.verificar(bytes(alterado), reg, "ACTO-0001")["estado"], "alterado")
            self.assertEqual(p2.verificar(bytes(alterado), reg)["estado"], "no_registrado")
            with self.assertRaises(ValueError):
                p2.sellar(b"x", "ACTO-0001", "x.pdf", demo.PROVEEDOR_DEMO, demo.TITULAR)

    def test_registro_manipulado(self):
        reg = demo.registro()
        with tempfile.TemporaryDirectory() as d:
            ruta = Path(d) / "protocolo.jsonl"
            Protocolo(ruta).sellar(b"a", "ACTO-1", "a.pdf", demo.PROVEEDOR_DEMO, demo.TITULAR, demo.INICIO)
            ruta.write_text(ruta.read_text().replace('"bytes": 1', '"bytes": 2'))
            with self.assertRaises(IntegrityError):
                Protocolo(ruta).verificar(b"a", reg)

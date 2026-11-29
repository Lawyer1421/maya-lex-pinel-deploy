"""Firma en dos tiempos a través de la frontera física de custodia.

El núcleo prepara la SolicitudFirma y aplica el SobreFirmado; la firma la hace
`cyberlex_signer` (archivo aislado o token PKCS#11 simulado). El acta proviene
de una corrida de laboratorio etiquetada como expediente sólo dentro de la
prueba, como en test_acta_y_protocolo.py; nunca se escribe fuera de un
directorio temporal.
"""
import contextlib
import hashlib
import io
import json
import os
import sys
import tempfile
import types
import unittest
from dataclasses import replace
from pathlib import Path
from unittest import mock

from cyberlex import cli, demo, ed25519
from cyberlex.acta import exportar, sha256_acta
from cyberlex.agent import Agente, Objetivo
from cyberlex.canon import mensaje_firmado, payload_hash
from cyberlex.clock import RelojFijo
from cyberlex.errors import FirmaRechazada, SolicitudInvalida
from cyberlex.expediente import desde_dict
from cyberlex.modes import Material, abrir_sesion
from cyberlex.signing import Firmante, RegistroFirmantes, verificar
from cyberlex import solicitudes as sol
from cyberlex_signer import AirGappedFileSigner, Pkcs11HardwareSigner, SignerError
from cyberlex_signer import cli as sign_cli

SECRETA = hashlib.sha256(b"cyberlex-prueba-titular-aislado").digest()
OTRA = hashlib.sha256(b"cyberlex-prueba-otra-clave").digest()
TIT = "NOT-T"


def _acta():
    ses = demo.sesiones().abrir("SES-NOT-2027-001", demo.registro(), demo.INICIO)
    exp = replace(desde_dict(demo.caso()), material=Material.EXPEDIENTE)
    c = Agente(demo.registro(), ses, reloj=RelojFijo(demo.INICIO)).ejecutar(
        Objetivo.DEBIDA_DILIGENCIA_CLIENTE, exp, demo.alcance())
    return c.acta


def _correr(argv):
    out, err = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        codigo = cli.main(argv)
    return codigo, out.getvalue() + err.getvalue()


class Base(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.acta = _acta()

    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.d = Path(self._tmp.name)
        self.clave = self._clave_archivo("titular.key", SECRETA)
        self.reg = RegistroFirmantes([Firmante(TIT, "notario_titular", "Titular", ed25519.public_key(SECRETA))])
        (self.d / "reg.json").write_text(json.dumps(self.reg.a_dict()))
        (self.d / "acta.json").write_text(json.dumps(self.acta, ensure_ascii=False))
        self.firmante = AirGappedFileSigner(self.clave)

    def tearDown(self):
        self._tmp.cleanup()

    def _clave_archivo(self, nombre, secreta, modo=0o600):
        p = self.d / nombre
        p.write_text(secreta.hex())
        os.chmod(p, modo)
        return p

    def p(self, nombre):
        return str(self.d / nombre)

    def leer(self, nombre):
        return json.loads((self.d / nombre).read_text(encoding="utf-8"))

    def escribir(self, nombre, d):
        (self.d / nombre).write_text(sol.a_json(d))


class TestFlujoActa(Base):
    def test_a_preparar_firmar_aplicar_exportar(self):
        """(a) preparar-firma-acta → AirGappedFileSigner → aplicar-firma-acta → exportar."""
        codigo, _ = _correr(["preparar-firma-acta", "--acta", self.p("acta.json"), "--firmante", TIT,
                             "--salida", self.p("solicitud.json")])
        self.assertEqual(codigo, 0)
        solicitud = self.leer("solicitud.json")
        self.assertEqual(sorted(solicitud), sorted(sol.CAMPOS_SOLICITUD))
        self.assertEqual(solicitud["cuerpo_o_hash"], sha256_acta(self.acta))

        # --- frontera: lo único que cruza es solicitud.json → sobre.json ---
        sobre = self.firmante.firmar_solicitud(solicitud)
        self.assertEqual(sorted(sobre), sorted(sol.CAMPOS_SOBRE))
        self.assertEqual(sobre["modo_custodia"], "air_gapped_file")
        self.escribir("sobre.json", sobre)

        codigo, salida = _correr(["aplicar-firma-acta", "--acta", self.p("acta.json"), "--solicitud",
                                  self.p("solicitud.json"), "--sobre", self.p("sobre.json"),
                                  "--registro", self.p("reg.json"), "--salida", self.p("firma.json")])
        self.assertEqual(codigo, 0, salida)
        for tipo in ("ejecutivo", "tecnico", "anexo_notarial"):
            codigo, salida = _correr(["exportar", "--acta", self.p("acta.json"), "--firma", self.p("firma.json"),
                                      "--registro", self.p("reg.json"), "--tipo", tipo, "--salida", self.p(f"{tipo}.out")])
            self.assertEqual(codigo, 0, salida)
        self.assertIn("[x] Firma del Notario Titular", (self.d / "ejecutivo.out").read_text())

    def test_cyberlex_sign_cli(self):
        s = sol.preparar_firma_acta(self.acta, TIT)
        self.escribir("solicitud.json", s)
        err = io.StringIO()
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(err):
            codigo = sign_cli.main(["firmar-solicitud", "--solicitud", self.p("solicitud.json"), "--salida",
                                    self.p("sobre.json"), "--clave", str(self.clave), "--si"])
        self.assertEqual(codigo, 0, err.getvalue())
        self.assertIn("ACTA", err.getvalue())  # el resumen se muestra antes de firmar
        firma = sol.aplicar_firma_acta(self.acta, s, self.leer("sobre.json"), self.reg)
        self.assertTrue(exportar(self.acta, firma, self.reg, "ejecutivo"))

    def test_cyberlex_sign_exige_confirmacion(self):
        self.escribir("solicitud.json", sol.preparar_firma_acta(self.acta, TIT))
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()), \
                mock.patch.object(sys, "stdin", io.StringIO("")):
            codigo = sign_cli.main(["firmar-solicitud", "--solicitud", self.p("solicitud.json"), "--salida",
                                    self.p("sobre.json"), "--clave", str(self.clave)])
        self.assertEqual(codigo, 2)
        self.assertFalse((self.d / "sobre.json").exists())

    def test_exportar_publica(self):
        with contextlib.redirect_stdout(io.StringIO()):
            codigo = sign_cli.main(["exportar-publica", "--id", TIT, "--nombre", "Titular", "--salida",
                                    self.p("pub.json"), "--clave", str(self.clave)])
        self.assertEqual(codigo, 0)
        self.assertEqual(self.leer("pub.json")["clave_publica"], ed25519.public_key(SECRETA).hex())
        self.assertNotIn(SECRETA.hex(), (self.d / "pub.json").read_text())


class TestRechazos(Base):
    """(b) El sobre no corresponde: otro request_id, otro dominio o acta alterada."""

    def setUp(self):
        super().setUp()
        self.solicitud = sol.preparar_firma_acta(self.acta, TIT)
        self.sobre = self.firmante.firmar_solicitud(self.solicitud)

    def rechaza(self, acta, solicitud, sobre, fragmento):
        with self.assertRaises(FirmaRechazada) as cm:
            sol.aplicar_firma_acta(acta, solicitud, sobre, self.reg)
        self.assertIn(fragmento, str(cm.exception))

    def test_otro_request_id(self):
        otra = sol.preparar_firma_acta(self.acta, TIT)  # mismo acta, otra solicitud
        self.assertNotEqual(otra["request_id"], self.solicitud["request_id"])
        self.rechaza(self.acta, self.solicitud, self.firmante.firmar_solicitud(otra), "request_id")

    def test_otro_dominio(self):
        h = sha256_acta(self.acta)
        sello = sol.nueva_solicitud("PROTOCOLO", TIT, h, request_id=self.solicitud["request_id"])
        sobre_protocolo = self.firmante.firmar_solicitud(sello)
        self.rechaza(self.acta, self.solicitud, sobre_protocolo, "dominio PROTOCOLO")
        # Reetiquetar el sobre como ACTA no sirve: la firma cubre el prefijo PROTOCOLO.
        self.rechaza(self.acta, self.solicitud, dict(sobre_protocolo, dominio="ACTA"), "no verifica")

    def test_acta_alterada_entre_preparar_y_aplicar(self):
        alterada = dict(self.acta, hallazgos=[])
        self.rechaza(alterada, self.solicitud, self.sobre, "cambió entre preparar y aplicar")

    def test_solicitud_alterada(self):
        manipulada = dict(self.solicitud, cuerpo_o_hash="0" * 64)
        with self.assertRaises(SolicitudInvalida):
            sol.aplicar_firma_acta(self.acta, manipulada, self.sobre, self.reg)

    def test_firma_manipulada(self):
        firma = bytearray(bytes.fromhex(self.sobre["firma_hex"]))
        firma[0] ^= 1
        self.rechaza(self.acta, self.solicitud, dict(self.sobre, firma_hex=firma.hex()), "no verifica")

    def test_clave_no_registrada(self):
        otro = AirGappedFileSigner(self._clave_archivo("otra.key", OTRA))
        self.rechaza(self.acta, self.solicitud, otro.firmar_solicitud(self.solicitud), "no es la registrada")

    def test_clave_demo_rechazo_absoluto(self):
        payload = payload_hash(sha256_acta(self.acta))
        sobre_demo = dict(self.sobre, clave_publica_hex=demo.CLAVE_DEMO_PUBLICA.hex(),
                          firma_hex=demo.PROVEEDOR_DEMO.sign_domain("ACTA", payload).hex())
        self.rechaza(self.acta, self.solicitud, sobre_demo, "DEMOSTRACIÓN")
        # Ni siquiera un registro de laboratorio la hace pasar.
        with self.assertRaises(FirmaRechazada):
            sol.aplicar_firma_acta(self.acta, dict(self.solicitud, firmante_id=demo.TITULAR),
                                   dict(sobre_demo, firmante_id=demo.TITULAR), demo.registro())

    def test_campos_extra_en_sobre(self):
        with self.assertRaises(SolicitudInvalida):
            sol.aplicar_firma_acta(self.acta, self.solicitud, dict(self.sobre, nota="x"), self.reg)

    def test_cli_rechazo_no_escribe_salida(self):
        self.escribir("solicitud.json", self.solicitud)
        self.escribir("sobre.json", self.firmante.firmar_solicitud(sol.preparar_firma_acta(self.acta, TIT)))
        codigo, salida = _correr(["aplicar-firma-acta", "--acta", self.p("acta.json"), "--solicitud",
                                  self.p("solicitud.json"), "--sobre", self.p("sobre.json"),
                                  "--registro", self.p("reg.json"), "--salida", self.p("firma.json")])
        self.assertEqual(codigo, 2)
        self.assertIn("FirmaRechazada", salida)
        self.assertFalse((self.d / "firma.json").exists())


class TestErroresDeEntrada(Base):
    def test_archivos_ausentes_o_json_invalido_no_dan_traza(self):
        (self.d / "roto.json").write_text("{no es json")
        for argv in (["aplicar-firma-acta", "--acta", self.p("no-existe.json"), "--solicitud", self.p("x"),
                      "--sobre", self.p("y"), "--registro", self.p("reg.json"), "--salida", self.p("f.json")],
                     ["exportar", "--acta", self.p("acta.json"), "--registro", self.p("roto.json"),
                      "--tipo", "ejecutivo", "--salida", self.p("e.md")]):
            with self.subTest(orden=argv[0]):
                codigo, salida = _correr(argv)
                self.assertEqual(codigo, 2)
                self.assertNotIn("Traceback", salida)


class TestSesionAlcanceYSello(Base):
    def test_sesion_en_dos_tiempos(self):
        cuerpo = {"session_id": "SES-T-1", "mode": "notarial", "holder_id": TIT, "role": "notario_titular",
                  "case_ref": "EXP-2027-001", "issued_at": "2027-01-01T00:00:00Z", "expires_at": "2027-01-02T00:00:00Z"}
        (self.d / "cuerpo.json").write_text(json.dumps(cuerpo))
        self.assertEqual(_correr(["preparar-firma", "--cuerpo", self.p("cuerpo.json"), "--dominio", "sesion",
                                  "--firmante", TIT, "--salida", self.p("sol.json")])[0], 0)
        self.escribir("sobre.json", self.firmante.firmar_solicitud(self.leer("sol.json")))
        codigo, salida = _correr(["aplicar-firma", "--solicitud", self.p("sol.json"), "--sobre", self.p("sobre.json"),
                                  "--registro", self.p("reg.json"), "--salida", self.p("sesion.json")])
        self.assertEqual(codigo, 0, salida)
        art = self.leer("sesion.json")
        self.assertIsNotNone(verificar(art, self.reg, ("notario_titular",), dominio="SESSION"))
        self.assertIsNone(verificar(art, self.reg, ("notario_titular",), dominio="SCOPE"))
        self.assertEqual(abrir_sesion(art, self.reg, demo.INICIO).session_id, "SES-T-1")

    def test_sello_en_dos_tiempos(self):
        (self.d / "esc.pdf").write_bytes(b"%PDF escritura de prueba")
        base = ["--protocolo", self.p("prot.jsonl"), "--documento", self.p("esc.pdf"), "--acto", "ESC-1"]
        self.assertEqual(_correr(["preparar-sellar", *base, "--firmante", TIT, "--salida", self.p("sol.json")])[0], 0)
        self.escribir("sobre.json", self.firmante.firmar_solicitud(self.leer("sol.json")))
        codigo, salida = _correr(["aplicar-sellar", *base, "--solicitud", self.p("sol.json"), "--sobre",
                                  self.p("sobre.json"), "--registro", self.p("reg.json"), "--salida", self.p("recibo.json")])
        self.assertEqual(codigo, 0, salida)
        self.assertEqual(self.leer("recibo.json")["modo_custodia"], "air_gapped_file")
        codigo, salida = _correr(["verificar-documento", "--protocolo", self.p("prot.jsonl"), "--documento",
                                  self.p("esc.pdf"), "--registro", self.p("reg.json")])
        self.assertEqual(codigo, 0)
        self.assertIn('"integro"', salida)

    def test_sello_documento_cambiado(self):
        (self.d / "esc.pdf").write_bytes(b"%PDF original")
        from cyberlex.protocolo import Protocolo
        s = sol.preparar_sellar(Protocolo(self.d / "prot.jsonl"), b"%PDF original", "ESC-1", "esc.pdf", TIT)
        sobre = self.firmante.firmar_solicitud(s)
        with self.assertRaises(FirmaRechazada):
            sol.aplicar_sellar(Protocolo(self.d / "prot.jsonl"), b"%PDF alterado", "ESC-1", "esc.pdf", s, sobre, self.reg)
        self.assertFalse((self.d / "prot.jsonl").exists())


class TestAirGapped(Base):
    def test_permisos(self):
        abierta = self._clave_archivo("abierta.key", SECRETA, 0o644)
        with self.assertRaises(SignerError):
            AirGappedFileSigner(abierta)
        self.assertEqual(AirGappedFileSigner(abierta, exigir_permisos_600=False).public_key_bytes(),
                         ed25519.public_key(SECRETA))

    def test_enlace_simbolico(self):
        enlace = self.d / "enlace.key"
        enlace.symlink_to(self.clave)
        with self.assertRaises(SignerError):
            AirGappedFileSigner(enlace)

    def test_clave_demo_no_se_carga(self):
        with self.assertRaises(SignerError):
            AirGappedFileSigner(self._clave_archivo("demo.key", demo.CLAVE_DEMO))

    def test_no_expone_la_secreta(self):
        self.assertNotIn(SECRETA.hex(), repr(self.firmante))


# ---- (c) PKCS#11 simulado ------------------------------------------------------

def _modulo_pkcs11_falso(secreta: bytes, ec_point_der: bool = True):
    """Doble de python-pkcs11: registra el mecanismo y firma con Ed25519 puro."""
    m = types.ModuleType("pkcs11")
    m.ObjectClass = types.SimpleNamespace(PUBLIC_KEY="CKO_PUBLIC_KEY", PRIVATE_KEY="CKO_PRIVATE_KEY")
    m.Attribute = types.SimpleNamespace(EC_POINT="CKA_EC_POINT")
    m.Mechanism = types.SimpleNamespace(EDDSA="CKM_EDDSA", ECDSA="CKM_ECDSA")
    m.llamadas = []
    publica = ed25519.public_key(secreta)

    class Clave:
        def __init__(self, clase, etiqueta):
            self.clase, self.etiqueta = clase, etiqueta

        def __getitem__(self, atributo):
            assert self.clase == m.ObjectClass.PUBLIC_KEY and atributo == m.Attribute.EC_POINT
            return (b"\x04\x20" + publica) if ec_point_der else publica

        def sign(self, datos, mechanism=None):
            assert self.clase == m.ObjectClass.PRIVATE_KEY
            m.llamadas.append({"mecanismo": mechanism, "datos": bytes(datos), "etiqueta": self.etiqueta})
            return ed25519.sign(secreta, bytes(datos))

    class Sesion:
        def __enter__(self):
            return self

        def __exit__(self, *exc):
            return False

        def get_key(self, object_class=None, label=None):
            return Clave(object_class, label)

    class Token:
        def open(self, user_pin=None):
            m.llamadas.append({"pin": user_pin})
            return Sesion()

    class Lib:
        def __init__(self, ruta):
            m.llamadas.append({"modulo": ruta})

        def get_token(self, token_label=None):
            m.llamadas.append({"token": token_label})
            return Token()

    m.lib = Lib
    return m


class TestPkcs11(Base):
    def test_c_firma_con_mecanismo_eddsa_y_sobre_valido(self):
        """(c) Mechanism.EDDSA sobre el mensaje con dominio; el núcleo acepta el sobre."""
        for der in (True, False):
            with self.subTest(ec_point_der=der):
                falso = _modulo_pkcs11_falso(SECRETA, ec_point_der=der)
                with mock.patch.dict(sys.modules, {"pkcs11": falso}):
                    hw = Pkcs11HardwareSigner("/usr/lib/softhsm/libsofthsm2.so", "NOTARIA", "1234", "titular-ed25519")
                    solicitud = sol.preparar_firma_acta(self.acta, TIT)
                    sobre = hw.firmar_solicitud(solicitud)
                firmas = [x for x in falso.llamadas if "mecanismo" in x]
                self.assertEqual(len(firmas), 1)
                self.assertEqual(firmas[0]["mecanismo"], falso.Mechanism.EDDSA)
                self.assertEqual(firmas[0]["etiqueta"], "titular-ed25519")
                self.assertEqual(firmas[0]["datos"], mensaje_firmado("ACTA", payload_hash(sha256_acta(self.acta))))
                self.assertIn({"pin": "1234"}, falso.llamadas)
                self.assertEqual(sobre["modo_custodia"], "pkcs11_hardware")
                firma = sol.aplicar_firma_acta(self.acta, solicitud, sobre, self.reg)
                self.assertEqual(firma["modo_custodia"], "pkcs11_hardware")
                self.assertTrue(exportar(self.acta, firma, self.reg, "anexo_notarial"))

    def test_token_con_otra_clave_no_pasa_el_nucleo(self):
        solicitud = sol.preparar_firma_acta(self.acta, TIT)
        with mock.patch.dict(sys.modules, {"pkcs11": _modulo_pkcs11_falso(OTRA)}):
            sobre = Pkcs11HardwareSigner("m.so", "T", "0", "k").firmar_solicitud(solicitud)
        with self.assertRaises(FirmaRechazada) as cm:
            sol.aplicar_firma_acta(self.acta, solicitud, sobre, self.reg)
        self.assertIn("no es la registrada", str(cm.exception))

    def test_importacion_diferida(self):
        hw = Pkcs11HardwareSigner("m.so", "T", "pin-secreto-9876", "k")  # construir no importa pkcs11
        with mock.patch.dict(sys.modules, {"pkcs11": None}):
            with self.assertRaises(SignerError) as cm:
                hw.public_key_bytes()
        self.assertIn("pip install", str(cm.exception))
        self.assertNotIn("pin-secreto-9876", repr(hw))

"""(c) Puente RFC 3161: TimeStampReq DER y validación de respuesta, sin red real."""
import hashlib
import unittest
from unittest import mock

from cyberlex._verificador_autonomo import OID_SHA256, der_elementos, der_leer, estado_tsr
from cyberlex_signer import tsa
from cyberlex_signer.tsa import TsaError, construir_tsq, entero, tlv

OID_SIGNED_DATA = bytes.fromhex("2a864886f70d010702")       # 1.2.840.113549.1.7.2
OID_TSTINFO = bytes.fromhex("2a864886f70d0109100104")       # 1.2.840.113549.1.9.16.1.4
OID_POLITICA = bytes.fromhex("2b0601040182c43c0101")


def tsr_falso(digest: bytes, nonce: int, estado: int = 0) -> bytes:
    """TimeStampResp mínimo con la forma de RFC 3161 (sin firma CMS real)."""
    imprint = tlv(0x30, tlv(0x30, tlv(0x06, OID_SHA256) + b"\x05\x00") + tlv(0x04, digest))
    tstinfo = tlv(0x30, entero(1) + tlv(0x06, OID_POLITICA) + imprint + entero(424242)
                  + tlv(0x18, b"20270101150000Z") + entero(nonce))
    encap = tlv(0x30, tlv(0x06, OID_TSTINFO) + tlv(0xA0, tlv(0x04, tstinfo)))
    signed = tlv(0x30, entero(3) + tlv(0x31, b"") + encap + tlv(0x31, b""))
    token = tlv(0x30, tlv(0x06, OID_SIGNED_DATA) + tlv(0xA0, signed))
    return tlv(0x30, tlv(0x30, entero(estado)) + (token if estado in (0, 1) else b""))


class RespuestaFalsa:
    def __init__(self, cuerpo):
        self.cuerpo = cuerpo

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def read(self, n=-1):
        return self.cuerpo


class TestTimeStampReq(unittest.TestCase):
    def test_estructura_der(self):
        digest = hashlib.sha256(b"acta.firmada.json").digest()
        der = construir_tsq(digest, nonce=0x8000000000000001)
        tag, cuerpo, fin = der_leer(der)
        self.assertEqual((tag, fin), (0x30, len(der)))
        version, imprint, nonce, cert_req = der_elementos(cuerpo)
        self.assertEqual(version, (0x02, b"\x01"))
        alg, huella = der_elementos(imprint[1])
        self.assertEqual(der_elementos(alg[1]), [(0x06, OID_SHA256), (0x05, b"")])
        self.assertEqual(huella, (0x04, digest))
        self.assertEqual(nonce, (0x02, b"\x00\x80\x00\x00\x00\x00\x00\x00\x01"))  # 0x00 inicial: entero positivo
        self.assertEqual(cert_req, (0x01, b"\xff"))
        info = tsa.analizar_tsq(der)
        self.assertEqual((info["digest"], info["nonce"], info["cert_req"]), (digest, 0x8000000000000001, True))
        self.assertTrue(info["parametros_nulos"])

    def test_oid_sha256(self):
        self.assertEqual(OID_SHA256.hex(), "608648016503040201")

    def test_longitudes_largas(self):
        self.assertEqual(tlv(0x04, b"x" * 200)[:3], b"\x04\x81\xc8")
        self.assertEqual(tlv(0x04, b"x" * 300)[:4], b"\x04\x82\x01\x2c")

    def test_digest_invalido(self):
        with self.assertRaises(ValueError):
            construir_tsq(b"corto", 1)


class TestSolicitud(unittest.TestCase):
    def _abrir(self, responder):
        capturado = {}

        def abrir(req, timeout=None):
            capturado["req"], capturado["timeout"] = req, timeout
            info = tsa.analizar_tsq(req.data)
            return RespuestaFalsa(responder(info))
        return abrir, capturado

    def test_flujo_sin_red(self):
        datos = b'{"acta": {}, "firma": {}}\n'
        abrir, cap = self._abrir(lambda i: tsr_falso(i["digest"], i["nonce"]))
        tsr = tsa.solicitar_tsr(datos, "https://tsa.ejemplo.invalid/tsr", abrir=abrir)
        req = cap["req"]
        self.assertEqual(req.get_method(), "POST")
        self.assertEqual(req.get_header("Content-type"), "application/timestamp-query")
        self.assertEqual(tsa.analizar_tsq(req.data)["digest"], hashlib.sha256(datos).digest())
        self.assertEqual(estado_tsr(tsr), 0)

    def test_rechazos(self):
        datos = b"x"
        casos = {
            "huella ajena": lambda i: tsr_falso(b"\x00" * 32, i["nonce"]),
            "nonce ajeno": lambda i: tsr_falso(i["digest"], i["nonce"] + 1),
            "rechazada": lambda i: tsr_falso(i["digest"], i["nonce"], estado=2),
            "no DER": lambda i: b"<html>error</html>",
        }
        for nombre, responder in casos.items():
            with self.subTest(caso=nombre):
                abrir, _ = self._abrir(responder)
                with self.assertRaises(TsaError):
                    tsa.solicitar_tsr(datos, "https://tsa.ejemplo.invalid/tsr", abrir=abrir)

    def test_solo_http(self):
        with self.assertRaises(TsaError):
            tsa.solicitar_tsr(b"x", "file:///etc/passwd", abrir=mock.Mock())

    def test_cli_solicitar_tsr(self):
        import contextlib
        import io
        import tempfile
        from pathlib import Path
        from cyberlex_signer import cli as sign_cli
        abrir, _ = self._abrir(lambda i: tsr_falso(i["digest"], i["nonce"]))
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / "acta.firmada.json").write_bytes(b"{}\n")
            with mock.patch("urllib.request.urlopen", abrir), contextlib.redirect_stdout(io.StringIO()):
                codigo = sign_cli.main(["solicitar-tsr", "--archivo", str(Path(d) / "acta.firmada.json"),
                                        "--tsa-url", "https://tsa.ejemplo.invalid", "--salida", str(Path(d) / "t.tsr")])
            self.assertEqual(codigo, 0)
            self.assertEqual(estado_tsr((Path(d) / "t.tsr").read_bytes()), 0)

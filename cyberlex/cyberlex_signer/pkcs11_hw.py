"""Firmante con la clave Ed25519 dentro de un token o HSM PKCS#11.

La clave privada nunca sale del dispositivo: se le entrega el mensaje con
prefijo de dominio y se recibe la firma (PureEdDSA, CKM_EDDSA).
`python-pkcs11` se importa de forma diferida: instalar sólo si se usa esta
clase (`pip install 'cyberlex[pkcs11]'`).
"""
from cyberlex.canon import mensaje_firmado

from .base import SignerError, firmar_solicitud


def _punto_ed25519(ec_point) -> bytes:
    """CKA_EC_POINT de Ed25519: 32 bytes crudos u OCTET STRING DER (04 20 ‖ 32 bytes)."""
    b = bytes(ec_point)
    if len(b) == 32:
        return b
    if len(b) == 34 and b[0] == 0x04 and b[1] == 0x20:
        return b[2:]
    raise SignerError("CKA_EC_POINT no corresponde a una clave pública Ed25519")


class Pkcs11HardwareSigner:
    MODO = "pkcs11_hardware"

    def __init__(self, modulo_pkcs11: str, etiqueta_token: str, pin: str, etiqueta_clave: str):
        self.modulo_pkcs11 = modulo_pkcs11
        self.etiqueta_token = etiqueta_token
        self.etiqueta_clave = etiqueta_clave
        self.__pin = pin
        self._publica = None

    @staticmethod
    def _pkcs11():
        try:
            import pkcs11  # importación diferida: dependencia opcional
        except ImportError:
            raise SignerError("falta python-pkcs11; instale con: pip install 'cyberlex[pkcs11]'") from None
        return pkcs11

    def _abrir(self):
        p = self._pkcs11()
        token = p.lib(self.modulo_pkcs11).get_token(token_label=self.etiqueta_token)
        return p, token.open(user_pin=self.__pin)

    def public_key_bytes(self) -> bytes:
        if self._publica is None:
            p, sesion = self._abrir()
            with sesion as s:
                pub = s.get_key(object_class=p.ObjectClass.PUBLIC_KEY, label=self.etiqueta_clave)
                self._publica = _punto_ed25519(pub[p.Attribute.EC_POINT])
        return self._publica

    def sign_domain(self, dominio: str, payload_bytes: bytes) -> bytes:
        mensaje = mensaje_firmado(dominio, payload_bytes)  # ValueError si el dominio no existe
        p, sesion = self._abrir()
        with sesion as s:
            priv = s.get_key(object_class=p.ObjectClass.PRIVATE_KEY, label=self.etiqueta_clave)
            firma = bytes(priv.sign(mensaje, mechanism=p.Mechanism.EDDSA))
        if len(firma) != 64:
            raise SignerError("el token devolvió una firma Ed25519 de longitud inválida")
        return firma

    def firmar_solicitud(self, solicitud: dict) -> dict:
        return firmar_solicitud(self, solicitud, self.MODO)

    def __repr__(self) -> str:
        return f"Pkcs11HardwareSigner(token={self.etiqueta_token!r}, clave={self.etiqueta_clave!r})"

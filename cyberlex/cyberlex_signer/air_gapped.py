"""Firmante con la clave en un medio extraíble, usado en un equipo sin red."""
import os
import stat
from pathlib import Path

from cyberlex import ed25519
from cyberlex.canon import mensaje_firmado
from cyberlex.signing import es_clave_demo

from .base import SignerError, firmar_solicitud


class AirGappedFileSigner:
    """SignerProvider con clave Ed25519 en archivo (hex de 32 bytes, como `cyberlex generar-clave`).

    Con `exigir_permisos_600=True` (por defecto) exige en POSIX: archivo regular,
    no enlace simbólico, del usuario actual y con permisos exactamente 0600.
    Fuera de POSIX no hay forma portable de comprobarlo: hay que pasar
    `exigir_permisos_600=False` conscientemente (también útil en pruebas).
    """

    MODO = "air_gapped_file"

    def __init__(self, ruta_clave: Path, exigir_permisos_600: bool = True):
        ruta = Path(ruta_clave)
        if ruta.is_symlink():
            raise SignerError("la clave no puede ser un enlace simbólico")
        if not ruta.is_file():
            raise SignerError(f"no existe el archivo de clave: {ruta}")
        if exigir_permisos_600:
            if os.name != "posix":
                raise SignerError("no se pueden verificar permisos 0600 fuera de POSIX; "
                                  "use exigir_permisos_600=False de forma consciente")
            st = ruta.stat()
            modo = stat.S_IMODE(st.st_mode)
            if modo != 0o600:
                raise SignerError(f"la clave debe tener permisos 0600 (tiene {oct(modo)})")
            if st.st_uid != os.getuid():
                raise SignerError("la clave pertenece a otro usuario")
        try:
            secreta = bytes.fromhex(ruta.read_text(encoding="ascii").strip())
        except (ValueError, UnicodeDecodeError):
            raise SignerError("el archivo de clave no contiene hexadecimal válido") from None
        if len(secreta) != 32:
            raise SignerError("la clave secreta Ed25519 debe tener 32 bytes")
        self.__secreta = secreta
        self.__publica = ed25519.public_key(secreta)
        if es_clave_demo(self.__publica):
            raise SignerError("la clave de DEMOSTRACIÓN no se carga en el firmante")

    def public_key_bytes(self) -> bytes:
        return self.__publica

    def sign_domain(self, dominio: str, payload_bytes: bytes) -> bytes:
        return ed25519.sign(self.__secreta, mensaje_firmado(dominio, payload_bytes))

    def firmar_solicitud(self, solicitud: dict) -> dict:
        return firmar_solicitud(self, solicitud, self.MODO)

    def __repr__(self) -> str:
        return f"AirGappedFileSigner(publica={self.__publica.hex()[:16]}…)"

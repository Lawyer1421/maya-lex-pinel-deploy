"""cyberlex_signer · el lado de la firma, fuera del núcleo del agente.

Corre en el equipo aislado del Notario Titular (o con su token PKCS#11). Recibe
una SolicitudFirma emitida por `cyberlex preparar-*`, la valida, la firma con
separación de dominio y devuelve un SobreFirmado para `cyberlex aplicar-*`.

Dependencia en un solo sentido: este paquete usa el núcleo `cyberlex` (esquema,
serialización canónica, Ed25519 puro); el núcleo nunca importa este paquete.
`python-pkcs11` es opcional y sólo se importa al usar Pkcs11HardwareSigner.
"""
from .air_gapped import AirGappedFileSigner
from .base import SignerError, firmar_solicitud, resumen_solicitud
from .pkcs11_hw import Pkcs11HardwareSigner

__all__ = ["AirGappedFileSigner", "Pkcs11HardwareSigner", "SignerError", "firmar_solicitud", "resumen_solicitud"]

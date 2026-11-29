"""Cadena de custodia de la evidencia aportada (ISO/IEC 27037:2012, RFC 3227).

También declara el contrato `SignerProvider`, que separa la GENERACIÓN de firmas
del núcleo. En ejecución, el núcleo (agente, compuertas, custodia, exportación)
es VERIFY-ONLY: sólo recibe claves públicas del registro de firmantes y nunca
toca material secreto. Quien firma (la estación del Notario Titular) entrega un
objeto que cumple este contrato; hoy `signing.ClaveLocalEd25519`, mañana un
token físico o un HSM, sin que el núcleo cambie.
"""
from typing import Protocol, runtime_checkable

from .canon import sha256_obj
from .audit import GENESIS

MARCOS = ("ISO-27037", "RFC-3227")
RETENCION_ANIOS = 5


@runtime_checkable
class SignerProvider(Protocol):
    """Contrato estructural de un firmante Ed25519 con separación de dominio.

    - `public_key_bytes()` devuelve los 32 bytes de la clave pública, que deben
      coincidir con la registrada en `RegistroFirmantes`.
    - `sign_domain(dominio, payload_bytes)` firma EXACTAMENTE
      `canon.mensaje_firmado(dominio, payload_bytes)` y devuelve 64 bytes.
      `dominio` ∈ canon.DOMINIOS (SESSION, SCOPE, ACTA, PROTOCOLO); un dominio
      desconocido debe lanzar ValueError. El proveedor nunca firma bytes crudos
      sin dominio.

    El núcleo no instancia proveedores ni lee claves secretas: sólo los
    subcomandos del titular (`firmar`, `firmar-acta`, `sellar`) los reciben.
    """

    def public_key_bytes(self) -> bytes: ...

    def sign_domain(self, dominio: str, payload_bytes: bytes) -> bytes: ...


class Custodia:
    def __init__(self):
        self.evidencias = []
        self.asientos = []

    @property
    def cabeza(self) -> str:
        return self.asientos[-1]["hash"] if self.asientos else GENESIS

    def adquirir(self, doc, responsable: str, ts: str) -> dict:
        ev = {"id": f"EV-{len(self.evidencias) + 1:03d}", "documento": doc.id, "origen": doc.origen,
              "sha256": doc.sha256, "adquirido": ts, "responsable": responsable}
        self.evidencias.append(ev)
        asiento = {"seq": len(self.asientos) + 1, "accion": "adquisicion", "evidencia": ev["id"],
                   "sha256": ev["sha256"], "ts": ts, "prev": self.cabeza}
        asiento["hash"] = sha256_obj(asiento)
        self.asientos.append(asiento)
        return ev

    def verificar(self, documentos) -> bool:
        por_id = {d.id: d for d in documentos}
        prev = GENESIS
        for a in self.asientos:
            cuerpo = {k: v for k, v in a.items() if k != "hash"}
            if a["prev"] != prev or sha256_obj(cuerpo) != a["hash"]:
                return False
            prev = a["hash"]
        return all(e["documento"] in por_id and por_id[e["documento"]].sha256 == e["sha256"]
                   for e in self.evidencias)

    def a_dict(self, documentos) -> dict:
        return {"evidencias": list(self.evidencias), "asientos": list(self.asientos), "cabeza": self.cabeza,
                "integridad": self.verificar(documentos), "marco": list(MARCOS),
                "retencion_anios": RETENCION_ANIOS}

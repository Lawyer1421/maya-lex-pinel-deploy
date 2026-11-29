"""Insumos firmados con una clave de PRUEBA (no la demo) para paquetes .clex."""
import hashlib
from dataclasses import replace

from cyberlex import acta as acta_mod, demo
from cyberlex.agent import Agente, Objetivo
from cyberlex.clock import RelojFijo
from cyberlex.expediente import desde_dict
from cyberlex.modes import Material
from cyberlex.signing import ClaveLocalEd25519, Firmante, RegistroFirmantes, firmar

SECRETA = hashlib.sha256(b"cyberlex-prueba-paquete-titular").digest()
AJENA = hashlib.sha256(b"cyberlex-prueba-paquete-ajeno").digest()
TIT = "NOT-T"


def insumos():
    """(acta, firma, sesion, alcance, registro) coherentes para LAB-2027-001."""
    ses = demo.sesiones().abrir("SES-NOT-2027-001", demo.registro(), demo.INICIO)
    exp = replace(desde_dict(demo.caso()), material=Material.EXPEDIENTE)
    acta = Agente(demo.registro(), ses, reloj=RelojFijo(demo.INICIO)).ejecutar(
        Objetivo.DEBIDA_DILIGENCIA_CLIENTE, exp, demo.alcance()).acta
    p = ClaveLocalEd25519(SECRETA)
    sesion = firmar({"session_id": "SES-NOT-2027-001", "mode": "notarial", "holder_id": TIT, "role": "notario_titular",
                     "case_ref": "LAB-2027-001", "issued_at": "2027-01-01T00:00:00Z",
                     "expires_at": "2027-01-02T00:00:00Z"}, p, TIT, dominio="SESSION")
    alcance = firmar({"id": "ALC-2027-001", "expediente": "LAB-2027-001", "proposito": "debida_diligencia",
                      "acciones": ["consulta_registral", "cotejo_listas", "custodia", "tratamiento_datos",
                                   "verificacion_documental"],
                      "base_juridica": "Base de prueba", "consentimiento_informado": True,
                      "vigente_desde": "2027-01-01", "vigente_hasta": "2027-01-31"}, p, TIT, dominio="SCOPE")
    firma = acta_mod.firmar_acta(acta, p, TIT)
    registro = RegistroFirmantes([
        Firmante(TIT, "notario_titular", "Titular de prueba", p.public_key_bytes()),
        Firmante("AJENO", "notario_titular", "No firmó nada", ClaveLocalEd25519(AJENA).public_key_bytes()),
    ])
    return acta, firma, sesion, alcance, registro

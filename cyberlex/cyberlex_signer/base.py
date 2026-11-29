"""Pasos comunes a todo firmante: validar la solicitud, firmar, autoverificar, emitir el sobre."""
from cyberlex import ed25519
from cyberlex.canon import mensaje_firmado
from cyberlex.signing import es_clave_demo
from cyberlex.solicitudes import MODOS_CUSTODIA, VERSION_SOBRE, payload_de, validar_solicitud, validar_sobre


class SignerError(Exception):
    """El firmante no puede o no debe firmar."""


def resumen_solicitud(solicitud: dict) -> str:
    """Lo que el titular debe leer ANTES de firmar."""
    s = validar_solicitud(solicitud)
    lineas = [f"Solicitud {s['request_id']} emitida {s['emitido_en']}",
              f"Dominio: {s['dominio']} · Firmante: {s['firmante_id']}",
              f"payload_sha256: {s['payload_sha256']}"]
    if isinstance(s["cuerpo_o_hash"], dict):
        for k in sorted(s["cuerpo_o_hash"]):
            lineas.append(f"  {k}: {s['cuerpo_o_hash'][k]}")
    else:
        lineas.append(f"  hash firmado: {s['cuerpo_o_hash']}")
    return "\n".join(lineas)


def firmar_solicitud(proveedor, solicitud: dict, modo_custodia: str) -> dict:
    """Firma una SolicitudFirma con un SignerProvider y devuelve el SobreFirmado validado."""
    if modo_custodia not in MODOS_CUSTODIA:
        raise SignerError(f"modo_custodia desconocido: {modo_custodia!r}")
    s = validar_solicitud(solicitud)  # recalcula payload_sha256 desde cuerpo_o_hash
    clave = bytes(proveedor.public_key_bytes())
    if len(clave) != 32:
        raise SignerError("la clave pública del firmante no tiene 32 bytes")
    if es_clave_demo(clave):
        raise SignerError("la clave de DEMOSTRACIÓN no firma solicitudes")
    payload = payload_de(s["dominio"], s["cuerpo_o_hash"])
    firma = bytes(proveedor.sign_domain(s["dominio"], payload))
    # Autoverificación: un token defectuoso o una clave equivocada no sale de este equipo.
    if not ed25519.verify(clave, mensaje_firmado(s["dominio"], payload), firma):
        raise SignerError("la firma producida no verifica con la clave pública del firmante")
    return validar_sobre({
        "version": VERSION_SOBRE,
        "request_id": s["request_id"],
        "dominio": s["dominio"],
        "firmante_id": s["firmante_id"],
        "clave_publica_hex": clave.hex(),
        "payload_sha256": s["payload_sha256"],
        "firma_hex": firma.hex(),
        "modo_custodia": modo_custodia,
    })

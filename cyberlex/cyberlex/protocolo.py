"""Sellado y verificación documental: registro encadenado de actos notariales.

Fase 1 del documento «Sistema Forense Documental Notarial». Cada acto sellado
registra SHA-256 y SHA3-256 del archivo, el sello de tiempo local y el hash
del acto anterior; el titular firma (Ed25519) el hash del asiento. Alterar un
solo byte del documento lo vuelve «alterado» al verificar.

El sellado es un acto del TITULAR (recibe un custody.SignerProvider). La
verificación sólo necesita claves públicas. Dominio de firma: PROTOCOLO.
"""
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path

from .audit import GENESIS
from .canon import payload_hash, sha256_obj
from .errors import FirmaRechazada, IntegrityError
from .signing import verificar_dominio


def huellas(datos: bytes) -> dict:
    return {"sha256": hashlib.sha256(datos).hexdigest(), "sha3_256": hashlib.sha3_256(datos).hexdigest(),
            "bytes": len(datos)}


def _cuerpo(a: dict) -> dict:
    return {k: a[k] for k in ("seq", "acto", "archivo", "sha256", "sha3_256", "bytes", "sellado", "prev", "firmante")}


class Protocolo:
    """Registro append-only en JSONL. Una línea por acto sellado."""

    def __init__(self, ruta):
        self.ruta = Path(ruta)
        self.asientos = []
        if self.ruta.exists():
            self.asientos = [json.loads(l) for l in self.ruta.read_text(encoding="utf-8").splitlines() if l.strip()]

    @property
    def cabeza(self) -> str:
        return self.asientos[-1]["hash"] if self.asientos else GENESIS

    def preparar_asiento(self, datos: bytes, acto: str, archivo: str, firmante: str, sellado: str) -> dict:
        """Asiento sin firma. Determinista: mismos datos, protocolo y sello → mismo hash."""
        if any(a["acto"] == acto for a in self.asientos):
            raise ValueError(f"el acto {acto} ya está sellado; un sello no se reemplaza")
        a = {"seq": len(self.asientos) + 1, "acto": acto, "archivo": Path(archivo).name, **huellas(datos),
             "sellado": sellado, "prev": self.cabeza, "firmante": firmante}
        a["hash"] = sha256_obj(_cuerpo(a))
        return a

    def _anexar(self, a: dict) -> dict:
        self.asientos.append(a)
        self.ruta.parent.mkdir(parents=True, exist_ok=True)
        with self.ruta.open("a", encoding="utf-8") as f:
            f.write(json.dumps(a, ensure_ascii=False, sort_keys=True) + "\n")
        return a

    def sellar(self, datos: bytes, acto: str, archivo: str, proveedor, firmante: str,
               ahora: datetime | None = None) -> dict:
        """Sellado directo (compatibilidad): firma en el mismo proceso con un SignerProvider."""
        a = self.preparar_asiento(datos, acto, archivo, firmante, (ahora or datetime.now(timezone.utc)).isoformat())
        a["firma"] = proveedor.sign_domain("PROTOCOLO", payload_hash(a["hash"])).hex()
        return self._anexar(a)

    def incorporar(self, asiento: dict, firma_hex: str, registro, **metadatos) -> dict:
        """Sellado en dos tiempos: añade un asiento preparado con una firma externa, verificándola antes."""
        if asiento.get("seq") != len(self.asientos) + 1 or asiento.get("prev") != self.cabeza:
            raise FirmaRechazada("el protocolo cambió desde que se preparó el asiento")
        if sha256_obj(_cuerpo(asiento)) != asiento.get("hash"):
            raise FirmaRechazada("el asiento preparado fue alterado")
        f = registro.obtener(asiento["firmante"])
        if f is None or f.rol != "notario_titular":
            raise FirmaRechazada("el firmante del asiento no es un Notario Titular registrado")
        if not verificar_dominio(f.clave_publica, "PROTOCOLO", payload_hash(asiento["hash"]), bytes.fromhex(firma_hex)):
            raise FirmaRechazada("la firma del asiento no verifica en el dominio PROTOCOLO")
        return self._anexar(dict(asiento, firma=firma_hex, **metadatos))

    def verificar_cadena(self, registro) -> bool:
        prev = GENESIS
        for i, a in enumerate(self.asientos, start=1):
            f = registro.obtener(a.get("firmante", ""))
            if (a.get("seq") != i or a.get("prev") != prev or sha256_obj(_cuerpo(a)) != a.get("hash")
                    or f is None or f.rol != "notario_titular"
                    or not verificar_dominio(f.clave_publica, "PROTOCOLO", payload_hash(a["hash"]),
                                             bytes.fromhex(a["firma"]))):
                return False
            prev = a["hash"]
        return True

    def verificar(self, datos: bytes, registro, acto: str | None = None) -> dict:
        """íntegro: coincide con un acto sellado · alterado: el acto existe y el contenido no coincide ·
        no_registrado: ningún acto con ese contenido (o ese identificador)."""
        if not self.verificar_cadena(registro):
            raise IntegrityError("el registro de protocolo no verifica: cadena o firma alterada")
        h = huellas(datos)
        if acto is not None:
            a = next((x for x in self.asientos if x["acto"] == acto), None)
            if a is None:
                return {"estado": "no_registrado", "acto": acto}
            ok = a["sha256"] == h["sha256"] and a["sha3_256"] == h["sha3_256"]
            return {"estado": "integro" if ok else "alterado", "acto": acto, "sellado": a["sellado"],
                    "seq": a["seq"], "hash_asiento": a["hash"]}
        a = next((x for x in self.asientos if x["sha256"] == h["sha256"] and x["sha3_256"] == h["sha3_256"]), None)
        if a is None:
            return {"estado": "no_registrado"}
        return {"estado": "integro", "acto": a["acto"], "sellado": a["sellado"], "seq": a["seq"],
                "hash_asiento": a["hash"]}

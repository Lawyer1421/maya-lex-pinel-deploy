from datetime import datetime, timedelta, timezone


class Reloj:
    """Reloj real (UTC)."""

    def ahora(self) -> datetime:
        return datetime.now(timezone.utc)


class RelojFijo(Reloj):
    """Reloj determinista para demos y pruebas: avanza un segundo por lectura."""

    def __init__(self, inicio: datetime):
        self._t = inicio

    def ahora(self) -> datetime:
        t = self._t
        self._t = t + timedelta(seconds=1)
        return t


MESES = ("enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
         "agosto", "septiembre", "octubre", "noviembre", "diciembre")


def fecha_larga(iso: str) -> str:
    anio, mes, dia = (int(x) for x in iso[:10].split("-"))
    return f"{dia} de {MESES[mes - 1]} de {anio}"

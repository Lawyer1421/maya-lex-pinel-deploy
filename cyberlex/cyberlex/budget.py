from .errors import BudgetExhausted


class Presupuesto:
    """Presupuesto duro de llamadas a herramientas. Sin reintentos."""

    def __init__(self, maximo: int):
        if maximo < 0:
            raise ValueError("presupuesto negativo")
        self.maximo = maximo
        self.gastadas = 0

    @property
    def restantes(self) -> int:
        return self.maximo - self.gastadas

    def gastar(self) -> None:
        if self.gastadas >= self.maximo:
            raise BudgetExhausted(f"presupuesto agotado: {self.gastadas} de {self.maximo}")
        self.gastadas += 1

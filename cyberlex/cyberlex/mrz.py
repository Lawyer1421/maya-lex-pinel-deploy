"""Coherencia de la zona de lectura mecánica (ICAO Doc 9303).

Verifica dígitos de control (pesos 7-3-1) y compara los campos codificados con
los impresos. NO concluye identidad: una discrepancia es motivo para requerir
certificación por canal oficial.
"""
from .untrusted import normalizar

MARCO = "ICAO-9303"
_PESOS = (7, 3, 1)


def valor(c: str) -> int:
    if c.isdigit():
        return int(c)
    if "A" <= c <= "Z":
        return ord(c) - 55
    if c == "<":
        return 0
    raise ValueError(f"carácter no admitido en MRZ: {c!r}")


def digito_control(campo: str) -> int:
    return sum(valor(c) * _PESOS[i % 3] for i, c in enumerate(campo)) % 10


def _cd_ok(campo: str, cd: str) -> bool:
    return (0 if cd == "<" else int(cd)) == digito_control(campo) if (cd.isdigit() or cd == "<") else False


def _nombres(campo: str) -> tuple:
    apellidos, _, nombres = campo.partition("<<")
    return apellidos.replace("<", " ").strip(), nombres.replace("<", " ").strip()


def analizar_td3(l1: str, l2: str) -> dict:
    if len(l1) != 44 or len(l2) != 44:
        raise ValueError("TD3 exige dos líneas de 44 caracteres")
    apellidos, nombres = _nombres(l1[5:])
    controles = {
        "numero_documento": _cd_ok(l2[0:9], l2[9]),
        "fecha_nacimiento": _cd_ok(l2[13:19], l2[19]),
        "fecha_expiracion": _cd_ok(l2[21:27], l2[27]),
        "numero_personal": _cd_ok(l2[28:42], l2[42]),
        "compuesto": _cd_ok(l2[0:10] + l2[13:20] + l2[21:43], l2[43]),
    }
    campos = {
        "tipo": l1[0:2].replace("<", ""), "emisor": l1[2:5], "apellidos": apellidos, "nombres": nombres,
        "numero_documento": l2[0:9].replace("<", ""), "nacionalidad": l2[10:13],
        "fecha_nacimiento": l2[13:19], "sexo": l2[20], "fecha_expiracion": l2[21:27],
    }
    return {"formato": "TD3", "campos": campos, "controles": controles}


def analizar_td1(l1: str, l2: str, l3: str) -> dict:
    if not (len(l1) == len(l2) == len(l3) == 30):
        raise ValueError("TD1 exige tres líneas de 30 caracteres")
    apellidos, nombres = _nombres(l3)
    controles = {
        "numero_documento": _cd_ok(l1[5:14], l1[14]),
        "fecha_nacimiento": _cd_ok(l2[0:6], l2[6]),
        "fecha_expiracion": _cd_ok(l2[8:14], l2[14]),
        "compuesto": _cd_ok(l1[5:30] + l2[0:7] + l2[8:15] + l2[18:29], l2[29]),
    }
    campos = {
        "tipo": l1[0:2].replace("<", ""), "emisor": l1[2:5], "apellidos": apellidos, "nombres": nombres,
        "numero_documento": l1[5:14].replace("<", ""), "nacionalidad": l2[15:18],
        "fecha_nacimiento": l2[0:6], "sexo": l2[7], "fecha_expiracion": l2[8:14],
    }
    return {"formato": "TD1", "campos": campos, "controles": controles}


def analizar(lineas: list) -> dict:
    lineas = [l.strip().upper() for l in lineas]
    if len(lineas) == 2:
        return analizar_td3(*lineas)
    if len(lineas) == 3:
        return analizar_td1(*lineas)
    raise ValueError("MRZ con número de líneas no admitido")


def _iso_a_yymmdd(iso: str) -> str:
    return iso[2:4] + iso[5:7] + iso[8:10]


def _texto_mrz(s: str) -> str:
    return " ".join(normalizar(s).upper().replace("-", " ").split())


def coherencia(lineas: list, impresos: dict) -> dict:
    """Compara MRZ con los campos impresos. Devuelve sólo NOMBRES de campos, no valores."""
    r = analizar(lineas)
    c = r["campos"]
    fallos = sorted(k for k, ok in r["controles"].items() if not ok)
    comparables = {
        "numero_documento": lambda v: v.replace("-", "").upper() == c["numero_documento"],
        "fecha_nacimiento": lambda v: _iso_a_yymmdd(v) == c["fecha_nacimiento"],
        "fecha_expiracion": lambda v: _iso_a_yymmdd(v) == c["fecha_expiracion"],
        "sexo": lambda v: v.upper()[:1] == c["sexo"],
        "nacionalidad": lambda v: v.upper() == c["nacionalidad"],
        "apellidos": lambda v: _texto_mrz(v) == c["apellidos"],
        "nombres": lambda v: _texto_mrz(v) == c["nombres"],
    }
    discrepancias = sorted(k for k, f in comparables.items() if k in impresos and not f(impresos[k]))
    return {"formato": r["formato"], "todo_ok": not fallos, "fallos": fallos,
            "discrepancias_visuales": discrepancias}


def _rellenar(s: str, n: int) -> str:
    return (s + "<" * n)[:n]


def construir_td3(emisor, apellidos, nombres, numero, nacionalidad, nacimiento_iso, sexo, expiracion_iso,
                  personal="") -> list:
    """Construye una MRZ TD3 válida (para laboratorio sintético y pruebas)."""
    nom = _rellenar("<".join(apellidos.upper().split()) + "<<" + "<".join(nombres.upper().split()), 39)
    l1 = "P<" + emisor + nom
    num = _rellenar(numero, 9)
    dob, exp = _iso_a_yymmdd(nacimiento_iso), _iso_a_yymmdd(expiracion_iso)
    per = _rellenar(personal, 14)
    cuerpo = (num + str(digito_control(num)) + nacionalidad + dob + str(digito_control(dob)) + sexo + exp
              + str(digito_control(exp)) + per + str(digito_control(per)))
    comp = cuerpo[0:10] + cuerpo[13:20] + cuerpo[21:43]
    return [l1, cuerpo + str(digito_control(comp))]

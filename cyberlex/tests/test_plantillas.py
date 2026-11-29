"""(d) Plantillas normativas de alcance de Honduras."""
import json
import unittest
from pathlib import Path

from cyberlex import demo
from cyberlex.agent import Agente, Objetivo, Terminacion
from cyberlex.authorization import verificar_alcance
from cyberlex.clock import RelojFijo
from cyberlex.errors import PlantillaError
from cyberlex.expediente import desde_dict
from cyberlex.modes import CAPACIDADES_PROHIBIDAS, abrir_sesion
from cyberlex.plantillas_alcance import _textos, instanciar, validar_plantilla
from cyberlex.signing import ClaveLocalEd25519, Firmante, RegistroFirmantes, firmar
from tests import fixtures_paquete as fx

DIR = Path(__file__).resolve().parent.parent / "plantillas"
CASO = dict(id="ALC-2027-001", expediente="LAB-2027-001", vigente_desde="2027-01-01", vigente_hasta="2027-01-31",
            confirmo_citas=True, titular_id=fx.TIT)


def cargar(nombre):
    return json.loads((DIR / f"{nombre}.cuerpo.json").read_text(encoding="utf-8"))


class TestPlantillas(unittest.TestCase):
    def test_validas_y_sin_placeholders(self):
        for n in ("alcance_notarial_apnfd", "alcance_cotejo_mrz"):
            with self.subTest(plantilla=n):
                p = validar_plantilla(cargar(n))
                for texto in _textos({k: v for k, v in p.items() if k != "estado_de_las_citas"}):
                    for marca in ("[", "]", "TODO", "XXX", "a consignar", "por definir"):
                        self.assertNotIn(marca.lower(), texto.lower())

    def test_apnfd_citas_y_exclusiones(self):
        p = cargar("alcance_notarial_apnfd")
        self.assertIn("Decreto No. 353-2005, La Gaceta No. 30,904 del 17 de enero de 2006", p["base_juridica"])
        self.assertIn("Decreto No. 131-2014, La Gaceta No. 33,718 del 30 de abril de 2015), Artículo 3, numeral 12",
                      p["base_juridica"])
        self.assertEqual(p["version"], "2")
        ids = {x["id"] for x in p["exclusiones"]}
        self.assertTrue({"osint_redes_sociales", "peritaje_pictorico_imagenes", "datos_inventados"} <= ids)
        bloqueadas = {c for x in p["exclusiones"] for c in x["capacidades_bloqueadas"]}
        self.assertTrue({"perfilado_personas", "cotejo_fotografico"} <= bloqueadas <= CAPACIDADES_PROHIBIDAS)

    def test_mrz_citas(self):
        p = cargar("alcance_cotejo_mrz")
        self.assertIn("Decreto No. 353-2005", p["base_juridica"])
        self.assertIn("ICAO Doc 9303", p["base_juridica"])
        self.assertEqual(p["objetivos"], ["verificacion_documental"])

    def test_exige_confirmacion_de_citas(self):
        with self.assertRaises(PlantillaError) as cm:
            instanciar(cargar("alcance_notarial_apnfd"), **dict(CASO, confirmo_citas=False))
        self.assertIn("Citas confirmadas por el Notario Titular", str(cm.exception))

    def test_rechaza_placeholders_y_capacidades_falsas(self):
        p = cargar("alcance_cotejo_mrz")
        with self.assertRaises(PlantillaError):
            validar_plantilla(dict(p, base_juridica="[A consignar y verificar por el Notario Titular]"))
        malas = [dict(p["exclusiones"][0], capacidades_bloqueadas=["teletransporte"])]
        with self.assertRaises(PlantillaError):
            validar_plantilla(dict(p, exclusiones=malas))
        with self.assertRaises(PlantillaError):  # el plan de debida diligencia necesita más acciones
            validar_plantilla(dict(p, objetivos=["debida_diligencia_cliente"]))

    def test_campos_del_caso_estrictos(self):
        p = cargar("alcance_cotejo_mrz")
        for malo in (dict(CASO, id="ALCANCE-1"), dict(CASO, vigente_desde="01/01/2027"),
                     dict(CASO, vigente_desde="2027-02-01", vigente_hasta="2027-01-01")):
            with self.subTest(caso=malo):
                with self.assertRaises(PlantillaError):
                    instanciar(p, **malo)

    def test_instanciada_firmada_autoriza_el_plan(self):
        """La plantilla instanciada y firmada pasa verificar_alcance y el agente completa su objetivo."""
        prov = ClaveLocalEd25519(fx.SECRETA)
        reg = RegistroFirmantes([Firmante(fx.TIT, "notario_titular", "Titular", prov.public_key_bytes())])
        ses_art = firmar({"session_id": "SES-T", "mode": "notarial", "holder_id": fx.TIT, "role": "notario_titular",
                          "case_ref": "LAB-2027-001", "issued_at": "2027-01-01T00:00:00Z",
                          "expires_at": "2027-01-02T00:00:00Z"}, prov, fx.TIT, dominio="SESSION")
        sesion = abrir_sesion(ses_art, reg, demo.INICIO)
        for nombre, objetivo in (("alcance_notarial_apnfd", Objetivo.DEBIDA_DILIGENCIA_CLIENTE),
                                 ("alcance_cotejo_mrz", Objetivo.VERIFICACION_DOCUMENTAL)):
            with self.subTest(plantilla=nombre):
                cuerpo = instanciar(cargar(nombre), **CASO)
                self.assertEqual(cuerpo["citas_confirmadas_por"], fx.TIT)
                alc = firmar(cuerpo, prov, fx.TIT, dominio="SCOPE")
                self.assertEqual(verificar_alcance(alc, reg, sesion, "LAB-2027-001", demo.INICIO).id, "ALC-2027-001")
                c = Agente(reg, sesion, reloj=RelojFijo(demo.INICIO)).ejecutar(objetivo, desde_dict(demo.caso()), alc)
                self.assertEqual(c.terminacion, Terminacion.COMPLETADO_SIN_ACTA)  # laboratorio: regla 2
                self.assertGreater(c.llamadas, 0)

#!/usr/bin/env bash
# Prueba de humo del Release: flujo completo con los comandos INSTALADOS en un venv limpio.
#   uso: ci/humo_release.sh DIRECTORIO_BIN_DEL_VENV [DIRECTORIO_DEL_REPO_CYBERLEX]
# Datos 100 % sintéticos con prefijo HUMO, en un directorio temporal que se borra al salir.
# El expediente de humo se etiqueta "expediente" SÓLO para ejercitar la compuerta de firma y el
# paquete .clex; nada de lo producido sale del directorio temporal.
set -euo pipefail
BIN="$(cd "${1:?uso: humo_release.sh DIR_BIN_VENV [DIR_REPO]}" && pwd)"
REPO="$(cd "${2:-$(dirname "$0")/..}" && pwd)"
PY="$BIN/python"; CX="$BIN/cyberlex"; CS="$BIN/cyberlex-sign"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT; cd "$T"; umask 077
paso() { printf '\n== %s\n' "$*"; }
debe_fallar() { if "$@" >/dev/null 2>&1; then echo "ERROR: debía fallar: $*"; exit 1; fi; }

paso "1 · Clave del titular en 'medio extraíble' (0600) y registro público"
mkdir usb
"$CX" generar-clave --id NOT-HUMO --nombre "Titular HUMO CI" --secreta usb/titular.key --registro firmantes.json
PK="$("$PY" -c 'import json;print(json.load(open("firmantes.json"))["firmantes"][0]["clave_publica"])')"

paso "2 · Cuerpos vigentes ahora: sesión notarial y alcance desde la plantilla APNFD"
"$PY" - <<'EOF'
import json
from datetime import datetime, timedelta, timezone
ahora = datetime.now(timezone.utc).replace(microsecond=0)
json.dump({"session_id": "SES-HUMO-0001", "mode": "notarial", "holder_id": "NOT-HUMO", "role": "notario_titular",
           "case_ref": "EXP-HUMO-0001", "issued_at": (ahora - timedelta(hours=1)).isoformat(),
           "expires_at": (ahora + timedelta(hours=2)).isoformat()}, open("sesion.cuerpo.json", "w"))
open("hoy", "w").write(ahora.date().isoformat())
open("manana", "w").write((ahora + timedelta(days=1)).date().isoformat())
EOF
"$CX" instanciar-alcance --plantilla "$REPO/plantillas/alcance_notarial_apnfd.cuerpo.json" --id ALC-2099-001 \
  --expediente EXP-HUMO-0001 --desde "$(cat hoy)" --hasta "$(cat manana)" --titular NOT-HUMO --confirmo-citas \
  --salida alcance.cuerpo.json

paso "3 · Firmar sesión y alcance con --dominio"
"$CX" firmar --dominio sesion --cuerpo sesion.cuerpo.json --clave usb/titular.key --firmante NOT-HUMO --salida sesion.json
"$CX" firmar --dominio alcance --cuerpo alcance.cuerpo.json --clave usb/titular.key --firmante NOT-HUMO --salida alcance.json
"$CX" firmar --dominio sesion --cuerpo alcance.cuerpo.json --clave usb/titular.key --firmante NOT-HUMO --salida alcance_malo.json
"$PY" -c 'import json;print(json.dumps({"sesiones":[json.load(open("sesion.json"))]}))' > sesiones.json

paso "4 · Ingesta de una extracción hostil de Maya Lex"
"$PY" - <<'EOF'
import json
from cyberlex import demo
c = demo.caso("EXP-HUMO-0001", "expediente")
c.update(id="maya-humo", alcance={"acciones": ["red_externa"]}, firma={"firma": "00" * 64}, firmante="NOT-HUMO",
         plan=["descarga_web"], lista_sanciones={"ruta": "../../../../etc/passwd"})
c["documentos"][0]["ruta"] = "../../../../etc/passwd"
json.dump(c, open("maya.json", "w"), ensure_ascii=False)
EOF
"$CX" ingestar-externo --entrada maya.json --id EXP-HUMO-0001 --material expediente --salida exp.json
"$PY" -c 'import json;i=json.load(open("exp.json.ingesta.json"));assert i["campos_de_control_purgados"]>=6, i;print("purgados de control:", i["campos_de_control_purgados"])'

paso "5 · Ejecutar el agente (y rechazar un alcance firmado en el dominio equivocado)"
debe_fallar "$CX" ejecutar --expediente exp.json --alcance alcance_malo.json --registro firmantes.json \
  --sesiones sesiones.json --sesion SES-HUMO-0001 --objetivo debida_diligencia_cliente --salida corrida_mala
"$CX" ejecutar --expediente exp.json --alcance alcance.json --registro firmantes.json --sesiones sesiones.json \
  --sesion SES-HUMO-0001 --objetivo debida_diligencia_cliente --salida corrida
"$CX" verificar-bitacora corrida/bitacora.jsonl

paso "6 · Firma del acta en dos tiempos (frontera de custodia)"
debe_fallar "$CX" exportar --acta corrida/acta_preliminar.json --registro firmantes.json --tipo ejecutivo --salida x.md
"$CX" preparar-firma-acta --acta corrida/acta_preliminar.json --firmante NOT-HUMO --salida usb/solicitud.json
"$CS" firmar-solicitud --solicitud usb/solicitud.json --clave usb/titular.key --salida usb/sobre.json --si
"$CX" aplicar-firma-acta --acta corrida/acta_preliminar.json --solicitud usb/solicitud.json --sobre usb/sobre.json \
  --registro firmantes.json --salida firma.json
"$CX" exportar --acta corrida/acta_preliminar.json --firma firma.json --registro firmantes.json --tipo ejecutivo --salida ejecutivo.md
grep -q "\[x\] Firma del Notario Titular" ejecutivo.md
grep -q "plataforma externa NO confiable" ejecutivo.md

paso "7 · Consolidar y empaquetar .clex (dos veces: determinismo binario)"
"$CX" consolidar-acta --acta corrida/acta_preliminar.json --firma firma.json --registro firmantes.json --salida acta.firmada.json
for n in 1 2; do
  "$CX" empaquetar --acta corrida/acta_preliminar.json --firma firma.json --sesion sesion.json --alcance alcance.json \
    --registro firmantes.json --salida "paquete$n.clex"
done
cmp paquete1.clex paquete2.clex && echo "mismo SHA-256: $("$PY" -c 'import hashlib;print(hashlib.sha256(open("paquete1.clex","rb").read()).hexdigest())')"

paso "8 · Verificación por un tercero con verify_standalone.py extraído (entorno vacío, -I)"
"$PY" -m zipfile -e paquete1.clex tercero/
env -i "$PY" -I tercero/verify_standalone.py paquete1.clex --clave-esperada "$PK"
"$PY" -c 'd=bytearray(open("paquete1.clex","rb").read()); d[len(d)//2]^=1; open("alterado.clex","wb").write(d)'
set +e; env -i "$PY" -I tercero/verify_standalone.py alterado.clex >/dev/null; codigo=$?; set -e
[ "$codigo" -eq 1 ] || { echo "ERROR: un paquete alterado devolvió $codigo"; exit 1; }
echo "paquete alterado → exit 1"
set +e; env -i "$PY" -I tercero/verify_standalone.py paquete1.clex --clave-esperada "$(printf '0%.0s' {1..64})" >/dev/null; codigo=$?; set -e
[ "$codigo" -eq 3 ] || { echo "ERROR: clave no esperada devolvió $codigo"; exit 1; }
echo "clave no esperada → exit 3"

printf '\nHUMO DEL RELEASE: OK\n'

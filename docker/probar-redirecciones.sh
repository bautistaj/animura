#!/usr/bin/env bash
# Prueba las rutas que sirve nginx dentro de la imagen real (los QR dependen de ellas).
# El servidor de Playwright (e2e/servidor.mjs) replica las reglas, pero no el comportamiento
# propio de nginx: por ejemplo, las redirecciones absolutas con su puerto interno (3000).
#
# Uso: docker/probar-redirecciones.sh [imagen]   (por defecto animura:ci; correr desde la raíz del repo)
set -euo pipefail

IMAGEN="${1:-animura:ci}"
SLUG="$(node -e "const o=require('./data/obras.json').obras.find((o)=>o.ar&&o.estado!=='borrador');process.stdout.write(o?o.slug:'')")"
[ -n "$SLUG" ] || { echo "No hay obras con AR en data/obras.json"; exit 1; }

# Puerto libre que elige Docker (uno fijo puede estar ocupado en el runner)
ID="$(docker run -d --rm -p 127.0.0.1::3000 "$IMAGEN")"
trap 'docker stop "$ID" >/dev/null' EXIT
PUERTO="$(docker port "$ID" 3000/tcp | head -1 | sed 's/.*://')"
BASE="http://127.0.0.1:${PUERTO}"

for _ in $(seq 1 30); do curl -fsS -o /dev/null "$BASE/404/" 2>/dev/null && break; sleep 1; done

fallas=0
revisar() { # descripción, esperado, obtenido
  if [ "$2" = "$3" ]; then echo "✓ $1"; else echo "✗ $1: esperaba «$2», llegó «$3»"; fallas=$((fallas + 1)); fi
}
estado() { curl -s -o /dev/null -w '%{http_code}' "$BASE$1"; }
destino() { curl -s -o /dev/null -D - "$BASE$1" | tr -d '\r' | awk 'tolower($1)=="location:"{print $2}'; }

for viejo in "/ar/$SLUG/" "/ar/$SLUG"; do
  revisar "$viejo responde 301" 301 "$(estado "$viejo")"
  # Ruta relativa: sin http://, sin host y sin el puerto interno del contenedor
  revisar "$viejo redirige a /m/$SLUG/vivo (relativa)" "/m/$SLUG/vivo" "$(destino "$viejo")"
done
revisar "/m/$SLUG/vivo sirve el visor" 200 "$(estado "/m/$SLUG/vivo")"
revisar "/m/$SLUG sirve la ficha" 200 "$(estado "/m/$SLUG")"
revisar "/ sirve el mapa" 200 "$(estado "/")"
revisar "/esta-ruta-no-existe responde 404" 404 "$(estado "/esta-ruta-no-existe")"

[ "$fallas" -eq 0 ] || { echo "$fallas prueba(s) fallaron"; exit 1; }
echo "Rutas de nginx correctas"

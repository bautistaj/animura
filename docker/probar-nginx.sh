#!/usr/bin/env bash
# Prueba lo que sirve nginx dentro de la imagen real: rutas y redirecciones (los QR dependen de ellas),
# compresión y caché.
# El servidor de Playwright (e2e/servidor.mjs) replica las reglas, pero no el comportamiento
# propio de nginx: por ejemplo, las redirecciones absolutas con su puerto interno (3000).
#
# Uso: docker/probar-nginx.sh [imagen]   (por defecto animura:ci; correr desde la raíz del repo)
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

HANDLE="$(node -e "const a=require('./data/artistas.json').artistas.find((a)=>a.tienePortafolio);process.stdout.write(a?a.handle:'')")"

# URLs anteriores (sin idioma) → una sola 301, relativa (sin http://, host ni el puerto interno 3000)
for par in "/:/es" "/es/:/es" "/$HANDLE:/es/$HANDLE" "/$HANDLE/:/es/$HANDLE" "/$HANDLE/mapa:/es/$HANDLE/mapa" \
           "/m/$SLUG:/es/m/$SLUG" "/m/$SLUG/vivo:/es/m/$SLUG/vivo" "/ar/$SLUG/:/es/m/$SLUG/vivo" "/ar/$SLUG:/es/m/$SLUG/vivo" \
           "/es/$HANDLE/:/es/$HANDLE"; do
  viejo="${par%%:*}"; nuevo="${par#*:}"
  revisar "$viejo → 301 $nuevo" "301 $nuevo" "$(estado "$viejo") $(destino "$viejo")"
done
revisar "/es/m/$SLUG/vivo sirve el visor" 200 "$(estado "/es/m/$SLUG/vivo")"
revisar "/es/m/$SLUG sirve la ficha" 200 "$(estado "/es/m/$SLUG")"
revisar "/es/$HANDLE sirve el perfil" 200 "$(estado "/es/$HANDLE")"
revisar "/es sirve el mapa" 200 "$(estado "/es")"
revisar "/en no existe (idioma no activo)" 404 "$(estado "/en")"
revisar "/esta-ruta-no-existe responde 404 (no se redirige)" 404 "$(estado "/esta-ruta-no-existe")"
revisar "/robots.txt existe" 200 "$(estado /robots.txt)"
revisar "/sitemap.xml existe" 200 "$(estado /sitemap.xml)"

# Compresión: texto con gzip; las imágenes no (ya vienen comprimidas)
cabecera() { curl -s -o /dev/null -D - -H 'Accept-Encoding: gzip' "$BASE$1" | tr -d '\r' | awk -v c="$2" 'tolower($1)==tolower(c)":"{sub(/^[^:]*: */,""); print}'; }
MAIN="$(curl -s "$BASE/es" | grep -oE 'main-[A-Za-z0-9_-]{8}\.js' | head -1)"
CSS="$(curl -s "$BASE/es" | grep -oE 'styles-[A-Za-z0-9_-]{8}\.css' | head -1)"
FOTO="/media/$SLUG/$(ls "apps/web/public/media/$SLUG" 2>/dev/null | grep -m1 -- '-960.webp' || echo terminado-960.webp)"
revisar "/es viaja con gzip" gzip "$(cabecera /es Content-Encoding)"
revisar "/$MAIN viaja con gzip" gzip "$(cabecera "/$MAIN" Content-Encoding)"
revisar "/$CSS viaja con gzip" gzip "$(cabecera "/$CSS" Content-Encoding)"
revisar "$FOTO no se recomprime" "" "$(cabecera "$FOTO" Content-Encoding)"

# Caché: inmutable solo con hash en el nombre
revisar "/$MAIN es inmutable (1 año)" "public, max-age=31536000, immutable" "$(cabecera "/$MAIN" Cache-Control)"
revisar "$FOTO dura 7 días, sin immutable" "public, max-age=604800" "$(cabecera "$FOTO" Cache-Control)"
revisar "/assets/js/ar-controller.js dura 7 días, sin immutable" "public, max-age=604800" "$(cabecera /assets/js/ar-controller.js Cache-Control)"
revisar "/es no se guarda sin revalidar" "no-cache" "$(cabecera /es Cache-Control)"
revisar "/robots.txt es texto" "text/plain" "$(cabecera /robots.txt Content-Type)"
revisar "/sitemap.xml es XML" "application/xml" "$(cabecera /sitemap.xml Content-Type)"

[ "$fallas" -eq 0 ] || { echo "$fallas prueba(s) fallaron"; exit 1; }
echo "nginx correcto: rutas, compresión y caché"

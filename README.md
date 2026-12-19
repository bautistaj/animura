# Animura

Portafolios de artistas con mapa de murales y realidad aumentada. Cada mural tiene su ficha (`/m/:slug`), y si tiene animación, se ve "cobrar vida" con la cámara del celular sin descargar app (`/m/:slug/vivo`).

- Producción: https://animura.bautistaj.dev
- Plan y fases: [`PLAN.md`](PLAN.md)
- Reglas para agentes: [`CLAUDE.md`](CLAUDE.md)

## Estructura

| Carpeta | Qué es |
|---|---|
| `apps/web` | Angular con prerender: mapa (`/`), portafolio (`/:artista`), mapa del artista (`/:artista/mapa`), ficha (`/m/:slug`) |
| `apps/ar` | Visor AR (A-Frame + MindAR, JS sin build) en `/m/:slug/vivo` |
| `apps/api` | NestJS; en la fase 1 solo `/api/health` |
| `libs/shared` | Tipos compartidos y `imageUrl()` |
| `data/` | `artistas.json` y `obras.json` (fuente de verdad) y `media-src/` (fotos originales) |
| `scripts/` | Validación de datos, imágenes y herramientas AR |

## Correr localmente

```bash
npm install
npm run data       # valida data/*.json y genera apps/ar/artworks.json
npm run images     # genera apps/web/public/media/*.webp
npm run dev:web    # http://localhost:4200
npm run dev:ar     # http://localhost:3000/m/la-ofrenda-que-regresa/vivo
npm test
```

Con Docker (imagen de producción):

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
# → http://localhost:3000/
```

## Agregar una obra

1. Copia las fotos a `data/media-src/<slug>/` (`terminado.jpg`, y si las tienes `boceto.jpg`, `trazo.jpg`, detalles).
2. Agrega la obra en `data/obras.json`: `slug`, `tipo`, `titulo`, `categoria`, `descripcion`, `historia`, `autores`, `ubicacion` (si es mural, coordenadas como `[lng, lat]`), `media` (con `alt` y una sola `esPortada`), `estado` y `orden`. Los tipos están en `libs/shared/src/index.ts`.
3. `npm run data && npm run images` para validar y generar.
4. Opcional, AR: sigue los pasos de abajo y agrega el campo `ar` a la obra.
5. `npm run qr -- <slug>` para la placa con QR.

Un artista nuevo va en `data/artistas.json` con `tienePortafolio: true`; quien solo aparece como coautor, con `false`.

## Agregar la experiencia AR a una obra

### Compila el target `.mind`

```bash
npm run ar:setup      # solo la primera vez
npm run ar:target -- foto-del-mural.jpg
mkdir -p apps/ar/assets/artworks/<slug> && mv target.mind apps/ar/assets/artworks/<slug>/
```

La foto del mural debe ser nítida, con buena luz, de frente y con mucho detalle.

### Genera `video-stacked.mp4`

Este es el archivo más importante. El script toma tu animación con canal alpha
y genera un MP4 estándar donde la mitad superior es el color y la mitad inferior
es la máscara de transparencia.

```bash
./scripts/stacked-alpha.sh mi-animacion.mov apps/ar/assets/artworks/mi-obra/video-stacked.mp4
```

El script acepta **cualquier formato con canal alpha real**:
- `.mov` ProRes 4444 (exportado desde After Effects, Motionvv, etc.)
- `.webm` VP9 con alpha (Chrome / web exports)
- `.mov` HEVC con alpha (exportado desde Final Cut Pro)

> **⚠️ El canal alpha debe estar realmente en el archivo.**
> Verifica antes de correr el script:
> ```bash
> ffprobe -v quiet -show_entries stream=pix_fmt -of default=noprint_wrappers=1:nokey=1 mi-animacion.mov
> # Debe mostrar: yuva444p12le, yuva420p, o similar (con la "a" de alpha)
> # Si muestra yuv420p o yuv444p (sin "a"), el archivo NO tiene alpha
> ```
>
> Si el video no tiene alpha, la máscara de transparencia quedará completamente
> negra y la animación aparecerá sobre fondo negro en AR.

**Verifica el resultado:**
```bash
# Extrae un frame de la mitad inferior (máscara alpha) y confirma que NO es todo negro
ffmpeg -ss 2 -i apps/ar/assets/artworks/mi-obra/video-stacked.mp4 \
  -vf "crop=iw:ih/2:0:ih/2" -frames:v 1 /tmp/alpha-check.jpg -y
open /tmp/alpha-check.jpg
# Debe verse la silueta de la ilustración en blanco sobre negro
```

**Si el archivo es muy grande (>3 MB):**
```bash
./scripts/compress-video.sh apps/ar/assets/artworks/mi-obra/video-stacked.mp4
```

---


### Campo `ar` en `data/obras.json`

```json
"ar": {
  "target": "/assets/artworks/<slug>/target.mind",
  "targetIndex": 0,
  "poster": "/assets/artworks/<slug>/poster.jpg",
  "aspectRatio": 1.0,
  "transparent": true,
  "muted": true,
  "videos": { "stackedMp4": "/assets/artworks/<slug>/video-stacked.mp4", "webm": null, "hevc": null },
  "animation": { "from": "0 0 0.01", "to": "0 0 0.08", "duration": 2000, "easing": "easeInOutSine" },
  "tracking": { "filterMinCF": 0.001, "filterBeta": 0.001 }
}
```

`npm run data` genera `apps/ar/artworks.json` con el formato que lee el visor. `aspectRatio` = alto ÷ ancho del video.

## Deploy

Producción en el VPS, detrás de Traefik (red `traefik-public`):

```bash
git pull && sudo docker compose up -d --build
```

El workflow `.github/workflows/ci.yml` valida datos, corre tests y compila en cada PR. En `main` despliega por SSH si están configurados los secrets `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` y `VPS_PATH`.

`bautistaj.dev/ar/<slug>/` redirige con 301 a `animura.bautistaj.dev/m/<slug>/vivo`.

## Checklist de pruebas

### iPhone (iOS Safari)
- [ ] Abre `https://animura.bautistaj.dev/m/la-ofrenda-que-regresa/vivo`
- [ ] La pantalla splash carga con título y botón
- [ ] Al tocar "Iniciar" se solicita permiso de cámara
- [ ] El AR inicia y muestra la cámara
- [ ] Al apuntar al mural/ilustración, aparece la animación encima
- [ ] La animación tiene el fondo correcto (transparencia o sólido según formato)
- [ ] Al perder el target, aparece el hint de escaneo
- [ ] El botón "Opciones" abre el panel CTA
- [ ] El botón de Instagram abre la app/web correctamente
- [ ] El botón "Compartir" abre el share sheet de iOS

### Android (Chrome)
- [ ] Mismos pasos que iOS
- [ ] La transparencia se ve correctamente (WebM VP9 alpha)
- [ ] El video arranca sin necesidad de tap adicional

### Desktop (fallback)
- [ ] Abre `https://animura.bautistaj.dev/m/la-ofrenda-que-regresa/vivo`
- [ ] El botón cambia a "Ver en modo normal"
- [ ] El video se reproduce en el player
- [ ] El QR aparece correctamente

---

## Agregar analítica con Umami

1. Despliega [Umami](https://umami.is/docs/install) en tu VPS
2. Crea un sitio y copia el `website-id`
3. Descomenta el bloque `<script>` de Umami en `apps/ar/viewer.html`
4. Reemplaza `TU-WEBSITE-ID` y la URL de tu instancia

Eventos rastreados automáticamente:
- `ar_start` — cuando el AR inicia
- `target_found` / `target_lost` — tracking del mural
- `cta_click` — clicks en Instagram, compartir
- `ar_error` — errores con su razón

---

## Notas técnicas

### Shader stacked-alpha
El `video-stacked.mp4` es un MP4 estándar (sin canal alpha en el contenedor).
La mitad superior del frame contiene el color RGB y la mitad inferior contiene
la máscara de transparencia en escala de grises. El shader GLSL en
`assets/js/shaders/stacked-alpha.js` las combina en tiempo real en la GPU.

- Funciona en **todos los browsers** sin requerir codecs especiales
- Usa `discard` en el fragmentShader para la transparencia — más compatible
  con mobile (Brave, Chrome Android, Safari iOS) que alpha blending puro
- Siempre pon `"webm": null` en `data/obras.json` (campo `ar`) para forzar este shader en
  todos los navegadores; VP9 nativo tiene problemas en algunos Android

### Compatibilidad de transparencia
| Formato | Desktop | iOS Safari | Android Chrome | Android Brave |
|---|---|---|---|---|
| Stacked-alpha MP4 + shader | ✓ | ✓ | ✓ | ✓ |
| WebM VP9 alpha nativo | ✓ | ✗ | ✓ | ⚠️ inconsistente |
| HEVC alpha nativo | ✓ | ✓ | ✗ | ✗ |

**Recomendación:** usa siempre `stacked-alpha MP4` como único formato
(`webm: null`, `hevc: null`). Agrega WebM o HEVC solo si tienes una razón
específica de calidad.

### Ajustar tracking (vibración / lag)
Si la imagen **vibra** demasiado: baja `filterMinCF` y `filterBeta` (ej. `0.0005`)
Si hay **lag / retraso**: súbelos (ej. `0.005`)

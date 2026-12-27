# Animura

Portafolios de artistas con mapa de murales y realidad aumentada (BTAJ MX, Pachuca, Hidalgo).
Producción: `https://animura.bautistaj.dev`. Plan y fases: `PLAN.md`.

## Estructura

```
apps/
  ar/      Visor AR: A-Frame 1.4.0 + MindAR 1.2.5, vanilla JS (ES Modules), SIN build step
  web/     Angular (prerender estático en fase 1): mapa, portafolios, fichas por obra
  api/     NestJS: solo /api/health hasta la fase 2
libs/
  shared/  Tipos compartidos (Artista, Obra, Autoria, Ubicacion, Media, ConfigAR) e imageUrl()
data/
  artistas.json, obras.json   FUENTE DE VERDAD de artistas y obras
  media-src/<slug>/*.jpg      fotos originales
scripts/
  build-data.mjs        valida data/*.json y GENERA apps/ar/artworks.json, sitemap.xml, robots.txt y las
                        redirecciones de Nginx (docker/redirecciones.generadas.conf); no editarlos a mano
  optimize-images.mjs   media-src → apps/web/public/media/<id>-<240|480|960|1600>.webp (sin EXIF)
  compile-target.mjs, stacked-alpha.sh, compress-video.sh, generate-qr-plate.mjs   (AR)
```

## Reglas

- `apps/ar` sigue sin frameworks ni build step. No reescribirlo en Angular.
- Angular solo en `apps/web` (excepción documentada en PLAN.md, sección 0).
- `data/obras.json` es la fuente de verdad. `apps/ar/artworks.json` se genera con `npm run data`.
- Los componentes de Angular leen datos solo vía `OBRAS_REPOSITORY` (`JsonObrasRepository` hoy, HTTP en fase 2).
- Imágenes solo con `imageUrl(id, tamaño)` de `@animura/shared`.
- El dominio sale de `PUBLIC_BASE_URL` (`--define` en el build de Angular); nunca escribirlo en el código.
- Coordenadas en GeoJSON `[lng, lat]`.
- Plantilla por artista: colores, acento y tipografía salen de `artistas.json → tema` (`preset`: papel, noche, barda, cempasuchil, maguey; `acento`; `tipografia`: cartel o limpia). En `perfil.css` usar solo variables del tema, nunca colores fijos.
- Portafolio Standard / Premium: la variante sale solo de `artistas.json → portafolio` (sin el campo, Standard), resuelta por `resolverPortafolio()`; nunca condiciones por handle. Ver `docs/ANIMURA-PORTAFOLIOS.md`.
- Sin artista (`/es`, `/404`, fichas sin portafolio) rige el tema fijo de Animura: oscuro, acento `#FF6A2A`, sin botón de modo. Variables de plataforma (`--animura-*`, `--radio*`, `--esp-*`, `--capa-*`, `--dur*`) en `styles/tema.css`; ver `docs/ANIMURA-DESIGN-SYSTEM.md` §11. Píldoras solo en chips y filtros.
- Slugs y handles: minúsculas, números y guiones, sin acentos. Handles reservados: `m`, `ar`, `api`, `assets`, `media`, `panel` y los códigos de idioma (`es`, `en`).
- Rutas públicas con idioma (`docs/INTERNATIONALIZATION-SEO-ROADMAP.md`): `/es`, `/es/:artista`, `/es/:artista/mapa`, `/es/m/:slug`, `/es/m/:slug/vivo`. Idiomas en `libs/shared/src/idiomas.json` (`activos: ['es']`; el inglés se activa ahí cuando haya traducciones revisadas). Enlaces internos solo con `Idioma.ruta()` / `Idioma.url()`, nunca `'/…'` a mano. Las URLs anteriores sin idioma (`/btaj`, `/m/:slug`, `/ar/:slug/`) redirigen con 301 desde un mapa explícito (`scripts/lib/redirecciones.mjs`); los QR nuevos apuntan a `/es/m/:slug`.
- Textos de interfaz solo desde el catálogo `apps/web/src/app/core/i18n/mensajes.ts` (`Idioma.textos()`), nunca escritos en la plantilla; lo revisa `scripts/lib/textos-en-plantillas.test.mjs`. El contenido (obras, biografías) vive en `data/*.json`; sus versiones en otros idiomas, en `traducciones` (sin respaldo silencioso al español).
- En Angular, nada de `window`/`document`/`localStorage` fuera de `afterNextRender` o `isPlatformBrowser` (prerender).
- Commits en Conventional Commits en español: `feat: …`, `fix: …`, `chore: …`.

## Comandos

```bash
npm install            # usa .npmrc (legacy-peer-deps)
npm run data           # valida datos y genera apps/ar/artworks.json
npm run images         # genera las imágenes públicas
npm run dev:web        # Angular en http://localhost:4200
npm run dev:ar         # visor AR en http://localhost:3000/m/<slug>/vivo
npm test               # tests de datos (node --test), web y api
npm run test:e2e       # e2e con Playwright en Chromium (después de npm run build); OTROS_NAVEGADORES=1 suma Firefox y WebKit, como en CI
npm run build          # build de web (prerender) y api
npm run ar:setup       # instala mind-ar y canvas para compilar targets
npm run ar:target -- foto-del-mural.jpg
npm run qr -- <slug>   # placa SVG con QR a /m/<slug>
```

## Visor AR: decisiones técnicas

**Stacked-alpha MP4**: el video tiene la mitad superior con color RGB y la mitad inferior con la máscara alpha en escala de grises. El shader GLSL las combina en tiempo real. Funciona en todos los browsers sin soporte especial de codecs.

**`-c:v libvpx-vp9` en stacked-alpha.sh**: obligatorio para WebM con alpha VP9. macOS usa VideoToolbox (hardware) por defecto y no decodifica el canal alpha. El flag fuerza el decoder de software que sí lo soporta. Sin este flag el alpha sale todo blanco (opaco).

**`controller.mount()` dentro del click handler**: iOS solo otorga permiso de cámara en respuesta a un gesto del usuario. Si se llama antes, el AR no arranca en iOS.

**`controller.unlockAudio()`**: debe llamarse sincrónicamente dentro del mismo click handler que mount(). Usa el truco del AudioContext silencioso para desbloquear audio en iOS Safari, que bloquea autoplay con audio aunque haya habido un gesto previo.

**Rutas absolutas en el visor**: `viewer.html` usa `/assets/...` y `/artworks.json` desde la raíz del dominio. En el contenedor viven en `/app/assets` y `/app/artworks.json`, junto al build de Angular.

**`await (async () => { })()` en viewer.html**: workaround para usar `return` como control de flujo en ES modules (top-level return no es válido).

## Especificaciones de producto e implementación

Antes de implementar cambios de producto, diseño o Explorer, leer:
- `docs/ANIMURA-PRODUCT-SPEC.md`
- `docs/ANIMURA-DESIGN-SYSTEM.md`
- `docs/ANIMURA-EXPLORER-SPEC.md`
- `docs/ANIMURA-IMPLEMENTATION.md`

Estado de calidad (checklist de QA, mediciones y pendientes conocidos): `docs/ANIMURA-QA.md`.

`ANIMURA-IMPLEMENTATION.md` define el flujo de trabajo, fases, restricciones y criterios de aceptación. Estas especificaciones complementan este archivo y `PLAN.md`; si detectas contradicciones, no elijas silenciosamente: informa la contradicción y solicita decisión. Las reglas técnicas y de preservación de este `CLAUDE.md` siguen siendo obligatorias.

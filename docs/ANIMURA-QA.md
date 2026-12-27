# Animura — Checklist de QA (Fase 6)

**Estado:** completado el 27 de diciembre de 2026, en producción (`https://animura.bautistaj.dev`).
Criterio de aceptación (ANIMURA-IMPLEMENTATION §5, Fase 6): sin errores críticos, sin regresiones conocidas y con este checklist completo.

Leyenda: ✅ hecho y verificado · ⚠️ hecho con una limitación (ver nota) · ⏳ pendiente (ver §4)

## 1. Checklist

### Comandos
- ✅ `npm run data`: 8 obras y 4 artistas válidos; genera `artworks.json`, `sitemap.xml` y `robots.txt`.
- ✅ `npm test`: 7 tests de datos, 81 de web y 1 de api.
- ✅ `npm run build`: 14 rutas prerenderizadas, dentro de los presupuestos (inicial 400/500 kB, estilos 60/80 kB).
- ✅ `npm run test:e2e`: 479 pasan en local con los tres motores (`OTROS_NAVEGADORES=1`); 461 en CI.
- ✅ `docker/probar-nginx.sh`: 20 comprobaciones sobre la imagen real (redirecciones de los QR, rutas, gzip, caché y tipos MIME).

### Navegadores
- ✅ Chromium, en escritorio y en celular (Pixel 7): toda la suite e2e.
- ✅ WebKit (motor de Safari) con perfil de iPhone 14: rutas, fichas y Explorer, con el mapa.
- ⚠️ Firefox de escritorio: rutas, fichas y Explorer. En local pasa todo, con el mapa. En CI (Linux sin GPU) no hay WebGL: las 18 pruebas que dibujan el mapa se omiten con su motivo (`e2e/webgl.ts`), y la lista de respaldo sí se prueba.
- ⏳ Dispositivos reales (iPhone con Safari y Android con Chrome): ver §4.

### Responsive
- ✅ Sin scroll horizontal a 320 px (iPhone SE) ni a 1920 px en las 14 rutas (`e2e/responsive.spec.ts`).
- ✅ Capturas revisadas a 320, 412, 1440 y 1920 px del mapa, el perfil (Standard y Premium) y la ficha.
- ✅ Corregido: a 320 px la barra de Animura desbordaba 64 px el perfil.

### Accesibilidad
- ✅ axe (WCAG 2.1 A/AA y buenas prácticas): 0 hallazgos en las 14 rutas, con el celular en claro y en oscuro (`e2e/accesibilidad.spec.ts`).
- ✅ Landmarks: `nav` para la barra de Animura, un solo `main` por página y `aside` para el botón fijo de encargo.
- ✅ «Saltar al contenido» en perfil, ficha y mapa; lleva el foco al contenido.
- ✅ Un solo `h1`, `alt` en todas las imágenes y nombre accesible en todos los botones de las 8 fichas (`e2e/fichas.spec.ts`).
- ✅ Contraste: Lighthouse 100 en accesibilidad. La franja de contacto Premium ya se distingue en los temas oscuros.
- ✅ Corregido: los enlaces internos del perfil (`#contacto`, `#murales`…) llevaban al mapa por `<base href="/">`.
- ⏳ Prueba manual con lector de pantalla (VoiceOver, TalkBack): ver §4.

### Rendimiento: bundle, imágenes y mapa
- ✅ gzip en nginx: JS principal 288 → 91 kB, CSS 114 → 18 kB, MapLibre 1024 → 276 kB.
- ✅ Caché: inmutable (1 año) solo para lo que lleva hash en el nombre; fotos de obras, visor AR e íconos, 7 días.
- ✅ El CSS de MapLibre (70 kB) solo se descarga con el mapa (`/maplibre.css`); el CSS global bajó de 118 a 48 kB.
- ✅ MapLibre (JS y CSS) se carga solo en el navegador, después de hidratar; nunca en el prerender.
- ✅ Imágenes: versión de 240 px para miniaturas, WebP calidad 72 y `sizes` ajustados. En celular, el mapa descarga 73 % menos en imágenes y las fichas y perfiles, 15–17 % menos.
- ⚠️ La ficha de Ixchel tiene el LCP más alto (3.5 s): su foto principal es la más pesada (mucho detalle en el suelo). Ver §4.

### SEO y metadatos (en el HTML prerenderizado)
- ✅ `title`, `description`, `canonical`, Open Graph y `lang="es"` en cada ruta.
- ✅ `og:image` en JPG de 1200×630, con medidas, tipo y `alt` (las verticales se ven completas).
- ✅ JSON-LD: `WebSite`, `ProfilePage` + `Person` y `VisualArtwork`; el lugar solo si la ubicación es pública.
- ✅ `robots.txt` (excluye el visor AR) y `sitemap.xml` con las 13 rutas públicas, que coinciden con su `canonical`.
- ✅ El 404 responde 404, mantiene la URL y no lleva imagen ni datos estructurados.
- ⏳ Registrar el sitemap en Google Search Console: ver §4.

### Idioma (roadmap de i18n, Fase 1)
- ✅ Español bajo `/es`; `<html lang="es-MX">` y `og:locale` `es_MX`; sin rutas ni `hreflang` en inglés (`/en` responde 404).
- ✅ Textos de interfaz en `core/i18n/mensajes.ts`; una prueba falla si una plantilla vuelve a tener texto escrito a mano.
- ✅ Contenido listo para traducciones (`traducciones` en artistas y obras), validado en `npm run data`, sin respaldo silencioso.

### Rutas y AR (preservación)
- ✅ `/es`, `/es/:artista`, `/es/:artista/mapa`, `/es/m/:slug` y `/es/m/:slug/vivo` responden en producción; las URLs anteriores sin idioma redirigen con una sola 301 (`e2e/redirecciones.spec.ts`, `docker/probar-nginx.sh`).
- ✅ Corregido: los QR viejos `/ar/:slug/` redirigían a `http://…:3000`, que no respondía. Ahora llegan al visor (`absolute_redirect off`).
- ✅ El botón «Verlo cobrar vida» solo aparece en las obras con AR y apunta a `/es/m/:slug/vivo`.
- ✅ `apps/ar` no se tocó en la Fase 6.

## 2. Lighthouse (producción, perfil móvil)

| Ruta | Rendimiento | LCP | Peso total |
|---|---|---|---|
| `/` | 94 → **99** | 1.4 → **1.1 s** | 2162 → **766 KiB** |
| `/btaj` | 99 → 96 | 2.0 → 2.6 s | 1264 → **794 KiB** |
| `/m/luchador-frente-a-la-catrina` | 84 → **100** | 4.4 → **1.8 s** | 1327 → **741 KiB** |

Medición final en las 6 rutas:

| Ruta | Rend. | Acc. | B. P. | SEO | LCP | Peso |
|---|---|---|---|---|---|---|
| `/` | 99 | 100 | 100 | 100 | 1.1 s | 766 KiB |
| `/btaj` | 96 | 100 | 100 | 100 | 2.6 s | 794 KiB |
| `/lacalledelcafe` | 97 | 100 | 100 | 100 | 2.2 s | 276 KiB |
| `/btaj/mapa` | 99 | 100 | 100 | 100 | 1.1 s | 748 KiB |
| `/m/luchador-frente-a-la-catrina` | 100 | 100 | 100 | 100 | 1.8 s | 741 KiB |
| `/m/ixchel` | 89 | 100 | 100 | 100 | 3.5 s | 765 KiB |

En `/btaj`, el LCP varía de una medición a otra (2.0–2.6 s en el mismo código): es la portada Premium a pantalla completa. Su peso total bajó 37 %.

## 3. Bugs encontrados y corregidos en la Fase 6
| Bug | Impacto | PR |
|---|---|---|
| Redirección de los QR viejos `/ar/:slug/` a `http://…:3000` | Los QR viejos no abrían el visor | #15, #16 |
| Sin gzip; fotos y visor AR con caché «inmutable» sin hash en el nombre | Más peso; un cambio tardaba hasta un mes en llegar | #17 |
| Enlaces `#contacto`, `#murales`… resueltos contra `<base href="/">` | «Encargar un mural» llevaba al mapa | #18 |
| Tipos MIME de `.txt` y `.xml` ausentes en nginx | `robots.txt` y `sitemap.xml` se habrían servido como binarios | #18 |
| «Artistas» de la barra de Animura visible en el celular | A 320 px el perfil desbordaba y el botón de modo quedaba fuera | #19 |

## 4. Pendientes conocidos (ninguno crítico)
1. **Pruebas en dispositivos reales.** iPhone con Safari y Android con Chrome, incluido el visor AR (cámara, video con transparencia, audio en iOS). Las pruebas automáticas emulan el motor, no el hardware.
2. **Lector de pantalla.** Un recorrido manual con VoiceOver o TalkBack por mapa, perfil y ficha.
3. **Foto principal de Ixchel.** Es la más pesada y deja el LCP de su ficha en 3.5 s. Opciones: recortar la foto fuente para quitar suelo, o bajar la calidad solo para esa imagen.
4. **Datos de «El viento dulce de Apan».** La historia es un relleno y la técnica dice solo «Mural». Se completa en `data/obras.json`.
5. **Preset `cempasuchil` sin modo oscuro.** Es una decisión de diseño; hoy ningún artista lo usa.
6. **Proveedor de teselas del mapa.** Se usan las de OpenStreetMap, cuya política no está pensada para tráfico de producción grande. Si crece el uso, conviene un proveedor con clave (y un estilo oscuro para el mapa).
7. **Google Search Console.** Registrar el dominio y enviar `https://animura.bautistaj.dev/sitemap.xml`. Requiere la cuenta del dueño.
8. **Vistas previas al compartir.** Probar a mano un enlace en WhatsApp e Instagram para confirmar el JPG nuevo; las cachés de esas apps pueden tardar en refrescarse.
9. **Arrastre de la hoja inferior del mapa.** Las pruebas cubren el asa con clic, no el gesto de arrastre.
10. **`docs/CLAUDE.md`.** Es una copia sin versionar de `CLAUDE.md`, creada fuera de este flujo; conviene que su dueño decida si se borra.

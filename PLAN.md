# Plan de Desarrollo: Animura

> Generado el 19 de diciembre de 2026 mediante entrevista guiada.
> Modo: focalizado
> Tipo de proyecto: existente (repo `bautistaj/animura`)

---

## 0. Contexto heredado

Animura ya existe como visor de realidad aumentada para murales e ilustraciones, publicado en `bautistaj.dev/ar/`. Este plan lo convierte en una app de **portafolios para artistas con mapa de murales**, sin romper el visor AR.

| Aspecto | Decisión heredada | Fuente |
|---|---|---|
| Visor AR | A-Frame 1.4.0 + MindAR 1.2.5, image tracking | `CLAUDE.md`, `assets/lib/` |
| Código del visor | HTML/CSS/JS con ES Modules, sin frameworks ni build step | `CLAUDE.md` |
| Fuente de verdad de obras | `artworks.json` | `CLAUDE.md`, `README.md` |
| Video con transparencia | MP4 stacked-alpha + shader GLSL (`webm: null`, `hevc: null`) | `README.md` |
| Arranque en iOS | `controller.mount()` y `unlockAudio()` dentro del gesto del usuario | `CLAUDE.md` |
| Servidor | Nginx Alpine en Docker | `Dockerfile`, `docker/nginx.conf` |
| Proxy y TLS | Traefik, red externa `traefik-public` | `docker-compose.yml` |
| Despliegue | `git pull && docker compose up -d --build`; obras nuevas con rsync + bind-mount | `docker-compose.yml`, `README.md` |
| Analítica | Umami vía `assets/js/analytics.js` (no-op si no está configurado) | `README.md` |
| Idiomas | ES/EN en `assets/js/i18n.js` | `CLAUDE.md` |
| Scripts | `compile-target.mjs`, `stacked-alpha.sh`, `compress-video.sh`, `generate-qr-plate.mjs` | `scripts/` |
| Testing | No existe | — |
| CI/CD | No existe | — |

### ADRs relevantes

No hay ADRs. Las decisiones técnicas están documentadas en `CLAUDE.md` → "Decisiones técnicas importantes".

### Excepciones acordadas en esta sesión

- **Angular con build step para el portafolio y el mapa** `[excepción]`. `CLAUDE.md` dice "sin frameworks, sin build step". La regla se mantiene para el visor AR (`apps/ar`), que no se reescribe. El portafolio usa Angular porque necesita rutas por artista y por obra, prerender para las tarjetas al compartir, mapa y, más adelante, login y panel. Angular es el framework que Luis domina.
- **`artworks.json` deja de editarse a mano** `[excepción]`. La fuente de verdad pasa a `data/obras.json` (más completo: autores, ubicación, galería). Un script genera `artworks.json` con el mismo formato que hoy lee el visor, así el visor no cambia.
- **Nuevas URLs públicas** `[excepción]`. El visor pasa de `bautistaj.dev/ar/{slug}/` a `animura.bautistaj.dev/m/{slug}/vivo`. No hay QR colocados en la calle, así que no se rompe nada impreso. `/ar/{slug}/` redirige con 301 por cortesía.

---

## 1. Resumen ejecutivo

**Problema que resuelve:** quien ve un mural en la calle no tiene cómo llegar al artista ni conocer la historia de la pieza, y los artistas no tienen un portafolio que muestre dónde está su obra. Animura da a cada artista un portafolio con mapa, una ficha por obra y, cuando la obra la tiene, la experiencia AR.

**Tipo de sistema:** fullstack por fases. Fase 1: frontend estático (Angular con prerender) más el visor AR existente.

**Usuarios objetivo:**
- Visitantes que llegan desde un QR en la barda o desde la bio de Instagram, casi siempre en el celular.
- Organizadores de festivales y municipios que revisan el trabajo de un artista.
- Artistas: BTAJ MX y La Calle del Café en la fase 1; más artistas por invitación después.

**Alcance de la fase 1:** portafolio de **dos artistas** (BTAJ MX y La Calle del Café) con mapa, fichas por obra y enlace a la AR que ya existe, en `animura.bautistaj.dev`. Datos en `data/*.json`. No entra: login, panel, API, base de datos ni el motor de escenas AR por capas.

---

## 2. Stack técnico

### Decisiones principales

| Componente | Elección | Origen | Justificación |
|---|---|---|---|
| Visor AR | A-Frame + MindAR, vanilla JS | `[heredado]` | Ya resuelve iOS, transparencia y tracking; ver `CLAUDE.md` |
| Portafolio y mapa | Angular (última estable) con `@angular/ssr` en modo prerender | `[excepción]` | Rutas por artista y obra, OG tags por página; es el framework que Luis domina |
| Mapa | MapLibre GL JS + teselas de OpenStreetMap | `[nuevo]` | Gratis, sin clave, tematizable |
| Lenguaje | TypeScript en `apps/web`, `apps/api` y `libs/shared`; JS en `apps/ar` | `[nuevo]` | Tipos compartidos entre web y API |
| Monorepo | npm workspaces (`.npmrc` con `legacy-peer-deps`) | `[nuevo]` | Web, API y tipos juntos sin aprender Nx |
| Backend (fase 2) | NestJS | `[nuevo]` | Framework que Luis domina |
| Base de datos (fase 2) | PostgreSQL 16 + PostGIS, TypeORM | `[nuevo]` | Consultas geográficas, muchos a muchos y agregados |
| Autenticación (fase 2) | Enlace mágico por correo → JWT en cookie `httpOnly` | `[nuevo]` | Sin contraseñas para los artistas |
| Imágenes | `sharp` en un script de build (WebP, 3 tamaños, sin EXIF) | `[nuevo]` | Rápido en celular y sin ubicación GPS en las fotos públicas |
| Servidor | Nginx Alpine sirviendo el build de Angular y `apps/ar` | `[heredado]` | Misma imagen base, ahora con build multi-etapa |
| Proxy y TLS | Traefik con regla `Host(animura.bautistaj.dev)` | `[heredado]` | Infra existente en el VPS |
| Analítica | Umami (`analytics.js`), también en `apps/web` | `[heredado]` | Ya integrado; cubre las estadísticas sin construir una tabla propia |
| CI/CD | GitHub Actions: build + tests; deploy por SSH al VPS | `[nuevo]` | No existía |
| Testing | Unit tests de Angular para servicios; Playwright como prueba de humo de rutas | `[nuevo]` | No existía; mínimo útil para un solo desarrollador |

### Dependencias clave (top 5)
- `@angular/ssr` — prerender de cada ruta con sus OG tags.
- `maplibre-gl` — mapa de murales.
- `mind-ar` + `aframe` (existentes) — visor AR.
- `sharp` — optimización de imágenes.
- `qrcode` (existente en `generate-qr-plate.mjs`) — QR por obra apuntando a la ficha nueva.

---

## 3. Arquitectura

### Patrón elegido: monolito modular `[nuevo]`

**Razón:** un solo desarrollador con unas 2 horas al día. El frontend se organiza por feature. El visor AR queda como app independiente. En la fase 2, la API de Nest tendrá un módulo por recurso.

### Diagrama de arquitectura

```mermaid
flowchart LR
    subgraph Entrada
        QR[QR en la barda]
        IG[Bio de Instagram]
    end
    subgraph VPS["VPS bautistaj.dev"]
        TR[Traefik<br/>animura.bautistaj.dev]
        subgraph C["Contenedor animura (Nginx)"]
            WEB[apps/web<br/>Angular prerenderizado]
            AR[apps/ar<br/>visor AR vanilla]
        end
        API[apps/api NestJS<br/>fase 2]
        DB[(PostgreSQL + PostGIS<br/>fase 2)]
        UM[Umami]
    end
    DATA[data/obras.json<br/>data/artistas.json]
    GEN[scripts/build-data]
    QR --> TR
    IG --> TR
    TR --> WEB
    TR -->|/m/:slug/vivo| AR
    TR -.fase 2 /api.-> API
    API -.-> DB
    DATA --> GEN
    GEN -->|artworks.json| AR
    GEN -->|rutas a prerenderizar| WEB
    WEB --> UM
    AR --> UM
```

### Estructura de carpetas propuesta

```
animura/
├── apps/
│   ├── ar/                        # visor AR actual, movido sin reescribir
│   │   ├── index.html             # (antes ar/index.html)
│   │   ├── viewer.html            # (antes ar/viewer.html) — lee el slug de /m/:slug/vivo
│   │   └── assets/                # css, js, lib, brand, artworks/{slug}/
│   ├── web/                       # Angular
│   │   ├── src/app/
│   │   │   ├── core/
│   │   │   │   ├── data/          # ObrasRepository + JsonObrasRepository
│   │   │   │   ├── seo/           # Title, Meta, OG, canonical
│   │   │   │   └── media/         # imageUrl(id, tamaño)
│   │   │   ├── features/
│   │   │   │   ├── mapa/          # /
│   │   │   │   ├── perfil/        # /:artista — estructura del portafolio v2
│   │   │   │   └── obra/          # /m/:slug
│   │   │   └── shared/ui/
│   │   └── src/styles/theme.css   # variables CSS por artista
│   └── api/                       # Nest: solo /health hasta la fase 2
├── libs/shared/                   # tipos compartidos
├── data/
│   ├── artistas.json
│   └── obras.json                 # fuente de verdad (incluye config AR)
├── scripts/
│   ├── build-data.ts              # valida obras.json, genera artworks.json y lista de rutas
│   ├── optimize-images.mjs         # sharp: WebP, 3 tamaños, sin EXIF
│   ├── compile-target.mjs         # existente
│   ├── stacked-alpha.sh           # existente
│   ├── compress-video.sh          # existente
│   └── generate-qr-plate.mjs      # existente, apunta a /m/:slug
├── docker/nginx.conf
├── Dockerfile                     # multi-etapa: build de Angular + copia de apps/ar
├── docker-compose.yml
├── .github/workflows/ci.yml
├── CLAUDE.md                      # actualizado con la excepción y la nueva estructura
├── PLAN.md
└── package.json                   # workspaces; nombre "animura" (hoy dice "gemini")
```

### Reglas de dependencia
- `apps/ar` no depende de Angular ni de `libs/shared`. Solo lee `artworks.json` generado. `[heredado]` + `[nuevo]`
- Los componentes de Angular nunca leen `data/*.json` directo: siempre pasan por `ObrasRepository`. `[nuevo]`
- Las URLs de imágenes salen solo de `imageUrl(id, tamaño)`. `[nuevo]`
- El dominio sale de la variable de entorno `PUBLIC_BASE_URL`; nunca va escrito en el código. `[nuevo]`
- `libs/shared` no depende de Angular ni de Nest. `[nuevo]`
- Nada de `window`, `document` o `localStorage` en Angular fuera de `isPlatformBrowser` o `afterNextRender`. El mapa se crea solo en el navegador. `[nuevo]`
- Los handles de artista no pueden ser palabras reservadas: `m`, `ar`, `api`, `assets`, `media`, `panel`. `[nuevo]`

---

## 4. Endpoints y contratos de API

### Fase 1: rutas públicas de la web (sin API)

| Ruta | Pantalla | Origen |
|---|---|---|
| `/` | Mapa de murales de todos los artistas | `[nuevo]` |
| `/:artista` (ej. `/btaj`, `/lacalledelcafe`) | Portafolio del artista | `[nuevo]` |
| `/:artista/mapa` | Mapa con solo sus murales | `[nuevo]` |
| `/m/:slug` | Ficha de la obra | `[nuevo]` |
| `/m/:slug/vivo` | Visor AR existente | `[excepción]` |
| `bautistaj.dev/ar/:slug/` | 301 → `animura.bautistaj.dev/m/:slug/vivo` | `[nuevo]` |

`apps/api` solo expone `GET /health` en la fase 1.

### Fase 2: convenciones de la API

| Aspecto | Decisión | Origen |
|---|---|---|
| Tipo de API | REST | `[nuevo]` |
| Versionado | URL `/api/v1/` | `[nuevo]` |
| Autenticación | Enlace mágico → JWT en cookie `httpOnly` | `[nuevo]` |
| Formato de error | RFC 7807 | `[nuevo]` |
| Paginación | Por cursor (`?cursor&limit`) | `[nuevo]` |
| Códigos HTTP | 200, 201, 202, 204, 400, 401, 403, 404, 409, 413, 422, 429, 500 | estándar |

```json
{
  "type": "https://animura.bautistaj.dev/errors/obra-no-encontrada",
  "title": "Obra no encontrada",
  "status": 404,
  "detail": "No existe una obra con el slug 'ixchell'",
  "instance": "/api/v1/obras/ixchell"
}
```

### Recurso `obras` `[nuevo]` (fase 2)

| Método | Path | Descripción | Auth | Body / Query | Respuesta 2xx | Errores |
|---|---|---|---|---|---|---|
| GET | `/api/v1/obras` | Lista pública | No | `?artista&tipo&cerca=lng,lat&radio&cursor&limit` | `{items[], nextCursor}` | 400 |
| GET | `/api/v1/obras/:slug` | Ficha pública | No | — | `Obra` | 404 |
| POST | `/api/v1/obras` | Crear borrador | Sí (artista) | `CrearObraDto` | `Obra` | 401, 422 |
| PATCH | `/api/v1/obras/:slug` | Editar | Sí (autor) | `Partial<CrearObraDto>` | `Obra` | 401, 403, 404, 422 |
| DELETE | `/api/v1/obras/:slug` | Eliminar | Sí (autor) | — | `204` | 401, 403, 404 |
| POST | `/api/v1/obras/:slug/media` | Subir foto | Sí (autor) | `multipart` + `{etapa, alt}` | `Media` | 401, 403, 413, 422 |

### Recurso `artistas` `[nuevo]` (fase 2)

| Método | Path | Descripción | Auth | Body / Query | Respuesta 2xx | Errores |
|---|---|---|---|---|---|---|
| GET | `/api/v1/artistas/:handle` | Perfil público | No | — | `Artista` | 404 |
| PATCH | `/api/v1/artistas/me` | Editar mi perfil y tema | Sí | `Partial<Artista>` | `Artista` | 401, 422 |
| POST | `/api/v1/artistas/invitaciones` | Invitar artista | Sí (admin) | `{email}` | `201` | 401, 403, 409 |

### Recurso `auth` `[nuevo]` (fase 2)

| Método | Path | Descripción | Auth | Body / Query | Respuesta 2xx | Errores |
|---|---|---|---|---|---|---|
| POST | `/api/v1/auth/enlace` | Enviar enlace mágico | No | `{email}` | `202` | 422, 429 |
| GET | `/api/v1/auth/verificar` | Canjear enlace | No | `?token` | `302` + cookie | 401 |
| POST | `/api/v1/auth/salir` | Cerrar sesión | Sí | — | `204` | 401 |

### Flujo clave: escanear el QR de una barda

```mermaid
sequenceDiagram
    participant V as Visitante (celular)
    participant T as Traefik
    participant N as Nginx
    participant AR as Visor AR
    V->>T: Escanea QR → GET /m/la-ofrenda-que-regresa
    T->>N: animura.bautistaj.dev
    N-->>V: HTML prerenderizado (foto, historia, autores, OG tags)
    V->>V: Toca "Verlo cobrar vida"
    V->>N: GET /m/la-ofrenda-que-regresa/vivo
    N-->>V: viewer.html
    AR->>N: GET /artworks.json + target.mind + video-stacked.mp4
    AR-->>V: Cámara: detecta la barda y reproduce la animación
```

### Contratos (`libs/shared`)

> La versión vigente está en `libs/shared/src/index.ts`; este bloque es el resumen del diseño.

```ts
export type Handle = string;   // 'btaj', 'lacalledelcafe', 'eva'
export type Slug = string;     // estable para siempre, sin acentos

export interface Artista {
  handle: Handle;
  nombre: string;              // 'BTAJ MX'
  ciudad: string;              // 'Pachuca, Hidalgo'
  instagram?: string;
  bioCorta: string;
  bioLarga?: string;           // "Detrás de la firma"
  fotoId?: string;
  tienePortafolio: boolean;    // false = solo aparece como coautor (Eva hoy)
  pasosEncargo?: string[];     // "¿Tienes una barda?"
  enlaces?: { etiqueta: string; url: string }[];
  tema: { preset: 'noche' | 'barda' | 'cempasuchil' | 'maguey'; acento: string };
}

export type TipoObra = 'mural' | 'ilustracion' | 'lienzo';
export type EstadoObra = 'borrador' | 'publicado' | 'ya_no_existe';

export interface Ubicacion {
  punto: { type: 'Point'; coordinates: [number, number] } | null; // [lng, lat]
  lugar: string;
  municipio: string;
  estado: string;
  publica: boolean;            // false = no sale en el mapa
  porConfirmar?: boolean;
}

export interface Autoria {
  handle: Handle;
  rol: 'autor' | 'coautor' | 'colaborador';
}

export type EtapaMedia = 'boceto' | 'trazo' | 'terminado' | 'detalle' | 'artista';

export interface Media {
  id: string;
  etapa: EtapaMedia;
  alt: string;
  esPortada?: boolean;
}

/** Lo que hoy vive en artworks.json, sin cambios de forma. */
export interface ConfigAR {
  target: string;
  targetIndex: number;
  aspectRatio: number;
  transparent: boolean;
  muted: boolean;
  videos: { stackedMp4: string; webm: string | null; hevc: string | null };
  animation: { from: string; to: string; duration: number; easing: string };
  tracking: { filterMinCF: number; filterBeta: number };
}

export interface Obra {
  slug: Slug;
  tipo: TipoObra;
  titulo: string;
  anio: number;
  categoria: string;           // 'Box', 'Lucha libre', 'Día de Muertos', 'Identidad'
  tema?: string;               // 'Boxeo femenil'
  evento?: string;             // 'Festival Calaveras y Trucos XI'
  tecnica?: string;
  descripcion: string;
  historia: string;
  cita?: string;
  autores: Autoria[];
  ubicacion?: Ubicacion;       // solo murales
  esFotomontaje?: boolean;
  media: Media[];
  instagramUrl?: string;
  ar?: ConfigAR;               // si existe, la ficha muestra "Verlo cobrar vida"
  estado: EstadoObra;
  orden: number;
}

export interface ObrasRepository {
  listar(filtro?: { artista?: Handle; tipo?: TipoObra }): Promise<Obra[]>;
  porSlug(slug: Slug): Promise<Obra | null>;
  artista(handle: Handle): Promise<Artista | null>;
  artistas(): Promise<Artista[]>;
}
```

`scripts/build-data.mjs` convierte cada `Obra` con `ar` en una entrada de `artworks.json` con el formato actual (`slug`, `title`, `year`, `description`, `story`, `technique`, `location`, `category`, `accent`, `poster`, `cta`, más los campos de `ConfigAR`).

---

## 5. Modelo de dominio (resumen)

| Entidad | Atributos clave | Relaciones | Origen |
|---|---|---|---|
| Artista | handle, nombre, bio, tema | muchas Obras vía Autoria | `[nuevo]` |
| Obra | slug, tipo, título, año, historia, estado | muchas Media; una Ubicación si es mural; ConfigAR opcional | `[nuevo]` |
| Autoria | obra, artista, rol | une Obra y Artista | `[nuevo]` |
| Ubicación | punto GeoJSON, lugar, municipio, pública | pertenece a Obra | `[nuevo]` |
| Media | id, etapa, alt | pertenece a Obra | `[nuevo]` |
| ConfigAR | target, videos, animación, tracking | pertenece a Obra | `[heredado]` (forma de `artworks.json`) |

### Datos iniciales (fase 1)

| Slug | Tipo | Autores | Ubicación `[lng, lat]` | AR |
|---|---|---|---|---|
| `dra-hnahnu` | mural | btaj, eva | Unidad Deportiva, Ixmiquilpan `[-99.22388, 20.48062]` | — |
| `luchador-frente-a-la-catrina` | mural | btaj, eva | Parque Central "Octavio Paz", Haciendas de Tizayuca `[-98.96771, 19.87337]` | — |
| `la-ofrenda-que-regresa` | mural | btaj, eva | Panteón Municipal, Reforma Sur 2, Centro, Apan `[-98.45081, 19.70294]` (Plus Code PG3X+5M) | Sí (existente) |
| `ixchel` | mural | btaj | Parque Maestranza, Pachuca `[-98.74726, 20.11269]` | — |
| `fresero` | ilustración | btaj | — | — |
| `tlaloc-en-la-calle` | ilustración, fotomontaje | btaj | — | — |
| `duplas` | ilustración | btaj, Laura Campos | — | — |
| `el-viento-dulce-de-apan` | mural | lacalledelcafe | Apan — por confirmar | Sí (existente) |

---

## 6. Fases de implementación

### Fase 1 — Portafolio para artistas con mapa (enero–febrero 2027, ~4–5 semanas)

**Preparación del repo**
- [x] Mover el visor a `apps/ar/` y ajustar `viewer.html` para leer el slug de `/m/:slug/vivo`.
- [x] Crear `apps/web` (Angular con `--ssr`), `apps/api` (Nest con `/health`) y `libs/shared`.
- [x] `package.json` con workspaces y nombre `animura`.
- [x] Actualizar `CLAUDE.md` y `README.md` (estructura nueva, excepción, obras actuales).

**Datos**
- [x] Tipos en `libs/shared`.
- [x] `data/artistas.json` (BTAJ MX, La Calle del Café, Eva como coautora) y `data/obras.json` (8 obras, con la config AR de las 2 que ya la tienen).
- [x] `scripts/build-data.mjs`: valida, genera `artworks.json` y la lista de rutas a prerenderizar.
- [x] `scripts/optimize-images.mjs` para las fotos del portafolio v2.
- [ ] Corregir el año de La Ofrenda que Regresa a 2026 (hoy `artworks.json` dice 2024).

**Web**
- [x] `ObrasRepository` + `JsonObrasRepository`, `imageUrl()`, servicio SEO con OG tags por ruta.
- [x] `theme.css` con variables; tema por artista leído de `artistas.json`.
- [x] `/:artista`: estructura del portafolio v2 (portada, murales, del digital al muro, ilustración, detrás de la firma, ¿tienes una barda?, pie).
- [x] `/m/:slug`: galería, proceso, historia, autores, "Cómo llegar", Instagram y "Verlo cobrar vida" si la obra tiene AR.
- [x] `/` y `/:artista/mapa`: MapLibre con pines y tarjeta inferior.
- [x] Prerender de todas las rutas.

**Infra**
- [x] `Dockerfile` multi-etapa: build de Angular + copia de `apps/ar` en Nginx.
- [x] Router de Traefik para `Host(animura.bautistaj.dev)`.
- [ ] Registro DNS de `animura.bautistaj.dev` apuntando al VPS.
- [ ] Secrets de GitHub para el deploy (`VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_PATH`).
- [x] Diseño visual del portafolio a partir del lienzo y del portafolio v2.
- [x] Redirección 301 de `bautistaj.dev/ar/:slug/` a la ruta nueva.
- [x] GitHub Actions: instalar, build, tests y deploy por SSH.
- [x] `generate-qr-plate.mjs` apuntando a `/m/:slug`.

**Entregable:** `animura.bautistaj.dev/btaj` y `/lacalledelcafe` en las bios de Instagram, con mapa, fichas y la AR existente funcionando en las dos obras de Apan.

### Fase 2 — API, login y panel (marzo–mayo 2027)
- [ ] PostgreSQL + PostGIS en Docker Compose; respaldo diario con `pg_dump`.
- [ ] Módulos de Nest: `auth`, `artistas`, `obras`, `media`; almacenamiento de imágenes (MinIO o carpeta en volumen).
- [ ] Script de migración `data/*.json` → tablas.
- [ ] `HttpObrasRepository` en Angular; paso de prerender a SSR.
- [ ] Panel: mis obras, nueva obra en 3 pasos (foto → ubicación desde EXIF → historia), estados.
- [ ] Invitaciones (admin).

**Entregable:** tu hermana sube sus obras sin ayuda.

### Fase 3 — Temas, compartir y números (junio–julio 2027)
- [ ] Selector de tema por artista (Noche, Barda, Cempasúchil, Maguey + acento).
- [ ] Pantalla "Compartir mi portafolio" (enlace, QR, vista previa).
- [ ] Números por obra a partir de Umami (vistas, escaneos, AR abierta).

**Entregable:** cada artista personaliza su portafolio y ve cuánta gente llega a cada obra.

### Fase 4 — Motor de escenas AR por capas (segundo semestre 2027)
- [ ] Formato `escena` en `ConfigAR`: capas con profundidad, línea de tiempo, partículas y audio.
- [ ] Extender `ARController` en `apps/ar` sin romper las obras de un solo video.
- [ ] Prototipo con La Ofrenda que Regresa (capas del boceto digital).
- [ ] Límite de rendimiento: máximo 6 capas, 1–2 de video; prueba en Android de gama media.
- [ ] Subir escenas desde el panel.

**Entregable:** un mural que "cobra vida" con profundidad, comparable a Artivive, sin descargar app.

### Fase 5 — Escena y municipios (2028)
- [ ] Aprobación de obras de artistas invitados.
- [ ] Rutas de murales por municipio.

**Entregable:** una ruta presentable a un área de cultura o turismo.

---

## 7. Requisitos no funcionales

| Requisito | Objetivo | Origen |
|---|---|---|
| Carga de `/m/:slug` | Contenido visible en < 2 s con 4G | `[nuevo]` |
| Peso de la ficha | < 500 KB sin la galería ampliada | `[nuevo]` |
| Lighthouse móvil | ≥ 90 en Performance, Accesibilidad y SEO | `[nuevo]` |
| Accesibilidad | Texto alternativo en toda imagen, contraste 4.5:1, objetivos táctiles ≥ 44 px | `[nuevo]` |
| Privacidad | Fotos sin metadatos GPS; obras con `publica: false` fuera del mapa | `[nuevo]` |
| Compatibilidad AR | iOS Safari, Android Chrome y Brave, según el checklist del `README` | `[heredado]` |
| Caché | Estáticos 30 días; video y `.mind` 7 días con byte-range | `[heredado]` (`docker/nginx.conf`) |
| Backups (fase 2) | `pg_dump` diario, retención 30 días, copia fuera del VPS | `[nuevo]` |

---

## 8. Riesgos y mitigaciones

| # | Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|---|
| 1 | Mover el visor a `apps/ar` rompe rutas absolutas (`/assets`, `/artworks.json`) | Media | Alto | Mantener las mismas rutas absolutas en Nginx y correr el checklist de iOS/Android del `README` antes del deploy |
| 2 | El alcance crece y la fase 1 no sale | Alta | Alto | Fase 1 sin backend, sin login y sin tocar el motor AR |
| 3 | El mapa rompe el prerender | Media | Medio | MapLibre solo en `afterNextRender`; prueba de humo de cada ruta en CI |
| 4 | `obras.json` y `artworks.json` se desincronizan | Media | Medio | `artworks.json` solo se genera con `build-data.ts` y está en `.gitignore` |
| 5 | Cambio de dominio rompe QR | Baja | Alto | Dominio en `PUBLIC_BASE_URL`; QR solo en stickers hasta tener dominio definitivo |
| 6 | Fotos con ubicación privada publicadas | Baja | Alto | Quitar EXIF en `optimize-images.mjs` y campo `publica` obligatorio |

---

## 9. Definition of Done

Una funcionalidad se considera **terminada** cuando:

- [ ] Pasa los tests automatizados (unit + prueba de humo de rutas).
- [ ] Se ve bien en un celular real con datos móviles.
- [ ] Las rutas nuevas tienen título, descripción y OG tags (revisado pegando el enlace en WhatsApp).
- [ ] Toda imagen nueva tiene texto alternativo.
- [ ] Si toca `apps/ar`, pasa el checklist de iOS y Android del `README`.
- [ ] `npm audit` sin vulnerabilidades altas.
- [ ] Commits en formato Conventional Commits (como el historial actual: `fix: …`).
- [ ] El deploy a `animura.bautistaj.dev` funciona.

---

## 10. Decisiones abiertas

- [x] Coordenadas de El Viento Dulce de Apan: Panteón Municipal de Apan, mismo punto que La Ofrenda que Regresa (el mapa abre en abanico los pines que comparten punto).
- [ ] Ajustar los pines a la barda exacta (las coordenadas actuales son del lugar).
- [ ] Datos del perfil de La Calle del Café: nombre a mostrar, ciudad, bio, foto y sus obras además de El Viento Dulce de Apan.
- [ ] Handle y nombre a mostrar de Laura Campos en Duplas.
- [ ] Confirmar si Umami ya está desplegado en el VPS.
- [ ] Nombre definitivo y dominio propio (`animura.mx` / `.app`, IMPI clase 42) antes de imprimir placas.
- [ ] Proveedor de correo transaccional para el enlace mágico (antes de la fase 2).

---

## 11. Próximos pasos sugeridos

1. Revisar este plan.
2. Crear el branch `planning/initial` y commitear este archivo.
3. Crear los issues de la Fase 1 a partir de sus casillas.
4. Empezar por "Preparación del repo": mover el visor a `apps/ar` y verificar que la AR sigue funcionando antes de agregar Angular.

---

*Este plan es un documento vivo. Actualízalo cuando las decisiones cambien y deja registro en el git log.*

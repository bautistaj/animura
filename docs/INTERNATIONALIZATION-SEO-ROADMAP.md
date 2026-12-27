# Internationalization & SEO Roadmap

**Project:** Animura  
**Launch language:** Spanish (`es`)  
**Future language:** English (`en`)  
**Strategy:** Spanish first, international-ready architecture.

## 1. Product decision

Animura will launch exclusively in Spanish, but its architecture must support future internationalization.

Decisions:

- Spanish is the only active public language at launch.
- All public routes use the `/es/` prefix.
- English (`/en/`) will be activated only when translated content is available and reviewed.
- Artists, artworks, locations and collections must remain unique entities regardless of language.
- Do not publish empty translations or duplicate Spanish content under English URLs.
- Do not implement automatic translation as final editorial content.

## 2. Implementation phases

### Phase 0 — Repository audit (mandatory)

Before changing code, inspect:

- Angular version and routing architecture.
- SSR and prerender configuration.
- NestJS API and DTOs.
- Artist, artwork, location and collection data models.
- JSON data generation scripts.
- Existing public URLs and internal links.
- SEO metadata, canonical, sitemap and robots.txt.
- Deployment configuration and redirects.
- Existing tests and build commands.

Deliver an audit report with:

1. Current architecture.
2. Existing URL inventory.
3. Differences from this specification.
4. SEO and compatibility risks.
5. Proposed migration plan.
6. Files that would need modification.

**Do not modify code during this phase.**

### Phase 1 — Spanish launch

- Spanish is the only active language.
- Public URLs use `/es/`.
- Create central locale configuration.
- Extract interface text from components.
- Prepare content models for optional translations.
- Preserve SSR/prerender behavior.
- Generate Spanish metadata for every indexable page.
- Generate a sitemap containing only valid Spanish URLs.
- Do not expose an English selector yet.

### Phase 2 — English activation

When translated content is available:

- Activate `en`.
- Publish only reviewed translations.
- Add an English language selector.
- Implement reciprocal `hreflang` for equivalent pages.
- Use self-referencing canonical URLs for each language.
- Include English URLs in the sitemap.
- Preserve all Spanish URLs.

### Phase 3 — Additional languages

Repeat the Phase 2 process for each new language.

## 3. URL architecture

Target structure:

| Resource | Spanish | English |
|---|---|---|
| Home | `/es/` | `/en/` |
| Explore | `/es/explore/` | `/en/explore/` |
| Artists | `/es/artists/` | `/en/artists/` |
| Artist profile | `/es/artists/{slug}/` | `/en/artists/{slug}/` |
| Artwork | `/es/artworks/{slug}/` | `/en/artworks/{slug}/` |
| Locations | `/es/locations/{slug}/` | `/en/locations/{slug}/` |
| Collections | `/es/collections/{slug}/` | `/en/collections/{slug}/` |

Adapt route segments to the actual repository conventions, but preserve the language prefix.

### Routing rules

- `/` should resolve to `/es/`.
- Normalize `/es` to `/es/`.
- Use stable entity identifiers and avoid duplicating entities per language.
- Do not publish English URLs without English content.
- Return real HTTP 404 responses for nonexistent resources.
- Avoid redirect chains and loops.
- Preserve existing deep links through an explicit redirect map.

### Existing URL migration

If public URLs currently lack `/es/`:

1. Inventory all existing routes.
2. Create an exact old-to-new URL mapping.
3. Implement permanent redirects (301/308) at the appropriate layer.
4. Update internal links, canonical URLs and sitemap.
5. Verify every redirect reaches its equivalent page.
6. Check for redirect loops and broken links.
7. Monitor Search Console after deployment.

Do not migrate existing URLs before evaluating their indexing and traffic.

## 4. Multilingual content model

Separate structural data from translated content.

### Language-independent data

- Stable entity ID.
- Coordinates and geographic data.
- Dates and numerical values.
- Artist/artwork relationships.
- Media identifiers.
- Technical artwork information.
- Stable slugs where possible.

### Translatable data

- Artist biographies.
- Artwork descriptions.
- Localized editorial titles.
- Image alt text.
- SEO titles and meta descriptions.
- Visible category labels.
- Interface text.

Conceptual example (adapt it to existing DTOs and data models):

```json
{
  "id": "artist-btaj-mx",
  "slug": "btaj-mx",
  "location": {
    "city": "Pachuca",
    "countryCode": "MX"
  },
  "translations": {
    "es": {
      "displayName": "BTAJ MX",
      "bio": "Artista e ilustrador mexicano...",
      "seo": {
        "title": "BTAJ MX — Artista e ilustrador",
        "description": "Conoce sus ilustraciones y murales..."
      }
    },
    "en": null
  }
}
```

### Data rules

- Never duplicate artists or artworks per language.
- Represent missing translations explicitly.
- Never silently display Spanish content as English.
- Validate requested locales.
- Preserve existing IDs and relationships.
- Prefer small, incremental schema changes.
- Keep interface fallback separate from content fallback.

## 5. Angular and SSR

Adapt these requirements to the actual Angular version and architecture:

- Resolve locale from the URL prefix.
- Centralize locale configuration.
- Separate supported locales from active locales.
- Suggested initial configuration:

```ts
export const localeConfig = {
  defaultLocale: 'es',
  supportedLocales: ['es', 'en'],
  activeLocales: ['es']
};
```

- Centralize interface strings.
- Avoid hardcoded interface text in components.
- Keep SSR and prerender output consistent with the requested locale.
- Set `<html lang="es">` correctly.
- Generate localized titles, descriptions, canonical and Open Graph metadata.
- Avoid unnecessary heavy i18n dependencies.

## 6. NestJS and data generation

- Validate locale parameters against an allowed list.
- Return the requested translation when available.
- Clearly represent unavailable translations.
- Keep stable entity IDs.
- Preserve existing JSON contracts where possible.
- Extend static data generation incrementally if applicable.
- Document updated DTOs and API contracts.
- Add tests for supported, unsupported and unavailable locales.

## 7. Multilingual SEO

### Spanish launch

Every indexable page must have:

- `<html lang="es">`.
- Unique title.
- Unique meta description.
- Self-referencing canonical URL.
- Spanish Open Graph metadata.
- Valid sitemap entry.
- Crawlable internal links.
- Server-rendered primary content.
- Correct HTTP status.

Do not publish English hreflang alternates until equivalent English pages exist.

### English activation

- Add reciprocal `hreflang="es"` and `hreflang="en"` only for equivalent translated pages.
- Use self-referencing canonical URLs for each language.
- Do not canonicalize English pages to Spanish pages.
- Add only published pages to the sitemap.
- Do not link to nonexistent translations.
- Ensure page content, metadata and HTML language agree.

Do not create location, city, style or discipline landing pages solely to target keyword combinations. Publish them only when they provide real value and sufficient original content.

## 8. User experience

### Spanish launch

- Spanish interface only.
- No inactive English selector.
- No forced browser-language or geolocation redirects.
- URL is the source of truth for locale.
- Components should tolerate longer translated text in the future.

### English activation

- Show only active languages.
- Switch to the equivalent page when available.
- If a translation is unavailable, communicate this clearly.
- Never present untranslated Spanish content as English.

## 9. Acceptance criteria

### Phase 1

- [ ] All public launch routes use `/es/`.
- [ ] `/` resolves to `/es/`.
- [ ] No indexable English routes exist.
- [ ] SSR/prerender returns Spanish content.
- [ ] HTML language is `es`.
- [ ] Every indexable page has correct title, description and canonical.
- [ ] Sitemap includes only valid Spanish pages.
- [ ] Internal links work.
- [ ] Missing resources return HTTP 404.
- [ ] No duplicated entities exist per language.
- [ ] Existing tests and builds pass.
- [ ] Old URLs redirect correctly, if applicable.

### Phase 2

- [ ] English is activated only when reviewed translations exist.
- [ ] English pages contain actual English content.
- [ ] Equivalent pages have reciprocal hreflang.
- [ ] Canonical URLs are self-referencing.
- [ ] Language selector shows active locales only.
- [ ] Language switching preserves the entity when a translation exists.
- [ ] Sitemap contains only published translations.
- [ ] No silent Spanish fallback occurs on English pages.

## 10. Monitoring

Track performance separately by locale:

- Indexed pages.
- Organic impressions and clicks.
- CTR and average position.
- Artist and artwork pages receiving organic traffic.
- Search queries generating visits.
- Relevant user actions and artist contacts.
- 404 errors.
- Canonical and hreflang issues.

Use Google Search Console and analytics with appropriate privacy and consent practices.

## 11. Claude Code execution instructions

### First prompt — Audit only

Read `docs/INTERNATIONALIZATION-SEO-ROADMAP.md`, `CLAUDE.md` and the project documentation.

Execute Phase 0 only.

Do not edit files or change routes.

Inspect the actual repository: Angular, SSR/prerender, NestJS, data models, JSON, routing, SEO, deployment and tests.

Deliver:

- Current architecture.
- Existing URL inventory.
- Differences from the specification.
- Risks.
- Exact migration proposal.
- Files that would require changes.

Do not invent files, routes or versions. Explicitly identify anything that cannot be verified.

### Second prompt — Implementation

After approving the audit:

Implement only Phase 1.

The launch must remain exclusively in Spanish. Prepare the architecture for English, but do not publish English translations or routes.

Before each change:

- Inspect existing usages.
- Preserve current functionality.
- Make small, incremental changes.
- Run relevant tests.
- Report modified files and test results.

Do not perform unrelated refactors or remove existing data.

If URL migration presents SEO risks not covered by the approved plan, stop and request approval.

### Claude Code constraints

- Do not assume example routes match the repository.
- Do not replace the routing system without justification.
- Do not change existing slugs without a redirect map.
- Do not duplicate artists, artworks or locations per language.
- Do not add dependencies without explaining why.
- Do not activate English in production.
- Do not use automatic translations as final content.
- Do not remove tests or reduce coverage to achieve a successful build.
- Document conflicts between this specification and the actual repository before changing code.

## 12. Definition of done

Phase 1 is complete when Animura operates publicly in Spanish under `/es/`, its main pages are server-rendered and indexable with correct metadata, its data remains language-independent, and English can be activated later through configuration and reviewed translations without rebuilding the application.

**This specification does not replace a repository audit. Implementation must follow the actual codebase, versions and deployment architecture.**
## 13. Estado de implementación

**Fase 0 (auditoría):** hecha el 27 de diciembre de 2026. Decisión del dueño: migrar las URLs a `/es/` (las URLs y los QR se pueden regenerar).

**Fase 1 (lanzamiento en español):** implementada el 27 de diciembre de 2026.

### Criterios de aceptación de la Fase 1
- [x] Todas las rutas públicas usan `/es/`: `/es`, `/es/:artista`, `/es/:artista/mapa`, `/es/m/:slug`, `/es/m/:slug/vivo`.
- [x] `/` lleva a `/es` (301 en Nginx; redirect en el navegador).
- [x] No hay rutas indexables en inglés: `/en/…` responde 404 y no aparece en el sitemap.
- [x] El prerender devuelve contenido en español.
- [x] `<html lang="es-MX">` y `og:locale` `es_MX`.
- [x] Cada página indexable tiene título, descripción y canonical propios (títulos y descripciones armados desde los datos: `core/seo/textos-seo.ts`).
- [x] El sitemap solo tiene páginas válidas en español (más las fotos de cada ficha).
- [x] Los enlaces internos funcionan y ya llevan el idioma (ninguno pasa por una redirección).
- [x] Los recursos inexistentes responden 404 real.
- [x] No hay entidades duplicadas por idioma (`traducciones` dentro de la misma obra o artista).
- [x] Las pruebas y el build pasan.
- [x] Las URLs anteriores redirigen con una sola 301 a su equivalente (mapa explícito en `scripts/lib/redirecciones.mjs`).

### Adaptaciones al repositorio
- **Segmentos de ruta:** se conservan los del repo (`/:artista`, `/m/:slug`, `/mapa`); no hay páginas de ubicaciones ni colecciones.
- **Barra final:** el inicio de cada idioma es `/es` (sin barra) y `/es/` redirige a `/es`, igual que el resto de las rutas (`/es/btaj/` → `/es/btaj`). Una sola forma por página, la que genera el router de Angular.
- **«Sin recompilar»:** con prerender estático, activar un idioma no cambia código, pero sí requiere un build (como cualquier cambio de contenido).
- **Modelo de contenido:** los campos de siempre son el español; los demás idiomas van en `traducciones.<idioma>` (en lugar de `translations.es`), así no se migró ningún dato.
- **API (NestJS):** solo tiene `/api/health`; los contratos con idioma se definirán con la API (Fase 2 de `PLAN.md`).

### Piezas
| Qué | Dónde |
|---|---|
| Idiomas soportados y activos, campos traducibles | `libs/shared/src/idiomas.json` |
| Idioma de la URL, enlaces, `lang`, `hreflang` | `apps/web/src/app/core/i18n/idioma.ts` |
| Textos de interfaz | `apps/web/src/app/core/i18n/mensajes.ts` |
| Contenido traducido y su resolución | `libs/shared` (`traducciones`, `localizarObra`, `localizarArtista`) |
| Validación de traducciones | `scripts/lib/validar-traducciones.mjs` (en `npm run data`) |
| Sitemap con `hreflang` y fotos | `scripts/lib/sitemap.mjs` |
| Redirecciones de las URLs anteriores | `scripts/lib/redirecciones.mjs` → `docker/redirecciones.generadas.conf` |

### Cómo activar el inglés (Fase 2)
1. Escribir `EN: Mensajes` en `core/i18n/mensajes.ts` y registrarlo en `MENSAJES.en` (el tipo exige el catálogo completo).
2. Agregar `traducciones.en` revisadas a los artistas y obras que se publicarán en inglés (`npm run data` las valida).
3. Agregar `"en"` a `activos` en `libs/shared/src/idiomas.json`.
4. Agregar el selector de idioma (solo idiomas activos; cambia a la página equivalente si existe).
5. Build. Se prerenderizan solo las páginas traducidas, con `hreflang` recíproco y `x-default`, y el sitemap las incluye.

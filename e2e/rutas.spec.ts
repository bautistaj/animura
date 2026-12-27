import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { requiereWebgl } from './webgl';

/**
 * Prueba de humo de las rutas públicas (los QR dependen de ellas). Corre contra el HTML
 * prerenderizado e hidratado. Las rutas salen de data/*.json con la misma regla que
 * JsonObrasRepository y app.routes.server.ts: obras que no son borrador y artistas con portafolio.
 */
interface ObraDatos { slug: string; estado: string; ar?: unknown }
interface ArtistaDatos { handle: string; tienePortafolio: boolean }

// Rutas relativas a la raíz del repo (donde está playwright.config.ts y desde donde corre).
const leer = <T>(ruta: string): T => JSON.parse(readFileSync(ruta, 'utf8')) as T;
const OBRAS = leer<{ obras: ObraDatos[] }>('data/obras.json').obras.filter((o) => o.estado !== 'borrador');
const HANDLES = leer<{ artistas: ArtistaDatos[] }>('data/artistas.json').artistas.filter((a) => a.tienePortafolio).map((a) => a.handle);

// PNG transparente de 1×1 para las teselas: la prueba no depende de la red ni de OpenStreetMap.
const TESELA = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');

/** Abre la ruta y junta errores de consola y excepciones (incluye errores de hidratación NG05xx). */
async function abrir(page: Page, ruta: string) {
  const errores: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  page.on('pageerror', (e) => errores.push(e.message));
  await page.route('https://tile.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'image/png', body: TESELA }));
  const respuesta = await page.goto(ruta, { waitUntil: 'networkidle' });
  return { respuesta, errores };
}

async function metadatos(page: Page) {
  return page.evaluate(() => ({
    titulo: document.title,
    descripcion: document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '',
    canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '',
    ogTitulo: document.querySelector('meta[property="og:title"]')?.getAttribute('content') ?? '',
    ogImagen: document.querySelector('meta[property="og:image"]')?.getAttribute('content') ?? '',
  }));
}

/** Lo que debe venir ya en el HTML prerenderizado (WhatsApp y los buscadores no ejecutan JS). */
async function htmlPrerenderizado(page: Page, ruta: string): Promise<string> {
  const r = await page.request.get(ruta);
  expect(r.status(), `${ruta} responde 200`).toBe(200);
  return r.text();
}

const RUTAS: { ruta: string; conImagen: boolean }[] = [
  { ruta: '/es', conImagen: true },
  ...HANDLES.flatMap((h) => [
    { ruta: `/es/${h}`, conImagen: true },
    { ruta: `/es/${h}/mapa`, conImagen: true },
  ]),
  ...OBRAS.map((o) => ({ ruta: `/es/m/${o.slug}`, conImagen: true })),
];

test.describe('rutas públicas', () => {
  for (const { ruta, conImagen } of RUTAS) {
    test(`${ruta} carga, hidrata sin errores y trae sus metadatos`, async ({ page }) => {
      const html = await htmlPrerenderizado(page, ruta);
      expect(html, 'título prerenderizado').toMatch(/<title>[^<]+ · Animura<\/title>/);
      expect(html, 'og:title prerenderizado').toContain('property="og:title"');
      if (conImagen) expect(html, 'og:image prerenderizado').toContain('property="og:image"');

      const { respuesta, errores } = await abrir(page, ruta);
      expect(respuesta?.status()).toBe(200);
      await expect(page.locator('h1').first()).toBeVisible();

      const meta = await metadatos(page);
      expect(meta.titulo).toMatch(/ · Animura$/);
      expect(meta.descripcion.length).toBeGreaterThan(20);
      expect(meta.ogTitulo).toBe(meta.titulo);
      expect(new URL(meta.canonical).pathname).toBe(ruta);
      if (conImagen) expect(meta.ogImagen).toMatch(/^https?:\/\/.+-og\.jpg$/);

      expect(errores, 'sin errores en consola').toEqual([]);
    });
  }
});

test.describe('visor AR', () => {
  for (const obra of OBRAS.filter((o) => o.ar)) {
    test(`/es/m/${obra.slug} enlaza al visor existente en /es/m/${obra.slug}/vivo`, async ({ page }) => {
      await abrir(page, `/es/m/${obra.slug}`);
      const boton = page.locator('a.btn-vivo');
      await expect(boton).toHaveAttribute('href', `/es/m/${obra.slug}/vivo`);

      // El visor lo sirve Nginx, no Angular: la navegación debe ser completa y llegar a viewer.html.
      await boton.click();
      await page.waitForURL(`**/es/m/${obra.slug}/vivo`);
      await expect(page.locator('script[src="/assets/lib/mindar-image-aframe.prod.js"]')).toHaveCount(1);
    });
  }

  test('las obras sin AR no muestran el botón', async ({ page }) => {
    const sinAr = OBRAS.find((o) => !o.ar);
    test.skip(!sinAr, 'todas las obras tienen AR');
    await abrir(page, `/es/m/${sinAr!.slug}`);
    await expect(page.locator('a.btn-vivo')).toHaveCount(0);
  });

  test('/ar/:slug/ redirige con 301 directo a /es/m/:slug/vivo', async ({ request }) => {
    const slug = OBRAS.find((o) => o.ar)?.slug ?? 'cualquiera';
    const r = await request.get(`/ar/${slug}/`, { maxRedirects: 0 });
    expect(r.status()).toBe(301);
    expect(r.headers()['location']).toBe(`/es/m/${slug}/vivo`);
  });
});

/**
 * Un QR o enlace roto debe quedarse en su URL con la página 404 de Animura. Cubre el caso que
 * dejaba la página en blanco y saltaba a / (NG0203: inject() después de un await en los resolvers).
 * `/es/esta-ruta-no-existe` pasa por el resolver de /:artista; `/es/m/…` por el de la ficha;
 * `/en/…` no hace match (idioma no activo) y una ruta sin idioma que nunca existió tampoco se redirige.
 */
test.describe('no encontrado', () => {
  for (const ruta of ['/es/esta-ruta-no-existe', '/es/m/obra-que-no-existe', '/es/esta-ruta-no-existe/mapa', '/esta-ruta-no-existe', '/en', '/en/btaj']) {
    test(`${ruta} responde 404 y muestra la página de Animura sin cambiar la URL`, async ({ page }) => {
      const { respuesta, errores } = await abrir(page, ruta);
      expect(respuesta?.status()).toBe(404);
      await expect(page.getByRole('heading', { level: 1, name: 'Esta barda está vacía' })).toBeVisible();
      expect(new URL(page.url()).pathname).toBe(ruta);
      // El único error esperado es el del propio documento 404.
      expect(errores.filter((e) => !e.includes('status of 404'))).toEqual([]);
    });
  }
});

/** maplibre-gl.css es una hoja aparte (/maplibre.css) que solo carga el componente del mapa. */
test.describe('CSS de MapLibre', () => {
  for (const [ruta, conMapa] of [['/es', true], [`/es/${HANDLES[0]}`, false], [`/es/m/${OBRAS[0].slug}`, false]] as const) {
    test(`${ruta} ${conMapa ? 'lo descarga con el mapa' : 'no lo descarga'}`, async ({ page }) => {
      const hojas: string[] = [];
      page.on('request', (r) => r.resourceType() === 'stylesheet' && hojas.push(new URL(r.url()).pathname));
      await abrir(page, ruta);
      if (conMapa) await requiereWebgl(page);
      if (conMapa) await expect(page.locator('.maplibregl-ctrl-group').first()).toBeVisible();
      expect(hojas.includes('/maplibre.css')).toBe(conMapa);
    });
  }
});

/** SEO en el HTML prerenderizado: imagen para compartir, datos estructurados, sitemap y robots. */
test.describe('SEO', () => {
  const tipoLd = (ruta: string) => (ruta === '/es' ? 'WebSite' : ruta.startsWith('/es/m/') ? 'VisualArtwork' : ruta.endsWith('/mapa') ? null : 'ProfilePage');
  const atributo = (html: string, prop: string) => html.match(new RegExp(`<meta property="${prop}" content="([^"]*)"`))?.[1] ?? null;

  for (const { ruta } of RUTAS) {
    test(`${ruta}: og:image JPG de 1200×630 que existe, y JSON-LD válido`, async ({ request }) => {
      const html = await (await request.get(ruta)).text();
      const og = atributo(html, 'og:image');
      expect(og).toMatch(/-og\.jpg$/);
      expect(atributo(html, 'og:image:width')).toBe('1200');
      expect(atributo(html, 'og:image:height')).toBe('630');
      expect(atributo(html, 'og:image:alt')?.length).toBeGreaterThan(5);
      const img = await request.get(new URL(og!).pathname);
      expect(img.status(), `${og} existe`).toBe(200);
      expect(img.headers()['content-type']).toContain('image/jpeg');

      const ld = html.match(/<script id="datos-estructurados" type="application\/ld\+json">([^<]*)<\/script>/)?.[1];
      const tipo = tipoLd(ruta);
      if (!tipo) {
        expect(ld).toBeUndefined();
        return;
      }
      // Uno o varios bloques (la entidad y, en perfil y ficha, sus migas de pan)
      const datos = ([] as Record<string, unknown>[]).concat(JSON.parse(ld!));
      expect(datos.every((d) => d['@context'] === 'https://schema.org')).toBe(true);
      expect(datos.map((d) => d['@type'])).toContain(tipo);
      if (tipo !== 'WebSite') {
        const migas = datos.find((d) => d['@type'] === 'BreadcrumbList') as { itemListElement: { item: string }[] } | undefined;
        expect(migas, 'migas de pan').toBeDefined();
        // La última miga es la propia página
        expect(new URL(migas!.itemListElement.at(-1)!.item).pathname).toBe(ruta);
      }
    });
  }

  test('sitemap.xml lista exactamente las rutas públicas y robots.txt lo anuncia', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text();
    const rutas = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    expect(rutas.sort()).toEqual(RUTAS.map((r) => r.ruta).sort());
    const robots = await (await request.get('/robots.txt')).text();
    expect(robots).toMatch(/^Sitemap: https?:\/\/.+\/sitemap\.xml$/m);
    expect(robots).toContain('Disallow: /*/m/*/vivo');
  });

  test('la página 404 no lleva imagen ni datos estructurados', async ({ request }) => {
    const html = await (await request.get('/404/')).text();
    expect(html).not.toContain('property="og:image"');
    expect(html).not.toContain('datos-estructurados');
  });
});

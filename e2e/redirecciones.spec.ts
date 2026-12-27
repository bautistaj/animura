import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

/**
 * Migración a /es/ (docs/INTERNATIONALIZATION-SEO-ROADMAP.md, Fase 1). Cada URL anterior llega a su
 * equivalente con una sola redirección 301 y la página final responde 200; lo que nunca existió sigue
 * en 404; /en no se publica. Lo esperado se calcula aquí, aparte de scripts/lib/redirecciones.mjs.
 */
interface ObraDatos { slug: string; estado: string; ar?: unknown }
interface ArtistaDatos { handle: string; tienePortafolio: boolean }
const leer = <T>(ruta: string): T => JSON.parse(readFileSync(ruta, 'utf8')) as T;
const OBRAS = leer<{ obras: ObraDatos[] }>('data/obras.json').obras.filter((o) => o.estado !== 'borrador');
const HANDLES = leer<{ artistas: ArtistaDatos[] }>('data/artistas.json').artistas.filter((a) => a.tienePortafolio).map((a) => a.handle);
const CON_AR = OBRAS.filter((o) => o.ar);

const MAPA: [string, string][] = [
  ['/', '/es'],
  ['/es/', '/es'],
  ...HANDLES.flatMap((h): [string, string][] => [
    [`/${h}`, `/es/${h}`],
    [`/${h}/`, `/es/${h}`],
    [`/${h}/mapa`, `/es/${h}/mapa`],
  ]),
  ...OBRAS.map((o): [string, string] => [`/m/${o.slug}`, `/es/m/${o.slug}`]),
  ...CON_AR.flatMap((o): [string, string][] => [
    [`/m/${o.slug}/vivo`, `/es/m/${o.slug}/vivo`],
    [`/ar/${o.slug}/`, `/es/m/${o.slug}/vivo`],
  ]),
  // Una sola URL por página: sin barra final
  [`/es/${HANDLES[0]}/`, `/es/${HANDLES[0]}`],
  [`/es/m/${OBRAS[0].slug}/`, `/es/m/${OBRAS[0].slug}`],
];

test.describe('URLs anteriores', () => {
  for (const [vieja, nueva] of MAPA) {
    test(`${vieja} → 301 → ${nueva} (200)`, async ({ request }) => {
      const r = await request.get(vieja, { maxRedirects: 0 });
      expect(r.status()).toBe(301);
      expect(new URL(r.headers()['location'], 'http://x').pathname).toBe(nueva);
      // Sin cadenas: el destino responde directo
      const final = await request.get(nueva, { maxRedirects: 0 });
      expect(final.status(), `${nueva} responde sin otra redirección`).toBe(200);
    });
  }
});

test('ningún idioma inactivo se publica ni aparece en el sitemap', async ({ request }) => {
  for (const ruta of ['/en', `/en/${HANDLES[0]}`, `/en/m/${OBRAS[0].slug}`]) {
    expect((await request.get(ruta, { maxRedirects: 0 })).status(), ruta).toBe(404);
  }
  const xml = await (await request.get('/sitemap.xml')).text();
  const rutas = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  expect(rutas.length).toBeGreaterThan(0);
  expect(rutas.every((r) => r === '/es' || r.startsWith('/es/'))).toBe(true);
  expect(xml).not.toContain('hreflang');
});

test('el HTML prerenderizado declara español de México y enlaza dentro de /es', async ({ request }) => {
  for (const ruta of ['/es', `/es/${HANDLES[0]}`, `/es/m/${OBRAS[0].slug}`]) {
    const html = await (await request.get(ruta)).text();
    expect(html, ruta).toMatch(/<html lang="es-MX"/);
    expect(html).toContain('<meta property="og:locale" content="es_MX">');
    // Con solo español activo no se publica ningún hreflang (ni en el sitemap)
    expect(html, `${ruta} sin hreflang`).not.toContain('hreflang');
    // Los enlaces internos ya llevan el idioma: ninguno apunta a una URL que redirige
    const internos = [...html.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)].map((m) => m[1]).filter((h) => !/^\/(assets|media|maplibre\.css|styles-|main-|chunk-)/.test(h));
    expect(internos.length).toBeGreaterThan(0);
    expect(internos.filter((h) => h !== '/es' && !h.startsWith('/es/')), ruta).toEqual([]);
  }
});

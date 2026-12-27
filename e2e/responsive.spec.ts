import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

/**
 * Responsive (Fase 6): ninguna ruta se desborda a lo ancho, del celular más angosto que se sigue
 * usando (320 px, iPhone SE) a una pantalla grande (1920 px). Si algo se sale, la prueba dice qué.
 */
interface ObraDatos { slug: string; estado: string }
interface ArtistaDatos { handle: string; tienePortafolio: boolean }
const leer = <T>(ruta: string): T => JSON.parse(readFileSync(ruta, 'utf8')) as T;
const OBRAS = leer<{ obras: ObraDatos[] }>('data/obras.json').obras.filter((o) => o.estado !== 'borrador');
const HANDLES = leer<{ artistas: ArtistaDatos[] }>('data/artistas.json').artistas.filter((a) => a.tienePortafolio).map((a) => a.handle);
const RUTAS = ['/es', ...HANDLES.flatMap((h) => [`/es/${h}`, `/es/${h}/mapa`]), ...OBRAS.map((o) => `/es/m/${o.slug}`), '/404/'];

const TESELA = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
// El ancho se fija aquí: basta con un proyecto (escritorio), no hace falta repetirlo en el de celular.
test.skip(({ isMobile }) => isMobile, 'cubierto por el proyecto de escritorio');

test.beforeEach(async ({ page }) => {
  await page.route('https://tile.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'image/png', body: TESELA }));
});

for (const ancho of [320, 1920]) {
  test.describe(`${ancho} px de ancho`, () => {
    test.use({ viewport: { width: ancho, height: ancho === 320 ? 640 : 1080 } });
    for (const ruta of RUTAS) {
      test(`${ruta} no se desborda a lo ancho`, async ({ page }) => {
        await page.goto(ruta, { waitUntil: 'networkidle' });
        const desborde = await page.evaluate(() => {
          const ancho = document.documentElement.clientWidth;
          // Los elementos visibles que se salen por la derecha (los del mapa no cuentan: el lienzo se recorta)
          const fuera = [...document.querySelectorAll('body *')]
            .filter((e) => !e.closest('.maplibregl-map, .solo-lector, .saltar') && e.getClientRects().length)
            .filter((e) => e.getBoundingClientRect().right > ancho + 1)
            .map((e) => `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : ''}`);
          return { scroll: document.documentElement.scrollWidth - ancho, fuera: [...new Set(fuera)].slice(0, 8) };
        });
        expect(desborde.scroll, `se sale: ${desborde.fuera.join(', ')}`).toBeLessThanOrEqual(0);
      });
    }
  });
}

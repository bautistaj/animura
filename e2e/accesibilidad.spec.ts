import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

/**
 * Accesibilidad (Fase 6): auditoría automática con axe (WCAG 2.1 A/AA y buenas prácticas) en todas
 * las rutas, con el celular en claro y en oscuro, y navegación con teclado. No se tolera ningún
 * hallazgo: si axe marca algo, la prueba lista qué y dónde.
 */
interface ObraDatos { slug: string; estado: string }
interface ArtistaDatos { handle: string; tienePortafolio: boolean }
const leer = <T>(ruta: string): T => JSON.parse(readFileSync(ruta, 'utf8')) as T;
const OBRAS = leer<{ obras: ObraDatos[] }>('data/obras.json').obras.filter((o) => o.estado !== 'borrador');
const HANDLES = leer<{ artistas: ArtistaDatos[] }>('data/artistas.json').artistas.filter((a) => a.tienePortafolio).map((a) => a.handle);
const RUTAS = ['/es', ...HANDLES.flatMap((h) => [`/es/${h}`, `/es/${h}/mapa`]), ...OBRAS.map((o) => `/es/m/${o.slug}`), '/404/'];

const TESELA = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
test.beforeEach(async ({ page }) => {
  await page.route('https://tile.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'image/png', body: TESELA }));
});

async function auditar(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze();
  return violations.flatMap((v) => v.nodes.map((n) => `[${v.impact}] ${v.id}: ${n.target.join(' ')} — ${v.help}`));
}

for (const esquema of ['light', 'dark'] as const) {
  test.describe(`axe con el celular en ${esquema === 'light' ? 'claro' : 'oscuro'}`, () => {
    test.use({ colorScheme: esquema });
    for (const ruta of RUTAS) {
      test(`${ruta} sin hallazgos`, async ({ page }) => {
        await page.goto(ruta, { waitUntil: 'networkidle' });
        expect(await auditar(page)).toEqual([]);
      });
    }
  });
}

test.describe('teclado', () => {
  for (const ruta of ['/es', `/es/${HANDLES[0]}`, `/es/m/${OBRAS[0].slug}`]) {
    test(`${ruta}: «Saltar al contenido» es lo primero y lleva el foco al contenido`, async ({ page, browserName }) => {
      await page.goto(ruta, { waitUntil: 'networkidle' });
      // En Safari, Tab solo recorre campos de formulario; los enlaces se alcanzan con Opción+Tab.
      await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
      const saltar = page.getByRole('link', { name: 'Saltar al contenido' });
      await expect(saltar).toBeFocused();
      await expect(saltar).toBeInViewport();
      await expect(saltar).toHaveAttribute('href', `${ruta}#contenido`);
      await page.keyboard.press('Enter');
      await expect(page.locator('#contenido')).toBeFocused();
      expect(new URL(page.url()).pathname).toBe(ruta);
    });
  }

  test('los enlaces internos del perfil llevan a su sección sin salir del perfil', async ({ page, isMobile }) => {
    const ruta = `/es/${HANDLES[0]}`;
    await page.goto(ruta, { waitUntil: 'networkidle' });
    // En el celular «Contacto» de la cabecera se oculta; el botón fijo de encargar hace lo mismo
    const enlace = isMobile ? page.locator('.p-cta-fijo a') : page.locator('.p-barra a', { hasText: 'Contacto' });
    await enlace.click();
    await expect(page).toHaveURL(new RegExp(`${ruta}#contacto$`));
    await expect(page.locator('#contacto')).toBeInViewport();
  });
});

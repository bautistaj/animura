import { expect, test, type Page } from '@playwright/test';

/**
 * Aislamiento de temas: el tema fijo de Animura (sin artista) y el del artista no se contaminan
 * al navegar, ni dependen del modo del celular o del botón de modo del perfil.
 */
const TESELA = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
const CARBON = 'rgb(21, 16, 14)'; // --animura-carbon

test.beforeEach(async ({ page }) => {
  await page.route('https://tile.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'image/png', body: TESELA }));
});

async function tema(page: Page) {
  return page.evaluate(() => {
    const html = document.documentElement;
    const css = getComputedStyle(html);
    return {
      preset: html.getAttribute('data-tema'),
      tipografia: html.getAttribute('data-tipografia'),
      acentoEnLinea: html.style.getPropertyValue('--acento'),
      acento: css.getPropertyValue('--acento').trim().toLowerCase(),
      fondo: getComputedStyle(document.body).backgroundColor,
      botonModo: document.querySelectorAll('.modo').length,
    };
  });
}

for (const esquema of ['light', 'dark'] as const) {
  test(`/ usa el tema fijo de Animura con el celular en ${esquema}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: esquema });
    await page.goto('/es', { waitUntil: 'networkidle' });
    const t = await tema(page);
    expect(t.preset).toBeNull();
    expect(t.acento).toBe('#ff6a2a');
    await expect(page.locator('body')).toHaveCSS('background-color', CARBON);
  });
}

test('el modo elegido en un perfil no cambia el mapa global', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('animura-modo', 'claro'));
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/es', { waitUntil: 'networkidle' });
  await expect(page.locator('body')).toHaveCSS('background-color', CARBON);
  expect((await tema(page)).botonModo).toBe(0);
});

test('navegar de un perfil al mapa global limpia el tema del artista', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/es/btaj', { waitUntil: 'networkidle' });
  const enPerfil = await tema(page);
  expect(enPerfil.preset).toBe('papel');
  expect(enPerfil.acentoEnLinea).not.toBe('');
  expect(enPerfil.botonModo).toBe(1);

  // Navegación del router (sin recargar), desde la barra de Animura
  await page.locator('.barra-animura__enlaces').getByRole('link', { name: /^Mapa/ }).click();
  await page.waitForURL((u) => u.pathname === '/es');
  await expect(page.locator('h1')).toBeVisible();
  const enMapa = await tema(page);
  expect(enMapa.preset).toBeNull();
  expect(enMapa.tipografia).toBeNull();
  expect(enMapa.acentoEnLinea).toBe('');
  expect(enMapa.acento).toBe('#ff6a2a');
  await expect(page.locator('body')).toHaveCSS('background-color', CARBON);
});

test('la barra de Animura conserva la identidad de la plataforma dentro del perfil', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/es/btaj', { waitUntil: 'networkidle' });
  await expect(page.locator('.barra-animura')).toHaveCSS('background-color', CARBON);
  await expect(page.locator('body')).not.toHaveCSS('background-color', CARBON);
});

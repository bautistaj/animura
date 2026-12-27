import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

/**
 * Portafolios Standard / Premium (docs/ANIMURA-PORTAFOLIOS.md). Las expectativas salen de
 * data/artistas.json: un artista es Premium solo si tiene portafolio.variante = 'premium' con
 * objeto `premium` (la misma regla que resolverPortafolio).
 */
interface ArtistaDatos {
  handle: string;
  tienePortafolio: boolean;
  portafolio?: { variante: string; premium?: { bloques?: { tipo: string; obra?: string }[] } };
}
const ARTISTAS = (JSON.parse(readFileSync('data/artistas.json', 'utf8')) as { artistas: ArtistaDatos[] }).artistas.filter((a) => a.tienePortafolio);
const esPremium = (a: ArtistaDatos) => a.portafolio?.variante === 'premium' && !!a.portafolio.premium && typeof a.portafolio.premium === 'object';
const STANDARD = ARTISTAS.filter((a) => !esPremium(a));
const PREMIUM = ARTISTAS.filter(esPremium);
const ORDEN_PREMIUM_DEFECTO = ['cifras', 'murales', 'proceso', 'ilustraciones', 'mapa', 'firma', 'contacto'];
const UNICOS_REPETIBLES = new Set(['cita', 'destacada']);

/** Orden configurado sin repetir los bloques únicos (la misma regla que resolverPortafolio). */
function ordenConfigurado(a: ArtistaDatos): string[] {
  const tipos = a.portafolio?.premium?.bloques?.map((b) => b.tipo) ?? ORDEN_PREMIUM_DEFECTO;
  return tipos.filter((t, i) => UNICOS_REPETIBLES.has(t) || tipos.indexOf(t) === i);
}
/** ¿`hijo` aparece dentro de `padre` en el mismo orden (pueden faltar bloques sin datos)? */
function esSubsecuencia(hijo: string[], padre: string[]): boolean {
  let j = 0;
  for (const t of padre) if (hijo[j] === t) j++;
  return j === hijo.length;
}

test.describe('Standard', () => {
  for (const a of STANDARD) {
    test(`/es/${a.handle} es Standard y no muestra bloques de Premium`, async ({ page }) => {
      await page.goto(`/es/${a.handle}`, { waitUntil: 'networkidle' });
      await expect(page.locator('main')).toHaveAttribute('data-variante', 'standard');
      for (const id of ['proceso']) await expect(page.locator(`#${id}`)).toHaveCount(0);
      await expect(page.locator('.p-cifras, .p-destacada, .p-cita')).toHaveCount(0);
    });

    test(`/es/${a.handle}: si un bloque solo tiene la obra de la portada, no repite su foto`, async ({ page }) => {
      await page.goto(`/es/${a.handle}`, { waitUntil: 'networkidle' });
      const portada = await page.locator('.p-portada__foto img').getAttribute('src');
      test.skip(!portada || (await page.locator('.p-compacto').count()) === 0, 'ningún bloque se reduce a la obra de la portada');
      // La imagen de la portada aparece una sola vez en <main>
      const usos = await page.locator('main img').evaluateAll((imgs, src) => imgs.filter((i) => (i as HTMLImageElement).getAttribute('src')?.split('-').slice(0, -1).join('-') === src!.split('-').slice(0, -1).join('-')).length, portada);
      expect(usos).toBe(1);
    });
  }
});

test.describe('Premium', () => {
  test('hay al menos un portafolio Premium en los datos', () => {
    expect(PREMIUM.length).toBeGreaterThan(0);
  });

  for (const a of PREMIUM) {
    test(`/es/${a.handle} es Premium y pinta sus bloques en el orden configurado`, async ({ page }) => {
      await page.goto(`/es/${a.handle}`, { waitUntil: 'networkidle' });
      await expect(page.locator('main')).toHaveAttribute('data-variante', 'premium');
      const bloques = await page.locator('main [data-bloque]').evaluateAll((els) => els.map((e) => e.getAttribute('data-bloque')!));
      expect(bloques.length).toBeGreaterThan(0);
      expect(esSubsecuencia(bloques, ordenConfigurado(a)), `${bloques.join(', ')} ⊄ ${ordenConfigurado(a).join(', ')}`).toBe(true);
      // Premium no usa la línea de trayectoria de Standard
      await expect(page.locator('[aria-label="Trayectoria"]')).toHaveCount(0);
    });

    test(`/es/${a.handle}: los bloques Premium configurados se ven`, async ({ page }) => {
      await page.goto(`/es/${a.handle}`, { waitUntil: 'networkidle' });
      const tipos = new Set(ordenConfigurado(a));
      if (tipos.has('proceso')) {
        await page.locator('#proceso').scrollIntoViewIfNeeded();
        await expect(page.locator('#proceso')).toBeVisible();
        await expect(page.locator('#proceso .p-pasos li')).toHaveCount(3);
      }
      for (const b of a.portafolio?.premium?.bloques?.filter((x) => x.tipo === 'destacada') ?? []) {
        await expect(page.locator(`#obra-${b.obra}`)).toBeVisible();
      }
      if (tipos.has('cifras')) await expect(page.locator('.p-cifras dd').first()).toBeVisible();
      if (tipos.has('contacto')) await expect(page.locator('#contacto.p-contacto--destacado')).toBeVisible();
    });
  }
});

test('Premium en escritorio: el botón de encargar flota cuando la cabecera sale de la vista', async ({ page, isMobile }) => {
  test.skip(isMobile, 'en el celular el botón fijo ya existe en Standard');
  const a = PREMIUM.find((x) => ordenConfigurado(x).includes('contacto'));
  test.skip(!a, 'ningún Premium con contacto');
  await page.goto(`/es/${a!.handle}`, { waitUntil: 'networkidle' });
  const flotante = page.locator('.p-cta-fijo--premium');
  await expect(flotante).toHaveClass(/p-cta-fijo--arriba/);
  await page.evaluate(() => window.scrollTo(0, window.innerHeight * 1.5));
  await expect(flotante).not.toHaveClass(/p-cta-fijo--arriba/);
  await expect(flotante).not.toHaveClass(/p-cta-fijo--oculto/);
  await page.locator('#contacto').scrollIntoViewIfNeeded();
  await expect(flotante).toHaveClass(/p-cta-fijo--oculto/);
});

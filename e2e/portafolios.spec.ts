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
  portafolio?: { variante: string; premium?: unknown };
}
const ARTISTAS = (JSON.parse(readFileSync('data/artistas.json', 'utf8')) as { artistas: ArtistaDatos[] }).artistas.filter((a) => a.tienePortafolio);
const esPremium = (a: ArtistaDatos) => a.portafolio?.variante === 'premium' && !!a.portafolio.premium && typeof a.portafolio.premium === 'object';
const STANDARD = ARTISTAS.filter((a) => !esPremium(a));

test.describe('Standard', () => {
  for (const a of STANDARD) {
    test(`/${a.handle} es Standard y no muestra bloques de Premium`, async ({ page }) => {
      await page.goto(`/${a.handle}`, { waitUntil: 'networkidle' });
      await expect(page.locator('main')).toHaveAttribute('data-variante', 'standard');
      for (const id of ['proceso']) await expect(page.locator(`#${id}`)).toHaveCount(0);
      await expect(page.locator('.p-cifras, .p-destacada, .p-cita')).toHaveCount(0);
    });

    test(`/${a.handle}: si un bloque solo tiene la obra de la portada, no repite su foto`, async ({ page }) => {
      await page.goto(`/${a.handle}`, { waitUntil: 'networkidle' });
      const portada = await page.locator('.p-portada__foto img').getAttribute('src');
      test.skip(!portada || (await page.locator('.p-compacto').count()) === 0, 'ningún bloque se reduce a la obra de la portada');
      // La imagen de la portada aparece una sola vez en <main>
      const usos = await page.locator('main img').evaluateAll((imgs, src) => imgs.filter((i) => (i as HTMLImageElement).getAttribute('src')?.split('-').slice(0, -1).join('-') === src!.split('-').slice(0, -1).join('-')).length, portada);
      expect(usos).toBe(1);
    });
  }
});

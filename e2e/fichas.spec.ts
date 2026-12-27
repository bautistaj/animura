import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

/**
 * Fichas de obra (/m/:slug), Fase 5. Recorre todas las obras publicadas de data/obras.json y
 * calcula lo esperado con las mismas reglas que vistaFicha(): cada sección aparece solo si hay datos.
 */
interface Media { id: string; etapa: string; alt: string; esPortada?: boolean }
interface ObraDatos {
  slug: string;
  titulo: string;
  estado: string;
  historia: string;
  cita?: string;
  autores: { handle: string; rol: string }[];
  ubicacion?: { punto: { coordinates: [number, number] } | null; publica: boolean; porConfirmar?: boolean; lugar: string; municipio: string };
  media: Media[];
  ar?: unknown;
}
interface ArtistaDatos { handle: string; nombre: string; tienePortafolio: boolean }

const leer = <T>(ruta: string): T => JSON.parse(readFileSync(ruta, 'utf8')) as T;
const OBRAS = leer<{ obras: ObraDatos[] }>('data/obras.json').obras.filter((o) => o.estado !== 'borrador');
const ARTISTAS = leer<{ artistas: ArtistaDatos[] }>('data/artistas.json').artistas;

const ROL: Record<string, string> = { autor: 'Autor', coautor: 'Con', colaborador: 'Colaboración' };
const PROCESO = new Set(['boceto', 'trazo', 'proceso']);
const portada = (o: ObraDatos) => o.media.find((m) => m.esPortada) ?? o.media[0];
const conPin = (o: ObraDatos) => {
  const u = o.ubicacion;
  const c = u?.punto?.coordinates;
  return !!u?.publica && !u.porConfirmar && !!c && Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90;
};
const autoresConocidos = (o: ObraDatos) => o.autores.flatMap((au) => ARTISTAS.filter((a) => a.handle === au.handle).map((a) => ({ ...a, rol: au.rol })));
const principal = (o: ObraDatos) => autoresConocidos(o).find((a) => a.tienePortafolio);
const relacionadas = (o: ObraDatos) => {
  const p = principal(o);
  return p ? OBRAS.filter((x) => x.slug !== o.slug && x.autores.some((au) => au.handle === p.handle)).length : 0;
};

for (const o of OBRAS) {
  test.describe(`/es/m/${o.slug}`, () => {
    test('está prerenderizada con su título', async ({ request }) => {
      const r = await request.get(`/es/m/${o.slug}`);
      expect(r.status()).toBe(200);
      const html = await r.text();
      expect(html).toMatch(/<h1[^>]*>/);
      expect(html).toContain(o.titulo);
      expect(html).toContain('class="f-cuerpo"'); // el contenido viene en el HTML, no solo tras hidratar
    });

    test('accesible: un solo h1, imágenes con alt y botones con nombre', async ({ page }) => {
      await page.goto(`/es/m/${o.slug}`, { waitUntil: 'networkidle' });
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toHaveText(o.titulo);
      expect(await page.locator('img:not([alt])').count(), 'imágenes sin atributo alt').toBe(0);
      const sinNombre = await page.locator('button').evaluateAll((bs) =>
        bs.filter((b) => !(b.getAttribute('aria-label') || b.textContent?.trim() || b.querySelector('img[alt]:not([alt=""])'))).length,
      );
      expect(sinNombre, 'botones sin nombre accesible').toBe(0);
      await expect(page.locator('main')).toHaveCount(1);
      await expect(page.locator('.barra-animura')).toBeVisible();
    });

    test('muestra cada sección solo si hay datos', async ({ page }) => {
      await page.goto(`/es/m/${o.slug}`, { waitUntil: 'networkidle' });
      const fotos = o.media.filter((m) => m !== portada(o));
      const proceso = fotos.filter((m) => PROCESO.has(m.etapa));

      // Autoría: cada autor conocido con su rol
      const autores = autoresConocidos(o);
      const lista = page.getByRole('list', { name: 'Autoría' });
      await expect(lista.locator('li')).toHaveCount(autores.length);
      for (const a of autores) await expect(lista).toContainText(`${a.nombre}${ROL[a.rol]}`);

      // Historia, proceso y más fotos
      await expect(page.locator('#t-historia')).toHaveCount(o.historia.trim() || o.cita ? 1 : 0);
      await expect(page.locator('#t-proceso')).toHaveCount(proceso.length ? 1 : 0);
      await expect(page.locator('.f-pasos li')).toHaveCount(proceso.length);
      await expect(page.locator('#t-fotos')).toHaveCount(fotos.length > proceso.length ? 1 : 0);

      // Ficha técnica: siempre, con el tipo
      await expect(page.locator('.f-datos')).toContainText('Tipo');

      // Ubicación: solo pública; cómo llegar y mapa, solo con pin
      await expect(page.locator('#t-donde')).toHaveCount(o.ubicacion?.publica ? 1 : 0);
      await expect(page.getByRole('link', { name: 'Ver en el mapa' })).toHaveCount(conPin(o) ? 1 : 0);
      await expect(page.getByRole('link', { name: 'Cómo llegar' })).toHaveCount(conPin(o) ? 1 : 0);
      if (o.ubicacion && !o.ubicacion.publica) await expect(page.locator('.f-titulo .kicker')).not.toContainText(o.ubicacion.lugar);

      // Más de [artista]: hasta 3 obras del autor principal
      const n = Math.min(3, relacionadas(o));
      await expect(page.locator('#t-mas-obras')).toHaveCount(n ? 1 : 0);
      await expect(page.locator('.f-mas-obras li')).toHaveCount(n);
      if (n) await expect(page.locator('#t-mas-obras')).toHaveText(`Más de ${principal(o)!.nombre}`);
    });

    test(o.ar ? 'enlaza al visor AR existente' : 'no muestra el botón AR', async ({ page }) => {
      await page.goto(`/es/m/${o.slug}`, { waitUntil: 'networkidle' });
      const boton = page.locator('a.btn-vivo');
      if (o.ar) await expect(boton).toHaveAttribute('href', `/es/m/${o.slug}/vivo`);
      else await expect(boton).toHaveCount(0);
    });
  });
}

test('las fotos se abren en grande', async ({ page }) => {
  const o = OBRAS.find((x) => x.media.filter((m) => PROCESO.has(m.etapa)).length)!;
  await page.goto(`/es/m/${o.slug}`, { waitUntil: 'networkidle' });
  await page.locator('.f-pasos button').first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
});

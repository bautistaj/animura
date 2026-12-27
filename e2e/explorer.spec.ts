import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { requiereWebgl } from './webgl';

/**
 * Explorer global (/) y del artista (/:artista/mapa): criterios de ANIMURA-EXPLORER-SPEC §10.
 * Los valores esperados salen de data/*.json con las mismas reglas que la app.
 */
interface ObraDatos {
  slug: string;
  titulo: string;
  tipo: string;
  categoria: string;
  estado: string;
  autores: { handle: string }[];
  ubicacion?: { punto: { coordinates: [number, number] } | null; publica: boolean; porConfirmar?: boolean; municipio: string };
  ar?: unknown;
}
const leer = <T>(ruta: string): T => JSON.parse(readFileSync(ruta, 'utf8')) as T;
const OBRAS = leer<{ obras: ObraDatos[] }>('data/obras.json').obras.filter((o) => o.estado !== 'borrador');
const conPin = (o: ObraDatos) => !!o.ubicacion?.punto && o.ubicacion.publica && !o.ubicacion.porConfirmar;

const TESELA = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');

test.beforeEach(async ({ page }) => {
  await page.route('https://tile.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'image/png', body: TESELA }));
});

const tarjetas = (page: Page) => page.locator('.m-lista > li');
const pines = (page: Page) => page.locator('.mapa__pin');

async function abrirExplorer(page: Page, url = '/es') {
  await page.goto(url, { waitUntil: 'networkidle' });
  await requiereWebgl(page);
  await expect(page.locator('.mapa__estado')).toHaveCount(0); // mapa listo
}

async function abrirFiltros(page: Page) {
  const boton = page.getByRole('button', { name: /^Filtros/ });
  if ((await boton.getAttribute('aria-expanded')) !== 'true') await boton.click();
  return page.locator('#m-filtros');
}

test.describe('Explorer global', () => {
  test('lista murales, ilustraciones y lienzos; solo las ubicaciones públicas y confirmadas llevan pin', async ({ page }) => {
    await abrirExplorer(page);
    await expect(tarjetas(page)).toHaveCount(OBRAS.length);
    await expect(pines(page)).toHaveCount(OBRAS.filter(conPin).length);
    // Las obras sin pin siguen en la lista, con su estado de ubicación
    for (const o of OBRAS.filter((x) => !conPin(x))) {
      await expect(page.locator(`#obra-${o.slug} .m-tarjeta__nota`)).toBeVisible();
    }
  });

  test('el prerender trae la lista y no inicializa el mapa', async ({ request }) => {
    const html = await (await request.get('/es')).text();
    for (const o of OBRAS) expect(html).toContain(`id="obra-${o.slug}"`);
    expect(html).not.toContain('maplibregl-canvas');
    expect(html).not.toContain('mapa__pin');
  });

  test('busca por título, autor y municipio, con y sin acentos', async ({ page }) => {
    await abrirExplorer(page);
    const buscar = page.getByRole('searchbox');
    const dra = OBRAS.find((o) => o.slug === 'dra-hnahnu')!;
    for (const q of ['hnahnu', 'HÑÄHÑU']) {
      await buscar.fill(q);
      await expect(tarjetas(page)).toHaveCount(1);
      await expect(tarjetas(page).first()).toContainText(dra.titulo);
    }
    await buscar.fill('apan');
    await expect(tarjetas(page)).toHaveCount(OBRAS.filter((o) => o.ubicacion?.municipio === 'Apan' || /apan/i.test(o.titulo)).length);
    await buscar.fill('la calle del cafe');
    await expect(tarjetas(page)).toHaveCount(OBRAS.filter((o) => o.autores.some((a) => a.handle === 'lacalledelcafe')).length);
    await buscar.fill('');
    await expect(tarjetas(page)).toHaveCount(OBRAS.length);
  });

  test('los filtros se combinan, se ven aplicados y se limpian', async ({ page }) => {
    await abrirExplorer(page);
    const filtros = await abrirFiltros(page);
    await filtros.getByRole('button', { name: 'Ilustraciones' }).click();
    const ilustraciones = OBRAS.filter((o) => o.tipo === 'ilustracion');
    await expect(tarjetas(page)).toHaveCount(ilustraciones.length);
    await expect(pines(page)).toHaveCount(ilustraciones.filter(conPin).length);
    await expect(page.getByRole('list', { name: 'Filtros aplicados' })).toContainText('Ilustraciones');

    // Ilustraciones + con AR: sin resultados con salida clara
    await filtros.getByRole('button', { name: 'Con realidad aumentada' }).click();
    await expect(tarjetas(page)).toHaveCount(ilustraciones.filter((o) => o.ar).length);
    // Escape cierra el panel (en el celular tapa la hoja)
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: /^Filtros/ })).toHaveAttribute('aria-expanded', 'false');
    if (!ilustraciones.some((o) => o.ar)) {
      await expect(page.locator('.m-vacio')).toContainText('No hay obras con esos filtros');
      await page.getByRole('button', { name: 'Limpiar búsqueda y filtros' }).click();
    } else {
      await page.getByRole('button', { name: 'Limpiar', exact: true }).click();
    }
    await expect(tarjetas(page)).toHaveCount(OBRAS.length);
    await expect(page.getByRole('list', { name: 'Filtros aplicados' })).toHaveCount(0);
  });

  test('quitar un filtro desde su chip', async ({ page }) => {
    await abrirExplorer(page, '/es?categoria=Día de Muertos');
    await expect(tarjetas(page)).toHaveCount(OBRAS.filter((o) => o.categoria === 'Día de Muertos').length);
    await page.getByRole('button', { name: 'Quitar filtro Día de Muertos' }).click();
    await expect(tarjetas(page)).toHaveCount(OBRAS.length);
  });

  test('la URL refleja los filtros y los reconstruye', async ({ page }) => {
    await abrirExplorer(page);
    const filtros = await abrirFiltros(page);
    await filtros.getByRole('button', { name: 'Murales' }).click();
    await filtros.getByRole('button', { name: 'En el mapa' }).click();
    await expect(page).toHaveURL(/\?tipo=mural&ubicacion=1$/);

    await abrirExplorer(page, '/es?categoria=D%C3%ADa%20de%20Muertos&ar=1');
    const esperadas = OBRAS.filter((o) => o.categoria === 'Día de Muertos' && o.ar);
    await expect(tarjetas(page)).toHaveCount(esperadas.length);
    await expect(page.getByRole('list', { name: 'Filtros aplicados' })).toContainText('Día de Muertos');
  });

  test('ignora parámetros desconocidos o inválidos', async ({ page }) => {
    await abrirExplorer(page, '/es?tipo=escultura&artista=nadie&ar=si&otro=1');
    await expect(tarjetas(page)).toHaveCount(OBRAS.length);
    await expect(page.getByRole('list', { name: 'Filtros aplicados' })).toHaveCount(0);
  });

  test('tocar un pin marca su tarjeta', async ({ page }) => {
    await abrirExplorer(page);
    const obra = OBRAS.find(conPin)!;
    const pin = page.getByRole('button', { name: new RegExp(`^${obra.titulo}`) });
    await pin.click();
    await expect(pin).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator(`#obra-${obra.slug} .m-tarjeta`)).toHaveClass(/m-tarjeta--activa/);
    await expect(page.locator(`#obra-${obra.slug}`)).toBeInViewport();
  });

  test('"Ver en el mapa" en una tarjeta marca su pin', async ({ page }) => {
    await abrirExplorer(page);
    const obra = OBRAS.filter(conPin).at(-1)!;
    await page.getByRole('button', { name: `Ver ${obra.titulo} en el mapa` }).click();
    await expect(page.getByRole('button', { name: new RegExp(`^${obra.titulo},`) })).toHaveAttribute('aria-pressed', 'true');
  });

  test('?obra= abre el mapa con esa obra seleccionada y la conserva en la URL', async ({ page }) => {
    const obra = OBRAS.filter(conPin).at(-1)!;
    await abrirExplorer(page, `/es?obra=${obra.slug}`);
    const pin = page.getByRole('button', { name: new RegExp(`^${obra.titulo},`) });
    await expect(pin).toHaveAttribute('aria-pressed', 'true');
    await expect(pin).toBeInViewport();
    await expect(page.locator(`#obra-${obra.slug} .m-tarjeta`)).toHaveClass(/m-tarjeta--activa/);
    await expect(page.locator(`#obra-${obra.slug}`)).toBeInViewport();
    await expect(page).toHaveURL(new RegExp(`\\?obra=${obra.slug}$`));
  });

  test('?obra= se combina con los filtros', async ({ page }) => {
    const obra = OBRAS.find((o) => conPin(o) && o.tipo === 'mural')!;
    await abrirExplorer(page, `/es?tipo=mural&obra=${obra.slug}`);
    await expect(page.locator(`#obra-${obra.slug} .m-tarjeta`)).toHaveClass(/m-tarjeta--activa/);
    await expect(page).toHaveURL(new RegExp(`\\?tipo=mural&obra=${obra.slug}$`));
  });

  test('«Ver en el mapa» de la ficha lleva a esa obra en el mapa', async ({ page }) => {
    const obra = OBRAS.find(conPin)!;
    await page.goto(`/es/m/${obra.slug}`, { waitUntil: 'networkidle' });
    const enlace = page.getByRole('link', { name: 'Ver en el mapa' });
    await expect(enlace).toHaveAttribute('href', `/es?obra=${obra.slug}`);
    await enlace.click();
    await page.waitForURL(/\?obra=/);
    await requiereWebgl(page);
    await expect(page.locator('.mapa__estado')).toHaveCount(0);
    await expect(page.locator(`#obra-${obra.slug} .m-tarjeta`)).toHaveClass(/m-tarjeta--activa/);
    await expect(page.getByRole('button', { name: new RegExp(`^${obra.titulo},`) })).toHaveAttribute('aria-pressed', 'true');
  });

  for (const [caso, slug] of [
    ['no existe', 'obra-que-no-existe'],
    ['no tiene pin', OBRAS.find((o) => !conPin(o))?.slug ?? 'sin-pin'],
  ] as const) {
    test(`?obra= de una obra que ${caso} abre el mapa como siempre`, async ({ page }) => {
      await abrirExplorer(page, `/es?obra=${slug}`);
      await expect(page.locator('.m-tarjeta--activa')).toHaveCount(0);
      await expect(tarjetas(page)).toHaveCount(OBRAS.length);
      await expect(page).toHaveURL(/\/es$/);
    });
  }

  test('la tarjeta abre la ficha y al volver se conservan los filtros', async ({ page }) => {
    await abrirExplorer(page, '/es?tipo=ilustracion');
    const primera = OBRAS.find((o) => o.tipo === 'ilustracion')!;
    await page.locator(`#obra-${primera.slug} a`).click();
    await page.waitForURL(`**/es/m/${primera.slug}`);
    await page.goBack();
    await expect(page).toHaveURL(/\?tipo=ilustracion$/);
    await expect(tarjetas(page)).toHaveCount(OBRAS.filter((o) => o.tipo === 'ilustracion').length);
  });

  test('si el mapa no puede iniciar, la lista sigue operativa', async ({ page }) => {
    // Sin WebGL, MapLibre no arranca
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, tipo: string, ...resto: unknown[]) {
        return /webgl/.test(tipo) ? null : (original as (...a: unknown[]) => unknown).call(this, tipo, ...resto);
      } as typeof original;
    });
    await page.goto('/es', { waitUntil: 'networkidle' });
    await expect(page.getByText('No pudimos cargar el mapa. La lista sigue disponible.')).toBeVisible();
    await expect(tarjetas(page)).toHaveCount(OBRAS.length);
    await expect(page.getByRole('button', { name: /en el mapa$/ })).toHaveCount(0);
    await page.getByRole('searchbox').fill('ixchel');
    await expect(tarjetas(page)).toHaveCount(1);
  });
});

test.describe('hoja inferior (celular)', () => {
  test.skip(({ isMobile }) => !isMobile, 'solo en el celular');

  test('el asa abre y cierra la lista sin arrastrar', async ({ page }) => {
    await abrirExplorer(page);
    const asa = page.getByRole('button', { name: 'Ver la lista completa' });
    await expect(asa).toHaveAttribute('aria-expanded', 'false');
    await asa.click();
    await expect(page.locator('.m-pantalla')).toHaveAttribute('data-hoja', 'expandido');
    await page.getByRole('button', { name: 'Ver más mapa' }).click();
    await expect(page.locator('.m-pantalla')).toHaveAttribute('data-hoja', 'medio');
  });
});

test.describe('Explorer del artista', () => {
  const HANDLE = 'btaj';
  const deBtaj = OBRAS.filter((o) => o.autores.some((a) => a.handle === HANDLE));

  test('solo muestra obras vinculadas al artista, incluidas coautorías', async ({ page }) => {
    await abrirExplorer(page, `/es/${HANDLE}/mapa`);
    await expect(tarjetas(page)).toHaveCount(deBtaj.length);
    await expect(pines(page)).toHaveCount(deBtaj.filter(conPin).length);
    for (const o of OBRAS.filter((x) => !deBtaj.includes(x))) await expect(page.locator(`#obra-${o.slug}`)).toHaveCount(0);
  });

  test('no ofrece filtro de artista y enlaza al portafolio', async ({ page }) => {
    await abrirExplorer(page, `/es/${HANDLE}/mapa`);
    const filtros = await abrirFiltros(page);
    await expect(filtros.getByRole('group', { name: 'Artista' })).toHaveCount(0);
    await expect(filtros.locator('legend', { hasText: 'Artista' })).toHaveCount(0);
    await page.getByRole('link', { name: /Ver el portafolio de/ }).click();
    await page.waitForURL(`**/${HANDLE}`);
  });

  test('un artista con una sola obra', async ({ page }) => {
    const solo = OBRAS.filter((o) => o.autores.some((a) => a.handle === 'lacalledelcafe'));
    await abrirExplorer(page, '/es/lacalledelcafe/mapa');
    await expect(tarjetas(page)).toHaveCount(solo.length);
  });

  test('un coautor sin portafolio no tiene Explorer propio', async ({ page }) => {
    const r = await page.goto('/es/eva/mapa');
    expect(r?.status()).toBe(404);
  });
});

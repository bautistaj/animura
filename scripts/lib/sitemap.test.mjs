import { test } from 'node:test';
import assert from 'node:assert/strict';
import { imagenesPorRuta, robotsTxt, rutasPublicas, sitemapXml } from './sitemap.mjs';

const artistas = [
  { handle: 'ana', tienePortafolio: true },
  { handle: 'eva', tienePortafolio: false },
];
const obras = [
  { slug: 'mural', estado: 'publicado' },
  { slug: 'borrador', estado: 'borrador' },
  { slug: 'ya-no', estado: 'ya_no_existe' },
];

test('rutas públicas por idioma activo: mapa, portafolios con su mapa y obras que no son borrador', () => {
  assert.deepEqual(rutasPublicas(artistas, obras), ['/es', '/es/ana', '/es/ana/mapa', '/es/m/mural', '/es/m/ya-no']);
  assert.equal(rutasPublicas(artistas, obras, ['es', 'en']).filter((r) => r.startsWith('/en')).length, 5);
});

test('sitemap con URL absolutas, sin barra final', () => {
  const xml = sitemapXml('https://ejemplo.mx', ['/', '/ana', '/m/a&b']);
  assert.match(xml, /^<\?xml version="1.0" encoding="UTF-8"\?>/);
  assert.match(xml, /<loc>https:\/\/ejemplo.mx\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/ejemplo.mx\/ana<\/loc>/);
  assert.match(xml, /<loc>https:\/\/ejemplo.mx\/m\/a&amp;b<\/loc>/);
});

test('sitemap de imágenes: las fotos de cada ficha, portada primero', () => {
  const conFotos = [{ slug: 'mural', estado: 'publicado', media: [{ id: 'mural/boceto' }, { id: 'mural/terminado', esPortada: true }] }];
  const imgs = imagenesPorRuta(conFotos, 'https://ejemplo.mx');
  assert.deepEqual(imgs['/es/m/mural'], ['https://ejemplo.mx/media/mural/terminado-1600.webp', 'https://ejemplo.mx/media/mural/boceto-1600.webp']);
  const xml = sitemapXml('https://ejemplo.mx', ['/es/m/mural'], imgs);
  assert.match(xml, /xmlns:image="http:\/\/www.google.com\/schemas\/sitemap-image\/1.1"/);
  assert.match(xml, /<url><loc>https:\/\/ejemplo.mx\/es\/m\/mural<\/loc><image:image><image:loc>https:\/\/ejemplo.mx\/media\/mural\/terminado-1600.webp<\/image:loc><\/image:image>/);
});

test('robots permite todo salvo el visor AR y apunta al sitemap', () => {
  const r = robotsTxt('https://ejemplo.mx');
  assert.match(r, /^User-agent: \*$/m);
  assert.match(r, /^Disallow: \/\*\/m\/\*\/vivo$/m);
  assert.match(r, /^Sitemap: https:\/\/ejemplo.mx\/sitemap.xml$/m);
});

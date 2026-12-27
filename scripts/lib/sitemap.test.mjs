import { test } from 'node:test';
import assert from 'node:assert/strict';
import { robotsTxt, rutasPublicas, sitemapXml } from './sitemap.mjs';

const artistas = [
  { handle: 'ana', tienePortafolio: true },
  { handle: 'eva', tienePortafolio: false },
];
const obras = [
  { slug: 'mural', estado: 'publicado' },
  { slug: 'borrador', estado: 'borrador' },
  { slug: 'ya-no', estado: 'ya_no_existe' },
];

test('rutas públicas: mapa, portafolios con su mapa y obras que no son borrador', () => {
  assert.deepEqual(rutasPublicas(artistas, obras), ['/', '/ana', '/ana/mapa', '/m/mural', '/m/ya-no']);
});

test('sitemap con URL absolutas, sin barra final salvo la raíz', () => {
  const xml = sitemapXml('https://ejemplo.mx', ['/', '/ana', '/m/a&b']);
  assert.match(xml, /^<\?xml version="1.0" encoding="UTF-8"\?>/);
  assert.match(xml, /<loc>https:\/\/ejemplo.mx\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/ejemplo.mx\/ana<\/loc>/);
  assert.match(xml, /<loc>https:\/\/ejemplo.mx\/m\/a&amp;b<\/loc>/);
});

test('robots permite todo salvo el visor AR y apunta al sitemap', () => {
  const r = robotsTxt('https://ejemplo.mx');
  assert.match(r, /^User-agent: \*$/m);
  assert.match(r, /^Disallow: \/m\/\*\/vivo$/m);
  assert.match(r, /^Sitemap: https:\/\/ejemplo.mx\/sitemap.xml$/m);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alternosPorRuta, imagenesPorRuta, robotsTxt, rutasPublicas, sitemapXml } from './sitemap.mjs';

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
  // En inglés solo lo traducido: sin traducciones, únicamente el mapa
  assert.deepEqual(rutasPublicas(artistas, obras, ['es', 'en']).filter((r) => r.startsWith('/en')), ['/en']);
});

test('con un idioma más activo: solo las páginas traducidas, con hreflang recíproco y x-default', () => {
  const ana = { handle: 'ana', tienePortafolio: true, traducciones: { en: { bioCorta: 'I paint.' } } };
  const mural = { slug: 'mural', estado: 'publicado', traducciones: { en: null } };
  const rutas = rutasPublicas([ana], [mural], ['es', 'en']);
  assert.deepEqual(rutas.filter((r) => r.startsWith('/en')), ['/en', '/en/ana', '/en/ana/mapa']); // la obra sin traducir no
  const alt = alternosPorRuta([ana], [mural], ['es', 'en']);
  assert.deepEqual(alt['/es/ana'], [{ hreflang: 'es-MX', ruta: '/es/ana' }, { hreflang: 'en', ruta: '/en/ana' }, { hreflang: 'x-default', ruta: '/es/ana' }]);
  assert.deepEqual(alt['/en/ana'], alt['/es/ana']); // recíproco
  assert.equal(alt['/es/m/mural'], undefined); // solo en español: sin alternativas
  assert.match(sitemapXml('https://e.mx', ['/es/ana'], {}, alt), /<xhtml:link rel="alternate" hreflang="en" href="https:\/\/e.mx\/en\/ana"\/>/);
  // Con solo español, ningún hreflang
  assert.deepEqual(alternosPorRuta([ana], [mural], ['es']), {});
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

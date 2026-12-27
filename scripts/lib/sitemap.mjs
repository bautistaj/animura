/**
 * robots.txt y sitemap.xml a partir de data/*.json (los genera build-data.mjs en apps/web/public/).
 * Las rutas son las mismas que se prerenderizan (app.routes.server.ts), una vez por idioma activo, y
 * coinciden con el canonical de cada página: /es, /es/btaj… sin barra final.
 */

import { IDIOMAS } from './redirecciones.mjs';

/** ¿Existe en ese idioma? El idioma por defecto siempre; los demás, solo con traducción (sin respaldo). */
const existeEn = (e, l) => l === IDIOMAS.porDefecto || !!e.traducciones?.[l];

/** Cada página indexable con su ruta en cada idioma donde existe: [{ es: '/es/btaj', en: '/en/btaj' }, …]. */
function paginas(artistas, obras, activos) {
  const en = (e, ruta) => Object.fromEntries(activos.filter((l) => !e || existeEn(e, l)).map((l) => [l, `/${l}${ruta}`]));
  return [
    en(null, ''),
    ...artistas.filter((a) => a.tienePortafolio).flatMap((a) => [en(a, `/${a.handle}`), en(a, `/${a.handle}/mapa`)]),
    ...obras.filter((o) => o.estado !== 'borrador').map((o) => en(o, `/m/${o.slug}`)),
  ];
}

/** Rutas públicas indexables por idioma activo: el mapa, cada portafolio con su mapa y cada obra publicada. */
export function rutasPublicas(artistas, obras, activos = ['es']) {
  const ps = paginas(artistas, obras, activos);
  return activos.flatMap((l) => ps.filter((p) => p[l]).map((p) => p[l]));
}

/**
 * hreflang del sitemap: para cada ruta que existe en más de un idioma, sus equivalentes (incluida ella
 * misma) y x-default al idioma por defecto. Con un solo idioma activo, vacío.
 */
export function alternosPorRuta(artistas, obras, activos = ['es']) {
  const mapa = {};
  for (const p of paginas(artistas, obras, activos)) {
    const idiomas = Object.keys(p);
    if (idiomas.length < 2) continue;
    const alternos = [...idiomas.map((l) => ({ hreflang: IDIOMAS.etiquetaBcp47[l], ruta: p[l] })), ...(p[IDIOMAS.porDefecto] ? [{ hreflang: 'x-default', ruta: p[IDIOMAS.porDefecto] }] : [])];
    for (const l of idiomas) mapa[p[l]] = alternos;
  }
  return mapa;
}

/**
 * Fotos de cada ficha para el sitemap de imágenes (Google Imágenes): portada primero y luego el resto,
 * en su versión de 1600 px. Ruta → URLs absolutas.
 */
export function imagenesPorRuta(obras, base, activos = ['es']) {
  const mapa = {};
  for (const o of obras.filter((x) => x.estado !== 'borrador')) {
    const media = [...o.media].sort((a, b) => (b.esPortada ? 1 : 0) - (a.esPortada ? 1 : 0));
    for (const l of activos) mapa[`/${l}/m/${o.slug}`] = media.map((m) => `${base}/media/${m.id}-1600.webp`);
  }
  return mapa;
}

const escapar = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function sitemapXml(base, rutas, imagenes = {}, alternos = {}) {
  const url = (r) => {
    const fotos = (imagenes[r] ?? []).map((src) => `<image:image><image:loc>${escapar(src)}</image:loc></image:image>`).join('');
    const otros = (alternos[r] ?? []).map((a) => `<xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${escapar(base + a.ruta)}"/>`).join('');
    return `  <url><loc>${escapar(base + r)}</loc>${otros}${fotos}</url>`;
  };
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...rutas.map(url),
    '</urlset>',
    '',
  ].join('\n');
}

/** El visor AR (/es/m/:slug/vivo, y las URLs viejas /m/…/vivo y /ar/) no tiene contenido para buscadores: abre la cámara. */
export function robotsTxt(base) {
  return ['User-agent: *', 'Allow: /', 'Disallow: /*/m/*/vivo', 'Disallow: /m/*/vivo', 'Disallow: /ar/', '', `Sitemap: ${base}/sitemap.xml`, ''].join('\n');
}

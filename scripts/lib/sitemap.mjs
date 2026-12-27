/**
 * robots.txt y sitemap.xml a partir de data/*.json (los genera build-data.mjs en apps/web/public/).
 * Las rutas son las mismas que se prerenderizan (app.routes.server.ts), una vez por idioma activo, y
 * coinciden con el canonical de cada página: /es, /es/btaj… sin barra final.
 */

/** Rutas públicas indexables: el mapa, cada portafolio con su mapa y cada obra publicada. */
export function rutasPublicas(artistas, obras, activos = ['es']) {
  const conPortafolio = artistas.filter((a) => a.tienePortafolio);
  return activos.flatMap((l) => [
    `/${l}`,
    ...conPortafolio.flatMap((a) => [`/${l}/${a.handle}`, `/${l}/${a.handle}/mapa`]),
    ...obras.filter((o) => o.estado !== 'borrador').map((o) => `/${l}/m/${o.slug}`),
  ]);
}

const escapar = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function sitemapXml(base, rutas) {
  const url = (r) => `  <url><loc>${escapar(base + r)}</loc></url>`;
  return ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...rutas.map(url), '</urlset>', ''].join('\n');
}

/** El visor AR (/es/m/:slug/vivo, y las URLs viejas /m/…/vivo y /ar/) no tiene contenido para buscadores: abre la cámara. */
export function robotsTxt(base) {
  return ['User-agent: *', 'Allow: /', 'Disallow: /*/m/*/vivo', 'Disallow: /m/*/vivo', 'Disallow: /ar/', '', `Sitemap: ${base}/sitemap.xml`, ''].join('\n');
}

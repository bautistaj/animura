/**
 * Redirecciones 301 de las URLs anteriores (sin idioma) a las actuales (/es/…). Mapa explícito
 * generado desde los datos: una ruta que nunca existió no se redirige (sigue siendo 404), y ninguna
 * redirección encadena otra. Lo usan build-data.mjs (genera la config de Nginx) y e2e/servidor.mjs.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const IDIOMAS = JSON.parse(readFileSync(fileURLToPath(new URL('../../libs/shared/src/idiomas.json', import.meta.url)), 'utf8'));

/** Rutas exactas: inicio y portafolios. `de` sin barra final; Nginx y el servidor aceptan ambas. */
export function redireccionesExactas(artistas, locale = IDIOMAS.porDefecto) {
  return [
    { de: '/', a: `/${locale}` },
    { de: `/${locale}/`, a: `/${locale}` },
    ...artistas
      .filter((a) => a.tienePortafolio)
      .flatMap((a) => [
        { de: `/${a.handle}`, a: `/${locale}/${a.handle}` },
        { de: `/${a.handle}/mapa`, a: `/${locale}/${a.handle}/mapa` },
      ]),
  ];
}

/** Rutas con patrón (fichas y visor AR): [expresión, destino con $1]. */
export function redireccionesPatron(locale = IDIOMAS.porDefecto) {
  return [
    ['^/m/([^/]+)/?$', `/${locale}/m/$1`],
    ['^/m/([^/]+)/vivo/?$', `/${locale}/m/$1/vivo`],
    ['^/ar/([^/]+)/?$', `/${locale}/m/$1/vivo`], // QR más viejos: directo, sin pasar por /m/
  ];
}

/** Destino de una ruta vieja, o null si no es una URL anterior. */
export function destinoDe(ruta, artistas, locale = IDIOMAS.porDefecto) {
  const limpia = ruta.length > 1 ? ruta.replace(/\/$/, '') : ruta;
  const exacta = redireccionesExactas(artistas, locale).find((r) => r.de === limpia || r.de === ruta);
  if (exacta) return exacta.a;
  for (const [patron, destino] of redireccionesPatron(locale)) {
    const m = ruta.match(new RegExp(patron));
    if (m) return destino.replace('$1', m[1]);
  }
  return null;
}

/** Config de Nginx (se incluye dentro del server {}). Las exactas también aceptan la barra final. */
export function nginxRedirecciones(artistas, locale = IDIOMAS.porDefecto) {
  const exactas = redireccionesExactas(artistas, locale).flatMap(({ de, a }) =>
    de === '/' || de.endsWith('/') ? [`location = ${de} { return 301 ${a}; }`] : [`location = ${de} { return 301 ${a}; }`, `location = ${de}/ { return 301 ${a}; }`],
  );
  const patrones = redireccionesPatron(locale).map(([p, a]) => `location ~ "${p}" { return 301 ${a}; }`);
  return ['# Generado por scripts/build-data.mjs (scripts/lib/redirecciones.mjs). No editar a mano.', ...exactas, ...patrones, ''].join('\n');
}

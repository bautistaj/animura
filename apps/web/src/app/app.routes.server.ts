import { RenderMode, ServerRoute } from '@angular/ssr';
import { IDIOMAS } from '@animura/shared';
import type { Locale } from '@animura/shared';
import { handlesConPortafolioEn, slugsObrasEn } from './core/data/json-obras.repository';

/**
 * Todo se prerenderiza a HTML estático a partir de data/*.json, una vez por idioma activo y solo
 * con las páginas que tienen versión en ese idioma (sin traducción, la página no existe en él).
 */
const porIdioma = <T extends object>(params: (locale: Locale) => T[]) => IDIOMAS.activos.flatMap((locale) => params(locale).map((p) => ({ locale, ...p })));

export const serverRoutes: ServerRoute[] = [
  { path: '404', renderMode: RenderMode.Prerender },
  { path: ':locale', renderMode: RenderMode.Prerender, getPrerenderParams: async () => porIdioma(() => [{}]) },
  { path: ':locale/m/:slug', renderMode: RenderMode.Prerender, getPrerenderParams: async () => porIdioma((l) => slugsObrasEn(l).map((slug) => ({ slug }))) },
  { path: ':locale/:artista', renderMode: RenderMode.Prerender, getPrerenderParams: async () => porIdioma((l) => handlesConPortafolioEn(l).map((artista) => ({ artista }))) },
  {
    path: ':locale/:artista/mapa',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => porIdioma((l) => handlesConPortafolioEn(l).map((artista) => ({ artista }))),
  },
  // '/' redirige a /es (Nginx responde 301 antes de llegar aquí); el resto, en el navegador
  { path: '**', renderMode: RenderMode.Client },
];

import { RenderMode, ServerRoute } from '@angular/ssr';
import { IDIOMAS } from '@animura/shared';
import { HANDLES_CON_PORTAFOLIO, SLUGS_OBRAS } from './core/data/json-obras.repository';

/** Todo se prerenderiza a HTML estático a partir de data/*.json, una vez por idioma activo. */
const porIdioma = <T extends object>(params: T[]) => IDIOMAS.activos.flatMap((locale) => params.map((p) => ({ locale, ...p })));

export const serverRoutes: ServerRoute[] = [
  { path: '404', renderMode: RenderMode.Prerender },
  { path: ':locale', renderMode: RenderMode.Prerender, getPrerenderParams: async () => porIdioma([{}]) },
  { path: ':locale/m/:slug', renderMode: RenderMode.Prerender, getPrerenderParams: async () => porIdioma(SLUGS_OBRAS.map((slug) => ({ slug }))) },
  { path: ':locale/:artista', renderMode: RenderMode.Prerender, getPrerenderParams: async () => porIdioma(HANDLES_CON_PORTAFOLIO.map((artista) => ({ artista }))) },
  {
    path: ':locale/:artista/mapa',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => porIdioma(HANDLES_CON_PORTAFOLIO.map((artista) => ({ artista }))),
  },
  // '/' redirige a /es (Nginx responde 301 antes de llegar aquí); el resto, en el navegador
  { path: '**', renderMode: RenderMode.Client },
];

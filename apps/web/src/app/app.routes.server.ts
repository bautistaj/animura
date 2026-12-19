import { RenderMode, ServerRoute } from '@angular/ssr';
import { HANDLES_CON_PORTAFOLIO, SLUGS_OBRAS } from './core/data/json-obras.repository';

/** Fase 1: todo se prerenderiza a HTML estático a partir de data/*.json. */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: '404', renderMode: RenderMode.Prerender },
  { path: 'm/:slug', renderMode: RenderMode.Prerender, getPrerenderParams: async () => SLUGS_OBRAS.map((slug) => ({ slug })) },
  { path: ':artista', renderMode: RenderMode.Prerender, getPrerenderParams: async () => HANDLES_CON_PORTAFOLIO.map((artista) => ({ artista })) },
  { path: ':artista/mapa', renderMode: RenderMode.Prerender, getPrerenderParams: async () => HANDLES_CON_PORTAFOLIO.map((artista) => ({ artista })) },
  { path: '**', renderMode: RenderMode.Client },
];

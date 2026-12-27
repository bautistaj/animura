import { Routes } from '@angular/router';
import { localeActivo, rutaInicio } from './core/i18n/idioma';
import { mapaResolver, obraResolver, perfilResolver } from './core/data/resolvers';

/**
 * Rutas públicas bajo el idioma: /es, /es/:artista, /es/:artista/mapa, /es/m/:slug.
 * /:locale/m/:slug/vivo no está aquí: la sirve Nginx con el visor AR (apps/ar).
 * Las URLs anteriores sin idioma (/btaj, /m/:slug…) las redirige Nginx con 301
 * (scripts/lib/redirecciones.mjs). Un idioma no activo (/en) no hace match y cae en 404.
 */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: rutaInicio() },
  { path: '404', loadComponent: () => import('./features/no-encontrado/no-encontrado.page').then((m) => m.NoEncontradoPage) },
  {
    path: ':locale',
    canMatch: [localeActivo],
    children: [
      { path: '', loadComponent: () => import('./features/mapa/mapa.page').then((m) => m.MapaPage), resolve: { datos: mapaResolver } },
      { path: 'm/:slug', loadComponent: () => import('./features/obra/obra.page').then((m) => m.ObraPage), resolve: { datos: obraResolver } },
      { path: ':artista', loadComponent: () => import('./features/perfil/perfil.page').then((m) => m.PerfilPage), resolve: { datos: perfilResolver } },
      { path: ':artista/mapa', loadComponent: () => import('./features/mapa/mapa.page').then((m) => m.MapaPage), resolve: { datos: mapaResolver } },
    ],
  },
  { path: '**', loadComponent: () => import('./features/no-encontrado/no-encontrado.page').then((m) => m.NoEncontradoPage) },
];

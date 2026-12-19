import { Routes } from '@angular/router';
import { mapaResolver, obraResolver, perfilResolver } from './core/data/resolvers';

/**
 * Rutas públicas. Son estables: los QR de las bardas dependen de ellas.
 * /m/:slug/vivo no está aquí: la sirve Nginx con el visor AR (apps/ar).
 */
export const routes: Routes = [
  { path: '', loadComponent: () => import('./features/mapa/mapa.page').then((m) => m.MapaPage), resolve: { datos: mapaResolver } },
  { path: 'm/:slug', loadComponent: () => import('./features/obra/obra.page').then((m) => m.ObraPage), resolve: { datos: obraResolver } },
  { path: '404', loadComponent: () => import('./features/no-encontrado/no-encontrado.page').then((m) => m.NoEncontradoPage) },
  { path: ':artista', loadComponent: () => import('./features/perfil/perfil.page').then((m) => m.PerfilPage), resolve: { datos: perfilResolver } },
  { path: ':artista/mapa', loadComponent: () => import('./features/mapa/mapa.page').then((m) => m.MapaPage), resolve: { datos: mapaResolver } },
  { path: '**', loadComponent: () => import('./features/no-encontrado/no-encontrado.page').then((m) => m.NoEncontradoPage) },
];

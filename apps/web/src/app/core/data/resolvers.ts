import { inject } from '@angular/core';
import { RedirectCommand, ResolveFn, Router } from '@angular/router';
import type { Artista, Obra } from '@animura/shared';
import { OBRAS_REPOSITORY } from './obras-repository.token';

export interface DatosMapa {
  obras: Obra[];
  artistas: Artista[];
  artista: Artista | null;
}

export interface DatosPerfil {
  artista: Artista;
  murales: Obra[];
  ilustraciones: Obra[];
  artistas: Artista[];
}

export interface DatosObra {
  obra: Obra;
  artistas: Artista[];
  /** Hasta 3 obras más del autor principal (el primero con portafolio), para «Más de…» */
  relacionadas?: Obra[];
}

/**
 * Redirección a /404 sin cambiar la URL. Recibe el Router ya inyectado: los resolvers lo piden
 * antes de su primer `await`, porque después ya no hay contexto de inyección (NG0203).
 */
const noEncontrado = (router: Router) => new RedirectCommand(router.parseUrl('/404'), { skipLocationChange: true });

export const mapaResolver: ResolveFn<DatosMapa | RedirectCommand> = async (route) => {
  const repo = inject(OBRAS_REPOSITORY);
  const router = inject(Router);
  const handle = route.paramMap.get('artista');
  const artista = handle ? await repo.artista(handle) : null;
  if (handle && !artista?.tienePortafolio) return noEncontrado(router);
  return {
    // Murales, ilustraciones y lienzos van en la lista; el mapa solo pone pin a los que tienen
    // ubicación pública y confirmada (tienePin).
    obras: await repo.listar({ artista: handle ?? undefined }),
    artistas: await repo.artistas(),
    artista,
  };
};

export const perfilResolver: ResolveFn<DatosPerfil | RedirectCommand> = async (route) => {
  const repo = inject(OBRAS_REPOSITORY);
  const router = inject(Router);
  const artista = await repo.artista(route.paramMap.get('artista') ?? '');
  if (!artista?.tienePortafolio) return noEncontrado(router);
  const obras = await repo.listar({ artista: artista.handle });
  return {
    artista,
    murales: obras.filter((o) => o.tipo === 'mural'),
    ilustraciones: obras.filter((o) => o.tipo !== 'mural'),
    artistas: await repo.artistas(),
  };
};

export const obraResolver: ResolveFn<DatosObra | RedirectCommand> = async (route) => {
  const repo = inject(OBRAS_REPOSITORY);
  const router = inject(Router);
  const obra = await repo.porSlug(route.paramMap.get('slug') ?? '');
  if (!obra) return noEncontrado(router);
  const artistas = await repo.artistas();
  // Autor principal: el primero con portafolio (la misma regla que vistaFicha)
  const principal = obra.autores.map((au) => artistas.find((a) => a.handle === au.handle)).find((a) => a?.tienePortafolio);
  const relacionadas = principal ? (await repo.listar({ artista: principal.handle })).filter((o) => o.slug !== obra.slug).slice(0, 3) : [];
  return { obra, artistas, relacionadas };
};

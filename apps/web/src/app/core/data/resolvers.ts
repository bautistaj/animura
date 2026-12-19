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
}

const noEncontrado = () => new RedirectCommand(inject(Router).parseUrl('/404'), { skipLocationChange: true });

export const mapaResolver: ResolveFn<DatosMapa | RedirectCommand> = async (route) => {
  const repo = inject(OBRAS_REPOSITORY);
  const handle = route.paramMap.get('artista');
  const artista = handle ? await repo.artista(handle) : null;
  if (handle && !artista?.tienePortafolio) return noEncontrado();
  return {
    // Todos los murales van en la lista; el mapa solo pone pin a los que tienen ubicación pública.
    obras: await repo.listar({ tipo: 'mural', artista: handle ?? undefined }),
    artistas: await repo.artistas(),
    artista,
  };
};

export const perfilResolver: ResolveFn<DatosPerfil | RedirectCommand> = async (route) => {
  const repo = inject(OBRAS_REPOSITORY);
  const artista = await repo.artista(route.paramMap.get('artista') ?? '');
  if (!artista?.tienePortafolio) return noEncontrado();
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
  const obra = await repo.porSlug(route.paramMap.get('slug') ?? '');
  if (!obra) return noEncontrado();
  return { obra, artistas: await repo.artistas() };
};

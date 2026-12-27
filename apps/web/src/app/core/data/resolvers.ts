import { inject } from '@angular/core';
import { RedirectCommand, ResolveFn, Router } from '@angular/router';
import { localizarArtista, localizarObra, type Artista, type Locale, type Obra } from '@animura/shared';
import { Idioma } from '../i18n/idioma';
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

/** Solo las obras con versión en ese idioma (en el idioma por defecto, todas). */
const localizadas = (obras: Obra[], locale: Locale) => obras.map((o) => localizarObra(o, locale)).filter((o): o is Obra => !!o);

/*
 * Contenido en el idioma de la URL (Idioma, fijado por el guard de :locale). Sin traducción, la
 * página no existe en ese idioma: 404, nunca el texto del idioma por defecto disfrazado. Los
 * artistas que solo se nombran (créditos, filtros) van con su nombre, que no se traduce.
 */
export const mapaResolver: ResolveFn<DatosMapa | RedirectCommand> = async (route) => {
  const repo = inject(OBRAS_REPOSITORY);
  const router = inject(Router);
  const locale = inject(Idioma).actual();
  const handle = route.paramMap.get('artista');
  const base = handle ? await repo.artista(handle) : null;
  const artista = base ? localizarArtista(base, locale) : null;
  if (handle && !artista?.tienePortafolio) return noEncontrado(router);
  return {
    // Murales, ilustraciones y lienzos van en la lista; el mapa solo pone pin a los que tienen
    // ubicación pública y confirmada (tienePin).
    obras: localizadas(await repo.listar({ artista: handle ?? undefined }), locale),
    artistas: await repo.artistas(),
    artista,
  };
};

export const perfilResolver: ResolveFn<DatosPerfil | RedirectCommand> = async (route) => {
  const repo = inject(OBRAS_REPOSITORY);
  const router = inject(Router);
  const locale = inject(Idioma).actual();
  const base = await repo.artista(route.paramMap.get('artista') ?? '');
  const artista = base ? localizarArtista(base, locale) : null;
  if (!artista?.tienePortafolio) return noEncontrado(router);
  const obras = localizadas(await repo.listar({ artista: artista.handle }), locale);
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
  const locale = inject(Idioma).actual();
  const base = await repo.porSlug(route.paramMap.get('slug') ?? '');
  const obra = base ? localizarObra(base, locale) : null;
  if (!obra) return noEncontrado(router);
  const artistas = await repo.artistas();
  // Autor principal: el primero con portafolio (la misma regla que vistaFicha)
  const principal = obra.autores.map((au) => artistas.find((a) => a.handle === au.handle)).find((a) => a?.tienePortafolio);
  const relacionadas = principal ? localizadas(await repo.listar({ artista: principal.handle }), locale).filter((o) => o.slug !== obra.slug).slice(0, 3) : [];
  return { obra, artistas, relacionadas };
};

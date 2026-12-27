import { Injectable } from '@angular/core';
import { tieneTraduccion, type Artista, type FiltroObras, type Handle, type Locale, type Obra, type ObrasRepository, type Slug } from '@animura/shared';
import artistasData from '../../../../../../data/artistas.json';
import obrasData from '../../../../../../data/obras.json';
import { esDeArtista, tienePin } from './filtros';

const ARTISTAS = artistasData.artistas as Artista[];
const OBRAS = (obrasData.obras as Obra[]).filter((o) => o.estado !== 'borrador');

/** Lee data/*.json, que se empaqueta al compilar. */
@Injectable()
export class JsonObrasRepository implements ObrasRepository {
  async listar(filtro: FiltroObras = {}): Promise<Obra[]> {
    return OBRAS.filter((o) => !filtro.tipo || o.tipo === filtro.tipo)
      .filter((o) => !filtro.artista || esDeArtista(o, filtro.artista))
      .filter((o) => !filtro.soloConUbicacion || tienePin(o))
      .sort((a, b) => a.orden - b.orden);
  }

  async porSlug(slug: Slug): Promise<Obra | null> {
    return OBRAS.find((o) => o.slug === slug) ?? null;
  }

  async artista(handle: Handle): Promise<Artista | null> {
    return ARTISTAS.find((a) => a.handle === handle) ?? null;
  }

  async artistas(): Promise<Artista[]> {
    return ARTISTAS;
  }
}

/** Para getPrerenderParams: qué rutas generar al compilar en cada idioma (solo lo que tiene versión en él). */
export const SLUGS_OBRAS = OBRAS.map((o) => o.slug);
export const HANDLES_CON_PORTAFOLIO = ARTISTAS.filter((a) => a.tienePortafolio).map((a) => a.handle);
export const slugsObrasEn = (locale: Locale) => OBRAS.filter((o) => tieneTraduccion(o, locale)).map((o) => o.slug);
export const handlesConPortafolioEn = (locale: Locale) => ARTISTAS.filter((a) => a.tienePortafolio && tieneTraduccion(a, locale)).map((a) => a.handle);

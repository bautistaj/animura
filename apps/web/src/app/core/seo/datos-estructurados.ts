import type { Artista, Obra } from '@animura/shared';
import { ogImageUrl } from '@animura/shared';
import { tienePin } from '../data/filtros';
import { portadaDe } from '../../shared/texto';

/**
 * Datos estructurados (schema.org, JSON-LD) para buscadores. Puros: reciben la URL base para que
 * no dependan de PUBLIC_BASE_URL. Solo datos que existen; la ubicación, solo si es pública.
 */
type Ld = Record<string, unknown>;

const ARTFORM: Record<Obra['tipo'], string> = { mural: 'Mural', ilustracion: 'Ilustración', lienzo: 'Pintura sobre lienzo' };

function persona(a: Artista, base: string): Ld {
  return {
    '@type': 'Person',
    name: a.nombre,
    ...(a.tienePortafolio ? { url: `${base}/${a.handle}` } : {}),
    ...(a.instagram ? { sameAs: [`https://www.instagram.com/${a.instagram}/`] } : {}),
  };
}

/** Página principal (mapa de la comunidad). */
export function ldSitio(base: string): Ld {
  return { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Animura', url: `${base}/`, inLanguage: 'es-MX' };
}

/** Portafolio de un artista: ProfilePage cuya entidad principal es la persona. */
export function ldPerfil(a: Artista, base: string): Ld {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: `${base}/${a.handle}`,
    inLanguage: 'es-MX',
    mainEntity: {
      ...persona(a, base),
      ...(a.bioCorta ? { description: a.bioCorta } : {}),
      ...(a.fotoId ? { image: base + ogImageUrl(a.fotoId) } : {}),
      ...(a.ciudad ? { homeLocation: { '@type': 'Place', name: a.ciudad } } : {}),
    },
  };
}

/** Ficha de obra: VisualArtwork con sus autores y, si es pública, su lugar. */
export function ldObra(o: Obra, autores: Artista[], base: string): Ld {
  const u = o.ubicacion;
  return {
    '@context': 'https://schema.org',
    '@type': 'VisualArtwork',
    name: o.titulo,
    url: `${base}/m/${o.slug}`,
    description: o.descripcion,
    image: base + ogImageUrl(portadaDe(o).id),
    artform: ARTFORM[o.tipo],
    inLanguage: 'es-MX',
    creator: autores.map((a) => persona(a, base)),
    ...(o.anio ? { dateCreated: String(o.anio) } : {}),
    ...(o.tecnica ? { artMedium: o.tecnica } : {}),
    ...(o.tema || o.categoria ? { genre: o.tema ?? o.categoria } : {}),
    ...(u?.publica
      ? {
          locationCreated: {
            '@type': 'Place',
            name: u.lugar,
            address: { '@type': 'PostalAddress', addressLocality: u.municipio, addressRegion: u.estado, addressCountry: 'MX' },
            ...(tienePin(o) ? { geo: { '@type': 'GeoCoordinates', latitude: u.punto!.coordinates[1], longitude: u.punto!.coordinates[0] } } : {}),
          },
        }
      : {}),
  };
}

import type { Artista, Locale, Obra } from '@animura/shared';
import { IDIOMAS, ogImageUrl } from '@animura/shared';
import { tienePin } from '../data/filtros';
import { portadaDe } from '../../shared/texto';

/**
 * Datos estructurados (schema.org, JSON-LD) para buscadores. Puros: reciben la URL base (origen del
 * sitio, sin idioma) y el idioma de la página, para no depender de PUBLIC_BASE_URL. Las imágenes no
 * llevan idioma (/media/…); las páginas sí (/es/…). Solo datos que existen; la ubicación, solo si es pública.
 */
type Ld = Record<string, unknown>;

const ARTFORM: Record<Obra['tipo'], string> = { mural: 'Mural', ilustracion: 'Ilustración', lienzo: 'Pintura sobre lienzo' };

function persona(a: Artista, base: string, locale: Locale): Ld {
  return {
    '@type': 'Person',
    name: a.nombre,
    ...(a.tienePortafolio ? { url: `${base}/${locale}/${a.handle}` } : {}),
    ...(a.instagram ? { sameAs: [`https://www.instagram.com/${a.instagram}/`] } : {}),
  };
}

/** Página principal (mapa de la comunidad). */
export function ldSitio(base: string, locale: Locale = IDIOMAS.porDefecto): Ld {
  return { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Animura', url: `${base}/${locale}`, inLanguage: IDIOMAS.etiquetaBcp47[locale] };
}

/** Portafolio de un artista: ProfilePage cuya entidad principal es la persona. */
export function ldPerfil(a: Artista, base: string, locale: Locale = IDIOMAS.porDefecto): Ld {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: `${base}/${locale}/${a.handle}`,
    inLanguage: IDIOMAS.etiquetaBcp47[locale],
    mainEntity: {
      ...persona(a, base, locale),
      ...(a.bioCorta ? { description: a.bioCorta } : {}),
      ...(a.fotoId ? { image: base + ogImageUrl(a.fotoId) } : {}),
      ...(a.ciudad ? { homeLocation: { '@type': 'Place', name: a.ciudad } } : {}),
    },
  };
}

/** Ficha de obra: VisualArtwork con sus autores y, si es pública, su lugar. */
export function ldObra(o: Obra, autores: Artista[], base: string, locale: Locale = IDIOMAS.porDefecto): Ld {
  const u = o.ubicacion;
  return {
    '@context': 'https://schema.org',
    '@type': 'VisualArtwork',
    name: o.titulo,
    url: `${base}/${locale}/m/${o.slug}`,
    description: o.descripcion,
    image: base + ogImageUrl(portadaDe(o).id),
    artform: ARTFORM[o.tipo],
    inLanguage: IDIOMAS.etiquetaBcp47[locale],
    creator: autores.map((a) => persona(a, base, locale)),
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

/** Migas de pan: Animura › artista › obra. Cada paso con su URL absoluta. */
export function ldMigas(pasos: { nombre: string; url: string }[]): Ld {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: pasos.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.nombre, item: p.url })),
  };
}

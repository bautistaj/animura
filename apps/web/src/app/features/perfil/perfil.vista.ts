import type { Artista, Obra } from '@animura/shared';
import type { DatosPerfil } from '../../core/data/resolvers';
import { hayContacto } from '../../core/portafolio/portafolio';
import { coautores, instagramUrl, partirNombre, unirNombres } from '../../shared/texto';
import { ES, type Mensajes } from '../../core/i18n/mensajes';

/** Canal principal para pedir un mural y, si hay, uno alterno. */
export interface Contacto {
  url: string;
  etiqueta: string;
  canal: 'WhatsApp' | 'DM';
  alterno: { url: string; etiqueta: string } | null;
}

/**
 * Datos derivados que comparten las secciones del perfil (Standard y Premium).
 * Pura: se calcula una vez por página y cada sección la recibe como input.
 */
export interface VistaPerfil {
  artista: Artista;
  artistas: Artista[];
  murales: Obra[];
  ilustraciones: Obra[];
  /** ['BTAJ', 'MX']: la segunda parte va en el acento */
  nombre: [string, string];
  /** 'Murales e ilustración', 'Murales' o 'Ilustración' */
  oficio: string;
  instagram: string | null;
  frase: string;
  subtitulo: string;
  municipios: string[];
  eventos: string[];
  hayContacto: boolean;
  contacto: Contacto | null;
  /** Otros artistas con portafolio: la puerta a la comunidad */
  otros: Artista[];
}

/** bioCorta: la primera oración es el lema; el resto, el texto de apoyo. */
function lema(bio: string | undefined): [string, string] | null {
  const b = bio?.trim();
  if (!b) return null;
  const corte = b.indexOf('. ');
  return corte < 0 ? [b, ''] : [b.slice(0, corte + 1), b.slice(corte + 2)];
}

/**
 * Cómo pedir un mural: WhatsApp con mensaje listo si el artista tiene número;
 * si no, el DM de Instagram directo (ig.me/m), no el perfil.
 */
function contactoDe(a: Artista, m: Mensajes): Contacto | null {
  const dm = a.instagram ? { url: `https://ig.me/m/${a.instagram}`, etiqueta: m.perfil.escribemeDm } : null;
  if (a.whatsapp) {
    const texto = encodeURIComponent(m.perfil.mensajeWhatsapp(a.nombre));
    return { url: `https://wa.me/${a.whatsapp}?text=${texto}`, etiqueta: m.perfil.escribemeWhatsapp, canal: 'WhatsApp', alterno: dm };
  }
  return dm ? { ...dm, canal: 'DM', alterno: null } : null;
}

/** @param m textos de interfaz del idioma de la página (por defecto, español) */
export function vistaPerfil({ artista, artistas, murales, ilustraciones }: DatosPerfil, m: Mensajes = ES): VistaPerfil {
  const l = lema(artista.bioCorta);
  return {
    artista,
    artistas,
    murales,
    ilustraciones,
    nombre: partirNombre(artista.nombre),
    oficio: m.perfil.oficio(murales.length > 0, ilustraciones.length > 0),
    instagram: artista.instagram ? instagramUrl(artista.instagram) : null,
    frase: artista.frase ?? l?.[0] ?? artista.nombre,
    subtitulo: artista.frase ? '' : (l?.[1] ?? ''),
    // Prueba social: eventos y municipios donde ha pintado, sacados de las fichas
    municipios: [...new Set(murales.map((o) => o.ubicacion?.municipio).filter((m): m is string => !!m))],
    eventos: [...new Set([...murales, ...ilustraciones].map((o) => o.evento).filter((e): e is string => !!e))],
    hayContacto: hayContacto(artista),
    contacto: contactoDe(artista, m),
    otros: artistas.filter((x) => x.tienePortafolio && x.handle !== artista.handle),
  };
}

/** Créditos iguales en todo el sitio: 'BTAJ MX y Eva (@bta.eva)'. Sin el dueño si `conDuenio` es false. */
export function creditos(o: Obra, v: Pick<VistaPerfil, 'artista' | 'artistas'>, conDuenio = true, m: Mensajes = ES): string {
  const duenio = conDuenio ? undefined : v.artista.handle;
  return unirNombres(
    coautores(o, v.artistas, duenio).map((c) => (c.instagram && c.handle !== v.artista.handle ? `${c.nombre} (@${c.instagram})` : c.nombre)),
    m,
  );
}

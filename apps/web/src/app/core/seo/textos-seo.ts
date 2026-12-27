import type { Artista, Obra } from '@animura/shared';
import { tienePin } from '../data/filtros';
import { ES, unirLista, type Mensajes } from '../i18n/mensajes';
import { normalizar } from '../../shared/texto';

/**
 * Títulos y descripciones para buscadores (SEO en español). Puros y con tests. Solo usan datos que
 * existen: qué es la obra, de quién y dónde. Largos recomendados: título ≤ 60, descripción ≤ 160.
 * Las frases salen del catálogo del idioma (`m`, español por defecto).
 */
export const LARGO_TITULO = 60;
export const LARGO_DESCRIPCION = 160;

/** Recorta en un límite de palabra y agrega «…»; no corta si ya cabe. */
export function recortar(texto: string, max = LARGO_DESCRIPCION): string {
  const t = texto.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const corte = t.slice(0, max - 1);
  // Si el corte cae justo al final de una palabra, se conserva entera
  const espacio = t[max - 1] === ' ' ? corte.length : corte.lastIndexOf(' ');
  return `${(espacio > max / 2 ? corte.slice(0, espacio) : corte).replace(/[\s,;:.·—-]+$/, '')}…`;
}

/** La primera opción que cabe; si ninguna, la última. */
function primeraQueCabe(opciones: string[], max = LARGO_TITULO): string {
  return opciones.find((o) => o.length <= max) ?? opciones[opciones.length - 1];
}

const minuscula = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** «Ixchel, mural de BTAJ MX en Pachuca»; sin lugar o sin coautores si no cabe. */
export function tituloObra(o: Obra, autores: string[], m: Mensajes = ES): string {
  const tipo = minuscula(m.tipos[o.tipo].una);
  const lugar = o.ubicacion?.publica ? o.ubicacion.municipio : null;
  const todos = unirLista(autores, m);
  return primeraQueCabe([
    ...(todos && lugar ? [m.seo.tituloObra(o.titulo, tipo, todos, lugar)] : []),
    ...(todos ? [m.seo.tituloObra(o.titulo, tipo, todos, null)] : []),
    ...(autores[0] && autores.length > 1 ? [m.seo.tituloObra(o.titulo, tipo, autores[0], null)] : []),
    o.titulo,
  ]);
}

/** La descripción de la obra, más qué es, de quién y dónde (si la descripción no lo dice ya). */
export function descripcionObra(o: Obra, autores: string[], m: Mensajes = ES): string {
  const u = o.ubicacion?.publica ? o.ubicacion : null;
  const yaDiceElLugar = !!u && normalizar(o.descripcion).includes(normalizar(u.municipio));
  const donde = u && !yaDiceElLugar ? `${u.municipio}, ${u.estado}` : '';
  const base = o.descripcion.trim().replace(/([^.!?…])$/, '$1.');
  return recortar(`${base} ${m.seo.descripcionObraSufijo(m.tipos[o.tipo].una, unirLista(autores, m), donde)}`);
}

/** «BTAJ MX: murales e ilustración en Pachuca, Hidalgo». */
export function tituloPerfil(a: Artista, oficio: string, m: Mensajes = ES): string {
  const que = minuscula(oficio);
  return primeraQueCabe([...(a.ciudad ? [m.seo.tituloPerfil(a.nombre, que, a.ciudad)] : []), m.seo.tituloPerfil(a.nombre, que, null), a.nombre]);
}

/** Su bio corta o, si no tiene, qué hace y dónde. */
export function descripcionPerfil(a: Artista, oficio: string, m: Mensajes = ES): string {
  if (a.bioCorta?.trim()) return recortar(a.bioCorta);
  return recortar(m.seo.descripcionPerfilSinBio(oficio, a.nombre, a.ciudad ?? null));
}

/** «Mapa de murales y obras en Hidalgo», con los estados que tienen obras en el mapa. */
export function tituloMapa(obras: Obra[], artista: Artista | null, m: Mensajes = ES): string {
  if (artista) return primeraQueCabe([m.seo.tituloMapa(artista.nombre, ''), artista.nombre]);
  const estados = [...new Set(obras.filter(tienePin).map((o) => o.ubicacion!.estado))];
  return m.seo.tituloMapa(null, unirLista(estados, m));
}

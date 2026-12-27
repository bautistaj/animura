import type { Artista, EtapaMedia, Media, Obra } from '@animura/shared';
import { ES, unirLista, type Mensajes } from '../core/i18n/mensajes';

/** 'BTAJ MX' → ['BTAJ', 'MX']; 'La Calle del Café' → ['La Calle del', 'Café']. La segunda parte va en el acento. */
export function partirNombre(nombre: string): [string, string] {
  const i = nombre.trim().lastIndexOf(' ');
  return i < 0 ? [nombre, ''] : [nombre.slice(0, i), nombre.slice(i + 1)];
}

export function instagramUrl(usuario: string): string {
  return `https://www.instagram.com/${usuario}/`;
}

export function portadaDe(obra: Obra): Media {
  return obra.media.find((m) => m.esPortada) ?? obra.media[0];
}

/** Coautores de la obra, sin el dueño del portafolio. */
export function coautores(obra: Obra, artistas: Artista[], duenio?: string): Artista[] {
  return obra.autores
    .filter((a) => a.handle !== duenio)
    .map((a) => artistas.find((x) => x.handle === a.handle))
    .filter((a): a is Artista => !!a);
}

/** ['Eva', 'Laura'] → 'Eva y Laura'; ['A', 'B', 'C'] → 'A, B y C' (conjunción del catálogo). */
export function unirNombres(nombres: string[], m: Mensajes = ES): string {
  return unirLista(nombres, m);
}

/** 4 → 'Cuatro'. De 11 en adelante, la cifra. */
export { numeroEnLetra } from '../core/i18n/mensajes';

/** Los pasos del proceso: qué etapas de foto ilustran cada uno. Título y texto, del catálogo (pasosProceso). */
export const PASOS_PROCESO: { etapas: EtapaMedia[]; titulo: string; texto: string }[] = [['boceto'], ['trazo'], ['artista', 'terminado']].map(
  (etapas, i) => ({ etapas: etapas as EtapaMedia[], ...ES.pasosProceso[i] }),
);

/** Etiqueta corta de cada etapa (en español; los componentes usan Idioma.textos().etapas). */
export const ETIQUETA_ETAPA: Record<EtapaMedia, string> = ES.etapas;

/** Quita acentos y pasa a minúsculas, para el buscador del mapa. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** 'Parque Maestranza, Pachuca' — sin repetir cuando el lugar es el propio municipio. */
export function lugarYMunicipio(u: { lugar: string; municipio: string }): string {
  return normalizar(u.lugar) === normalizar(u.municipio) ? u.municipio : `${u.lugar}, ${u.municipio}`;
}

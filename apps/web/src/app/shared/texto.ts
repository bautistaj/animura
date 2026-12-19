import type { Artista, EtapaMedia, Media, Obra } from '@animura/shared';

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

/** ['Eva', 'Laura'] → 'Eva y Laura'; ['A', 'B', 'C'] → 'A, B y C' */
export function unirNombres(nombres: string[]): string {
  if (nombres.length < 2) return nombres.join('');
  return `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}`;
}

const NUMEROS = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
/** 4 → 'Cuatro'. De 11 en adelante, la cifra. */
export function numeroEnLetra(n: number): string {
  const t = NUMEROS[n] ?? String(n);
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Los pasos del proceso, como en el portafolio v2. */
export const PASOS_PROCESO: { etapas: EtapaMedia[]; titulo: string; texto: string }[] = [
  {
    etapas: ['boceto'],
    titulo: 'Boceto digital',
    texto: 'La pieza se ilustra completa en digital. Ahí se aprueba la idea, los colores y la composición antes de tocar la barda.',
  },
  {
    etapas: ['trazo'],
    titulo: 'Trazo en la barda',
    texto: 'El dibujo se pasa a la pared a escala real, con gis y cuadrícula, para que quede tal cual se aprobó.',
  },
  {
    etapas: ['artista', 'terminado'],
    titulo: 'Muro terminado',
    texto: 'Color, detalle y firma. La pieza queda en la calle, lista para foto, festival o el día a día del barrio.',
  },
];

/** Etiqueta corta de cada etapa para las miniaturas de la ficha. */
export const ETIQUETA_ETAPA: Record<EtapaMedia, string> = {
  boceto: 'Boceto digital',
  trazo: 'Trazo',
  proceso: 'En proceso',
  terminado: 'Terminado',
  detalle: 'Detalle',
  artista: 'En la barda',
};

/** Quita acentos y pasa a minúsculas, para el buscador del mapa. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** 'Parque Maestranza, Pachuca' — sin repetir cuando el lugar es el propio municipio. */
export function lugarYMunicipio(u: { lugar: string; municipio: string }): string {
  return normalizar(u.lugar) === normalizar(u.municipio) ? u.municipio : `${u.lugar}, ${u.municipio}`;
}

import type { Artista, Handle, Obra } from '@animura/shared';
import { normalizar } from '../../shared/texto';

/**
 * Reglas de selección de obras, puras y sin Angular, para que el repositorio, el mapa y la lista
 * decidan igual (ANIMURA-EXPLORER-SPEC §4). Si cambia una regla, cambia aquí y en sus tests.
 */

/** [lng, lat] dentro de rango y finitos. GeoJSON: primero longitud. */
export function coordenadasValidas(coords: readonly number[] | null | undefined): coords is [number, number] {
  if (!coords || coords.length !== 2) return false;
  const [lng, lat] = coords;
  return Number.isFinite(lng) && Number.isFinite(lat) && lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90;
}

/**
 * Una obra lleva pin en el mapa solo si su ubicación es pública, está confirmada y tiene
 * coordenadas válidas. Las demás siguen en la lista, sin pin.
 */
export function tienePin(obra: Obra): boolean {
  const u = obra.ubicacion;
  return !!u && u.publica === true && !u.porConfirmar && coordenadasValidas(u.punto?.coordinates);
}

/** Por qué una obra no lleva pin, para la etiqueta de la lista. null si sí lleva. */
export function estadoUbicacion(obra: Obra): 'privada' | 'por-confirmar' | null {
  if (tienePin(obra)) return null;
  return obra.ubicacion?.publica === false ? 'privada' : 'por-confirmar';
}

/** El artista aparece en la autoría con cualquier rol (autor, coautor o colaborador). */
export function esDeArtista(obra: Obra, handle: Handle): boolean {
  return obra.autores.some((a) => a.handle === handle);
}

/** Nombres de los autores en orden; si un handle no está en artistas.json, el handle. */
export function nombresDeAutores(obra: Obra, artistas: readonly Artista[]): string[] {
  return obra.autores.map((au) => artistas.find((a) => a.handle === au.handle)?.nombre ?? au.handle);
}

/**
 * Búsqueda del Explorer: título, categoría, lugar, municipio y autores, sin distinguir
 * mayúsculas ni acentos. Consulta vacía = todas.
 */
export function coincideBusqueda(obra: Obra, consulta: string, artistas: readonly Artista[]): boolean {
  const q = normalizar(consulta.trim());
  if (!q) return true;
  const texto = [obra.titulo, obra.categoria, obra.ubicacion?.lugar, obra.ubicacion?.municipio, ...nombresDeAutores(obra, artistas)].join(' ');
  return normalizar(texto).includes(q);
}

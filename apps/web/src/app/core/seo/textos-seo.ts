import type { Artista, Obra } from '@animura/shared';
import { ETIQUETA_TIPO } from '../data/explorer';
import { tienePin } from '../data/filtros';
import { normalizar, unirNombres } from '../../shared/texto';

/**
 * Títulos y descripciones para buscadores (SEO en español). Puros y con tests. Solo usan datos que
 * existen: qué es la obra, de quién y dónde. Largos recomendados: título ≤ 60, descripción ≤ 160.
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
export function tituloObra(o: Obra, autores: string[]): string {
  const tipo = minuscula(ETIQUETA_TIPO[o.tipo].una);
  const lugar = o.ubicacion?.publica ? o.ubicacion.municipio : null;
  const todos = unirNombres(autores);
  return primeraQueCabe([
    ...(todos && lugar ? [`${o.titulo}, ${tipo} de ${todos} en ${lugar}`] : []),
    ...(todos ? [`${o.titulo}, ${tipo} de ${todos}`] : []),
    ...(autores[0] && autores.length > 1 ? [`${o.titulo}, ${tipo} de ${autores[0]}`] : []),
    o.titulo,
  ]);
}

/** La descripción de la obra, más qué es, de quién y dónde (si la descripción no lo dice ya). */
export function descripcionObra(o: Obra, autores: string[]): string {
  const u = o.ubicacion?.publica ? o.ubicacion : null;
  const yaDiceElLugar = !!u && normalizar(o.descripcion).includes(normalizar(u.municipio));
  const donde = u && !yaDiceElLugar ? ` en ${u.municipio}, ${u.estado}` : '';
  const quien = autores.length ? ` de ${unirNombres(autores)}` : '';
  const base = o.descripcion.trim().replace(/([^.!?…])$/, '$1.');
  return recortar(`${base} ${ETIQUETA_TIPO[o.tipo].una}${quien}${donde}.`);
}

/** «BTAJ MX: murales e ilustración en Pachuca, Hidalgo». */
export function tituloPerfil(a: Artista, oficio: string): string {
  const que = minuscula(oficio);
  return primeraQueCabe([...(a.ciudad ? [`${a.nombre}: ${que} en ${a.ciudad}`] : []), `${a.nombre}: ${que}`, a.nombre]);
}

/** Su bio corta o, si no tiene, qué hace y dónde. */
export function descripcionPerfil(a: Artista, oficio: string): string {
  if (a.bioCorta?.trim()) return recortar(a.bioCorta);
  return recortar(`${oficio} de ${a.nombre}${a.ciudad ? ` en ${a.ciudad}` : ''}: sus obras en el mapa, su proceso y cómo encargarle un mural.`);
}

/** «Mapa de murales y obras en Hidalgo», con los estados que tienen obras en el mapa. */
export function tituloMapa(obras: Obra[], artista: Artista | null): string {
  if (artista) return primeraQueCabe([`Mapa de las obras de ${artista.nombre}`, artista.nombre]);
  const estados = [...new Set(obras.filter(tienePin).map((o) => o.ubicacion!.estado))];
  return estados.length ? `Mapa de murales y obras en ${unirNombres(estados)}` : 'Mapa de murales y obras';
}

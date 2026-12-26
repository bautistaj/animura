/**
 * Valida `artista.portafolio` (docs/ANIMURA-PORTAFOLIOS.md). Puro: recibe el artista y las obras
 * y devuelve la lista de errores (vacía si está bien). Lo usa scripts/build-data.mjs.
 * Debe coincidir con los tipos de libs/shared (VariantePortafolio, BloquePremium, …).
 */
export const VARIANTES = ['standard', 'premium'];
export const ESTILOS_PORTADA = ['foto-completa', 'dividida', 'tipografica'];
export const PRESENTACIONES = ['mosaico', 'lista-grande'];
export const TIPOS_BLOQUE = ['murales', 'ilustraciones', 'proceso', 'destacada', 'cita', 'cifras', 'mapa', 'firma', 'contacto'];
const CON_OBRA = ['proceso', 'destacada'];

const esObjeto = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/**
 * @param {{ handle: string, portafolio?: unknown }} artista
 * @param {{ slug: string, autores: { handle: string }[] }[]} obras
 * @returns {string[]}
 */
export function validarPortafolio(artista, obras) {
  const p = artista.portafolio;
  if (p === undefined) return [];
  const id = `Artista "${artista.handle}"`;
  if (!esObjeto(p)) return [`${id}: "portafolio" debe ser un objeto.`];

  const errores = [];
  if (!VARIANTES.includes(p.variante)) errores.push(`${id}: portafolio.variante debe ser ${VARIANTES.join(' o ')}.`);
  if (p.premium === undefined) return errores;
  if (!esObjeto(p.premium)) return [...errores, `${id}: portafolio.premium debe ser un objeto.`];

  const { portada, galeria, bloques } = p.premium;
  if (portada !== undefined && !ESTILOS_PORTADA.includes(portada?.estilo)) {
    errores.push(`${id}: portafolio.premium.portada.estilo debe ser ${ESTILOS_PORTADA.join(', ')}.`);
  }
  if (galeria !== undefined && !PRESENTACIONES.includes(galeria?.presentacion)) {
    errores.push(`${id}: portafolio.premium.galeria.presentacion debe ser ${PRESENTACIONES.join(' o ')}.`);
  }
  if (bloques === undefined) return errores;
  if (!Array.isArray(bloques)) return [...errores, `${id}: portafolio.premium.bloques debe ser una lista.`];

  bloques.forEach((b, i) => {
    const donde = `${id}: bloque ${i + 1}`;
    if (!esObjeto(b) || !TIPOS_BLOQUE.includes(b.tipo)) {
      errores.push(`${donde}: tipo desconocido (${esObjeto(b) ? b.tipo : b}). Válidos: ${TIPOS_BLOQUE.join(', ')}.`);
      return;
    }
    if (CON_OBRA.includes(b.tipo) && b.obra !== undefined) {
      const o = obras.find((x) => x.slug === b.obra);
      if (!o) errores.push(`${donde} (${b.tipo}): la obra "${b.obra}" no existe.`);
      else if (!o.autores.some((au) => au.handle === artista.handle)) errores.push(`${donde} (${b.tipo}): la obra "${b.obra}" no es suya.`);
    }
    if (b.tipo === 'destacada' && b.obra === undefined) errores.push(`${donde} (destacada): falta "obra".`);
    if (b.tipo === 'cita' && (typeof b.texto !== 'string' || !b.texto.trim())) errores.push(`${donde} (cita): "texto" no puede estar vacío.`);
  });
  return errores;
}

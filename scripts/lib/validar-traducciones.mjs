/**
 * Valida `traducciones` de artistas y obras (docs/INTERNATIONALIZATION-SEO-ROADMAP.md §4):
 * - solo idiomas soportados y distintos del idioma por defecto (los campos base ya son ese idioma);
 * - cada traducción es null (sin traducir) o un objeto con campos traducibles y no vacíos;
 * - una obra traducida trae al menos título, descripción e historia;
 * - los textos alternativos solo para fotos que la obra tiene.
 * Devuelve la lista de errores (vacía si todo está bien).
 */
import { IDIOMAS } from './redirecciones.mjs';

const esTexto = (v) => typeof v === 'string' && v.trim().length > 0;

function validarCampo(quien, campo, valor, obra) {
  if (campo === 'pasosEncargo' || campo === 'reconocimientos') {
    return Array.isArray(valor) && valor.length && valor.every(esTexto) ? [] : [`${quien}: «${campo}» debe ser una lista de textos no vacíos.`];
  }
  if (campo === 'alt') {
    if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return [`${quien}: «alt» debe ser un objeto { idDeMedia: texto }.`];
    const ids = new Set((obra?.media ?? []).map((m) => m.id));
    return Object.entries(valor).flatMap(([id, t]) => [
      ...(ids.has(id) ? [] : [`${quien}: «alt» menciona la foto «${id}», que la obra no tiene.`]),
      ...(esTexto(t) ? [] : [`${quien}: «alt.${id}» está vacío.`]),
    ]);
  }
  return esTexto(valor) ? [] : [`${quien}: «${campo}» está vacío.`];
}

export function validarTraducciones(entidad, tipo /* 'artista' | 'obra' */) {
  const t = entidad.traducciones;
  if (t === undefined) return [];
  const nombre = tipo === 'obra' ? `Obra "${entidad.slug}"` : `Artista "${entidad.handle}"`;
  if (!t || typeof t !== 'object' || Array.isArray(t)) return [`${nombre}: «traducciones» debe ser un objeto por idioma.`];
  const permitidos = IDIOMAS.camposTraducibles[tipo];
  return Object.entries(t).flatMap(([locale, tr]) => {
    const quien = `${nombre} (${locale})`;
    if (!IDIOMAS.soportados.includes(locale)) return [`${quien}: idioma no soportado (soportados: ${IDIOMAS.soportados.join(', ')}).`];
    if (locale === IDIOMAS.porDefecto) return [`${quien}: el idioma por defecto va en los campos base, no en «traducciones».`];
    if (tr === null) return []; // sin traducir: explícito
    if (typeof tr !== 'object' || Array.isArray(tr)) return [`${quien}: la traducción debe ser un objeto o null.`];
    const faltan = tipo === 'obra' ? IDIOMAS.camposTraducibles.obraObligatorios.filter((c) => !(c in tr)) : [];
    return [
      ...faltan.map((c) => `${quien}: falta «${c}» (obligatorio en una obra traducida).`),
      ...Object.keys(tr)
        .filter((c) => !permitidos.includes(c))
        .map((c) => `${quien}: «${c}» no se traduce (traducibles: ${permitidos.join(', ')}).`),
      ...Object.entries(tr)
        .filter(([c]) => permitidos.includes(c))
        .flatMap(([c, v]) => validarCampo(quien, c, v, tipo === 'obra' ? entidad : null)),
    ];
  });
}

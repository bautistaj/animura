import type { Artista, BloquePremium, EstiloPortada, Obra, PresentacionGaleria, TipoBloque, VariantePortafolio } from '@animura/shared';
import { tienePin } from '../data/filtros';
import { PASOS_PROCESO } from '../../shared/texto';

/**
 * Resuelve qué portafolio ve un artista (docs/ANIMURA-PORTAFOLIOS.md). Puro y sin Angular.
 * - Solo lee `artista.portafolio` y los datos reales; nunca el handle ni el número de obras.
 * - Un bloque sin datos se omite (no se inventa contenido).
 * - Premium sin configuración, o cuya configuración no deja ningún bloque, cae a Standard.
 */

export type BloqueResuelto =
  /** compacto: su única obra es la de la portada; se muestra sin repetir la foto */
  | { tipo: 'murales'; obras: Obra[]; compacto: boolean }
  | { tipo: 'ilustraciones'; obras: Obra[]; compacto: boolean }
  | { tipo: 'proceso'; obra: Obra }
  | { tipo: 'destacada'; obra: Obra; compacto: boolean }
  | { tipo: 'cita'; texto: string; fuente?: string }
  | { tipo: 'cifras' }
  | { tipo: 'mapa' }
  | { tipo: 'firma' }
  | { tipo: 'contacto' };

export interface PortafolioResuelto {
  variante: VariantePortafolio;
  /** 'standard' es el estilo fijo de Standard */
  portada: { estilo: EstiloPortada | 'standard'; obra: Obra | null };
  galeria: PresentacionGaleria | 'cuadricula';
  bloques: BloqueResuelto[];
  /** Por qué un Premium cayó a Standard (para depurar; no se muestra al público) */
  motivo?: string;
}

/** Standard: orden fijo (el del portafolio original). Proceso, destacada, cita y cifras son de Premium. */
export const BLOQUES_STANDARD: readonly TipoBloque[] = ['murales', 'mapa', 'ilustraciones', 'firma', 'contacto'];
export const BLOQUES_PREMIUM_DEFECTO: readonly BloquePremium[] = [
  { tipo: 'cifras' },
  { tipo: 'murales' },
  { tipo: 'proceso' },
  { tipo: 'ilustraciones' },
  { tipo: 'mapa' },
  { tipo: 'firma' },
  { tipo: 'contacto' },
];

const ESTILOS_PORTADA: readonly EstiloPortada[] = ['foto-completa', 'dividida', 'tipografica'];
const PRESENTACIONES: readonly PresentacionGaleria[] = ['mosaico', 'lista-grande'];
/** Estos pueden repetirse (varias citas u obras destacadas); el resto, una sola vez. */
const REPETIBLES: ReadonlySet<TipoBloque> = new Set(['cita', 'destacada']);

/** La obra tiene una imagen para cada paso del proceso (boceto, trazo y muro). */
export function tieneProceso(obra: Obra): boolean {
  return PASOS_PROCESO.every((paso) => paso.etapas.some((e) => obra.media.some((m) => m.etapa === e)));
}

export function hayContacto(a: Artista): boolean {
  return !!(a.whatsapp || a.email || a.instagram || a.pasosEncargo?.length);
}

/** Obra de la portada: la destacada del artista (si es suya) o su primer mural u obra. */
export function obraDePortada(artista: Artista, obras: readonly Obra[]): Obra | null {
  const murales = obras.filter((o) => o.tipo === 'mural');
  return obras.find((o) => o.slug === artista.destacada) ?? murales[0] ?? obras[0] ?? null;
}

/** Convierte un bloque configurado en su versión con datos, o null si no hay con qué llenarlo. */
function resolverBloque(b: BloquePremium, artista: Artista, obras: readonly Obra[]): BloqueResuelto | null {
  const murales = obras.filter((o) => o.tipo === 'mural');
  const otras = obras.filter((o) => o.tipo !== 'mural');
  const portada = obraDePortada(artista, obras);
  // No repetir la foto de portada: si la única obra del bloque es la de la portada, va compacto.
  const compacto = (lista: Obra[]) => lista.length === 1 && lista[0] === portada;
  switch (b.tipo) {
    case 'murales':
      return murales.length ? { tipo: 'murales', obras: murales, compacto: compacto(murales) } : null;
    case 'ilustraciones':
      return otras.length ? { tipo: 'ilustraciones', obras: otras, compacto: compacto(otras) } : null;
    case 'proceso': {
      const obra = b.obra ? obras.find((o) => o.slug === b.obra) : murales.find(tieneProceso);
      return obra && tieneProceso(obra) ? { tipo: 'proceso', obra } : null;
    }
    case 'destacada': {
      const obra = obras.find((o) => o.slug === b.obra);
      return obra ? { tipo: 'destacada', obra, compacto: compacto([obra]) } : null;
    }
    case 'cita': {
      const texto = typeof b.texto === 'string' ? b.texto.trim() : '';
      if (!texto) return null;
      const fuente = typeof b.fuente === 'string' && b.fuente.trim() ? b.fuente.trim() : undefined;
      return fuente ? { tipo: 'cita', texto, fuente } : { tipo: 'cita', texto };
    }
    case 'cifras':
      return murales.length ? { tipo: 'cifras' } : null;
    case 'mapa':
      return murales.some(tienePin) ? { tipo: 'mapa' } : null;
    case 'firma':
      return artista.bioLarga?.trim() ? { tipo: 'firma' } : null;
    case 'contacto':
      return hayContacto(artista) ? { tipo: 'contacto' } : null;
    default:
      return null; // tipo desconocido
  }
}

function resolverBloques(config: readonly BloquePremium[], artista: Artista, obras: readonly Obra[]): BloqueResuelto[] {
  const vistos = new Set<TipoBloque>();
  const resueltos: BloqueResuelto[] = [];
  for (const b of config) {
    if (!b || typeof b !== 'object') continue;
    if (vistos.has(b.tipo) && !REPETIBLES.has(b.tipo)) continue;
    const r = resolverBloque(b, artista, obras);
    if (!r) continue;
    vistos.add(b.tipo);
    resueltos.push(r);
  }
  return resueltos;
}

function standard(artista: Artista, obras: readonly Obra[], motivo?: string): PortafolioResuelto {
  return {
    variante: 'standard',
    portada: { estilo: 'standard', obra: obraDePortada(artista, obras) },
    galeria: 'cuadricula',
    bloques: resolverBloques(BLOQUES_STANDARD.map((tipo) => ({ tipo }) as BloquePremium), artista, obras),
    ...(motivo ? { motivo } : {}),
  };
}

/**
 * @param obras las obras del artista (por autoría), ya ordenadas.
 */
export function resolverPortafolio(artista: Artista, obras: readonly Obra[]): PortafolioResuelto {
  const p = artista.portafolio;
  if (!p || p.variante !== 'premium') return standard(artista, obras);

  const premium = p.premium;
  if (!premium || typeof premium !== 'object') return standard(artista, obras, 'premium sin configuración');

  const config = Array.isArray(premium.bloques) ? premium.bloques : BLOQUES_PREMIUM_DEFECTO;
  const bloques = resolverBloques(config, artista, obras);
  if (!bloques.length) return standard(artista, obras, 'premium sin bloques con datos');

  const estilo = premium.portada?.estilo;
  const presentacion = premium.galeria?.presentacion;
  return {
    variante: 'premium',
    portada: { estilo: ESTILOS_PORTADA.includes(estilo!) ? estilo! : 'foto-completa', obra: obraDePortada(artista, obras) },
    galeria: PRESENTACIONES.includes(presentacion!) ? presentacion! : 'mosaico',
    bloques,
  };
}

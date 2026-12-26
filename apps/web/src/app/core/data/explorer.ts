import type { Artista, Handle, Obra, TipoObra } from '@animura/shared';
import { coincideBusqueda, esDeArtista, tienePin } from './filtros';

/**
 * Estado y reglas del Explorer (ANIMURA-EXPLORER-SPEC §5.4–5.7), puras y sin Angular.
 * Los filtros se combinan (Y lógico). Las opciones salen de los datos reales: no se ofrece
 * un tipo, categoría o artista que no tenga obras en el ámbito actual.
 */
export interface FiltrosExplorer {
  q: string;
  artista: Handle | null;
  tipo: TipoObra | null;
  categoria: string | null;
  /** Solo obras con pin (ubicación pública y confirmada) */
  conUbicacion: boolean;
  conAr: boolean;
}

export const FILTROS_VACIOS: FiltrosExplorer = Object.freeze({
  q: '',
  artista: null,
  tipo: null,
  categoria: null,
  conUbicacion: false,
  conAr: false,
});

export interface OpcionesExplorer {
  /** Artistas con portafolio que tienen obras en el ámbito */
  artistas: Artista[];
  tipos: TipoObra[];
  categorias: string[];
  hayUbicaciones: boolean;
  hayAr: boolean;
}

const ORDEN_TIPOS: TipoObra[] = ['mural', 'ilustracion', 'lienzo'];

export const ETIQUETA_TIPO: Record<TipoObra, { una: string; varias: string }> = {
  mural: { una: 'Mural', varias: 'Murales' },
  ilustracion: { una: 'Ilustración', varias: 'Ilustraciones' },
  lienzo: { una: 'Lienzo', varias: 'Lienzos' },
};

export function opcionesExplorer(obras: readonly Obra[], artistas: readonly Artista[]): OpcionesExplorer {
  const tipos = new Set(obras.map((o) => o.tipo));
  return {
    artistas: artistas.filter((a) => a.tienePortafolio && obras.some((o) => esDeArtista(o, a.handle))),
    tipos: ORDEN_TIPOS.filter((t) => tipos.has(t)),
    categorias: [...new Set(obras.map((o) => o.categoria))].sort((a, b) => a.localeCompare(b, 'es')),
    hayUbicaciones: obras.some(tienePin),
    hayAr: obras.some((o) => !!o.ar),
  };
}

export function filtrarObras(obras: readonly Obra[], f: FiltrosExplorer, artistas: readonly Artista[]): Obra[] {
  return obras.filter(
    (o) =>
      (!f.artista || esDeArtista(o, f.artista)) &&
      (!f.tipo || o.tipo === f.tipo) &&
      (!f.categoria || o.categoria === f.categoria) &&
      (!f.conUbicacion || tienePin(o)) &&
      (!f.conAr || !!o.ar) &&
      coincideBusqueda(o, f.q, artistas),
  );
}

/** Cuántos filtros (sin contar la búsqueda) están activos. */
export function filtrosActivos(f: FiltrosExplorer): number {
  return [f.artista, f.tipo, f.categoria, f.conUbicacion || null, f.conAr || null].filter(Boolean).length;
}

export function hayFiltros(f: FiltrosExplorer): boolean {
  return filtrosActivos(f) > 0 || f.q.trim() !== '';
}

/**
 * Query params → filtros. Valida contra las opciones del ámbito: un valor desconocido
 * (artista inexistente, tipo inválido, categoría sin obras) se ignora.
 */
export function filtrosDesdeQuery(params: Readonly<Record<string, string | null | undefined>>, opciones: OpcionesExplorer): FiltrosExplorer {
  const valor = (k: string) => (params[k] ?? '').trim();
  const artista = valor('artista');
  const tipo = valor('tipo') as TipoObra;
  const categoria = valor('categoria');
  return {
    q: valor('q').slice(0, 80),
    artista: opciones.artistas.some((a) => a.handle === artista) ? artista : null,
    tipo: opciones.tipos.includes(tipo) ? tipo : null,
    categoria: opciones.categorias.find((c) => c === categoria) ?? null,
    conUbicacion: valor('ubicacion') === '1' && opciones.hayUbicaciones,
    conAr: valor('ar') === '1' && opciones.hayAr,
  };
}

/** Filtros → query string en orden estable, sin parámetros vacíos ('' si no hay ninguno). */
export function queryDesdeFiltros(f: FiltrosExplorer): string {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set('q', f.q.trim());
  if (f.artista) p.set('artista', f.artista);
  if (f.tipo) p.set('tipo', f.tipo);
  if (f.categoria) p.set('categoria', f.categoria);
  if (f.conUbicacion) p.set('ubicacion', '1');
  if (f.conAr) p.set('ar', '1');
  return p.toString();
}

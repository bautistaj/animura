import type { Artista, EtapaMedia, Media, Obra, RolAutoria } from '@animura/shared';
import { coordenadasValidas } from '../../core/data/filtros';
import type { DatosObra } from '../../core/data/resolvers';
import { portadaDe } from '../../shared/texto';

/** Orden en que se muestran las fotos de una obra (del boceto al muro). */
export const ORDEN_ETAPAS: readonly EtapaMedia[] = ['boceto', 'trazo', 'proceso', 'artista', 'terminado', 'detalle'];

export interface AutorFicha {
  artista: Artista;
  rol: RolAutoria;
}

/**
 * Datos derivados que comparten las secciones de la ficha (/m/:slug).
 * Pura: se calcula una vez por página y cada sección la recibe como input.
 */
export interface VistaFicha {
  obra: Obra;
  portada: Media;
  /** Las demás fotos, en ORDEN_ETAPAS (la portada no se repite) */
  fotos: Media[];
  /** Hay boceto o trazo: la galería se titula «Del boceto al muro» */
  hayProceso: boolean;
  /** Autores conocidos, en el orden de la ficha */
  autores: AutorFicha[];
  /** El primer autor con portafolio (o el primero): su tema pinta la ficha y su contacto va en el encargo */
  principal: Artista | null;
  /** Ruta de Google Maps; solo con ubicación pública y coordenadas válidas */
  comoLlegar: string | null;
  /** Volver: al portafolio del autor principal o, si no tiene, al mapa */
  volverA: { ruta: string[]; etiqueta: string };
}

export function vistaFicha({ obra, artistas }: DatosObra): VistaFicha {
  const portada = portadaDe(obra);
  const fotos = obra.media.filter((m) => m !== portada).sort((a, b) => ORDEN_ETAPAS.indexOf(a.etapa) - ORDEN_ETAPAS.indexOf(b.etapa));
  const autores = obra.autores.flatMap((au) => {
    const artista = artistas.find((a) => a.handle === au.handle);
    return artista ? [{ artista, rol: au.rol }] : [];
  });
  const principal = autores.find((a) => a.artista.tienePortafolio)?.artista ?? autores[0]?.artista ?? null;
  return {
    obra,
    portada,
    fotos,
    hayProceso: fotos.some((m) => m.etapa === 'boceto' || m.etapa === 'trazo'),
    autores,
    principal,
    comoLlegar: comoLlegar(obra),
    volverA: principal?.tienePortafolio
      ? { ruta: ['/', principal.handle], etiqueta: `Ir al portafolio de ${principal.nombre}` }
      : { ruta: ['/'], etiqueta: 'Ir al mapa de murales' },
  };
}

function comoLlegar(obra: Obra): string | null {
  const u = obra.ubicacion;
  if (!u?.publica || !coordenadasValidas(u.punto?.coordinates)) return null;
  const [lng, lat] = u.punto!.coordinates;
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

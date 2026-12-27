import type { Artista, EtapaMedia, Media, Obra, RolAutoria } from '@animura/shared';
import { ES, type Mensajes } from '../../core/i18n/mensajes';
import { tienePin } from '../../core/data/filtros';
import type { DatosObra } from '../../core/data/resolvers';
import { instagramUrl, lugarYMunicipio, portadaDe } from '../../shared/texto';

/** Orden en que se muestran las fotos de una obra (del boceto al muro). */
export const ORDEN_ETAPAS: readonly EtapaMedia[] = ['boceto', 'trazo', 'proceso', 'artista', 'terminado', 'detalle'];
/** Etapas que forman el proceso numerado («Del boceto al muro»). */
const ETAPAS_PROCESO: ReadonlySet<EtapaMedia> = new Set(['boceto', 'trazo', 'proceso']);

/** Etiquetas de rol en español (los componentes usan Idioma.textos().roles). */
export const ETIQUETA_ROL: Record<RolAutoria, string> = ES.roles;

export interface AutorFicha {
  artista: Artista;
  rol: RolAutoria;
  /** Su portafolio en Animura (partes de la ruta sin el idioma: ['btaj'])… */
  ruta: string[] | null;
  /** …o, si no tiene portafolio, su Instagram */
  url: string | null;
}

export interface UbicacionFicha {
  lugar: string;
  direccion?: string;
  municipio: string;
  estado: string;
  /** Ruta de Google Maps; solo si la obra tiene pin (pública, confirmada y con coordenadas) */
  comoLlegar: string | null;
  /** Query de «Ver en el mapa»: abre / con la obra seleccionada (?obra=slug); solo si tiene pin */
  enMapa: { obra: string } | null;
}

/**
 * Datos derivados que comparten las secciones de la ficha (/m/:slug).
 * Pura: se calcula una vez por página y cada sección la recibe como input.
 */
export interface VistaFicha {
  obra: Obra;
  portada: Media;
  /** Boceto, trazo y en proceso, en ese orden */
  proceso: Media[];
  /** El resto de fotos (en la barda, detalles…), sin repetir la portada */
  masFotos: Media[];
  /** Autores conocidos, en el orden de la ficha */
  autores: AutorFicha[];
  /** El primer autor con portafolio (o el primero): su tema pinta la ficha y su contacto va en el encargo */
  principal: Artista | null;
  /** Solo los datos que existen */
  datosTecnicos: { etiqueta: string; valor: string }[];
  /** Lugar para el encabezado: completo si la ubicación es pública; si no, solo el municipio */
  lugarCorto: string | null;
  /** Bloque «Dónde está»: solo con ubicación pública */
  ubicacion: UbicacionFicha | null;
  /** Hasta 3 obras más del autor principal */
  relacionadas: Obra[];
  /** Volver: al portafolio del autor principal o, si no tiene, al mapa (partes sin el idioma) */
  volverA: { ruta: string[]; etiqueta: string };
}

/** @param m textos de interfaz del idioma de la página (por defecto, español) */
export function vistaFicha({ obra, artistas, relacionadas = [] }: DatosObra, m: Mensajes = ES): VistaFicha {
  const portada = portadaDe(obra);
  const fotos = obra.media.filter((m) => m !== portada).sort((a, b) => ORDEN_ETAPAS.indexOf(a.etapa) - ORDEN_ETAPAS.indexOf(b.etapa));
  const autores = obra.autores.flatMap((au): AutorFicha[] => {
    const artista = artistas.find((a) => a.handle === au.handle);
    if (!artista) return [];
    const ruta = artista.tienePortafolio ? [artista.handle] : null;
    const url = !ruta && artista.instagram ? instagramUrl(artista.instagram) : null;
    return [{ artista, rol: au.rol, ruta, url }];
  });
  const principal = autores.find((a) => a.artista.tienePortafolio)?.artista ?? autores[0]?.artista ?? null;
  const u = obra.ubicacion;
  return {
    obra,
    portada,
    proceso: fotos.filter((m) => ETAPAS_PROCESO.has(m.etapa)),
    masFotos: fotos.filter((m) => !ETAPAS_PROCESO.has(m.etapa)),
    autores,
    principal,
    datosTecnicos: [
      ...(obra.anio ? [{ etiqueta: m.ficha.dato.anio, valor: String(obra.anio) }] : []),
      { etiqueta: m.ficha.dato.tipo, valor: m.tipos[obra.tipo]?.una + (obra.esFotomontaje ? m.ficha.fotomontaje : '') },
      ...(obra.tecnica ? [{ etiqueta: m.ficha.dato.tecnica, valor: obra.tecnica }] : []),
      ...(obra.tema ? [{ etiqueta: m.ficha.dato.tema, valor: obra.tema }] : []),
      ...(obra.evento ? [{ etiqueta: m.ficha.dato.evento, valor: obra.evento }] : []),
    ],
    lugarCorto: !u ? null : u.publica ? lugarYMunicipio(u) : u.municipio,
    ubicacion: u?.publica ? ubicacionDe(obra) : null,
    relacionadas: relacionadas.filter((o) => o.slug !== obra.slug).slice(0, 3),
    volverA: principal?.tienePortafolio
      ? { ruta: [principal.handle], etiqueta: m.ficha.irAlPortafolio(principal.nombre) }
      : { ruta: [], etiqueta: m.ficha.irAlMapa },
  };
}

function ubicacionDe(obra: Obra): UbicacionFicha {
  const u = obra.ubicacion!;
  const pin = tienePin(obra);
  const [lng, lat] = u.punto?.coordinates ?? [0, 0];
  return {
    lugar: u.lugar,
    ...(u.direccion ? { direccion: u.direccion } : {}),
    municipio: u.municipio,
    estado: u.estado,
    comoLlegar: pin ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}` : null,
    enMapa: pin ? { obra: obra.slug } : null,
  };
}

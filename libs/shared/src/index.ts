/**
 * Tipos compartidos de Animura.
 * Fase 1: describen data/*.json. Fase 2: son también los DTO de la API.
 * Sin dependencias de Angular ni de Nest.
 */

export type Handle = string; // 'btaj', 'lacalledelcafe', 'eva'
export type Slug = string; // estable para siempre, sin acentos: 'ixchel'

export type PresetTema = 'papel' | 'noche' | 'barda' | 'cempasuchil' | 'maguey';

/** cartel = Anton en mayúsculas para títulos; limpia = Archivo en negritas, sin mayúsculas */
export type TipografiaTema = 'cartel' | 'limpia';

/**
 * Plantilla visual de cada artista. La estructura del portafolio es la misma para todos;
 * esto cambia colores (preset), el color de acción (acento) y la tipografía de títulos.
 */
export interface TemaArtista {
  preset: PresetTema;
  acento: string; // '#E8892B'
  tipografia?: TipografiaTema; // por defecto 'cartel'
}

/**
 * Portafolio Standard / Premium (docs/ANIMURA-PORTAFOLIOS.md). Misma fuente de datos, rutas y
 * componentes; Premium solo cambia la composición. Sin `portafolio`, o con `variante: 'premium'`
 * sin objeto `premium`, el artista usa Standard. Nunca se decide por handle.
 */
export type VariantePortafolio = 'standard' | 'premium';
export type EstiloPortada = 'foto-completa' | 'dividida' | 'tipografica';
export type PresentacionGaleria = 'mosaico' | 'lista-grande';

export type BloquePremium =
  | { tipo: 'murales' }
  | { tipo: 'ilustraciones' }
  /** Boceto → trazo → muro. Sin `obra`, la primera del artista que tenga boceto y trazo. */
  | { tipo: 'proceso'; obra?: Slug }
  /** Una obra a pantalla completa con su historia */
  | { tipo: 'destacada'; obra: Slug }
  /** Único texto editorial libre; lo escribe el artista */
  | { tipo: 'cita'; texto: string; fuente?: string }
  /** Murales, municipios y eventos, calculados de los datos */
  | { tipo: 'cifras' }
  | { tipo: 'mapa' }
  | { tipo: 'firma' }
  | { tipo: 'contacto' };

export type TipoBloque = BloquePremium['tipo'];

export interface ConfigPremium {
  portada?: { estilo: EstiloPortada };
  galeria?: { presentacion: PresentacionGaleria };
  /** Orden y presencia de bloques. Si falta, el orden Premium por defecto. */
  bloques?: BloquePremium[];
}

export interface PortafolioArtista {
  variante: VariantePortafolio;
  /** Solo se lee con variante 'premium'. Si falta o es inválido → Standard. */
  premium?: ConfigPremium;
}

export interface Artista {
  handle: Handle;
  nombre: string; // 'BTAJ MX'
  ciudad?: string; // 'Pachuca, Hidalgo'
  instagram?: string; // 'btaj_mx' (sin @)
  /** WhatsApp para encargos, con lada y sin signos: '5217711234567' */
  whatsapp?: string;
  bioCorta?: string;
  bioLarga?: string; // sección "Detrás de la firma"
  fotoId?: string; // id de Media, ej. 'artistas/btaj'
  /** false = solo aparece como coautor o colaborador, sin página propia */
  tienePortafolio: boolean;
  pasosEncargo?: string[]; // "¿Tienes una barda?"
  enlaces?: { etiqueta: string; url: string }[];
  /** Correo para encargos */
  email?: string;
  /** Presentación en PDF para municipios y festivales */
  dossierUrl?: string;
  /** Frase de portada; si falta, la primera oración de bioCorta */
  frase?: string;
  /** Convocatorias, festivales y premios: 'Seleccionado · Programa Muralismo 2026' */
  reconocimientos?: string[];
  tema?: TemaArtista;
  /** Obra de la portada del perfil; si falta, el primer mural */
  destacada?: Slug;
  /** Variante del portafolio; si falta, Standard */
  portafolio?: PortafolioArtista;
  /** Textos en otros idiomas (los campos de arriba son el idioma por defecto). Ver localizarArtista(). */
  traducciones?: Traducciones<TraduccionArtista>;
}

// ── Idiomas ──────────────────────────────────────────────
// Fuente única en idiomas.json (también la leen scripts/*.mjs). La URL es la fuente de verdad del
// idioma: /es/…; un idioma soportado solo se publica cuando está en `activos` (y tiene traducciones).
import idiomas from './idiomas.json';

export type Locale = 'es' | 'en';
export interface ConfigIdiomas {
  porDefecto: Locale;
  soportados: readonly Locale[];
  activos: readonly Locale[];
  /** Para <html lang> e inLanguage */
  etiquetaBcp47: Record<Locale, string>;
  /** Para og:locale */
  ogLocale: Record<Locale, string>;
  camposTraducibles: { artista: readonly string[]; obra: readonly string[]; obraObligatorios: readonly string[] };
}
export const IDIOMAS = idiomas as ConfigIdiomas;

export function esLocaleActivo(valor: string | null | undefined): valor is Locale {
  return !!valor && (IDIOMAS.activos as readonly string[]).includes(valor);
}

export type TipoObra = 'mural' | 'ilustracion' | 'lienzo';
export type EstadoObra = 'borrador' | 'publicado' | 'ya_no_existe';

export interface PuntoGeo {
  type: 'Point';
  coordinates: [number, number]; // [lng, lat], como PostGIS y MapLibre
}

export interface Ubicacion {
  punto: PuntoGeo | null;
  lugar: string; // 'Parque Maestranza'
  direccion?: string;
  municipio: string; // 'Pachuca'
  estado: string; // 'Hidalgo'
  /** false = no sale en el mapa (por ejemplo, casas particulares) */
  publica: boolean;
  porConfirmar?: boolean;
}

export type RolAutoria = 'autor' | 'coautor' | 'colaborador';

export interface Autoria {
  handle: Handle;
  rol: RolAutoria;
}

export type EtapaMedia = 'boceto' | 'trazo' | 'proceso' | 'terminado' | 'detalle' | 'artista';

export interface Media {
  /** Ruta sin extensión dentro de data/media-src, ej. 'ixchel/terminado' */
  id: string;
  etapa: EtapaMedia;
  alt: string;
  esPortada?: boolean;
}

/** Configuración del visor AR. Misma forma que cada entrada de apps/ar/artworks.json. */
export interface ConfigAR {
  target: string;
  targetIndex: number;
  poster: string;
  aspectRatio: number;
  transparent: boolean;
  muted: boolean;
  videos: { stackedMp4: string; webm: string | null; hevc: string | null };
  animation: { from: string; to: string; duration: number; easing: string };
  tracking: { filterMinCF: number; filterBeta: number };
}

export interface Obra {
  slug: Slug;
  tipo: TipoObra;
  titulo: string;
  anio?: number;
  categoria: string; // 'Box', 'Lucha libre', 'Día de Muertos', 'Identidad'
  acento?: string; // color; si falta se usa el de la categoría
  tema?: string; // 'Boxeo femenil'
  evento?: string; // 'Festival Calaveras y Trucos XI'
  tecnica?: string;
  descripcion: string; // una línea
  historia: string;
  cita?: string;
  autores: Autoria[];
  ubicacion?: Ubicacion; // solo murales
  /** Se muestra la etiqueta "Fotomontaje" */
  esFotomontaje?: boolean;
  media: Media[];
  instagramUrl?: string;
  enlaceProceso?: string;
  /** Si existe, la ficha muestra "Verlo cobrar vida" */
  ar?: ConfigAR;
  estado: EstadoObra;
  orden: number;
  /** Textos en otros idiomas (los campos de arriba son el idioma por defecto). Ver localizarObra(). */
  traducciones?: Traducciones<TraduccionObra>;
}

export interface FiltroObras {
  artista?: Handle;
  tipo?: TipoObra;
  soloConUbicacion?: boolean;
}

/** Los componentes solo hablan con esta interfaz: hoy JSON, mañana la API. */
export interface ObrasRepository {
  listar(filtro?: FiltroObras): Promise<Obra[]>;
  porSlug(slug: Slug): Promise<Obra | null>;
  artista(handle: Handle): Promise<Artista | null>;
  artistas(): Promise<Artista[]>;
}

export const ACENTO_POR_CATEGORIA: Record<string, string> = {
  Box: '#D92B20',
  'Lucha libre': '#F2C230',
  Rap: '#7136D9',
  Identidad: '#178F82',
  'Día de Muertos': '#E87820',
};

/** Handles que no pueden usarse porque chocan con rutas de la app. */
export const HANDLES_RESERVADOS = ['m', 'ar', 'api', 'assets', 'media', 'panel', 'es', 'en'] as const;

/** Anchos que genera scripts/optimize-images.mjs (240: miniaturas y avatares). */
export const TAMANOS_IMAGEN = [240, 480, 960, 1600] as const;
export type TamanoImagen = (typeof TAMANOS_IMAGEN)[number];

/** Única forma de construir la URL de una imagen. */
export function imageUrl(id: string, tamano: TamanoImagen = 960): string {
  return `/media/${id}-${tamano}.webp`;
}

/** Imagen para compartir en redes (og:image): JPG 1200×630, solo portadas de obras y fotos de artistas. */
export const OG_IMAGEN = { ancho: 1200, alto: 630, tipo: 'image/jpeg' } as const;
export function ogImageUrl(id: string): string {
  return `/media/${id}-og.jpg`;
}

export function autoresConPortafolio(obra: Obra, artistas: Artista[]): Artista[] {
  return obra.autores
    .map((a) => artistas.find((x) => x.handle === a.handle))
    .filter((a): a is Artista => !!a);
}

// ── Contenido traducido ──────────────────────────────────
// Una sola entidad por artista u obra: lo que no depende del idioma (handle, slug, coordenadas, fechas,
// media, autoría) no se repite. Solo los textos editoriales tienen versión por idioma, y la escribe una
// persona (nunca traducción automática como contenido final).

/** `null` o ausente = sin traducir a ese idioma: la página no existe en él (sin respaldo silencioso). */
export type Traducciones<T> = Partial<Record<Locale, T | null>>;

export interface TraduccionArtista {
  ciudad?: string;
  frase?: string;
  bioCorta?: string;
  bioLarga?: string;
  pasosEncargo?: string[];
  reconocimientos?: string[];
}

export interface TraduccionObra {
  titulo: string;
  descripcion: string;
  historia: string;
  cita?: string;
  categoria?: string;
  tema?: string;
  tecnica?: string;
  evento?: string;
  /** Texto alternativo por id de media: { 'ixchel/terminado': 'Ixchel mural in…' } */
  alt?: Record<string, string>;
}

/** Campos que se pueden traducir (idiomas.json; los valida scripts/lib/validar-traducciones.mjs). */
export const CAMPOS_TRADUCIBLES = idiomas.camposTraducibles;

/** ¿Existe la versión de esta entidad en ese idioma? El idioma por defecto siempre existe. */
export function tieneTraduccion(e: { traducciones?: Traducciones<object> }, locale: Locale): boolean {
  return locale === IDIOMAS.porDefecto || !!e.traducciones?.[locale];
}

/** La obra en ese idioma, o null si no está traducida (nunca el texto del idioma por defecto disfrazado). */
export function localizarObra(o: Obra, locale: Locale): Obra | null {
  if (locale === IDIOMAS.porDefecto) return o;
  const t = o.traducciones?.[locale];
  if (!t) return null;
  const { alt, ...textos } = t;
  return { ...o, ...textos, media: o.media.map((m) => (alt?.[m.id] ? { ...m, alt: alt[m.id] } : m)) };
}

/** El artista en ese idioma, o null si no está traducido. */
export function localizarArtista(a: Artista, locale: Locale): Artista | null {
  if (locale === IDIOMAS.porDefecto) return a;
  const t = a.traducciones?.[locale];
  return t ? { ...a, ...t } : null;
}

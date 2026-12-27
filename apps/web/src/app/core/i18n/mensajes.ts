import type { EtapaMedia, Locale, RolAutoria, TipoObra } from '@animura/shared';

/**
 * Textos de interfaz (docs/INTERNATIONALIZATION-SEO-ROADMAP.md §5). Los componentes no escriben
 * texto a mano: lo leen de aquí con Idioma.textos(). El contenido (obras, biografías) vive en
 * data/*.json, no aquí.
 *
 * Para activar un idioma: escribir su catálogo completo (el tipo `Mensajes` lo exige: no hay
 * respaldo silencioso al español en la interfaz), registrarlo en MENSAJES y agregarlo a
 * `activos` en libs/shared/src/idiomas.json.
 */
export interface Mensajes {
  /** Para unir listas: «A, B y C» */
  y: string;
  /** Números en letra del 0 al 10 (luego, la cifra) */
  numeros: readonly string[];
  tipos: Record<TipoObra, { una: string; varias: string }>;
  etapas: Record<EtapaMedia, string>;
  roles: Record<RolAutoria, string>;
  pasosProceso: readonly { titulo: string; texto: string }[];
  comun: {
    saltar: string;
    /** «Mapa» + « de murales» (la segunda parte se oculta en el celular) */
    deMurales: string;
    mapa: string;
    artistas: string;
    soyArtista: string;
    beta: string;
    modoOscuro: string;
    cambiarModo: string;
    fotoEnGrande: string;
    cerrar: string;
    encargarMural: string;
    verlaCobrarVida: string;
    cobraVida: string;
    cobraVidaConAnimura: string;
    verObra: string;
    animuraMapaDeObras: string;
  };
  mapaMurales: {
    region: string;
    cargando: string;
    error: string;
    sinTeselas: string;
  };
  mapa: {
    titulo: (artista: string | null) => string;
    volverAlPortafolio: (artista: string) => string;
    buscarEtiqueta: string;
    buscarPlaceholder: string;
    filtros: string;
    activos: string;
    filtrosAplicados: string;
    quitarFiltro: (filtro: string) => string;
    limpiar: string;
    artista: string;
    tipo: string;
    categoria: string;
    mostrarSolo: string;
    enElMapa: string;
    conRealidadAumentada: string;
    limpiarFiltros: string;
    ver: (cuantas: string) => string;
    verMasMapa: string;
    verListaCompleta: string;
    verPortafolio: (artista: string) => string;
    ubicacionPrivada: string;
    ubicacionPorConfirmar: string;
    sinUbicacion: string;
    verEnElMapa: (obra: string) => string;
    sinResultados: (porFiltros: boolean, busqueda: string | null) => string;
    limpiarBusquedaYFiltros: string;
    conteo: (n: number) => string;
    /** municipios ya unidos («Apan y Pachuca»); estado solo si todas están en el mismo */
    resumen: (r: { total: number; visibles: number; enMapa: number; municipios: string; estado: string | null; conFiltros: boolean }) => string;
    descripcion: (artista: string | null) => string;
  };
  perfil: {
    secciones: string;
    murales: string;
    proceso: string;
    contacto: string;
    trayectoria: string;
    cifras: { murales: [string, string]; municipios: [string, string]; ilustraciones: [string, string]; eventos: [string, string] };
    alcance: (murales: number, municipios: number) => string;
    resumenMurales: (n: number, temas: string) => string;
    obraDestacada: string;
    delDigitalAlMuro: string;
    asiNacio: (obra: string) => string;
    ilustracion: string;
    ilustracionTexto: string;
    mapaTitulo: (municipios: number) => string;
    mapaTexto: string;
    abrirMapa: string;
    detrasDeLaFirma: string;
    enInstagram: (usuario: string) => string;
    tienesUnaBarda: string;
    contactoTexto: string;
    descargarPresentacion: string;
    escribemeDm: string;
    escribemeWhatsapp: string;
    mensajeWhatsapp: (artista: string) => string;
    oficio: (murales: boolean, ilustraciones: boolean) => string;
    masArtistas: string;
    comunidadTexto: string;
    unirme: string;
    enlaces: string;
    hechoConAnimura: string;
    con: (quien: string) => string;
  };
  ficha: {
    compartir: string;
    enlaceCopiado: string;
    noSePudoCompartir: string;
    irAlPortafolio: (artista: string) => string;
    irAlMapa: string;
    autoria: string;
    laHistoria: string;
    verProcesoVideo: string;
    verloEnInstagram: string;
    delBocetoAlMuro: string;
    asiSePinto: string;
    masFotos: string;
    ampliar: (alt: string) => string;
    datosDeLaObra: string;
    ficha: string;
    dato: { anio: string; tipo: string; tecnica: string; tema: string; evento: string };
    fotomontaje: string;
    fotomontajeEtiqueta: string;
    seguir: (usuario: string) => string;
    dondeEsta: string;
    comoLlegar: string;
    verEnElMapa: string;
    tienesUnaBarda: string;
    encargoTexto: string;
    escribirA: (artista: string) => string;
    masDe: (artista: string) => string;
    verSuPortafolio: string;
    pie: string;
    verloCobrarVida: string;
  };
  noEncontrado: {
    kicker: string;
    titulo: string;
    texto: string;
    volver: string;
    seoTitulo: string;
    seoDescripcion: string;
  };
  seo: {
    descripcionMapa: (artista: string | null) => string;
    tituloMapa: (artista: string | null, estados: string) => string;
    tituloObra: (obra: string, tipo: string, autores: string, lugar: string | null) => string;
    descripcionObraSufijo: (tipo: string, autores: string, donde: string) => string;
    tituloPerfil: (artista: string, oficio: string, ciudad: string | null) => string;
    descripcionPerfilSinBio: (oficio: string, artista: string, ciudad: string | null) => string;
    artform: Record<TipoObra, string>;
  };
}

const plural = (n: number, una: string, varias: string) => (n === 1 ? una : varias);

export const ES: Mensajes = {
  y: 'y',
  numeros: ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'],
  tipos: {
    mural: { una: 'Mural', varias: 'Murales' },
    ilustracion: { una: 'Ilustración', varias: 'Ilustraciones' },
    lienzo: { una: 'Lienzo', varias: 'Lienzos' },
  },
  etapas: { boceto: 'Boceto digital', trazo: 'Trazo', proceso: 'En proceso', terminado: 'Terminado', detalle: 'Detalle', artista: 'En la barda' },
  roles: { autor: 'Autor', coautor: 'Con', colaborador: 'Colaboración' },
  pasosProceso: [
    { titulo: 'Boceto digital', texto: 'La pieza se ilustra completa en digital. Ahí se aprueba la idea, los colores y la composición antes de tocar la barda.' },
    { titulo: 'Trazo en la barda', texto: 'El dibujo se pasa a la pared a escala real, con gis y cuadrícula, para que quede tal cual se aprobó.' },
    { titulo: 'Muro terminado', texto: 'Color, detalle y firma. La pieza queda en la calle, lista para foto, festival o el día a día del barrio.' },
  ],
  comun: {
    saltar: 'Saltar al contenido',
    deMurales: ' de murales',
    mapa: 'Mapa',
    artistas: 'Artistas',
    soyArtista: 'Soy artista',
    beta: 'Beta',
    modoOscuro: 'Modo oscuro',
    cambiarModo: 'Cambiar entre modo claro y oscuro',
    fotoEnGrande: 'Foto en grande',
    cerrar: 'Cerrar',
    encargarMural: 'Encargar un mural',
    verlaCobrarVida: 'Verla cobrar vida',
    cobraVida: 'cobra vida',
    cobraVidaConAnimura: 'Cobra vida con Animura',
    verObra: 'Ver la obra',
    animuraMapaDeObras: 'Animura, mapa de obras',
  },
  mapaMurales: {
    region: 'Mapa de obras',
    cargando: 'Cargando mapa…',
    error: 'No pudimos cargar el mapa. La lista sigue disponible.',
    sinTeselas: 'El fondo del mapa no cargó. Los pines y la lista siguen disponibles.',
  },
  mapa: {
    titulo: (artista) => (artista ? `Las obras de ${artista}` : 'Murales y obras'),
    volverAlPortafolio: (artista) => `Volver al portafolio de ${artista}`,
    buscarEtiqueta: 'Buscar por obra, artista, categoría o municipio',
    buscarPlaceholder: 'Buscar obras',
    filtros: 'Filtros',
    activos: ' activos',
    filtrosAplicados: 'Filtros aplicados',
    quitarFiltro: (filtro) => `Quitar filtro ${filtro}`,
    limpiar: 'Limpiar',
    artista: 'Artista',
    tipo: 'Tipo',
    categoria: 'Categoría',
    mostrarSolo: 'Mostrar solo',
    enElMapa: 'En el mapa',
    conRealidadAumentada: 'Con realidad aumentada',
    limpiarFiltros: 'Limpiar filtros',
    ver: (cuantas) => `Ver ${cuantas}`,
    verMasMapa: 'Ver más mapa',
    verListaCompleta: 'Ver la lista completa',
    verPortafolio: (artista) => `Ver el portafolio de ${artista} →`,
    ubicacionPrivada: 'Ubicación privada',
    ubicacionPorConfirmar: 'Ubicación por confirmar',
    sinUbicacion: 'Sin ubicación en el mapa',
    verEnElMapa: (obra) => `Ver ${obra} en el mapa`,
    sinResultados: (porFiltros, busqueda) => `No hay obras con ${porFiltros ? 'esos filtros' : 'esa búsqueda'}${porFiltros && busqueda ? ` ni con «${busqueda}»` : ''}.`,
    limpiarBusquedaYFiltros: 'Limpiar búsqueda y filtros',
    conteo: (n) => `${n} ${plural(n, 'obra', 'obras')}`,
    resumen: ({ total, visibles, enMapa, municipios, estado, conFiltros }) => {
      const conteo = (n: number) => `${n} ${plural(n, 'obra', 'obras')}`;
      const donde = municipios ? ` en ${municipios}${estado ? ` (${estado})` : ''}` : '';
      const mapa = enMapa ? `${enMapa === visibles ? 'Todas' : enMapa} en el mapa${donde}.` : 'Ninguna tiene ubicación en el mapa.';
      if (conFiltros) return `${visibles} de ${conteo(total)}. ${visibles ? mapa : ''}`.trim();
      return `${conteo(total)}. ${mapa}${enMapa ? ' Toca un pin para encontrarla en la lista.' : ''}`;
    },
    descripcion: (artista) =>
      artista
        ? `Encuentra en el mapa las obras de ${artista}, conoce su historia y ve cómo llegar.`
        : 'Mapa de murales, ilustraciones y obras de artistas de Hidalgo: encuéntralas, conoce su historia y velas cobrar vida.',
  },
  perfil: {
    secciones: 'Secciones',
    murales: 'Murales',
    proceso: 'Proceso',
    contacto: 'Contacto',
    trayectoria: 'Trayectoria',
    cifras: {
      murales: ['mural en la calle', 'murales en la calle'],
      municipios: ['municipio', 'municipios'],
      ilustraciones: ['ilustración o lienzo', 'ilustraciones y lienzos'],
      eventos: ['festival o evento', 'festivales y eventos'],
    },
    alcance: (m, mun) => `${m} ${plural(m, 'mural', 'murales')} en ${mun} ${plural(mun, 'municipio', 'municipios')}`,
    resumenMurales: (n, temas) => (n === 1 ? `Un mural en la calle: ${temas}.` : `${numeroEnLetra(n)} murales en la calle: ${temas}. Toca uno para ver su historia.`),
    obraDestacada: 'Obra destacada',
    delDigitalAlMuro: 'Del digital al muro',
    asiNacio: (obra) => `Así nació «${obra}», y así nace cada encargo: primero se dibuja, luego se pinta.`,
    ilustracion: 'Ilustración',
    ilustracionTexto: 'Cada ilustración puede quedarse en digital… o saltar a una barda.',
    mapaTitulo: (n) => (n > 1 ? `${numeroEnLetra(n)} municipios, un mapa` : 'Encuéntralos en el mapa'),
    mapaTexto: 'Ve en el mapa dónde está cada barda y cómo llegar.',
    abrirMapa: 'Abrir el mapa',
    detrasDeLaFirma: 'Detrás de la firma',
    enInstagram: (usuario) => `@${usuario} en Instagram`,
    tienesUnaBarda: '¿Tienes una barda?',
    contactoTexto: 'Para negocios, escuelas, festivales y municipios. El boceto va primero en digital, sin compromiso hasta que te guste.',
    descargarPresentacion: 'Descargar presentación (PDF)',
    escribemeDm: 'Escríbeme por DM',
    escribemeWhatsapp: 'Escríbeme por WhatsApp',
    mensajeWhatsapp: (artista) => `Hola ${artista}, vi tu portafolio en Animura y me interesa un mural.`,
    oficio: (murales, ilustraciones) => (murales && ilustraciones ? 'Murales e ilustración' : murales ? 'Murales' : 'Ilustración'),
    masArtistas: 'Más artistas en Animura',
    comunidadTexto: 'Animura es un mapa de murales hecho por artistas. Estamos en beta y sumando artistas poco a poco.',
    unirme: 'Quiero unirme a la beta →',
    enlaces: 'Enlaces',
    hechoConAnimura: 'Hecho con Animura',
    con: (quien) => `con ${quien}`,
  },
  ficha: {
    compartir: 'Compartir',
    enlaceCopiado: 'Enlace copiado',
    noSePudoCompartir: 'No se pudo compartir',
    irAlPortafolio: (artista) => `Ir al portafolio de ${artista}`,
    irAlMapa: 'Ir al mapa de murales',
    autoria: 'Autoría',
    laHistoria: 'La historia',
    verProcesoVideo: 'Ver el proceso en video ↗',
    verloEnInstagram: 'Verlo en Instagram ↗',
    delBocetoAlMuro: 'Del boceto al muro',
    asiSePinto: 'Así se pintó',
    masFotos: 'Más fotos',
    ampliar: (alt) => `Ampliar: ${alt}`,
    datosDeLaObra: 'Datos de la obra',
    ficha: 'Ficha',
    dato: { anio: 'Año', tipo: 'Tipo', tecnica: 'Técnica', tema: 'Tema', evento: 'Evento' },
    fotomontaje: ' (fotomontaje)',
    fotomontajeEtiqueta: 'Fotomontaje',
    seguir: (usuario) => `Seguir @${usuario}`,
    dondeEsta: 'Dónde está',
    comoLlegar: 'Cómo llegar',
    verEnElMapa: 'Ver en el mapa',
    tienesUnaBarda: '¿Tienes una barda?',
    encargoTexto: 'Murales para negocios, escuelas, festivales y eventos. El boceto va primero, sin compromiso.',
    escribirA: (artista) => `Escribir a ${artista}`,
    masDe: (artista) => `Más de ${artista}`,
    verSuPortafolio: 'Ver su portafolio →',
    pie: ' · murales de Hidalgo, por quienes los pintan',
    verloCobrarVida: 'Verlo cobrar vida',
  },
  noEncontrado: {
    kicker: 'Error 404',
    titulo: 'Esta barda está vacía',
    texto: 'No encontramos esa página. Puede que la obra haya cambiado de dirección.',
    volver: 'Ver el mapa de murales',
    seoTitulo: 'No encontrado',
    seoDescripcion: 'Página no encontrada.',
  },
  seo: {
    descripcionMapa: (artista) => ES.mapa.descripcion(artista),
    tituloMapa: (artista, estados) => (artista ? `Mapa de las obras de ${artista}` : estados ? `Mapa de murales y obras en ${estados}` : 'Mapa de murales y obras'),
    tituloObra: (obra, tipo, autores, lugar) => `${obra}, ${tipo} de ${autores}${lugar ? ` en ${lugar}` : ''}`,
    descripcionObraSufijo: (tipo, autores, donde) => `${tipo}${autores ? ` de ${autores}` : ''}${donde ? ` en ${donde}` : ''}.`,
    tituloPerfil: (artista, oficio, ciudad) => `${artista}: ${oficio}${ciudad ? ` en ${ciudad}` : ''}`,
    descripcionPerfilSinBio: (oficio, artista, ciudad) => `${oficio} de ${artista}${ciudad ? ` en ${ciudad}` : ''}: sus obras en el mapa, su proceso y cómo encargarle un mural.`,
    artform: { mural: 'Mural', ilustracion: 'Ilustración', lienzo: 'Pintura sobre lienzo' },
  },
};

/** 4 → 'Cuatro' (de 11 en adelante, la cifra), con los números del catálogo. */
export function numeroEnLetra(n: number, m: Mensajes = ES): string {
  const t = m.numeros[n] ?? String(n);
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** ['Eva', 'Laura'] → 'Eva y Laura'; ['A', 'B', 'C'] → 'A, B y C' */
export function unirLista(nombres: readonly string[], m: Mensajes = ES): string {
  if (nombres.length < 2) return nombres.join('');
  return `${nombres.slice(0, -1).join(', ')} ${m.y} ${nombres.at(-1)}`;
}

/**
 * Catálogo de cada idioma soportado. `null` = sin traducir: ese idioma no puede activarse
 * (core/i18n/mensajes.spec.ts lo verifica contra idiomas.json).
 */
export const MENSAJES: Record<Locale, Mensajes | null> = { es: ES, en: null };

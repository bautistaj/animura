import { Component, ElementRef, OnDestroy, afterNextRender, effect, input, output, signal, untracked, viewChild, inject } from '@angular/core';
import { Idioma } from '../../core/i18n/idioma';
import type { Obra } from '@animura/shared';
import { tienePin } from '../../core/data/filtros';

type MapLibre = typeof import('maplibre-gl');
type Mapa = import('maplibre-gl').Map;
type Marcador = import('maplibre-gl').Marker;

export interface MarcaPin {
  color: string;
  inicial: string;
  artista: string;
}

export type EstadoMapa = 'cargando' | 'listo' | 'error';

/**
 * maplibre-gl.css se publica aparte como /maplibre.css (angular.json → bundleName «maplibre», inject: false),
 * así el perfil y las fichas no lo descargan. Se agrega una sola vez; si falla, el mapa sigue
 * (solo pierden estilo los controles), por eso no rechaza.
 */
function cargarCssMapLibre(): Promise<void> {
  const previo = document.getElementById('maplibre-css') as HTMLLinkElement | null;
  if (previo?.sheet) return Promise.resolve();
  return new Promise((listo) => {
    const link = previo ?? Object.assign(document.createElement('link'), { id: 'maplibre-css', rel: 'stylesheet', href: '/maplibre.css' });
    link.addEventListener('load', () => listo(), { once: true });
    link.addEventListener('error', () => listo(), { once: true });
    if (!previo) document.head.append(link);
  });
}

/** Separación en px entre pines que comparten punto (abanico visual; las coordenadas no cambian). */
const ABANICO = 34;

/**
 * Mapa de obras con MapLibre + OpenStreetMap. Solo dibuja; no sabe de artistas ni filtros.
 * - Se crea solo en el navegador (afterNextRender): en el prerender queda la lista de la página.
 * - Cada pin es un <button> (nombre accesible, aria-pressed, 44px). Se crean una vez por obra y
 *   los cambios de `obras` solo agregan, quitan o reacomodan: no se recrean en cada tecla.
 * - El encuadre automático ocurre una sola vez; después la cámara solo se mueve con enfocar().
 * - Si MapLibre o las teselas fallan, muestra un aviso y la lista de la página sigue sirviendo.
 */
@Component({
  selector: 'app-mapa-murales',
  host: { style: 'display: block; position: relative; height: 100%' },
  template: `
    <div #contenedor class="mapa" role="region" [attr.aria-label]="t().mapaMurales.region"></div>
    @switch (estado()) {
      @case ('cargando') { <p class="mapa__estado" role="status">{{ t().mapaMurales.cargando }}</p> }
      @case ('error') { <p class="mapa__estado mapa__estado--error" role="status">{{ t().mapaMurales.error }}</p> }
    }
    @if (estado() === 'listo' && sinTeselas()) {
      <p class="mapa__aviso" role="status">{{ t().mapaMurales.sinTeselas }}</p>
    }
  `,
})
export class MapaMurales implements OnDestroy {
  protected readonly t = inject(Idioma).textos;
  /** Obras del ámbito ya filtradas; solo las que cumplen tienePin() llevan pin. */
  readonly obras = input.required<Obra[]>();
  /** slug → distintivo del pin: color, inicial y nombre del artista */
  readonly marcas = input<Record<string, MarcaPin>>({});
  readonly seleccionada = input<string | null>(null);
  /** Pin resaltado sin mover la cámara (p. ej. tarjeta con hover o foco) */
  readonly resaltada = input<string | null>(null);
  readonly seleccion = output<string>();
  readonly cambioEstado = output<EstadoMapa>();

  private readonly contenedor = viewChild.required<ElementRef<HTMLDivElement>>('contenedor');
  protected readonly estado = signal<EstadoMapa>('cargando');
  protected readonly sinTeselas = signal(false);
  private readonly listo = signal<{ lib: MapLibre; mapa: Mapa } | null>(null);
  private readonly marcadores = new Map<string, { marcador: Marcador; pin: HTMLButtonElement; coords: [number, number] }>();
  private encuadrado = false;
  private mapa?: Mapa;

  constructor() {
    afterNextRender(() => void this.iniciar());

    // Pines: alta/baja por slug y abanico para los que comparten punto.
    effect(() => {
      const ctx = this.listo();
      const obras = this.obras().filter(tienePin);
      const marcas = this.marcas();
      if (!ctx) return;
      untracked(() => this.sincronizarPines(ctx, obras, marcas));
    });

    effect(() => {
      const seleccionada = this.seleccionada();
      const resaltada = this.resaltada();
      this.listo();
      this.obras();
      for (const [slug, { pin }] of this.marcadores) {
        pin.setAttribute('aria-pressed', String(slug === seleccionada));
        pin.classList.toggle('mapa__pin--resaltado', slug === resaltada && slug !== seleccionada);
      }
    });
  }

  /** Lleva la cámara al pin, con transición corta (o sin ella si el usuario pidió menos movimiento). */
  enfocar(slug: string): void {
    const ctx = this.listo();
    const m = this.marcadores.get(slug);
    if (!ctx || !m) return;
    const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
    ctx.mapa.easeTo({ center: m.coords, zoom: Math.max(ctx.mapa.getZoom(), 12), duration: reducido ? 0 : 600, padding: this.margenes() });
  }

  ngOnDestroy(): void {
    for (const { marcador } of this.marcadores.values()) marcador.remove();
    this.marcadores.clear();
    this.mapa?.remove();
  }

  private async iniciar(): Promise<void> {
    try {
      // El JS y el CSS de MapLibre se descargan en paralelo, solo cuando hay un mapa que mostrar.
      // maplibre-gl es UMD: según el bundler, la API llega en el módulo o en .default.
      const [mod] = await Promise.all([import('maplibre-gl'), cargarCssMapLibre()]);
      const lib = ((mod as unknown as { default?: MapLibre }).default ?? mod) as MapLibre;
      const mapa = new lib.Map({
        container: this.contenedor().nativeElement,
        style: {
          version: 8,
          sources: {
            osm: {
              type: 'raster',
              tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
              tileSize: 256,
              maxzoom: 19,
              attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            },
          },
          layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
        },
        center: [-98.76, 20.1],
        zoom: 8,
        attributionControl: { compact: true },
      });
      this.mapa = mapa;
      mapa.addControl(new lib.NavigationControl({ showCompass: false }), 'top-right');
      // La ubicación solo se pide al tocar el botón; si se niega, el mapa sigue funcionando.
      mapa.addControl(new lib.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, fitBoundsOptions: { maxZoom: 13 } }), 'top-right');

      // Aviso de fondo caído solo si fallaron teselas y ninguna cargó; un error suelto no interrumpe.
      let teselas = 0;
      let errores = 0;
      mapa.on('data', (e) => {
        if (e.dataType === 'source' && 'tile' in e && e.tile) teselas++;
      });
      mapa.on('error', () => errores++);
      mapa.on('idle', () => this.sinTeselas.set(errores > 0 && teselas === 0));
      mapa.once('load', () => this.cambiar('listo'));
      this.listo.set({ lib, mapa });
    } catch {
      // WebGL no disponible, chunk que no descarga, etc.
      this.cambiar('error');
    }
  }

  private cambiar(estado: EstadoMapa): void {
    this.estado.set(estado);
    this.cambioEstado.emit(estado);
  }

  private sincronizarPines(ctx: { lib: MapLibre; mapa: Mapa }, obras: Obra[], marcas: Record<string, MarcaPin>): void {
    const vigentes = new Set(obras.map((o) => o.slug));
    for (const [slug, { marcador }] of this.marcadores) {
      if (!vigentes.has(slug)) {
        marcador.remove();
        this.marcadores.delete(slug);
      }
    }

    // Abanico: pines con el mismo punto se separan unos píxeles, sin mover sus coordenadas.
    const porPunto = new Map<string, string[]>();
    for (const o of obras) {
      const clave = o.ubicacion!.punto!.coordinates.join(',');
      porPunto.set(clave, [...(porPunto.get(clave) ?? []), o.slug]);
    }

    for (const obra of obras) {
      const coords = obra.ubicacion!.punto!.coordinates;
      const vecinos = porPunto.get(coords.join(','))!;
      const desfase: [number, number] = [(vecinos.indexOf(obra.slug) - (vecinos.length - 1) / 2) * ABANICO, 0];
      const existente = this.marcadores.get(obra.slug);
      if (existente) {
        existente.marcador.setOffset(desfase);
        continue;
      }
      const pin = this.crearPin(obra, marcas[obra.slug]);
      const marcador = new ctx.lib.Marker({ element: pin, anchor: 'bottom', offset: desfase }).setLngLat(coords).addTo(ctx.mapa);
      this.marcadores.set(obra.slug, { marcador, pin, coords });
    }

    if (!this.encuadrado && obras.length) {
      this.encuadrado = true;
      this.encuadrar(ctx, obras);
    }
  }

  private crearPin(obra: Obra, marca: MarcaPin | undefined): HTMLButtonElement {
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'mapa__pin';
    const de = marca ? `, de ${marca.artista}` : '';
    pin.setAttribute('aria-label', `${obra.titulo}${de}, ${obra.ubicacion!.municipio}`);
    pin.setAttribute('aria-pressed', 'false');
    // MapLibre pone su propio transform en el botón: la gota rotada va en un hijo.
    const forma = document.createElement('span');
    forma.className = 'mapa__pin-forma';
    forma.setAttribute('aria-hidden', 'true');
    if (marca) {
      pin.style.setProperty('--pin', marca.color);
      const letra = document.createElement('span');
      letra.className = 'mapa__pin-letra';
      letra.textContent = marca.inicial;
      forma.append(letra);
    }
    pin.append(forma);
    pin.addEventListener('click', (e) => {
      e.stopPropagation();
      this.seleccion.emit(obra.slug);
    });
    return pin;
  }

  private encuadrar(ctx: { lib: MapLibre; mapa: Mapa }, obras: Obra[]): void {
    if (obras.length === 1) {
      ctx.mapa.jumpTo({ center: obras[0].ubicacion!.punto!.coordinates, zoom: 14, padding: this.margenes() });
      return;
    }
    const limites = new ctx.lib.LngLatBounds();
    for (const o of obras) limites.extend(o.ubicacion!.punto!.coordinates);
    ctx.mapa.fitBounds(limites, { padding: this.margenes(), maxZoom: 14, duration: 0 });
  }

  /**
   * Espacio que tapan la cabecera, la hoja inferior y los controles. En el celular la hoja
   * flota sobre el mapa (estado intermedio ≈ 46% del alto); el pin mide ~48px hacia arriba.
   */
  private margenes() {
    const celular = matchMedia('(max-width: 899px)').matches;
    return celular
      ? { top: 190, bottom: Math.round(innerHeight * 0.46) + 56, left: 36, right: 72 }
      : { top: 80, bottom: 90, left: 60, right: 90 };
  }
}

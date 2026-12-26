import { Component, ElementRef, OnDestroy, afterNextRender, effect, input, output, signal, viewChild } from '@angular/core';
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

/**
 * Mapa de murales con MapLibre + OpenStreetMap.
 * Solo se crea en el navegador (afterNextRender): en el prerender queda la lista de la página.
 * Cada pin es un <button> con el color y la inicial del autor principal; tocarlo emite `seleccion`.
 */
@Component({
  selector: 'app-mapa-murales',
  host: { style: 'display: block; position: relative; height: 100%' },
  template: `
    <div #contenedor class="mapa" role="region" aria-label="Mapa de murales"></div>
    @if (!cargado()) { <p class="mapa__cargando" role="status">Cargando mapa…</p> }
  `,
})
export class MapaMurales implements OnDestroy {
  readonly obras = input.required<Obra[]>();
  /** slug → distintivo del pin: color, inicial y nombre del artista */
  readonly marcas = input<Record<string, MarcaPin>>({});
  readonly seleccionada = input<string | null>(null);
  readonly seleccion = output<string>();

  private readonly contenedor = viewChild.required<ElementRef<HTMLDivElement>>('contenedor');
  protected readonly cargado = signal(false);
  private readonly listo = signal<{ lib: MapLibre; mapa: Mapa } | null>(null);
  private marcadores = new Map<string, { marcador: Marcador; pin: HTMLButtonElement }>();
  private mapa?: Mapa;

  constructor() {
    afterNextRender(async () => {
      // maplibre-gl es UMD: según el bundler, la API llega en el módulo o en .default.
      const mod = await import('maplibre-gl');
      const lib = ((mod as unknown as { default?: MapLibre }).default ?? mod) as MapLibre;
      this.mapa = new lib.Map({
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
      this.mapa.addControl(new lib.NavigationControl({ showCompass: false }), 'top-right');
      this.mapa.addControl(
        new lib.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, fitBoundsOptions: { maxZoom: 13 } }),
        'top-right',
      );
      this.mapa.once('load', () => this.cargado.set(true));
      this.listo.set({ lib, mapa: this.mapa });
    });

    // Pines: se rehacen cuando cambia la lista (por ejemplo, con el buscador).
    effect(() => {
      const ctx = this.listo();
      const obras = this.obras().filter(tienePin);
      const marcas = this.marcas();
      if (!ctx) return;
      for (const { marcador } of this.marcadores.values()) marcador.remove();
      this.marcadores.clear();

      const limites = new ctx.lib.LngLatBounds();
      // Murales en la misma barda o lugar (mismo punto): se abren en abanico unos píxeles
      // para que ningún pin tape a otro, sin mover sus coordenadas reales.
      const porPunto = new Map<string, string[]>();
      for (const o of obras) {
        const clave = o.ubicacion!.punto!.coordinates.join(',');
        porPunto.set(clave, [...(porPunto.get(clave) ?? []), o.slug]);
      }
      for (const obra of obras) {
        const coords = obra.ubicacion!.punto!.coordinates;
        limites.extend(coords);
        const pin = document.createElement('button');
        pin.type = 'button';
        pin.className = 'mapa__pin';
        const marca = marcas[obra.slug];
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
        const vecinos = porPunto.get(coords.join(','))!;
        const desfase: [number, number] = [(vecinos.indexOf(obra.slug) - (vecinos.length - 1) / 2) * 34, 0];
        const marcador = new ctx.lib.Marker({ element: pin, anchor: 'bottom', offset: desfase }).setLngLat(coords).addTo(ctx.mapa);
        this.marcadores.set(obra.slug, { marcador, pin });
      }
      // Márgenes: el pin mide ~48px hacia arriba de su punta; en el celular la cabeza flota sobre el mapa
      // y los controles ocupan la derecha.
      const celular = matchMedia('(max-width: 899px)').matches;
      const margen = { top: (celular ? 140 : 0) + 70, bottom: 30, left: 40, right: 70 };
      if (obras.length > 1) ctx.mapa.fitBounds(limites, { padding: margen, maxZoom: 14 });
      else if (obras.length === 1) ctx.mapa.jumpTo({ center: obras[0].ubicacion!.punto!.coordinates, zoom: 15 });
    });

    // Pin seleccionado: se agranda y el mapa va hacia él.
    effect(() => {
      const ctx = this.listo();
      const slug = this.seleccionada();
      this.obras();
      if (!ctx) return;
      for (const [s, { pin }] of this.marcadores) pin.setAttribute('aria-pressed', String(s === slug));
      const elegido = slug ? this.marcadores.get(slug) : undefined;
      if (elegido) ctx.mapa.easeTo({ center: elegido.marcador.getLngLat(), zoom: Math.max(ctx.mapa.getZoom(), 12) });
    });
  }

  ngOnDestroy(): void {
    this.mapa?.remove();
  }
}

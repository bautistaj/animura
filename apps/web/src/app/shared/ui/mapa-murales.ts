import { Component, ElementRef, OnDestroy, afterNextRender, effect, input, output, signal, viewChild } from '@angular/core';
import type { Obra } from '@animura/shared';

type MapLibre = typeof import('maplibre-gl');
type Mapa = import('maplibre-gl').Map;
type Marcador = import('maplibre-gl').Marker;

/**
 * Mapa de murales con MapLibre + OpenStreetMap.
 * Solo se crea en el navegador (afterNextRender): en el prerender queda la lista de la página.
 * Cada pin es un <button> con el color del autor principal; tocarlo emite `seleccion`.
 */
@Component({
  selector: 'app-mapa-murales',
  host: { style: 'display: block; height: 100%' },
  template: `<div #contenedor class="mapa" role="region" aria-label="Mapa de murales"></div>`,
})
export class MapaMurales implements OnDestroy {
  readonly obras = input.required<Obra[]>();
  /** slug → color del pin */
  readonly colores = input<Record<string, string>>({});
  readonly seleccionada = input<string | null>(null);
  readonly seleccion = output<string>();

  private readonly contenedor = viewChild.required<ElementRef<HTMLDivElement>>('contenedor');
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
      this.listo.set({ lib, mapa: this.mapa });
    });

    // Pines: se rehacen cuando cambia la lista (por ejemplo, con el buscador).
    effect(() => {
      const ctx = this.listo();
      const obras = this.obras().filter((o) => o.ubicacion?.punto && o.ubicacion.publica);
      const colores = this.colores();
      if (!ctx) return;
      for (const { marcador } of this.marcadores.values()) marcador.remove();
      this.marcadores.clear();

      const limites = new ctx.lib.LngLatBounds();
      for (const obra of obras) {
        const coords = obra.ubicacion!.punto!.coordinates;
        limites.extend(coords);
        const pin = document.createElement('button');
        pin.type = 'button';
        pin.className = 'mapa__pin';
        pin.setAttribute('aria-label', `${obra.titulo}, ${obra.ubicacion!.municipio}`);
        pin.setAttribute('aria-pressed', 'false');
        if (colores[obra.slug]) pin.style.setProperty('--pin', colores[obra.slug]);
        pin.addEventListener('click', (e) => {
          e.stopPropagation();
          this.seleccion.emit(obra.slug);
        });
        const marcador = new ctx.lib.Marker({ element: pin, anchor: 'bottom' }).setLngLat(coords).addTo(ctx.mapa);
        this.marcadores.set(obra.slug, { marcador, pin });
      }
      if (obras.length > 1) ctx.mapa.fitBounds(limites, { padding: { top: 150, bottom: 50, left: 50, right: 50 }, maxZoom: 14 });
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

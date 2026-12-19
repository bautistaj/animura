import { Component, ElementRef, OnDestroy, afterNextRender, input, viewChild } from '@angular/core';
import { imageUrl, type Obra } from '@animura/shared';

type MapLibre = typeof import('maplibre-gl');

/**
 * Mapa de murales con MapLibre + OpenStreetMap.
 * Solo se crea en el navegador (afterNextRender): en el prerender queda la lista.
 */
@Component({
  selector: 'app-mapa-murales',
  template: `<div #contenedor class="mapa" role="region" aria-label="Mapa de murales"></div>`,
})
export class MapaMurales implements OnDestroy {
  readonly obras = input.required<Obra[]>();
  private readonly contenedor = viewChild.required<ElementRef<HTMLDivElement>>('contenedor');
  private mapa?: import('maplibre-gl').Map;

  constructor() {
    afterNextRender(async () => {
      // maplibre-gl es UMD: según el bundler, la API llega en el módulo o en .default.
      const mod = await import('maplibre-gl');
      const maplibre = ((mod as unknown as { default?: MapLibre }).default ?? mod) as MapLibre;
      const obras = this.obras().filter((o) => o.ubicacion?.punto);
      this.mapa = new maplibre.Map({
        container: this.contenedor().nativeElement,
        style: {
          version: 8,
          sources: {
            osm: {
              type: 'raster',
              tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
              tileSize: 256,
              attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            },
          },
          layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
        },
        center: [-98.76, 20.1],
        zoom: 8,
        cooperativeGestures: true,
      });

      const limites = new maplibre.LngLatBounds();
      for (const obra of obras) {
        const coords = obra.ubicacion!.punto!.coordinates;
        limites.extend(coords);
        const portada = obra.media.find((m) => m.esPortada) ?? obra.media[0];
        const popup = new maplibre.Popup({ offset: 24, maxWidth: '260px' }).setDOMContent(tarjeta(obra, portada.id));
        const pin = document.createElement('div');
        pin.className = 'mapa__pin';
        pin.setAttribute('aria-label', obra.titulo);
        new maplibre.Marker({ element: pin, anchor: 'bottom' }).setLngLat(coords).setPopup(popup).addTo(this.mapa);
      }
      if (obras.length > 1) this.mapa.fitBounds(limites, { padding: 60, maxZoom: 14 });
      else if (obras.length === 1) this.mapa.setCenter(obras[0].ubicacion!.punto!.coordinates).setZoom(15);
    });
  }

  ngOnDestroy(): void {
    this.mapa?.remove();
  }
}

function tarjeta(obra: Obra, imagenId: string): HTMLElement {
  const a = document.createElement('a');
  a.href = `/m/${obra.slug}`;
  a.className = 'mapa__tarjeta';
  const img = document.createElement('img');
  img.src = imageUrl(imagenId, 480);
  img.alt = '';
  const t = document.createElement('strong');
  t.textContent = obra.titulo;
  const lugar = document.createElement('span');
  lugar.textContent = `${obra.ubicacion?.lugar}, ${obra.ubicacion?.municipio}`;
  a.append(img, t, lugar);
  return a;
}

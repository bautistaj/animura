import { Component, input, inject } from '@angular/core';
import { Idioma } from '../../../core/i18n/idioma';
import { RouterLink } from '@angular/router';
import { Icono } from '../../../shared/ui/icono';
import type { UbicacionFicha } from '../ficha.vista';

/** Dónde está: solo con ubicación pública. Cómo llegar y ver en el mapa, solo si tiene pin. */
@Component({
  selector: 'app-f-ubicacion',
  imports: [RouterLink, Icono],
  host: { style: 'display: contents' },
  template: `
    @if (ubicacion(); as u) {
      <section class="f-lateral__bloque f-donde" aria-labelledby="t-donde">
        <h2 id="t-donde">{{ t().ficha.dondeEsta }}</h2>
        <address>
          <b>{{ u.lugar }}</b>
          @if (u.direccion) { <span>{{ u.direccion }}</span> }
          <span>{{ u.municipio }}, {{ u.estado }}</span>
        </address>
        @if (u.comoLlegar || u.enMapa) {
          <div class="f-donde__acciones">
            @if (u.comoLlegar) { <a class="btn btn--contorno btn--chico" [href]="u.comoLlegar" target="_blank" rel="noopener"><app-icono nombre="llegar" /> {{ t().ficha.comoLlegar }}</a> }
            @if (u.enMapa) { <a class="btn btn--contorno btn--chico" [routerLink]="idioma.ruta()" [queryParams]="u.enMapa"><app-icono nombre="mapa" /> {{ t().ficha.verEnElMapa }}</a> }
          </div>
        }
      </section>
    }
  `,
})
export class FUbicacion {
  protected readonly t = inject(Idioma).textos;
  protected readonly idioma = inject(Idioma);
  readonly ubicacion = input<UbicacionFicha | null>(null);
}

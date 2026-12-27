import { Component, input } from '@angular/core';
import { Icono } from '../../../shared/ui/icono';
import { instagramUrl } from '../../../shared/texto';
import type { VistaFicha } from '../ficha.vista';

/** Ficha técnica: solo los datos que existen, y seguir al autor principal. */
@Component({
  selector: 'app-f-datos',
  imports: [Icono],
  host: { style: 'display: contents' },
  template: `
    @let v = vista();
    <section class="f-lateral__bloque" aria-labelledby="t-ficha">
      <h2 id="t-ficha">Ficha</h2>
      <dl class="f-datos">
        @for (d of v.datosTecnicos; track d.etiqueta) { <dt>{{ d.etiqueta }}</dt><dd>{{ d.valor }}</dd> }
      </dl>
      @if (v.principal?.instagram; as ig) {
        <a class="btn btn--contorno btn--chico" [href]="igUrl(ig)" target="_blank" rel="noopener"><app-icono nombre="instagram" /> Seguir &#64;{{ ig }}</a>
      }
    </section>
  `,
})
export class FDatos {
  readonly vista = input.required<VistaFicha>();
  protected readonly igUrl = instagramUrl;
}

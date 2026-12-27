import { Component, input } from '@angular/core';
import type { Obra } from '@animura/shared';

/** La historia: cita, texto y enlace al proceso en video o a Instagram. */
@Component({
  selector: 'app-f-historia',
  host: { style: 'display: contents' },
  template: `
    @let o = obra();
    @if (o.historia.trim() || o.cita) {
      <section class="f-bloque" aria-labelledby="t-historia">
        <h2 id="t-historia">La historia</h2>
        @if (o.cita) { <blockquote class="f-cita">“{{ o.cita }}”</blockquote> }
        @if (o.historia.trim()) { <p class="f-historia">{{ o.historia }}</p> }
        @if (o.enlaceProceso) {
          <a class="f-mas f-mas--izq" [href]="o.enlaceProceso" target="_blank" rel="noopener">Ver el proceso en video ↗</a>
        } @else if (o.instagramUrl) {
          <a class="f-mas f-mas--izq" [href]="o.instagramUrl" target="_blank" rel="noopener">Verlo en Instagram ↗</a>
        }
      </section>
    }
  `,
})
export class FHistoria {
  readonly obra = input.required<Obra>();
}

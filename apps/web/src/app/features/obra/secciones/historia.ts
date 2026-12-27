import { Component, input } from '@angular/core';
import type { Obra } from '@animura/shared';

/** La historia: cita, texto, datos y enlace al proceso o a Instagram. */
@Component({
  selector: 'app-f-historia',
  host: { style: 'display: contents' },
  template: `
    @let o = obra();
    <section class="f-bloque" aria-labelledby="t-historia">
      <h2 id="t-historia">La historia</h2>
      @if (o.cita) { <blockquote class="f-cita">“{{ o.cita }}”</blockquote> }
      <p class="f-historia">{{ o.historia }}</p>
      @if (o.tema || o.evento || o.tecnica) {
        <dl class="f-datos">
          @if (o.tema) { <dt>Tema</dt><dd>{{ o.tema }}</dd> }
          @if (o.evento) { <dt>Evento</dt><dd>{{ o.evento }}</dd> }
          @if (o.tecnica) { <dt>Técnica</dt><dd>{{ o.tecnica }}</dd> }
        </dl>
      }
      @if (o.enlaceProceso) {
        <a class="f-mas f-mas--izq" [href]="o.enlaceProceso" target="_blank" rel="noopener">Ver el proceso en video ↗</a>
      } @else if (o.instagramUrl) {
        <a class="f-mas f-mas--izq" [href]="o.instagramUrl" target="_blank" rel="noopener">Verlo en Instagram ↗</a>
      }
    </section>
  `,
})
export class FHistoria {
  readonly obra = input.required<Obra>();
}

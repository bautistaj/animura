import { Component, input } from '@angular/core';

/** Premium: una cita del artista o sobre su obra (el único texto editorial libre). Puede repetirse. */
@Component({
  selector: 'app-p-cita',
  host: { style: 'display: contents' },
  template: `
    <section class="p-seccion p-cita">
      <figure class="wrap">
        <blockquote><p>{{ texto() }}</p></blockquote>
        @if (fuente()) { <figcaption>{{ fuente() }}</figcaption> }
      </figure>
    </section>
  `,
})
export class PCita {
  readonly texto = input.required<string>();
  readonly fuente = input<string | undefined>(undefined);
}

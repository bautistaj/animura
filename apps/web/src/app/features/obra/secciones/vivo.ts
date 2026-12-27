import { Component, input } from '@angular/core';
import type { Obra } from '@animura/shared';
import { Icono } from '../../../shared/ui/icono';

/** «Verlo cobrar vida»: solo si la obra tiene AR. Lleva al visor existente en /m/:slug/vivo. */
@Component({
  selector: 'app-f-vivo',
  imports: [Icono],
  host: { style: 'display: contents' },
  template: `
    @if (obra().ar) {
      <a class="btn-vivo" [href]="'/m/' + obra().slug + '/vivo'"><app-icono nombre="vivo" [tamano]="26" /> Verlo cobrar vida</a>
    }
  `,
})
export class FVivo {
  readonly obra = input.required<Obra>();
}

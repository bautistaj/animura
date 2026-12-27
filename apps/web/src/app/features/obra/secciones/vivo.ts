import { Component, input, inject } from '@angular/core';
import { Idioma } from '../../../core/i18n/idioma';
import type { Obra } from '@animura/shared';
import { Icono } from '../../../shared/ui/icono';

/** «Verlo cobrar vida»: solo si la obra tiene AR. Lleva al visor existente en /m/:slug/vivo. */
@Component({
  selector: 'app-f-vivo',
  imports: [Icono],
  host: { style: 'display: contents' },
  template: `
    @if (obra().ar) {
      <a class="btn-vivo" [href]="idioma.url('m', obra().slug, 'vivo')"><app-icono nombre="vivo" [tamano]="26" /> {{ t().ficha.verloCobrarVida }}</a>
    }
  `,
})
export class FVivo {
  protected readonly t = inject(Idioma).textos;
  protected readonly idioma = inject(Idioma);
  readonly obra = input.required<Obra>();
}

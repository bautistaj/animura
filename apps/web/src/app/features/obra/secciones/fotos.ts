import { Component, input, output } from '@angular/core';
import { imageUrl, type Media } from '@animura/shared';
import { ETIQUETA_ETAPA } from '../../../shared/texto';
import type { VistaFicha } from '../ficha.vista';

/** Las demás fotos de la obra; cada una se abre en el lightbox. */
@Component({
  selector: 'app-f-fotos',
  host: { style: 'display: contents' },
  template: `
    @let v = vista();
    @if (v.fotos.length) {
      <section class="f-bloque" aria-labelledby="t-fotos">
        <h2 id="t-fotos">{{ v.hayProceso ? 'Del boceto al muro' : 'Más fotos' }}</h2>
        <ul class="f-fotos" role="list">
          @for (m of v.fotos; track m.id) {
            <li>
              <button type="button" (click)="ver.emit(m)"><img [src]="img(m.id)" [alt]="m.alt" loading="lazy" /></button>
              <span>{{ etiqueta[m.etapa] }}</span>
            </li>
          }
        </ul>
      </section>
    }
  `,
})
export class FFotos {
  readonly vista = input.required<VistaFicha>();
  readonly ver = output<Media>();
  protected readonly etiqueta = ETIQUETA_ETAPA;
  protected img(id: string): string {
    return imageUrl(id, 480);
  }
}

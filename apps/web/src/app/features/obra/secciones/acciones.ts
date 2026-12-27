import { Component, input } from '@angular/core';
import { Icono } from '../../../shared/ui/icono';
import { instagramUrl } from '../../../shared/texto';
import type { VistaFicha } from '../ficha.vista';

/** «Verlo cobrar vida» (si la obra tiene AR), cómo llegar y seguir al artista. */
@Component({
  selector: 'app-f-acciones',
  imports: [Icono],
  host: { style: 'display: contents' },
  template: `
    @let v = vista();
    @if (v.obra.ar) {
      <a class="btn-vivo" [href]="'/m/' + v.obra.slug + '/vivo'"><app-icono nombre="vivo" [tamano]="26" /> Verlo cobrar vida</a>
    }
    <div class="f-acciones">
      @if (v.comoLlegar; as url) {
        <a class="btn btn--contorno btn--chico" [href]="url" target="_blank" rel="noopener"><app-icono nombre="llegar" /> Cómo llegar</a>
      }
      @if (v.principal?.instagram; as ig) {
        <a class="btn btn--contorno btn--chico" [href]="igUrl(ig)" target="_blank" rel="noopener"><app-icono nombre="instagram" /> Seguir &#64;{{ ig }}</a>
      }
    </div>
  `,
})
export class FAcciones {
  readonly vista = input.required<VistaFicha>();
  protected readonly igUrl = instagramUrl;
}

import { Component, computed, input, output, inject } from '@angular/core';
import { Idioma } from '../../../core/i18n/idioma';
import { imageUrl, type Media } from '@animura/shared';
import { srcsetDe } from '../../../shared/imagenes';
import type { VistaFicha } from '../ficha.vista';

/*
 * «Más fotos» son miniaturas cuadradas que se abren en grande: su sizes móvil (44vw, aunque la
 * columna mide ~46vw) deja que un celular de densidad ~2.6 use la de 480 px en vez de la de 960.
 */
/** El proceso numerado (boceto, trazo, en proceso) y, aparte, las demás fotos. Cada una abre el lightbox. */
@Component({
  selector: 'app-f-fotos',
  host: { style: 'display: contents' },
  template: `
    @let v = vista();
    @if (v.proceso.length) {
      <section class="f-bloque" aria-labelledby="t-proceso">
        <h2 id="t-proceso">{{ tituloProceso() }}</h2>
        <ol class="f-pasos">
          @for (m of v.proceso; track m.id; let i = $index) {
            <li>
              <button type="button" (click)="ver.emit(m)" [attr.aria-label]="t().ficha.ampliar(m.alt)"><img [src]="img(m.id, 960)" [srcset]="srcset(m.id)" sizes="(min-width: 1024px) 230px, (min-width: 760px) 33vw, 80vw" [alt]="m.alt" loading="lazy" /></button>
              <span><b>{{ i + 1 }}</b> {{ t().etapas[m.etapa] }}</span>
            </li>
          }
        </ol>
      </section>
    }
    @if (v.masFotos.length) {
      <section class="f-bloque" aria-labelledby="t-fotos">
        <h2 id="t-fotos">{{ t().ficha.masFotos }}</h2>
        <ul class="f-fotos" role="list">
          @for (m of v.masFotos; track m.id) {
            <li>
              <button type="button" (click)="ver.emit(m)" [attr.aria-label]="t().ficha.ampliar(m.alt)"><img [src]="img(m.id, 480)" [srcset]="srcset(m.id)" sizes="(min-width: 1024px) 230px, (min-width: 421px) 31vw, 44vw" [alt]="m.alt" loading="lazy" /></button>
              <span>{{ t().etapas[m.etapa] }}</span>
            </li>
          }
        </ul>
      </section>
    }
  `,
})
export class FFotos {
  protected readonly t = inject(Idioma).textos;
  readonly vista = input.required<VistaFicha>();
  readonly ver = output<Media>();
  protected readonly srcset = srcsetDe;
  protected readonly tituloProceso = computed(() =>
    this.vista().proceso.some((m) => m.etapa === 'boceto' || m.etapa === 'trazo') ? this.t().ficha.delBocetoAlMuro : this.t().ficha.asiSePinto,
  );
  protected img(id: string, w: 480 | 960): string {
    return imageUrl(id, w);
  }
}

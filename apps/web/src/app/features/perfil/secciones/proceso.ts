import { Component, computed, input, inject } from '@angular/core';
import { Idioma } from '../../../core/i18n/idioma';
import { imageUrl, type Obra } from '@animura/shared';
import { srcsetDe } from '../../../shared/imagenes';
import { PASOS_PROCESO } from '../../../shared/texto';

/** Del digital al muro: boceto, trazo y muro terminado de una obra. */
@Component({
  selector: 'app-p-proceso',
  host: { style: 'display: contents' },
  template: `
    <section class="p-seccion" id="proceso" aria-labelledby="t-proceso">
      <div class="wrap">
        <div class="p-cabeza">
          <h2 id="t-proceso">{{ t().perfil.delDigitalAlMuro }}</h2>
          <p>{{ t().perfil.asiNacio(obra().titulo) }}</p>
        </div>
        <ol class="p-pasos">
          @for (paso of pasos(); track paso.titulo; let i = $index) {
            <li>
              <img [src]="img(paso.media.id)" [srcset]="srcset(paso.media.id)" sizes="(min-width: 760px) 372px, 92vw" [alt]="paso.media.alt" loading="lazy" />
              <h3><span>{{ i + 1 }}</span> {{ paso.titulo }}</h3>
              <p>{{ paso.texto }}</p>
            </li>
          }
        </ol>
      </div>
    </section>
  `,
})
export class PProceso {
  protected readonly t = inject(Idioma).textos;
  /** Debe cumplir tieneProceso() (lo garantiza resolverPortafolio). */
  readonly obra = input.required<Obra>();
  protected readonly pasos = computed(() => {
    const obra = this.obra();
    return PASOS_PROCESO.flatMap((paso, i) => {
      const media = paso.etapas.map((e) => obra.media.find((m) => m.etapa === e)).find((m) => !!m);
      // Título y texto del paso, del catálogo del idioma
      return media ? [{ ...paso, ...this.t().pasosProceso[i], media }] : [];
    });
  });
  protected readonly srcset = srcsetDe;
  protected img(id: string): string {
    return imageUrl(id, 960);
  }
}

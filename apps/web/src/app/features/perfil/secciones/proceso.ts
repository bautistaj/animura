import { Component, computed, input } from '@angular/core';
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
          <h2 id="t-proceso">Del digital al muro</h2>
          <p>Así nació «{{ obra().titulo }}», y así nace cada encargo: primero se dibuja, luego se pinta.</p>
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
  /** Debe cumplir tieneProceso() (lo garantiza resolverPortafolio). */
  readonly obra = input.required<Obra>();
  protected readonly pasos = computed(() => {
    const obra = this.obra();
    return PASOS_PROCESO.flatMap((paso) => {
      const media = paso.etapas.map((e) => obra.media.find((m) => m.etapa === e)).find((m) => !!m);
      return media ? [{ ...paso, media }] : [];
    });
  });
  protected readonly srcset = srcsetDe;
  protected img(id: string): string {
    return imageUrl(id, 960);
  }
}

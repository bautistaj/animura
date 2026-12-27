import { Component, computed, input, inject } from '@angular/core';
import { Idioma } from '../../../core/i18n/idioma';
import { imageUrl } from '@animura/shared';
import { srcsetDe } from '../../../shared/imagenes';
import type { VistaPerfil } from '../perfil.vista';

/** Detrás de la firma: foto y biografía larga del artista. */
@Component({
  selector: 'app-p-firma',
  host: { style: 'display: contents' },
  template: `
    @let a = vista().artista;
    <section class="p-seccion" aria-labelledby="t-firma">
      <div class="wrap p-firma" [class.p-firma--sin-foto]="!a.fotoId">
        @if (a.fotoId) { <img [src]="img(a.fotoId)" [srcset]="srcset(a.fotoId)" sizes="(min-width: 860px) 450px, min(92vw, 420px)" [alt]="a.nombre" loading="lazy" /> }
        <div>
          <h2 id="t-firma">{{ t().perfil.detrasDeLaFirma }}</h2>
          @for (parrafo of parrafos(); track $index) { <p>{{ parrafo }}</p> }
          @if (vista().instagram; as ig) { <a class="p-link" [href]="ig" target="_blank" rel="noopener">{{ t().perfil.enInstagram(a.instagram!) }}</a> }
        </div>
      </div>
    </section>
  `,
})
export class PFirma {
  protected readonly t = inject(Idioma).textos;
  readonly vista = input.required<VistaPerfil>();
  protected readonly parrafos = computed(() => (this.vista().artista.bioLarga ?? '').split(/\n{2,}/).filter(Boolean));
  protected readonly srcset = srcsetDe;
  protected img(id: string): string {
    return imageUrl(id, 960);
  }
}

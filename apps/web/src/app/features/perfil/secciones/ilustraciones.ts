import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { imageUrl, type Obra } from '@animura/shared';
import { srcsetDe } from '../../../shared/imagenes';
import { portadaDe } from '../../../shared/texto';

/** Ilustraciones y lienzos, en cuadrícula. */
@Component({
  selector: 'app-p-ilustraciones',
  imports: [RouterLink],
  host: { style: 'display: contents' },
  template: `
    <section class="p-seccion" id="ilustracion" aria-labelledby="t-ilus">
      <div class="wrap">
        <div class="p-cabeza">
          <h2 id="t-ilus">Ilustración</h2>
          <p>Cada ilustración puede quedarse en digital… o saltar a una barda.</p>
        </div>
        @if (compacto()) {
          @for (o of obras(); track o.slug) {
            <article class="p-compacto">
              <h3><a [routerLink]="['/m', o.slug]">{{ o.titulo }}</a></h3>
              <p>{{ o.descripcion }}</p>
            </article>
          }
        } @else {
        <ul class="p-ilus" role="list">
          @for (o of obras(); track o.slug) {
            @let p = portada(o);
            <li>
              <a [routerLink]="['/m', o.slug]">
                <img [src]="img(p.id)" [srcset]="srcset(p.id)" sizes="(min-width: 860px) 30vw, 92vw" [alt]="p.alt" loading="lazy" />
                <h3>{{ o.titulo }}</h3>
              </a>
              <p>{{ o.descripcion }}</p>
            </li>
          }
        </ul>
        }
      </div>
    </section>
  `,
})
export class PIlustraciones {
  readonly obras = input.required<Obra[]>();
  /** Su única obra es la de la portada: sin repetir la foto */
  readonly compacto = input(false);
  protected readonly portada = portadaDe;
  protected readonly srcset = srcsetDe;
  protected img(id: string): string {
    return imageUrl(id, 960);
  }
}

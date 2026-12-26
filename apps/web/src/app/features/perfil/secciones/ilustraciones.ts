import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { imageUrl, type Obra, type PresentacionGaleria } from '@animura/shared';
import { srcsetDe } from '../../../shared/imagenes';
import { portadaDe } from '../../../shared/texto';

/**
 * Ilustraciones y lienzos. cuadricula (Standard): de tres en tres; mosaico (Premium): la primera
 * más grande y las demás a su lado; lista-grande (Premium): una por fila con su descripción al lado.
 */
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
        <ul class="p-ilus" [class]="'p-ilus--' + presentacion()" role="list">
          @for (o of obras(); track o.slug) {
            @let p = portada(o);
            <li [class.p-ilu--mayor]="presentacion() === 'mosaico' && $first && obras().length > 1">
              <a [routerLink]="['/m', o.slug]">
                <img [src]="img(p.id)" [srcset]="srcset(p.id)" [attr.sizes]="presentacion() === 'cuadricula' ? '(min-width: 860px) 30vw, 92vw' : '(min-width: 860px) 60vw, 92vw'" [alt]="p.alt" loading="lazy" />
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
  readonly presentacion = input<PresentacionGaleria | 'cuadricula'>('cuadricula');
  protected readonly portada = portadaDe;
  protected readonly srcset = srcsetDe;
  protected img(id: string): string {
    return imageUrl(id, 960);
  }
}

import { Component, input, inject } from '@angular/core';
import { Idioma } from '../../../core/i18n/idioma';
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
          <h2 id="t-ilus">{{ t().perfil.ilustracion }}</h2>
          <p>{{ t().perfil.ilustracionTexto }}</p>
        </div>
        @if (compacto()) {
          @for (o of obras(); track o.slug) {
            <article class="p-compacto">
              <h3><a [routerLink]="idioma.ruta('m', o.slug)">{{ o.titulo }}</a></h3>
              <p>{{ o.descripcion }}</p>
            </article>
          }
        } @else {
        <ul class="p-ilus" [class]="'p-ilus--' + presentacion()" role="list">
          @for (o of obras(); track o.slug) {
            @let p = portada(o);
            <li [class.p-ilu--mayor]="presentacion() === 'mosaico' && $first && obras().length > 1">
              <a [routerLink]="idioma.ruta('m', o.slug)">
                <img [src]="img(p.id)" [srcset]="srcset(p.id)" [attr.sizes]="tamanos($first && obras().length > 1)" [alt]="p.alt" loading="lazy" />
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
  protected readonly t = inject(Idioma).textos;
  protected readonly idioma = inject(Idioma);
  readonly obras = input.required<Obra[]>();
  /** Su única obra es la de la portada: sin repetir la foto */
  readonly compacto = input(false);
  readonly presentacion = input<PresentacionGaleria | 'cuadricula'>('cuadricula');
  protected readonly portada = portadaDe;
  protected readonly srcset = srcsetDe;
  /** Ancho que ocupa cada ilustración (cuadrícula de 3, mosaico con una mayor, o una por fila). */
  protected tamanos(primeraDeVarias: boolean): string {
    switch (this.presentacion()) {
      case 'mosaico':
        return primeraDeVarias ? '(min-width: 860px) 776px, 92vw' : '(min-width: 860px) 372px, (min-width: 560px) 46vw, 92vw';
      case 'lista-grande':
        return '(min-width: 860px) 560px, 92vw';
      default:
        return '(min-width: 860px) 372px, (min-width: 560px) 46vw, 92vw';
    }
  }
  protected img(id: string): string {
    return imageUrl(id, 960);
  }
}

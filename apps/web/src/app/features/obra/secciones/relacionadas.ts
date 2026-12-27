import { Component, input, inject } from '@angular/core';
import { Idioma } from '../../../core/i18n/idioma';
import { RouterLink } from '@angular/router';
import { srcsetDe } from '../../../shared/imagenes';
import { imageUrl, type Artista, type Obra } from '@animura/shared';
import { lugarYMunicipio, portadaDe } from '../../../shared/texto';
import { ETIQUETA_TIPO } from '../../../core/data/explorer';

/** Más de [artista]: hasta 3 obras más del autor principal y su portafolio. */
@Component({
  selector: 'app-f-relacionadas',
  imports: [RouterLink],
  host: { style: 'display: contents' },
  template: `
    @if (artista(); as a) {
      @if (obras().length) {
        <section class="f-mas-obras" aria-labelledby="t-mas-obras">
          <div class="f-mas-obras__cabeza">
            <h2 id="t-mas-obras">Más de {{ a.nombre }}</h2>
            @if (a.tienePortafolio) { <a class="f-mas" [routerLink]="idioma.ruta(a.handle)">Ver su portafolio →</a> }
          </div>
          <ul role="list">
            @for (o of obras(); track o.slug) {
              @let p = portada(o);
              <li>
                <a [routerLink]="idioma.ruta('m', o.slug)">
                  <img [src]="img(p.id)" [srcset]="srcset(p.id)" sizes="(min-width: 760px) 380px, 112px" [alt]="p.alt" loading="lazy" />
                  <h3>{{ o.titulo }}</h3>
                </a>
                <p>{{ o.ubicacion?.publica ? lugar(o.ubicacion!) : tipo[o.tipo].una }}</p>
              </li>
            }
          </ul>
        </section>
      }
    }
  `,
})
export class FRelacionadas {
  protected readonly idioma = inject(Idioma);
  readonly artista = input<Artista | null>(null);
  readonly obras = input<Obra[]>([]);
  protected readonly portada = portadaDe;
  protected readonly lugar = lugarYMunicipio;
  protected readonly tipo = ETIQUETA_TIPO;
  protected readonly srcset = srcsetDe;
  protected img(id: string): string {
    return imageUrl(id, 480);
  }
}

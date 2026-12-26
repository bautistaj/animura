import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { imageUrl, type Obra } from '@animura/shared';
import { srcsetDe } from '../../../shared/imagenes';
import { lugarYMunicipio, numeroEnLetra, portadaDe, unirNombres } from '../../../shared/texto';
import { creditos, type VistaPerfil } from '../perfil.vista';

/** Murales: el primero a lo ancho, luego de dos en dos; sin tarjetas. */
@Component({
  selector: 'app-p-murales',
  imports: [RouterLink],
  host: { style: 'display: contents' },
  template: `
    <section class="p-seccion" id="murales" aria-labelledby="t-murales">
      <div class="wrap">
        <div class="p-cabeza">
          <h2 id="t-murales">Murales</h2>
          <p>{{ resumen() }}</p>
        </div>
        @if (compacto()) {
          <!-- La foto ya está en la portada: aquí solo el dato, sin repetirla -->
          @for (o of obras(); track o.slug) {
            <article class="p-compacto">
              <h3><a [routerLink]="['/m', o.slug]">{{ o.titulo }}</a></h3>
              <p>
                @if (o.ubicacion; as u) { {{ lugar(u) }}, {{ u.estado }} }
                @if (o.autores.length > 1) { · con {{ conQuien(o) }} }
                @if (o.ar) { · <a class="p-link" [href]="'/m/' + o.slug + '/vivo'">cobra vida</a> }
              </p>
            </article>
          }
        } @else {
        <div class="p-murales">
          @for (o of obras(); track o.slug; let i = $index, n = $count) {
            @let p = portada(o);
            @let ancho = i === 0 || (i === n - 1 && n % 2 === 0);
            <article class="p-mural" [class.p-mural--ancho]="ancho">
              <a [routerLink]="['/m', o.slug]">
                <img [src]="img(p.id, ancho ? 1600 : 960)" [srcset]="srcset(p.id)"
                  [attr.sizes]="ancho ? '(min-width: 1220px) 1180px, 92vw' : '(min-width: 860px) 580px, 92vw'" [alt]="p.alt" loading="lazy" />
                <h3>{{ o.titulo }}</h3>
              </a>
              <p>
                @if (o.ubicacion; as u) { {{ lugar(u) }}, {{ u.estado }} }
                @if (o.autores.length > 1) { · con {{ conQuien(o) }} }
                @if (o.ar) { · <a class="p-link" [href]="'/m/' + o.slug + '/vivo'">cobra vida</a> }
              </p>
            </article>
          }
        </div>
        }
      </div>
    </section>
  `,
})
export class PMurales {
  readonly vista = input.required<VistaPerfil>();
  readonly obras = input.required<Obra[]>();
  /** Su única obra es la de la portada: sin repetir la foto */
  readonly compacto = input(false);

  protected readonly resumen = computed(() => {
    const m = this.obras();
    const temas = unirNombres([...new Set(m.map((o) => o.categoria.toLowerCase()))]);
    return m.length === 1 ? `Un mural en la calle: ${temas}.` : `${numeroEnLetra(m.length)} murales en la calle: ${temas}. Toca uno para ver su historia.`;
  });

  protected readonly portada = portadaDe;
  protected readonly lugar = lugarYMunicipio;
  protected readonly srcset = srcsetDe;
  protected img(id: string, w: 960 | 1600): string {
    return imageUrl(id, w);
  }
  protected conQuien(o: Obra): string {
    return creditos(o, this.vista(), false);
  }
}

import { Component, computed, input, inject } from '@angular/core';
import { Idioma } from '../../../core/i18n/idioma';
import type { PresentacionGaleria } from '@animura/shared';
import { RouterLink } from '@angular/router';
import { imageUrl, type Obra } from '@animura/shared';
import { srcsetDe } from '../../../shared/imagenes';
import { lugarYMunicipio, portadaDe } from '../../../shared/texto';
import { unirLista } from '../../../core/i18n/mensajes';
import { creditos, type VistaPerfil } from '../perfil.vista';

/**
 * Murales, sin tarjetas. Presentaciones (docs/ANIMURA-PORTAFOLIOS.md §4):
 * - cuadricula (Standard): el primero a lo ancho, luego de dos en dos.
 * - mosaico (Premium): filas de dos con anchos alternos (mayor y menor) a la misma altura.
 * - lista-grande (Premium): una obra por fila, foto grande y su descripción al lado.
 */
@Component({
  selector: 'app-p-murales',
  imports: [RouterLink],
  host: { style: 'display: contents' },
  template: `
    <section class="p-seccion" id="murales" aria-labelledby="t-murales">
      <div class="wrap">
        <div class="p-cabeza">
          <h2 id="t-murales">{{ t().perfil.murales }}</h2>
          <p>{{ resumen() }}</p>
        </div>
        @if (compacto()) {
          <!-- La foto ya está en la portada: aquí solo el dato, sin repetirla -->
          @for (o of obras(); track o.slug) {
            <article class="p-compacto">
              <h3><a [routerLink]="idioma.ruta('m', o.slug)">{{ o.titulo }}</a></h3>
              <p>
                @if (o.ubicacion; as u) { {{ lugar(u) }}, {{ u.estado }} }
                @if (o.autores.length > 1) { · {{ t().perfil.con(conQuien(o)) }} }
                @if (o.ar) { · <a class="p-link" [href]="idioma.url('m', o.slug, 'vivo')">{{ t().comun.cobraVida }}</a> }
              </p>
            </article>
          }
        } @else {
        <div class="p-murales" [class]="'p-murales--' + presentacion()">
          @for (o of obras(); track o.slug; let i = $index, n = $count) {
            @let p = portada(o);
            @let ancho = esAncho(i, n);
            <article class="p-mural" [class.p-mural--ancho]="ancho" [class.p-mural--mayor]="esMayor(i, n)">
              <a [routerLink]="idioma.ruta('m', o.slug)">
                <img [src]="img(p.id, ancho || presentacion() === 'lista-grande' ? 1600 : 960)" [srcset]="srcset(p.id)"
                  [attr.sizes]="tamanos(ancho, esMayor(i, n))" [alt]="p.alt" loading="lazy" />
                <h3>{{ o.titulo }}</h3>
              </a>
              <p>
                @if (o.ubicacion; as u) { {{ lugar(u) }}, {{ u.estado }} }
                @if (o.autores.length > 1) { · {{ t().perfil.con(conQuien(o)) }} }
                @if (o.ar) { · <a class="p-link" [href]="idioma.url('m', o.slug, 'vivo')">{{ t().comun.cobraVida }}</a> }
              </p>
              @if (presentacion() === 'lista-grande' && o.descripcion) { <p class="p-mural__desc">{{ o.descripcion }}</p> }
            </article>
          }
        </div>
        }
      </div>
    </section>
  `,
})
export class PMurales {
  protected readonly t = inject(Idioma).textos;
  protected readonly idioma = inject(Idioma);
  readonly vista = input.required<VistaPerfil>();
  readonly obras = input.required<Obra[]>();
  /** Su única obra es la de la portada: sin repetir la foto */
  readonly compacto = input(false);
  readonly presentacion = input<PresentacionGaleria | 'cuadricula'>('cuadricula');

  protected readonly resumen = computed(() => {
    const m = this.obras();
    const temas = unirLista([...new Set(m.map((o) => o.categoria.toLowerCase()))], this.t());
    return this.t().perfil.resumenMurales(m.length, temas);
  });

  protected readonly portada = portadaDe;
  protected readonly lugar = lugarYMunicipio;
  protected readonly srcset = srcsetDe;
  protected img(id: string, w: 960 | 1600): string {
    return imageUrl(id, w);
  }
  /** A lo ancho: en cuadrícula el primero y el último si queda solo; en mosaico, el último si queda solo. */
  protected esAncho(i: number, n: number): boolean {
    switch (this.presentacion()) {
      case 'cuadricula':
        return i === 0 || (i === n - 1 && n % 2 === 0);
      case 'mosaico':
        return i === n - 1 && n % 2 === 1;
      default:
        return false;
    }
  }
  /** Mosaico: en cada par, el mayor va a la izquierda y luego a la derecha (0, 3, 4, 7…). */
  protected esMayor(i: number, n: number): boolean {
    return this.presentacion() === 'mosaico' && !this.esAncho(i, n) && (i % 4 === 0 || i % 4 === 3);
  }
  protected tamanos(ancho: boolean, mayor: boolean): string {
    if (ancho) return '(min-width: 1220px) 1180px, 92vw';
    if (this.presentacion() === 'lista-grande') return '(min-width: 860px) 700px, 92vw';
    if (this.presentacion() === 'mosaico') return mayor ? '(min-width: 860px) 690px, 92vw' : '(min-width: 860px) 480px, 92vw';
    return '(min-width: 860px) 580px, 92vw';
  }
  protected conQuien(o: Obra): string {
    return creditos(o, this.vista(), false, this.t());
  }
}

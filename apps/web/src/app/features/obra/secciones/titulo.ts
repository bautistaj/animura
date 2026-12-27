import { Component, inject, input } from '@angular/core';
import { Idioma } from '../../../core/i18n/idioma';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { imageUrl } from '@animura/shared';
import { ETIQUETA_ROL, type VistaFicha } from '../ficha.vista';

/** Categoría y lugar, título y autoría con el rol de cada quien. */
@Component({
  selector: 'app-f-titulo',
  imports: [RouterLink, NgTemplateOutlet],
  host: { style: 'display: contents' },
  template: `
    @let v = vista();
    @let o = v.obra;
    <div class="f-titulo">
      <p class="kicker">
        {{ o.categoria }}@if (v.lugarCorto) { · {{ v.lugarCorto }} }@if (o.esFotomontaje) { · Fotomontaje }
      </p>
      <h1>{{ o.titulo }}</h1>
      @if (v.autores.length) {
        <ul class="f-autores" role="list" aria-label="Autoría">
          @for (au of v.autores; track au.artista.handle) {
            @let a = au.artista;
            <li>
              <ng-template #contenido>
                @if (a.fotoId) { <img [src]="img(a.fotoId)" alt="" /> } @else { <span class="f-autor__inicial" aria-hidden="true">{{ a.nombre.charAt(0) }}</span> }
                <span class="f-autor__texto"><b>{{ a.nombre }}</b><small>{{ rol[au.rol] }}</small></span>
              </ng-template>
              @if (au.ruta) {
                <a class="f-autor" [routerLink]="idioma.rutaDe(au.ruta)"><ng-container *ngTemplateOutlet="contenido" /></a>
              } @else if (au.url) {
                <a class="f-autor" [href]="au.url" target="_blank" rel="noopener"><ng-container *ngTemplateOutlet="contenido" /></a>
              } @else {
                <span class="f-autor"><ng-container *ngTemplateOutlet="contenido" /></span>
              }
            </li>
          }
        </ul>
      }
    </div>
  `,
})
export class FTitulo {
  protected readonly idioma = inject(Idioma);
  readonly vista = input.required<VistaFicha>();
  protected readonly rol = ETIQUETA_ROL;
  protected img(id: string): string {
    return imageUrl(id, 240); // avatar de 40 px
  }
}

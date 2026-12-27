import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { imageUrl } from '@animura/shared';
import { lugarYMunicipio } from '../../../shared/texto';
import type { VistaFicha } from '../ficha.vista';

/** Categoría y lugar, título y autores. */
@Component({
  selector: 'app-f-titulo',
  imports: [RouterLink],
  host: { style: 'display: contents' },
  template: `
    @let o = vista().obra;
    <div class="f-titulo">
      <p class="kicker">
        {{ o.categoria }}@if (o.ubicacion; as u) { · {{ lugar(u) }} }@if (o.esFotomontaje) { · Fotomontaje }
      </p>
      <h1>{{ o.titulo }}</h1>
      <div class="f-autores">
        @for (au of vista().autores; track au.artista.handle) {
          @let a = au.artista;
          @if (a.tienePortafolio) {
            <a class="f-autor" [routerLink]="['/', a.handle]">
              @if (a.fotoId) { <img [src]="img(a.fotoId)" alt="" /> } @else { <span class="f-autor__inicial" aria-hidden="true">{{ a.nombre.charAt(0) }}</span> }
              <span>{{ a.nombre }}</span>
            </a>
          } @else {
            <span class="f-autor"><span class="f-autor__inicial" aria-hidden="true">{{ a.nombre.charAt(0) }}</span><span>{{ a.nombre }}</span></span>
          }
        }
        @if (o.anio) { <span class="f-anio">{{ o.anio }}</span> }
      </div>
    </div>
  `,
})
export class FTitulo {
  readonly vista = input.required<VistaFicha>();
  protected readonly lugar = lugarYMunicipio;
  protected img(id: string): string {
    return imageUrl(id, 480);
  }
}

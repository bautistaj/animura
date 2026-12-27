import { Component, inject } from '@angular/core';
import { Idioma } from '../../core/i18n/idioma';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../core/seo/seo.service';
import { TemaService } from '../../core/tema/tema.service';

@Component({
  selector: 'app-no-encontrado',
  imports: [RouterLink],
  template: `
    <main class="vacia">
      <p class="kicker">Error 404</p>
      <h1>Esta barda está vacía</h1>
      <p>No encontramos esa página. Puede que la obra haya cambiado de dirección.</p>
      <a class="btn btn--acento" [routerLink]="idioma.ruta()">Ver el mapa de murales</a>
    </main>
  `,
})
export class NoEncontradoPage {
  protected readonly idioma = inject(Idioma);
  constructor() {
    inject(TemaService).aplicar(null);
    inject(SeoService).aplicar({ titulo: 'No encontrado', descripcion: 'Página no encontrada.', ruta: '/404' });
  }
}

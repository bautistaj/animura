import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../core/seo/seo.service';

@Component({
  selector: 'app-no-encontrado',
  imports: [RouterLink],
  template: `
    <main class="pagina">
      <h1 class="titulo-pagina">Esta barda está vacía</h1>
      <p class="intro">No encontramos esa página.</p>
      <a class="btn btn--primario" routerLink="/">Ver el mapa de murales</a>
    </main>
  `,
})
export class NoEncontradoPage {
  constructor() {
    inject(SeoService).aplicar({ titulo: 'No encontrado', descripcion: 'Página no encontrada.', ruta: '/404' });
  }
}

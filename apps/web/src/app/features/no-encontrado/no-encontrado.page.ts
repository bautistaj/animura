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
      <p class="kicker">{{ t().noEncontrado.kicker }}</p>
      <h1>{{ t().noEncontrado.titulo }}</h1>
      <p>{{ t().noEncontrado.texto }}</p>
      <a class="btn btn--acento" [routerLink]="idioma.ruta()">{{ t().noEncontrado.volver }}</a>
    </main>
  `,
})
export class NoEncontradoPage {
  protected readonly t = inject(Idioma).textos;
  protected readonly idioma = inject(Idioma);
  constructor() {
    inject(TemaService).aplicar(null);
    inject(SeoService).aplicar({ titulo: this.t().noEncontrado.seoTitulo, descripcion: this.t().noEncontrado.seoDescripcion, ruta: '/404' });
  }
}

import { Component, input, inject } from '@angular/core';
import { Idioma } from '../../../core/i18n/idioma';
import { RouterLink } from '@angular/router';
import { UNIRSE_URL } from '../../../core/plataforma';
import type { VistaPerfil } from '../perfil.vista';

/** Más artistas en Animura: bloque de la plataforma, igual en Standard y Premium. */
@Component({
  selector: 'app-p-comunidad',
  imports: [RouterLink],
  host: { style: 'display: contents' },
  template: `
    <section class="p-seccion p-comunidad" id="artistas" aria-labelledby="t-comunidad">
      <div class="wrap">
        <div class="p-cabeza">
          <h2 id="t-comunidad">Más artistas en Animura</h2>
          <p>Animura es un mapa de murales hecho por artistas. Estamos en beta y sumando artistas poco a poco.</p>
        </div>
        <ul class="p-otros" role="list">
          @for (o of vista().otros; track o.handle) {
            <li><a [routerLink]="idioma.ruta(o.handle)"><b>{{ o.nombre }}</b>@if (o.ciudad) { <span>{{ o.ciudad }}</span> }</a></li>
          }
        </ul>
        <a class="p-link" [href]="unirseUrl" target="_blank" rel="noopener">Quiero unirme a la beta →</a>
      </div>
    </section>
  `,
})
export class PComunidad {
  protected readonly idioma = inject(Idioma);
  readonly vista = input.required<VistaPerfil>();
  protected readonly unirseUrl = UNIRSE_URL;
}

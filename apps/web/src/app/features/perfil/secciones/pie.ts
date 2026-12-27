import { Component, input, inject } from '@angular/core';
import { Idioma } from '../../../core/i18n/idioma';
import { RouterLink } from '@angular/router';
import type { VistaPerfil } from '../perfil.vista';

/** Pie del portafolio: nombre, oficio, enlaces y crédito a Animura. */
@Component({
  selector: 'app-p-pie',
  imports: [RouterLink],
  host: { style: 'display: contents' },
  template: `
    @let v = vista();
    @let a = v.artista;
    <footer class="p-pie">
      <div class="wrap">
        <p><b>{{ a.nombre }}</b> · {{ v.oficio }}@if (a.ciudad) { · {{ a.ciudad }} }</p>
        <nav [attr.aria-label]="t().perfil.enlaces">
          @if (v.instagram; as ig) { <a [href]="ig" target="_blank" rel="noopener">Instagram</a> }
          @for (e of a.enlaces ?? []; track e.url) { <a [href]="e.url" target="_blank" rel="noopener">{{ e.etiqueta }}</a> }
          <a [routerLink]="idioma.ruta()">{{ t().perfil.hechoConAnimura }}</a>
        </nav>
      </div>
    </footer>
  `,
})
export class PPie {
  protected readonly t = inject(Idioma).textos;
  protected readonly idioma = inject(Idioma);
  readonly vista = input.required<VistaPerfil>();
}

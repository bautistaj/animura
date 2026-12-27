import { Component, input, inject } from '@angular/core';
import { Idioma } from '../../../core/i18n/idioma';
import type { VistaPerfil } from '../perfil.vista';

/** ¿Tienes una barda?: canal principal, presentación en PDF, canales alternos y pasos del encargo. */
@Component({
  selector: 'app-p-contacto',
  host: { style: 'display: contents' },
  template: `
    @let v = vista();
    @let a = v.artista;
    <section class="p-seccion p-contacto" [class.p-contacto--destacado]="destacado()" id="contacto" aria-labelledby="t-contacto">
      <div class="wrap">
        <div>
          <h2 id="t-contacto">{{ t().perfil.tienesUnaBarda }}</h2>
          <p>{{ t().perfil.contactoTexto }}</p>
          <div class="fila-botones">
            @if (v.contacto; as c) { <a class="btn btn--acento" [href]="c.url" target="_blank" rel="noopener">{{ c.etiqueta }}</a> }
            @if (a.dossierUrl) { <a class="btn btn--contorno" [href]="a.dossierUrl" target="_blank" rel="noopener">{{ t().perfil.descargarPresentacion }}</a> }
          </div>
          <ul class="p-canales" role="list">
            @if (a.email) { <li><a [href]="'mailto:' + a.email">{{ a.email }}</a></li> }
            @if (v.contacto?.alterno; as alt) { <li><a [href]="alt.url" target="_blank" rel="noopener">{{ alt.etiqueta }}</a></li> }
          </ul>
        </div>
        @if (a.pasosEncargo?.length) {
          <ol class="p-como">
            @for (paso of a.pasosEncargo; track paso; let i = $index) { <li><span>{{ i + 1 }}</span> {{ paso }}</li> }
          </ol>
        }
      </div>
    </section>
  `,
})
export class PContacto {
  protected readonly t = inject(Idioma).textos;
  readonly vista = input.required<VistaPerfil>();
  /** Premium: franja a lo ancho con el color de banda del tema */
  readonly destacado = input(false);
}

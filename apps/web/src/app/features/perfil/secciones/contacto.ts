import { Component, input } from '@angular/core';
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
          <h2 id="t-contacto">¿Tienes una barda?</h2>
          <p>Para negocios, escuelas, festivales y municipios. El boceto va primero en digital, sin compromiso hasta que te guste.</p>
          <div class="fila-botones">
            @if (v.contacto; as c) { <a class="btn btn--acento" [href]="c.url" target="_blank" rel="noopener">{{ c.etiqueta }}</a> }
            @if (a.dossierUrl) { <a class="btn btn--contorno" [href]="a.dossierUrl" target="_blank" rel="noopener">Descargar presentación (PDF)</a> }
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
  readonly vista = input.required<VistaPerfil>();
  /** Premium: franja a lo ancho con el color de banda del tema */
  readonly destacado = input(false);
}

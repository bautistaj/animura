import { Component, input } from '@angular/core';
import type { VistaPerfil } from '../perfil.vista';

/** Barra del artista: su marca y los atajos a las secciones que existen en la página. */
@Component({
  selector: 'app-p-cabecera',
  host: { style: 'display: contents' },
  template: `
    @let v = vista();
    <header class="p-barra">
      <div class="wrap">
        <a class="marca" href="#inicio">{{ v.nombre[0] }} <em>{{ v.nombre[1] }}</em></a>
        <nav aria-label="Secciones">
          @if (conMurales()) { <a href="#murales">Murales</a> }
          @if (conProceso()) { <a href="#proceso" class="solo-grande">Proceso</a> }
          @if (conContacto()) { <a href="#contacto" class="solo-grande">Contacto</a> }
          @if (conContacto()) { <a class="btn btn--acento btn--chico" href="#contacto">Encargar un mural</a> }
        </nav>
      </div>
    </header>
  `,
})
export class PCabecera {
  readonly vista = input.required<VistaPerfil>();
  readonly conMurales = input(false);
  readonly conProceso = input(false);
  readonly conContacto = input(false);
}

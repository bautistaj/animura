import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { VistaPerfil } from '../perfil.vista';

/** Barra del artista: su marca y los atajos a las secciones que existen en la página. */
@Component({
  selector: 'app-p-cabecera',
  imports: [RouterLink],
  host: { style: 'display: contents' },
  template: `
    @let v = vista();
    <header class="p-barra">
      <div class="wrap">
        <a class="marca" [routerLink]="[]" fragment="inicio">{{ v.nombre[0] }} <em>{{ v.nombre[1] }}</em></a>
        <nav aria-label="Secciones">
          @if (conMurales()) { <a [routerLink]="[]" fragment="murales">Murales</a> }
          @if (conProceso()) { <a [routerLink]="[]" fragment="proceso" class="solo-grande">Proceso</a> }
          @if (conContacto()) { <a [routerLink]="[]" fragment="contacto" class="solo-grande">Contacto</a> }
          @if (conContacto()) { <a class="btn btn--acento btn--chico" [routerLink]="[]" fragment="contacto">Encargar un mural</a> }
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

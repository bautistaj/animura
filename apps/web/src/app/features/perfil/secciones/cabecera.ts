import { Component, input, inject } from '@angular/core';
import { Idioma } from '../../../core/i18n/idioma';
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
        <nav [attr.aria-label]="t().perfil.secciones">
          @if (conMurales()) { <a [routerLink]="[]" fragment="murales">{{ t().perfil.murales }}</a> }
          @if (conProceso()) { <a [routerLink]="[]" fragment="proceso" class="solo-grande">{{ t().perfil.proceso }}</a> }
          @if (conContacto()) { <a [routerLink]="[]" fragment="contacto" class="solo-grande">{{ t().perfil.contacto }}</a> }
          @if (conContacto()) { <a class="btn btn--acento btn--chico" [routerLink]="[]" fragment="contacto">{{ t().comun.encargarMural }}</a> }
        </nav>
      </div>
    </header>
  `,
})
export class PCabecera {
  protected readonly t = inject(Idioma).textos;
  readonly vista = input.required<VistaPerfil>();
  readonly conMurales = input(false);
  readonly conProceso = input(false);
  readonly conContacto = input(false);
}

import { Component, DOCUMENT, inject } from '@angular/core';
import { Idioma } from '../../core/i18n/idioma';
import { RouterLink } from '@angular/router';

/**
 * «Saltar al contenido»: primer elemento enfocable de cada página; lleva al <main id="contenido">.
 * Va dentro de cada página (no en app-root) para que [routerLink]="[]" apunte a la URL actual:
 * el href prerenderizado ya es /ruta#contenido y funciona sin JS. Un href="#contenido" a secas
 * se resolvería contra <base href="/"> y llevaría al inicio.
 */
@Component({
  selector: 'app-saltar',
  imports: [RouterLink],
  host: { style: 'display: contents' },
  template: `<a class="saltar" [routerLink]="[]" fragment="contenido" (click)="enfocar()">{{ t().comun.saltar }}</a>`,
})
export class Saltar {
  protected readonly t = inject(Idioma).textos;
  private readonly doc = inject(DOCUMENT);
  /** El router solo desplaza; el foco también debe moverse para que Tab siga desde el contenido. */
  protected enfocar(): void {
    setTimeout(() => this.doc.getElementById('contenido')?.focus());
  }
}

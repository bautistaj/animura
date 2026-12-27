import { Component, inject } from '@angular/core';
import { Idioma } from '../../core/i18n/idioma';
import { ModoService } from '../../core/tema/modo.service';
import { Icono } from './icono';

/**
 * Botón de modo claro/oscuro. Los dos íconos siempre están en el DOM y el CSS muestra uno,
 * así el HTML prerenderizado y el del navegador tienen la misma estructura (hidratación sin saltos).
 * Solo aparece si el tema actual tiene variante oscura.
 */
@Component({
  selector: 'app-modo-toggle',
  imports: [Icono],
  host: { style: 'display: contents' },
  template: `
    @if (modo.disponible()) {
      <button type="button" class="modo" [attr.aria-pressed]="modo.oscuro()"
        [attr.aria-label]="t().comun.modoOscuro" [title]="t().comun.cambiarModo" (click)="modo.alternar()">
        <span class="modo__luna"><app-icono nombre="luna" [tamano]="18" /></span>
        <span class="modo__sol"><app-icono nombre="sol" [tamano]="18" /></span>
      </button>
    }
  `,
})
export class ModoToggle {
  protected readonly t = inject(Idioma).textos;
  protected readonly modo = inject(ModoService);
}

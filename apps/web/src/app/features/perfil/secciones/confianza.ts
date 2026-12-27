import { Component, computed, input, inject } from '@angular/core';
import { Idioma } from '../../../core/i18n/idioma';
import type { VistaPerfil } from '../perfil.vista';

/** Una sola línea de credibilidad: reconocimientos, eventos y alcance. */
@Component({
  selector: 'app-p-confianza',
  host: { style: 'display: contents' },
  template: `
    @if (lineas().length) {
      <div class="wrap p-confianza" [attr.aria-label]="t().perfil.trayectoria">
        @for (c of lineas(); track c; let ultimo = $last) { <span>{{ c }}</span>@if (!ultimo) { <span class="sep" aria-hidden="true">·</span> } }
      </div>
    }
  `,
})
export class PConfianza {
  protected readonly t = inject(Idioma).textos;
  readonly vista = input.required<VistaPerfil>();
  protected readonly lineas = computed(() => {
    const v = this.vista();
    const m = v.murales.length;
    const mun = v.municipios.length;
    const alcance = m && mun ? [this.t().perfil.alcance(m, mun)] : [];
    return [...(v.artista.reconocimientos ?? []), ...v.eventos, ...alcance];
  });
}

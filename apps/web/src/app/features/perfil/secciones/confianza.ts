import { Component, computed, input } from '@angular/core';
import type { VistaPerfil } from '../perfil.vista';

/** Una sola línea de credibilidad: reconocimientos, eventos y alcance. */
@Component({
  selector: 'app-p-confianza',
  host: { style: 'display: contents' },
  template: `
    @if (lineas().length) {
      <div class="wrap p-confianza" aria-label="Trayectoria">
        @for (c of lineas(); track c; let ultimo = $last) { <span>{{ c }}</span>@if (!ultimo) { <span class="sep" aria-hidden="true">·</span> } }
      </div>
    }
  `,
})
export class PConfianza {
  readonly vista = input.required<VistaPerfil>();
  protected readonly lineas = computed(() => {
    const v = this.vista();
    const m = v.murales.length;
    const mun = v.municipios.length;
    const alcance = m && mun ? [`${m} ${m === 1 ? 'mural' : 'murales'} en ${mun} ${mun === 1 ? 'municipio' : 'municipios'}`] : [];
    return [...(v.artista.reconocimientos ?? []), ...v.eventos, ...alcance];
  });
}

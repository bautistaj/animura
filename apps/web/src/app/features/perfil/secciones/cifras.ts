import { Component, computed, input, inject } from '@angular/core';
import { Idioma } from '../../../core/i18n/idioma';
import type { VistaPerfil } from '../perfil.vista';

/**
 * Premium: la trayectoria en números grandes (solo lo que sale de las fichas, sin inventar)
 * y, debajo, reconocimientos y eventos. Reemplaza a la línea de trayectoria de Standard.
 */
@Component({
  selector: 'app-p-cifras',
  host: { style: 'display: contents' },
  template: `
    <section class="p-seccion p-cifras" aria-labelledby="t-cifras">
      <div class="wrap">
        <h2 id="t-cifras" class="solo-lector">{{ t().perfil.trayectoria }}</h2>
        <dl class="p-cifras__lista">
          @for (c of cifras(); track c.etiqueta) {
            <div><dt>{{ c.etiqueta }}</dt><dd>{{ c.valor }}</dd></div>
          }
        </dl>
        @if (lineas().length) {
          <ul class="p-cifras__lineas" role="list">
            @for (l of lineas(); track l) { <li>{{ l }}</li> }
          </ul>
        }
      </div>
    </section>
  `,
})
export class PCifras {
  protected readonly t = inject(Idioma).textos;
  readonly vista = input.required<VistaPerfil>();
  protected readonly cifras = computed(() => {
    const v = this.vista();
    const n = (valor: number, [uno, varios]: [string, string]) => (valor ? [{ valor, etiqueta: valor === 1 ? uno : varios }] : []);
    const c = this.t().perfil.cifras;
    return [
      ...n(v.murales.length, c.murales),
      ...n(v.municipios.length, c.municipios),
      ...n(v.ilustraciones.length, c.ilustraciones),
      ...n(v.eventos.length, c.eventos),
    ];
  });
  protected readonly lineas = computed(() => {
    const v = this.vista();
    return [...(v.artista.reconocimientos ?? []), ...v.eventos];
  });
}

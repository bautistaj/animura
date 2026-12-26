import { Component, computed, input } from '@angular/core';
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
        <h2 id="t-cifras" class="solo-lector">Trayectoria</h2>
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
  readonly vista = input.required<VistaPerfil>();
  protected readonly cifras = computed(() => {
    const v = this.vista();
    const n = (valor: number, uno: string, varios: string) => (valor ? [{ valor, etiqueta: valor === 1 ? uno : varios }] : []);
    return [
      ...n(v.murales.length, 'mural en la calle', 'murales en la calle'),
      ...n(v.municipios.length, 'municipio', 'municipios'),
      ...n(v.ilustraciones.length, 'ilustración o lienzo', 'ilustraciones y lienzos'),
      ...n(v.eventos.length, 'festival o evento', 'festivales y eventos'),
    ];
  });
  protected readonly lineas = computed(() => {
    const v = this.vista();
    return [...(v.artista.reconocimientos ?? []), ...v.eventos];
  });
}

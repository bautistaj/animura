import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Artista } from '@animura/shared';

/** ¿Tienes una barda?: lleva al contacto del portafolio del autor principal. */
@Component({
  selector: 'app-f-encargo',
  imports: [RouterLink],
  host: { style: 'display: contents' },
  template: `
    @if (artista(); as a) {
      @if (a.tienePortafolio && a.pasosEncargo?.length) {
        <section class="f-encargo" aria-labelledby="t-encargo">
          <h2 id="t-encargo">¿Tienes una barda?</h2>
          <p>Murales para negocios, escuelas, festivales y eventos. El boceto va primero, sin compromiso.</p>
          <a class="btn btn--acento" [routerLink]="['/', a.handle]" fragment="contacto">Escribir a {{ a.nombre }}</a>
        </section>
      }
    }
  `,
})
export class FEncargo {
  readonly artista = input<Artista | null>(null);
}

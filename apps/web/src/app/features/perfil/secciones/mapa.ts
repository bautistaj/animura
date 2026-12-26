import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icono } from '../../../shared/ui/icono';
import { numeroEnLetra } from '../../../shared/texto';
import type { VistaPerfil } from '../perfil.vista';

/** Franja que lleva al Explorer del artista. */
@Component({
  selector: 'app-p-mapa',
  imports: [RouterLink, Icono],
  host: { style: 'display: contents' },
  template: `
    <section class="wrap p-mapa" aria-labelledby="t-mapa">
      <app-icono nombre="mapa" [tamano]="28" />
      <div>
        <h2 id="t-mapa">{{ titulo() }}</h2>
        <p>Ve en el mapa dónde está cada barda y cómo llegar.</p>
      </div>
      <a class="btn btn--contorno btn--chico" [routerLink]="['/', vista().artista.handle, 'mapa']">Abrir el mapa</a>
    </section>
  `,
})
export class PMapa {
  readonly vista = input.required<VistaPerfil>();
  protected readonly titulo = computed(() => {
    const n = this.vista().municipios.length;
    return n > 1 ? `${numeroEnLetra(n)} municipios, un mapa` : 'Encuéntralos en el mapa';
  });
}

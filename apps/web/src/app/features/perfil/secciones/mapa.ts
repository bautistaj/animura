import { Component, computed, input, inject } from '@angular/core';
import { Idioma } from '../../../core/i18n/idioma';
import { RouterLink } from '@angular/router';
import { Icono } from '../../../shared/ui/icono';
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
        <p>{{ t().perfil.mapaTexto }}</p>
      </div>
      <a class="btn btn--contorno btn--chico" [routerLink]="idioma.ruta(vista().artista.handle, 'mapa')">{{ t().perfil.abrirMapa }}</a>
    </section>
  `,
})
export class PMapa {
  protected readonly t = inject(Idioma).textos;
  protected readonly idioma = inject(Idioma);
  readonly vista = input.required<VistaPerfil>();
  protected readonly titulo = computed(() => {
    const n = this.vista().municipios.length;
    return this.t().perfil.mapaTitulo(n);
  });
}

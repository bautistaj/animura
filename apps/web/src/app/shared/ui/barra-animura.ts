import { Component, input, inject } from '@angular/core';
import { Idioma } from '../../core/i18n/idioma';
import { RouterLink } from '@angular/router';
import { UNIRSE_URL } from '../../core/plataforma';
import { ModoToggle } from './modo-toggle';

/**
 * Barra de la plataforma sobre las páginas de artista. Lleva la identidad fija de Animura
 * (carbón, crema y #FF6A2A) aunque la página use el tema del artista: así se distingue
 * qué es Animura y qué es el portafolio. Estilos en styles/base.css (.barra-animura).
 */
@Component({
  selector: 'app-barra-animura',
  imports: [RouterLink, ModoToggle],
  template: `
    <nav class="barra-animura" aria-label="Animura">
      <div class="wrap">
        <a [routerLink]="idioma.ruta()" class="barra-animura__marca">Animura <span>Beta</span></a>
        <div class="barra-animura__enlaces">
          <a [routerLink]="idioma.ruta()"><span>Mapa<span class="barra-animura__largo"> de murales</span></span></a>
          @if (conArtistas()) { <a [routerLink]="[]" fragment="artistas" class="barra-animura__largo">Artistas</a> }
          <a [href]="unirseUrl" target="_blank" rel="noopener">Soy artista</a>
          <app-modo-toggle />
        </div>
      </div>
    </nav>
  `,
})
export class BarraAnimura {
  protected readonly idioma = inject(Idioma);
  /** Muestra el enlace a la sección "Más artistas" de la página. */
  readonly conArtistas = input(false);
  protected readonly unirseUrl = UNIRSE_URL;
}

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
        <a [routerLink]="idioma.ruta()" class="barra-animura__marca">Animura <span>{{ t().comun.beta }}</span></a>
        <div class="barra-animura__enlaces">
          <a [routerLink]="idioma.ruta()"><span>{{ t().comun.mapa }}<span class="barra-animura__largo">{{ t().comun.deMurales }}</span></span></a>
          @if (conArtistas()) { <a [routerLink]="[]" fragment="artistas" class="barra-animura__largo">{{ t().comun.artistas }}</a> }
          <a [href]="unirseUrl" target="_blank" rel="noopener">{{ t().comun.soyArtista }}</a>
          <app-modo-toggle />
        </div>
      </div>
    </nav>
  `,
})
export class BarraAnimura {
  protected readonly t = inject(Idioma).textos;
  protected readonly idioma = inject(Idioma);
  /** Muestra el enlace a la sección "Más artistas" de la página. */
  readonly conArtistas = input(false);
  protected readonly unirseUrl = UNIRSE_URL;
}

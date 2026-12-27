import { Component, computed, effect, inject, input, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { imageUrl, type Media } from '@animura/shared';
import { SeoService } from '../../core/seo/seo.service';
import { TemaService } from '../../core/tema/tema.service';
import type { DatosObra } from '../../core/data/resolvers';
import { Lightbox } from '../../shared/ui/lightbox';
import { ETIQUETA_ETAPA, unirNombres } from '../../shared/texto';
import { vistaFicha } from './ficha.vista';
import { FAcciones } from './secciones/acciones';
import { FEncargo } from './secciones/encargo';
import { FFoto } from './secciones/foto';
import { FFotos } from './secciones/fotos';
import { FHistoria } from './secciones/historia';
import { FTitulo } from './secciones/titulo';

/**
 * Ruta /m/:slug — la página a la que lleva el QR de cada barda.
 * vistaFicha() deriva los datos una vez; las secciones (features/obra/secciones) solo los pintan.
 */
@Component({
  selector: 'app-obra-page',
  imports: [RouterLink, Lightbox, FFoto, FTitulo, FAcciones, FHistoria, FFotos, FEncargo],
  template: `
    @let v = vista();
    <app-f-foto [vista]="v" (ver)="ver($event)" />

    <main class="f-cuerpo">
      <app-f-titulo [vista]="v" />
      <app-f-acciones [vista]="v" />
      <app-f-historia [obra]="v.obra" />
      <app-f-fotos [vista]="v" (ver)="ver($event)" />
      <app-f-encargo [artista]="v.principal" />
      @if (v.obra.ubicacion?.punto) {
        <a class="f-mas" routerLink="/">Ver más murales en el mapa de la comunidad</a>
      }
    </main>
    <footer class="f-pie">
      <a routerLink="/">Animura</a> · murales de Hidalgo, por quienes los pintan
    </footer>
    <app-lightbox />
  `,
})
export class ObraPage {
  readonly datos = input.required<DatosObra>();
  private readonly seo = inject(SeoService);
  private readonly tema = inject(TemaService);
  private readonly lightbox = viewChild.required(Lightbox);

  protected readonly vista = computed(() => vistaFicha(this.datos()));

  protected ver(m: Media): void {
    this.lightbox().abrir({ src: imageUrl(m.id, 1600), alt: m.alt, pie: `${this.vista().obra.titulo} — ${ETIQUETA_ETAPA[m.etapa]}` });
  }

  constructor() {
    effect(() => {
      const { obra, principal, autores, portada } = this.vista();
      // El tema del autor principal pinta la ficha; sin portafolio rige el tema fijo de Animura
      this.tema.aplicar(principal?.tienePortafolio ? principal : null);
      this.seo.aplicar({
        titulo: `${obra.titulo} · ${unirNombres(autores.map((a) => a.artista.nombre))}`,
        descripcion: obra.descripcion,
        ruta: `/m/${obra.slug}`,
        imagen: imageUrl(portada.id, 1600),
      });
    });
  }
}

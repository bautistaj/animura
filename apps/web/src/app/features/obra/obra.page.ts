import { Component, computed, effect, inject, input, viewChild } from '@angular/core';
import { Idioma, alternativasDe } from '../../core/i18n/idioma';
import { RouterLink } from '@angular/router';
import { imageUrl, type Media } from '@animura/shared';
import { SeoService, absoluta } from '../../core/seo/seo.service';
import { ldMigas, ldObra } from '../../core/seo/datos-estructurados';
import { descripcionObra, tituloObra } from '../../core/seo/textos-seo';
import { TemaService } from '../../core/tema/tema.service';
import type { DatosObra } from '../../core/data/resolvers';
import { Lightbox } from '../../shared/ui/lightbox';
import { vistaFicha } from './ficha.vista';
import { BarraAnimura } from '../../shared/ui/barra-animura';
import { Saltar } from '../../shared/ui/saltar';
import { FDatos } from './secciones/datos';
import { FEncargo } from './secciones/encargo';
import { FFoto } from './secciones/foto';
import { FFotos } from './secciones/fotos';
import { FHistoria } from './secciones/historia';
import { FRelacionadas } from './secciones/relacionadas';
import { FTitulo } from './secciones/titulo';
import { FUbicacion } from './secciones/ubicacion';
import { FVivo } from './secciones/vivo';

/**
 * Ruta /m/:slug — la página a la que lleva el QR de cada barda.
 * vistaFicha() deriva los datos una vez; las secciones (features/obra/secciones) solo los pintan.
 */
@Component({
  selector: 'app-obra-page',
  imports: [RouterLink, Lightbox, Saltar, BarraAnimura, FFoto, FTitulo, FVivo, FHistoria, FFotos, FDatos, FUbicacion, FEncargo, FRelacionadas],
  template: `
    @let v = vista();
    <app-saltar />
    <app-barra-animura />
    <main id="contenido" tabindex="-1">
    <app-f-foto [vista]="v" (ver)="ver($event)" />

    <div class="f-cuerpo">
      <div class="f-columna">
        <app-f-titulo [vista]="v" />
        <app-f-vivo [obra]="v.obra" />
        <app-f-historia [obra]="v.obra" />
        <app-f-fotos [vista]="v" (ver)="ver($event)" />
      </div>
      <!-- En escritorio, panel fijo a la derecha; en el celular va después de la historia y las fotos -->
      <aside class="f-lateral" [attr.aria-label]="t().ficha.datosDeLaObra">
        <app-f-datos [vista]="v" />
        <app-f-ubicacion [ubicacion]="v.ubicacion" />
        <app-f-encargo [artista]="v.principal" />
      </aside>
    </div>
    </main>
    <app-f-relacionadas [artista]="v.principal" [obras]="v.relacionadas" />
    <footer class="f-pie">
      <a [routerLink]="idioma.ruta()">Animura</a>{{ t().ficha.pie }}
    </footer>
    <app-lightbox />
  `,
})
export class ObraPage {
  protected readonly t = inject(Idioma).textos;
  protected readonly idioma = inject(Idioma);
  readonly datos = input.required<DatosObra>();
  private readonly seo = inject(SeoService);
  private readonly tema = inject(TemaService);
  private readonly lightbox = viewChild.required(Lightbox);

  protected readonly vista = computed(() => vistaFicha(this.datos(), this.t()));

  protected ver(m: Media): void {
    this.lightbox().abrir({ src: imageUrl(m.id, 1600), alt: m.alt, pie: `${this.vista().obra.titulo} — ${this.t().etapas[m.etapa]}` });
  }

  constructor() {
    effect(() => {
      const { obra, principal, autores, portada } = this.vista();
      // El tema del autor principal pinta la ficha; sin portafolio rige el tema fijo de Animura
      this.tema.aplicar(principal?.tienePortafolio ? principal : null);
      this.seo.aplicar({
        titulo: tituloObra(obra, autores.map((a) => a.artista.nombre), this.t()),
        descripcion: descripcionObra(obra, autores.map((a) => a.artista.nombre), this.t()),
        ruta: this.idioma.url('m', obra.slug),
        alternativas: alternativasDe(['m', obra.slug], obra),
        imagen: portada,
        datosEstructurados: [
          ldObra(obra, autores.map((a) => a.artista), absoluta(''), this.idioma.actual()),
          ldMigas([
            { nombre: 'Animura', url: absoluta(this.idioma.url()) },
            ...(principal?.tienePortafolio ? [{ nombre: principal.nombre, url: absoluta(this.idioma.url(principal.handle)) }] : []),
            { nombre: obra.titulo, url: absoluta(this.idioma.url('m', obra.slug)) },
          ]),
        ],
      });
    });
  }
}

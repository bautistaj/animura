import { Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../core/seo/seo.service';
import type { DatosMapa } from '../../core/data/resolvers';
import { MapaMurales } from '../../shared/ui/mapa-murales';
import { ObraCard } from '../../shared/ui/obra-card';

/** Rutas / y /:artista/mapa */
@Component({
  selector: 'app-mapa-page',
  imports: [MapaMurales, ObraCard, RouterLink],
  template: `
    <header class="barra">
      <a routerLink="/" class="barra__marca">Animura</a>
      @if (datos().artista; as a) {
        <a [routerLink]="['/', a.handle]">← {{ a.nombre }}</a>
      }
    </header>
    <main class="pagina">
      <h1 class="titulo-pagina">{{ titulo() }}</h1>
      <p class="intro">{{ datos().obras.length }} murales en la calle. Toca un pin para ver su historia.</p>
      <app-mapa-murales [obras]="datos().obras" />
      <section class="rejilla" aria-label="Lista de murales">
        @for (obra of datos().obras; track obra.slug) {
          <app-obra-card [obra]="obra" [artistas]="datos().artistas" />
        }
      </section>
    </main>
  `,
})
export class MapaPage {
  readonly datos = input.required<DatosMapa>();
  protected readonly titulo = computed(() =>
    this.datos().artista ? `Los murales de ${this.datos().artista!.nombre}` : 'Murales de Hidalgo',
  );
  private readonly seo = inject(SeoService);

  constructor() {
    effect(() => {
      const a = this.datos().artista;
      this.seo.aplicar({
        titulo: this.titulo(),
        descripcion: a
          ? `Encuentra en el mapa los murales de ${a.nombre} y ve cómo llegar.`
          : 'Mapa de murales de Hidalgo: encuéntralos, conoce su historia y velos cobrar vida.',
        ruta: a ? `/${a.handle}/mapa` : '/',
      });
    });
  }
}

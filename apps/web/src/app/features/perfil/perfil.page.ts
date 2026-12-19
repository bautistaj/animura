import { Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { imageUrl } from '@animura/shared';
import { SeoService } from '../../core/seo/seo.service';
import type { DatosPerfil } from '../../core/data/resolvers';
import { ObraCard } from '../../shared/ui/obra-card';

/**
 * Ruta /:artista — estructura del portafolio v2:
 * portada, murales, del digital al muro, ilustración, detrás de la firma, ¿tienes una barda?
 */
@Component({
  selector: 'app-perfil-page',
  imports: [ObraCard, RouterLink],
  host: { '[attr.data-tema]': 'datos().artista.tema?.preset', '[style.--acento]': 'datos().artista.tema?.acento' },
  template: `
    @let a = datos().artista;
    <header class="barra">
      <a routerLink="/" class="barra__marca">Animura</a>
      <a [routerLink]="['/', a.handle, 'mapa']">Ver en el mapa</a>
    </header>
    <main class="pagina">
      <section class="portada">
        @if (a.ciudad) { <p class="eyebrow">{{ a.ciudad }}</p> }
        <h1 class="titulo-pagina">{{ a.nombre }}</h1>
        @if (a.bioCorta) { <p class="intro">{{ a.bioCorta }}</p> }
        <div class="acciones">
          @if (a.instagram) {
            <a class="btn btn--primario" [href]="'https://www.instagram.com/' + a.instagram + '/'">Encargar un mural</a>
          }
          @if (datos().murales.length) { <a class="btn" href="#murales">Ver los murales</a> }
        </div>
      </section>

      @if (datos().murales.length) {
        <section id="murales" class="seccion">
          <p class="eyebrow">Obra en la calle</p>
          <h2>Murales</h2>
          <div class="rejilla">
            @for (obra of datos().murales; track obra.slug) {
              <app-obra-card [obra]="obra" [artistas]="datos().artistas" [duenio]="a.handle" />
            }
          </div>
        </section>
      }

      @if (proceso(); as p) {
        <section class="seccion">
          <p class="eyebrow">Cómo trabajo</p>
          <h2>Del digital al muro</h2>
          <ol class="pasos-proceso">
            @for (m of p.media; track m.id; let i = $index) {
              <li>
                <img [src]="img(m.id)" [alt]="m.alt" loading="lazy" />
                <span>Paso {{ i + 1 }} · {{ etiquetaEtapa[m.etapa] }}</span>
              </li>
            }
          </ol>
        </section>
      }

      @if (datos().ilustraciones.length) {
        <section class="seccion">
          <p class="eyebrow">También en digital</p>
          <h2>Ilustración</h2>
          <div class="rejilla">
            @for (obra of datos().ilustraciones; track obra.slug) {
              <app-obra-card [obra]="obra" [artistas]="datos().artistas" [duenio]="a.handle" />
            }
          </div>
        </section>
      }

      @if (a.bioLarga) {
        <section class="seccion firma">
          @if (a.fotoId) { <img [src]="img(a.fotoId)" [alt]="a.nombre" loading="lazy" /> }
          <div>
            <p class="eyebrow">Detrás de la firma</p>
            <p>{{ a.bioLarga }}</p>
          </div>
        </section>
      }

      @if (a.pasosEncargo?.length) {
        <section id="contacto" class="seccion encargo">
          <h2>¿Tienes una barda? La pintamos.</h2>
          <ol>
            @for (paso of a.pasosEncargo; track paso) { <li>{{ paso }}</li> }
          </ol>
          @if (a.instagram) {
            <a class="btn btn--primario" [href]="'https://www.instagram.com/' + a.instagram + '/'">Escríbeme por DM</a>
          }
        </section>
      }
    </main>
    <footer class="pie">
      <span>{{ a.nombre }}@if (a.ciudad) { · {{ a.ciudad }} }</span>
      @if (a.instagram) { <a [href]="'https://www.instagram.com/' + a.instagram + '/'">&#64;{{ a.instagram }}</a> }
      @for (e of a.enlaces ?? []; track e.url) { <a [href]="e.url">{{ e.etiqueta }}</a> }
    </footer>
  `,
})
export class PerfilPage {
  readonly datos = input.required<DatosPerfil>();
  private readonly seo = inject(SeoService);
  protected readonly etiquetaEtapa: Record<string, string> = {
    boceto: 'Boceto digital',
    trazo: 'Trazo en la barda',
    proceso: 'En proceso',
    terminado: 'Muro terminado',
    detalle: 'Detalle',
    artista: 'Muro terminado',
  };

  /** El primer mural que tenga boceto y trazo muestra el proceso completo. */
  protected readonly proceso = computed(() => {
    const obra = this.datos().murales.find((o) => ['boceto', 'trazo'].every((e) => o.media.some((m) => m.etapa === e)));
    if (!obra) return null;
    const orden = ['boceto', 'trazo', 'artista'];
    return { obra, media: orden.map((e) => obra.media.find((m) => m.etapa === e)).filter((m) => !!m) };
  });

  protected img(id: string): string {
    return imageUrl(id, 960);
  }

  constructor() {
    effect(() => {
      const { artista, murales } = this.datos();
      const portada = murales[0]?.media.find((m) => m.esPortada);
      this.seo.aplicar({
        titulo: artista.nombre,
        descripcion: artista.bioCorta ?? `Murales e ilustración de ${artista.nombre}.`,
        ruta: `/${artista.handle}`,
        imagen: artista.fotoId ? imageUrl(artista.fotoId, 1600) : portada ? imageUrl(portada.id, 1600) : undefined,
      });
    });
  }
}

import { Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { imageUrl } from '@animura/shared';
import { SeoService } from '../../core/seo/seo.service';
import type { DatosObra } from '../../core/data/resolvers';

/** Ruta /m/:slug — la página a la que lleva el QR de cada barda. */
@Component({
  selector: 'app-obra-page',
  imports: [RouterLink],
  template: `
    @let o = datos().obra;
    <header class="barra">
      <a routerLink="/" class="barra__marca">Animura</a>
      @if (autorPrincipal(); as a) {
        @if (a.tienePortafolio) { <a [routerLink]="['/', a.handle]">{{ a.nombre }}</a> }
      }
    </header>
    <main class="pagina pagina--obra">
      <img class="obra__portada" [src]="img(portada().id, 1600)" [alt]="portada().alt" fetchpriority="high" />

      <p class="eyebrow">
        {{ o.categoria }}@if (o.ubicacion; as u) { · {{ u.lugar }}, {{ u.municipio }} }
        @if (o.esFotomontaje) { · Fotomontaje }
      </p>
      <h1 class="titulo-pagina">{{ o.titulo }}</h1>
      <p class="autores">
        @for (a of autores(); track a.handle; let ultimo = $last) {
          @if (a.tienePortafolio) { <a [routerLink]="['/', a.handle]">{{ a.nombre }}</a> } @else { {{ a.nombre }} }
          @if (!ultimo) { y }
        }
        @if (o.anio) { · {{ o.anio }} }
      </p>

      @if (o.ar) {
        <a class="btn btn--primario btn--grande" [href]="'/m/' + o.slug + '/vivo'">Verlo cobrar vida</a>
      }

      <div class="acciones">
        @if (comoLlegar(); as url) { <a class="btn" [href]="url">Cómo llegar</a> }
        @if (o.instagramUrl) { <a class="btn" [href]="o.instagramUrl">Verlo en Instagram</a> }
        @if (o.enlaceProceso) { <a class="btn" [href]="o.enlaceProceso">Ver el proceso</a> }
      </div>

      @if (o.cita) { <blockquote class="cita">“{{ o.cita }}”</blockquote> }
      <p class="historia">{{ o.historia }}</p>

      <dl class="ficha">
        @if (o.tema) { <dt>Tema</dt><dd>{{ o.tema }}</dd> }
        @if (o.evento) { <dt>Evento</dt><dd>{{ o.evento }}</dd> }
        @if (o.tecnica) { <dt>Técnica</dt><dd>{{ o.tecnica }}</dd> }
      </dl>

      @if (galeria().length) {
        <section class="seccion">
          <h2>Más fotos</h2>
          <div class="galeria">
            @for (m of galeria(); track m.id) {
              <figure>
                <img [src]="img(m.id, 960)" [alt]="m.alt" loading="lazy" />
              </figure>
            }
          </div>
        </section>
      }

      @if (autorPrincipal()?.pasosEncargo?.length) {
        <section class="seccion encargo">
          <h2>¿Tienes una barda?</h2>
          <p>Murales para negocios, escuelas, festivales y eventos. El boceto va primero, sin compromiso.</p>
          <a class="btn btn--primario" [routerLink]="['/', autorPrincipal()!.handle]" fragment="contacto">Escribir a {{ autorPrincipal()!.nombre }}</a>
        </section>
      }
    </main>
  `,
})
export class ObraPage {
  readonly datos = input.required<DatosObra>();
  private readonly seo = inject(SeoService);

  protected readonly portada = computed(() => this.datos().obra.media.find((m) => m.esPortada) ?? this.datos().obra.media[0]);
  protected readonly galeria = computed(() => this.datos().obra.media.filter((m) => m !== this.portada()));
  protected readonly autores = computed(() =>
    this.datos().obra.autores.map((au) => this.datos().artistas.find((a) => a.handle === au.handle)).filter((a) => !!a),
  );
  protected readonly autorPrincipal = computed(() => this.autores()[0]);
  protected readonly comoLlegar = computed(() => {
    const p = this.datos().obra.ubicacion?.punto;
    if (!p || !this.datos().obra.ubicacion?.publica) return null;
    const [lng, lat] = p.coordinates;
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  });

  protected img(id: string, w: 480 | 960 | 1600): string {
    return imageUrl(id, w);
  }

  constructor() {
    effect(() => {
      const o = this.datos().obra;
      const autores = this.autores().map((a) => a.nombre).join(' y ');
      this.seo.aplicar({
        titulo: `${o.titulo} · ${autores}`,
        descripcion: o.descripcion,
        ruta: `/m/${o.slug}`,
        imagen: imageUrl(this.portada().id, 1600),
      });
    });
  }
}

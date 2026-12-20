import { Component, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { Location } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { imageUrl, type EtapaMedia, type Media } from '@animura/shared';
import { SeoService, absoluta } from '../../core/seo/seo.service';
import { TemaService } from '../../core/tema/tema.service';
import type { DatosObra } from '../../core/data/resolvers';
import { Icono } from '../../shared/ui/icono';
import { Lightbox } from '../../shared/ui/lightbox';
import { ETIQUETA_ETAPA, instagramUrl, lugarYMunicipio, portadaDe, unirNombres } from '../../shared/texto';

const ORDEN_ETAPAS: EtapaMedia[] = ['boceto', 'trazo', 'proceso', 'artista', 'terminado', 'detalle'];

/** Ruta /m/:slug — la página a la que lleva el QR de cada barda (lienzo, artboard 02). */
@Component({
  selector: 'app-obra-page',
  imports: [RouterLink, Icono, Lightbox],
  template: `
    @let o = datos().obra;
    @let p = portada();
    <figure class="f-foto">
      <button type="button" class="f-foto__abrir" (click)="ver(p)">
        <img [src]="img(p.id, 960)" [srcset]="srcset(p.id)" sizes="(min-width: 760px) 1180px, 100vw" [alt]="p.alt" fetchpriority="high" />
      </button>
      <a class="f-flotante f-flotante--izq" [routerLink]="volverA().ruta" [attr.aria-label]="volverA().etiqueta" (click)="volver($event)"><app-icono nombre="volver" /></a>
      <button type="button" class="f-flotante f-flotante--der" aria-label="Compartir" (click)="compartir()"><app-icono nombre="compartir" /></button>
      @if (aviso()) { <span class="f-aviso" role="status">{{ aviso() }}</span> }
    </figure>

    <main class="f-cuerpo">
      <div class="f-titulo">
        <p class="kicker">
          {{ o.categoria }}@if (o.ubicacion; as u) { · {{ lugar(u) }} }@if (o.esFotomontaje) { · Fotomontaje }
        </p>
        <h1>{{ o.titulo }}</h1>
        <div class="f-autores">
          @for (a of autores(); track a.handle) {
            @if (a.tienePortafolio) {
              <a class="f-autor" [routerLink]="['/', a.handle]">
                @if (a.fotoId) { <img [src]="img(a.fotoId, 480)" alt="" /> } @else { <span class="f-autor__inicial" aria-hidden="true">{{ a.nombre.charAt(0) }}</span> }
                <span>{{ a.nombre }}</span>
              </a>
            } @else {
              <span class="f-autor"><span class="f-autor__inicial" aria-hidden="true">{{ a.nombre.charAt(0) }}</span><span>{{ a.nombre }}</span></span>
            }
          }
          @if (o.anio) { <span class="f-anio">{{ o.anio }}</span> }
        </div>
      </div>

      @if (o.ar) {
        <a class="btn-vivo" [href]="'/m/' + o.slug + '/vivo'"><app-icono nombre="vivo" [tamano]="26" /> Verlo cobrar vida</a>
      }

      <div class="f-acciones">
        @if (comoLlegar(); as url) {
          <a class="btn btn--contorno btn--chico" [href]="url" target="_blank" rel="noopener"><app-icono nombre="llegar" /> Cómo llegar</a>
        }
        @if (principal()?.instagram; as ig) {
          <a class="btn btn--contorno btn--chico" [href]="ig_(ig)" target="_blank" rel="noopener"><app-icono nombre="instagram" /> Seguir &#64;{{ ig }}</a>
        }
      </div>

      <section class="f-bloque" aria-labelledby="t-historia">
        <h2 id="t-historia">La historia</h2>
        @if (o.cita) { <blockquote class="f-cita">“{{ o.cita }}”</blockquote> }
        <p class="f-historia">{{ o.historia }}</p>
        @if (o.tema || o.evento || o.tecnica) {
          <dl class="f-datos">
            @if (o.tema) { <dt>Tema</dt><dd>{{ o.tema }}</dd> }
            @if (o.evento) { <dt>Evento</dt><dd>{{ o.evento }}</dd> }
            @if (o.tecnica) { <dt>Técnica</dt><dd>{{ o.tecnica }}</dd> }
          </dl>
        }
        @if (o.enlaceProceso) {
          <a class="f-mas f-mas--izq" [href]="o.enlaceProceso" target="_blank" rel="noopener">Ver el proceso en video ↗</a>
        } @else if (o.instagramUrl) {
          <a class="f-mas f-mas--izq" [href]="o.instagramUrl" target="_blank" rel="noopener">Verlo en Instagram ↗</a>
        }
      </section>

      @if (fotos().length) {
        <section class="f-bloque" aria-labelledby="t-fotos">
          <h2 id="t-fotos">{{ hayProceso() ? 'Del boceto al muro' : 'Más fotos' }}</h2>
          <ul class="f-fotos" role="list">
            @for (m of fotos(); track m.id) {
              <li>
                <button type="button" (click)="ver(m)"><img [src]="img(m.id, 480)" [alt]="m.alt" loading="lazy" /></button>
                <span>{{ etiqueta[m.etapa] }}</span>
              </li>
            }
          </ul>
        </section>
      }

      @if (principal(); as a) {
        @if (a.tienePortafolio && a.pasosEncargo?.length) {
          <section class="f-encargo" aria-labelledby="t-encargo">
            <h2 id="t-encargo">¿Tienes una barda?</h2>
            <p>Murales para negocios, escuelas, festivales y eventos. El boceto va primero, sin compromiso.</p>
            <a class="btn btn--acento" [routerLink]="['/', a.handle]" fragment="contacto">Escribir a {{ a.nombre }}</a>
          </section>
        }
      }

      @if (o.ubicacion?.punto) {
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
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  /** Sin historial dentro del sitio (se entró por el QR o un enlace), volver lleva al portafolio del artista. */
  protected readonly volverA = computed(() => {
    const a = this.principal();
    return a?.tienePortafolio
      ? { ruta: ['/', a.handle], etiqueta: `Ir al portafolio de ${a.nombre}` }
      : { ruta: ['/'], etiqueta: 'Ir al mapa de murales' };
  });

  /** Si se llegó navegando dentro de Animura, regresa a esa página (perfil, mapa del artista…). */
  protected volver(e: MouseEvent): void {
    if (this.router.lastSuccessfulNavigation()?.previousNavigation) {
      e.preventDefault();
      this.location.back();
    }
  }

  protected readonly etiqueta = ETIQUETA_ETAPA;
  protected readonly ig_ = instagramUrl;
  protected readonly lugar = lugarYMunicipio;
  protected readonly aviso = signal('');

  protected readonly portada = computed(() => portadaDe(this.datos().obra));
  protected readonly fotos = computed(() =>
    this.datos()
      .obra.media.filter((m) => m !== this.portada())
      .sort((a, b) => ORDEN_ETAPAS.indexOf(a.etapa) - ORDEN_ETAPAS.indexOf(b.etapa)),
  );
  protected readonly hayProceso = computed(() => this.fotos().some((m) => m.etapa === 'boceto' || m.etapa === 'trazo'));
  protected readonly autores = computed(() =>
    this.datos().obra.autores.map((au) => this.datos().artistas.find((a) => a.handle === au.handle)).filter((a) => !!a),
  );
  /** El primer autor con portafolio: su tema pinta la ficha y su contacto va en "¿Tienes una barda?". */
  protected readonly principal = computed(() => this.autores().find((a) => a.tienePortafolio) ?? this.autores()[0]);
  protected readonly comoLlegar = computed(() => {
    const u = this.datos().obra.ubicacion;
    if (!u?.punto || !u.publica) return null;
    const [lng, lat] = u.punto.coordinates;
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  });

  protected img(id: string, w: 480 | 960 | 1600): string {
    return imageUrl(id, w);
  }

  protected srcset(id: string): string {
    return `${imageUrl(id, 480)} 480w, ${imageUrl(id, 960)} 960w, ${imageUrl(id, 1600)} 1600w`;
  }

  protected ver(m: Media): void {
    this.lightbox().abrir({ src: imageUrl(m.id, 1600), alt: m.alt, pie: `${this.datos().obra.titulo} — ${this.etiqueta[m.etapa]}` });
  }

  /** Se llama desde un click: solo corre en el navegador. */
  protected async compartir(): Promise<void> {
    const o = this.datos().obra;
    const url = absoluta(`/m/${o.slug}`);
    try {
      if (navigator.share) {
        await navigator.share({ title: o.titulo, text: o.descripcion, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      this.avisar('Enlace copiado');
    } catch (e) {
      if ((e as DOMException)?.name !== 'AbortError') this.avisar('No se pudo compartir');
    }
  }

  private avisar(texto: string): void {
    this.aviso.set(texto);
    setTimeout(() => this.aviso.set(''), 2200);
  }

  constructor() {
    effect(() => {
      const o = this.datos().obra;
      const principal = this.principal();
      this.tema.aplicar(principal?.tienePortafolio ? principal : null);
      const nombres = this.autores().map((a) => a.nombre);
      this.seo.aplicar({
        titulo: `${o.titulo} · ${unirNombres(nombres)}`,
        descripcion: o.descripcion,
        ruta: `/m/${o.slug}`,
        imagen: imageUrl(this.portada().id, 1600),
      });
    });
  }
}

import { Component, computed, effect, inject, input, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { imageUrl, type Media, type Obra } from '@animura/shared';
import { SeoService } from '../../core/seo/seo.service';
import { TemaService } from '../../core/tema/tema.service';
import type { DatosPerfil } from '../../core/data/resolvers';
import { Icono } from '../../shared/ui/icono';
import { Lightbox } from '../../shared/ui/lightbox';
import {
  PASOS_PROCESO,
  coautores,
  instagramUrl,
  lugarYMunicipio,
  numeroEnLetra,
  partirNombre,
  portadaDe,
  unirNombres,
} from '../../shared/texto';

/**
 * Ruta /:artista — composición del portafolio v2 (portada, cinta, murales, del digital al muro,
 * ilustración, detrás de la firma, ¿tienes una barda?, pie) con el tema del artista.
 */
@Component({
  selector: 'app-perfil-page',
  imports: [RouterLink, Icono, Lightbox],
  template: `
    @let a = datos().artista;
    @let ig = a.instagram ? ig_(a.instagram) : null;
    <div class="perfil">
      <header class="p-barra">
        <div class="wrap">
          <a class="marca" href="#inicio">{{ nombre()[0] }} <em>{{ nombre()[1] }}</em></a>
          <nav aria-label="Secciones">
            @if (datos().murales.length) { <a href="#murales">Murales</a> }
            @if (proceso()) { <a href="#proceso" class="solo-grande">Proceso</a> }
            @if (datos().ilustraciones.length) { <a href="#ilustracion" class="solo-grande">Ilustración</a> }
            @if (hayMapa()) { <a [routerLink]="['/', a.handle, 'mapa']">Mapa</a> }
            @if (a.pasosEncargo?.length) { <a href="#contacto">Contacto</a> }
          </nav>
        </div>
      </header>

      <main>
        <div class="p-portada" id="inicio">
          <div class="wrap">
            <div>
              @if (a.ciudad) { <p class="kicker">{{ a.ciudad }}</p> }
              <h1>{{ nombre()[0] }} <span class="acentuado">{{ nombre()[1] }}</span></h1>
              @if (lema(); as l) {
                <p class="p-portada__lema">{{ l[0] }}</p>
                @if (l[1]) { <p class="p-portada__sub">{{ l[1] }}</p> }
              }
              <div class="fila-botones">
                @if (ig) { <a class="btn btn--acento" [href]="ig" target="_blank" rel="noopener">Encargar un mural</a> }
                @if (datos().murales.length) { <a class="btn btn--fantasma" href="#murales">Ver los murales</a> }
              </div>
            </div>
            @if (destacada(); as d) {
              <figure class="p-portada__foto">
                <a [routerLink]="['/m', d.slug]">
                  <img [src]="img(portada(d).id, 960)" [srcset]="srcset(portada(d).id)" sizes="(min-width: 860px) 45vw, 92vw"
                    [alt]="portada(d).alt" fetchpriority="high" />
                </a>
                <figcaption><span class="chip">@if (d.ubicacion; as u) { <b>{{ u.municipio }}</b> · } {{ d.titulo }}</span></figcaption>
              </figure>
            }
          </div>
        </div>

        @if (cinta().length) {
          <div class="p-cinta" aria-hidden="true">
            <div class="p-cinta__pista">
              <span>{{ cinta() }}</span><span>{{ cinta() }}</span>
            </div>
          </div>
        }

        @if (datos().murales.length) {
          <section class="p-seccion" id="murales" aria-labelledby="t-murales">
            <div class="wrap">
              <div class="p-cabeza">
                <div>
                  <p class="kicker">Obra en la calle</p>
                  <h2 id="t-murales">Murales</h2>
                </div>
                <p>{{ resumenMurales() }} Toca una foto para verla en grande.</p>
              </div>

              @for (o of datos().murales; track o.slug; let i = $index) {
                @let p = portada(o);
                <article class="p-mural" [class.p-mural--invertido]="i % 2 === 1">
                  <figure class="p-mural__media">
                    <button type="button" (click)="ver(p, o.titulo + (o.ubicacion ? ' — ' + lugar(o.ubicacion) : ''))">
                      <img [src]="img(p.id, 960)" [srcset]="srcset(p.id)" sizes="(min-width: 860px) 60vw, 92vw" [alt]="p.alt" loading="lazy" />
                    </button>
                    <span class="chip chip--acento p-mural__num">{{ num(i) }} · {{ o.categoria }}</span>
                    @if (detalles(o).length) {
                      <div class="p-mural__detalles">
                        @for (m of detalles(o); track m.id) {
                          <button type="button" (click)="ver(m, o.titulo + ' — ' + m.alt)">
                            <img [src]="img(m.id, 480)" [alt]="m.alt" loading="lazy" />
                          </button>
                        }
                      </div>
                    }
                  </figure>
                  <div>
                    <h3><a [routerLink]="['/m', o.slug]">{{ o.titulo }}</a></h3>
                    @if (o.ubicacion; as u) { <p class="p-mural__lugar">{{ lugar(u) }}, {{ u.estado }}</p> }
                    @if (o.cita) { <blockquote>“{{ o.cita }}”</blockquote> }
                    <p class="p-mural__texto">{{ o.historia }}</p>
                    <ul class="p-meta">
                      @if (o.tema) { <li><b>Tema</b><span>{{ o.tema }}</span></li> }
                      @if (o.evento) { <li><b>Evento</b><span>{{ o.evento }}</span></li> }
                      @if (conQuien(o); as c) { <li><b>Pintado con</b><span>{{ c }}</span></li> }
                      @if (o.ar) { <li><b>Animura</b><span>Cobra vida con el celular frente a la barda</span></li> }
                    </ul>
                    <div class="fila-botones">
                      <a class="btn btn--contorno btn--chico" [routerLink]="['/m', o.slug]">
                        @if (o.ar) { <app-icono nombre="vivo" /> } Ver la ficha
                      </a>
                      @if (o.enlaceProceso) {
                        <a class="btn btn--contorno btn--chico" [href]="o.enlaceProceso" target="_blank" rel="noopener">Ver el proceso <app-icono nombre="externo" [tamano]="16" /></a>
                      } @else if (o.instagramUrl) {
                        <a class="btn btn--contorno btn--chico" [href]="o.instagramUrl" target="_blank" rel="noopener">Instagram <app-icono nombre="externo" [tamano]="16" /></a>
                      }
                    </div>
                  </div>
                </article>
              }
            </div>
          </section>
        }

        @if (proceso(); as pr) {
          <section class="p-seccion p-proceso" id="proceso" aria-labelledby="t-proceso">
            <div class="wrap">
              <div class="p-cabeza">
                <div>
                  <p class="kicker">Cómo trabajo</p>
                  <h2 id="t-proceso">Del digital al muro</h2>
                </div>
                <p>Así nació «{{ pr.obra.titulo }}», y así nace cada encargo: primero se dibuja, luego se pinta.</p>
              </div>
              <ol class="p-pasos">
                @for (paso of pr.pasos; track paso.titulo; let i = $index) {
                  <li class="p-paso">
                    <img [src]="img(paso.media.id, 960)" [alt]="paso.media.alt" loading="lazy" />
                    <div>
                      <span class="n">PASO {{ i + 1 }}</span>
                      <h3>{{ paso.titulo }}</h3>
                      <p>{{ paso.texto }}</p>
                    </div>
                  </li>
                }
              </ol>
            </div>
          </section>
        }

        @if (datos().ilustraciones.length) {
          <section class="p-seccion" id="ilustracion" aria-labelledby="t-ilus">
            <div class="wrap">
              <div class="p-cabeza">
                <div>
                  <p class="kicker">También en digital</p>
                  <h2 id="t-ilus">Ilustración</h2>
                </div>
                <p>Ilustraciones de eventos y personajes. Cada una puede quedarse en digital… o saltar a una barda.</p>
              </div>
              <ul class="p-ilus" role="list">
                @for (o of datos().ilustraciones; track o.slug) {
                  <li>
                    <a [routerLink]="['/m', o.slug]">
                      <img [src]="img(portada(o).id, 960)" [srcset]="srcset(portada(o).id)" sizes="(min-width: 860px) 30vw, 92vw"
                        [alt]="portada(o).alt" loading="lazy" />
                      <div>
                        @if (o.esFotomontaje) { <span class="chip chip--banda">Fotomontaje</span> }
                        <h3>{{ o.titulo }}</h3>
                        <p>{{ o.descripcion }}@if (conQuien(o); as c) { Con {{ c }}. }</p>
                      </div>
                    </a>
                  </li>
                }
              </ul>
            </div>
          </section>
        }

        @if (a.bioLarga) {
          <section class="p-seccion" aria-labelledby="t-firma">
            <div class="wrap p-firma" [class.p-firma--sin-foto]="!a.fotoId">
              @if (a.fotoId) { <img [src]="img(a.fotoId, 960)" [alt]="a.nombre" loading="lazy" /> }
              <div>
                <p class="kicker">Detrás de la firma</p>
                <h2 id="t-firma">{{ a.nombre }}</h2>
                @for (parrafo of bio(); track $index) { <p>{{ parrafo }}</p> }
                @if (ig) {
                  <div class="fila-botones">
                    <a class="btn btn--oscuro" [href]="ig" target="_blank" rel="noopener"><app-icono nombre="instagram" /> &#64;{{ a.instagram }}</a>
                  </div>
                }
              </div>
            </div>
          </section>
        }

        @if (a.pasosEncargo?.length) {
          <section class="p-seccion p-encargo" id="contacto" aria-labelledby="t-encargo">
            <div class="wrap">
              <div>
                <h2 id="t-encargo">¿Tienes una barda? La pintamos.</h2>
                <p>Para negocios, escuelas, festivales y eventos. El boceto va primero en digital, sin compromiso de pintar hasta que te guste.</p>
                @if (ig) { <a class="btn btn--oscuro" [href]="ig" target="_blank" rel="noopener">Escríbeme por DM</a> }
              </div>
              <ol class="p-como">
                @for (paso of a.pasosEncargo; track paso; let i = $index) {
                  <li><span class="n">{{ i + 1 }}</span> {{ paso }}</li>
                }
              </ol>
            </div>
          </section>
        }
      </main>

      <footer class="p-pie">
        <div class="wrap">
          <div>
            <a class="marca" href="#inicio">{{ nombre()[0] }} <em>{{ nombre()[1] }}</em></a>
            <p>{{ oficio() }}@if (a.ciudad) { · {{ a.ciudad }} }</p>
          </div>
          <nav aria-label="Enlaces">
            @if (ig) { <a [href]="ig" target="_blank" rel="noopener">Instagram &#64;{{ a.instagram }}</a> }
            @for (e of a.enlaces ?? []; track e.url) { <a [href]="e.url" target="_blank" rel="noopener">{{ e.etiqueta }}</a> }
            <a routerLink="/">Mapa de murales · Animura</a>
          </nav>
        </div>
      </footer>

      @if (ig && a.pasosEncargo?.length) {
        <div class="p-cta-fijo">
          <a class="btn btn--acento" [href]="ig" target="_blank" rel="noopener">Encargar un mural por DM</a>
        </div>
      }
    </div>
    <app-lightbox />
  `,
})
export class PerfilPage {
  readonly datos = input.required<DatosPerfil>();
  private readonly seo = inject(SeoService);
  private readonly tema = inject(TemaService);
  private readonly lightbox = viewChild.required(Lightbox);

  protected readonly portada = portadaDe;
  protected readonly ig_ = instagramUrl;
  protected readonly lugar = lugarYMunicipio;
  protected readonly nombre = computed(() => partirNombre(this.datos().artista.nombre));

  /** Obra de la portada: la destacada del artista o su primer mural. */
  protected readonly destacada = computed(() => {
    const { artista, murales, ilustraciones } = this.datos();
    return [...murales, ...ilustraciones].find((o) => o.slug === artista.destacada) ?? murales[0] ?? ilustraciones[0];
  });

  /** bioCorta: la primera oración es el lema; el resto, el texto de apoyo. */
  protected readonly lema = computed<[string, string] | null>(() => {
    const bio = this.datos().artista.bioCorta?.trim();
    if (!bio) return null;
    const corte = bio.indexOf('. ');
    return corte < 0 ? [bio, ''] : [bio.slice(0, corte + 1), bio.slice(corte + 2)];
  });

  protected readonly bio = computed(() => (this.datos().artista.bioLarga ?? '').split(/\n{2,}/).filter(Boolean));

  protected readonly categorias = computed(() => [
    ...new Set([...this.datos().murales, ...this.datos().ilustraciones].map((o) => o.categoria)),
  ]);

  protected readonly cinta = computed(() =>
    this.categorias().length ? [...this.categorias(), 'Del digital al muro'].join(' ✦ ') + ' ✦ ' : '',
  );

  protected readonly resumenMurales = computed(() => {
    const m = this.datos().murales;
    const temas = unirNombres([...new Set(m.map((o) => o.categoria.toLowerCase()))]);
    const n = numeroEnLetra(m.length);
    return m.length === 1 ? `Un mural en la calle: ${temas}.` : `${n} murales en la calle: ${temas}.`;
  });

  protected readonly oficio = computed(() => {
    const { murales, ilustraciones } = this.datos();
    return murales.length && ilustraciones.length ? 'Murales e ilustración' : murales.length ? 'Murales' : 'Ilustración';
  });

  protected readonly hayMapa = computed(() => this.datos().murales.some((o) => o.ubicacion?.punto && o.ubicacion.publica));

  /** El primer mural que tenga boceto y trazo muestra el proceso completo. */
  protected readonly proceso = computed(() => {
    for (const obra of this.datos().murales) {
      const pasos = PASOS_PROCESO.map((paso) => {
        const media = paso.etapas.map((e) => obra.media.find((m) => m.etapa === e)).find((m) => !!m);
        return media ? { ...paso, media } : null;
      });
      if (pasos.every((p) => !!p)) return { obra, pasos };
    }
    return null;
  });

  protected detalles(o: Obra): Media[] {
    return o.media.filter((m) => m.etapa === 'detalle').slice(0, 3);
  }

  protected conQuien(o: Obra): string {
    return unirNombres(
      coautores(o, this.datos().artistas, this.datos().artista.handle).map((c) =>
        c.instagram ? `${c.nombre} · @${c.instagram}` : c.nombre,
      ),
    );
  }

  protected num(i: number): string {
    return String(i + 1).padStart(2, '0');
  }

  protected img(id: string, w: 480 | 960 | 1600): string {
    return imageUrl(id, w);
  }

  protected srcset(id: string): string {
    return `${imageUrl(id, 480)} 480w, ${imageUrl(id, 960)} 960w, ${imageUrl(id, 1600)} 1600w`;
  }

  protected ver(m: Media, pie: string): void {
    this.lightbox().abrir({ src: imageUrl(m.id, 1600), alt: m.alt, pie });
  }

  constructor() {
    effect(() => {
      const { artista } = this.datos();
      const portada = this.destacada();
      this.tema.aplicar(artista);
      this.seo.aplicar({
        titulo: artista.nombre,
        descripcion: artista.bioCorta ?? `Murales e ilustración de ${artista.nombre}.`,
        ruta: `/${artista.handle}`,
        imagen: portada ? imageUrl(portadaDe(portada).id, 1600) : artista.fotoId ? imageUrl(artista.fotoId, 1600) : undefined,
      });
    });
  }
}

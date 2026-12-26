import { Component, DestroyRef, ElementRef, afterNextRender, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { imageUrl, type Obra } from '@animura/shared';
import { SeoService } from '../../core/seo/seo.service';
import { TemaService } from '../../core/tema/tema.service';
import type { DatosPerfil } from '../../core/data/resolvers';
import { Icono } from '../../shared/ui/icono';
import { ModoToggle } from '../../shared/ui/modo-toggle';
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
 * Ruta /:artista — portafolio minimalista (lienzo "Portafolio minimalista").
 * La estructura es la misma para todos los artistas; colores, acento y tipografía
 * salen de su tema (artistas.json → tema) vía TemaService. Cada sección se oculta si no hay datos.
 */
@Component({
  selector: 'app-perfil-page',
  imports: [RouterLink, Icono, ModoToggle],
  template: `
    @let a = datos().artista;
    @let ig = a.instagram ? ig_(a.instagram) : null;
    <div class="perfil">
      <div class="p-animura">
        <div class="wrap">
          <a routerLink="/" class="p-animura__marca">Animura <span>Beta</span></a>
          <nav aria-label="Animura">
            <a routerLink="/">Mapa<span class="solo-grande"> de murales</span></a>
            @if (otros().length) { <a href="#artistas" class="solo-grande">Artistas</a> }
            <a [href]="unirseUrl" target="_blank" rel="noopener">Soy artista</a>
            <app-modo-toggle />
          </nav>
        </div>
      </div>

      <header class="p-barra">
        <div class="wrap">
          <a class="marca" href="#inicio">{{ nombre()[0] }} <em>{{ nombre()[1] }}</em></a>
          <nav aria-label="Secciones">
            @if (datos().murales.length) { <a href="#murales">Murales</a> }
            @if (proceso()) { <a href="#proceso" class="solo-grande">Proceso</a> }
            @if (hayContacto()) { <a href="#contacto" class="solo-grande">Contacto</a> }
            @if (hayContacto()) { <a class="btn btn--acento btn--chico" href="#contacto">Encargar un mural</a> }
          </nav>
        </div>
      </header>

      <main>
        <section class="p-portada" id="inicio" aria-labelledby="t-portada">
          <div class="wrap">
            @if (a.ciudad) { <p class="p-kicker">{{ oficio() }} · {{ a.ciudad }}</p> }
            <h1 id="t-portada">{{ frase() }}</h1>
            @if (subtitulo()) { <p class="p-portada__sub">{{ subtitulo() }}</p> }
          </div>
          @if (destacada(); as d) {
            <figure class="p-portada__foto">
              <a [routerLink]="['/m', d.slug]">
                <img [src]="img(portada(d).id, 1600)" [srcset]="srcset(portada(d).id)" sizes="100vw" [alt]="portada(d).alt" fetchpriority="high" />
              </a>
              <figcaption class="wrap">
                <span><b>{{ d.titulo }}</b>@if (d.ubicacion; as u) { · {{ lugar(u) }} }</span>
                @if (d.ar) { <a class="p-link" [href]="'/m/' + d.slug + '/vivo'"><app-icono nombre="vivo" [tamano]="18" /> Verla cobrar vida</a> }
              </figcaption>
            </figure>
          }
        </section>

        @if (confianza().length) {
          <div class="wrap p-confianza" aria-label="Trayectoria">
            @for (c of confianza(); track c; let ultimo = $last) { <span>{{ c }}</span>@if (!ultimo) { <span class="sep" aria-hidden="true">·</span> } }
          </div>
        }

        @if (datos().murales.length) {
          <section class="p-seccion" id="murales" aria-labelledby="t-murales">
            <div class="wrap">
              <div class="p-cabeza">
                <h2 id="t-murales">Murales</h2>
                <p>{{ resumenMurales() }}</p>
              </div>
              <div class="p-murales">
                @for (o of datos().murales; track o.slug; let i = $index, n = $count) {
                  @let p = portada(o);
                  @let ancho = i === 0 || (i === n - 1 && n % 2 === 0);
                  <article class="p-mural" [class.p-mural--ancho]="ancho">
                    <a [routerLink]="['/m', o.slug]">
                      <img [src]="img(p.id, ancho ? 1600 : 960)" [srcset]="srcset(p.id)"
                        [attr.sizes]="ancho ? '(min-width: 1220px) 1180px, 92vw' : '(min-width: 860px) 580px, 92vw'" [alt]="p.alt" loading="lazy" />
                      <h3>{{ o.titulo }}</h3>
                    </a>
                    <p>
                      @if (o.ubicacion; as u) { {{ lugar(u) }}, {{ u.estado }} }
                      @if (o.autores.length > 1) { · con {{ creditos(o, false) }} }
                      @if (o.ar) { · <a class="p-link" [href]="'/m/' + o.slug + '/vivo'">cobra vida</a> }
                    </p>
                  </article>
                }
              </div>
            </div>
          </section>
        }

        @if (hayMapa()) {
          <section class="wrap p-mapa" aria-labelledby="t-mapa">
            <app-icono nombre="mapa" [tamano]="28" />
            <div>
              <h2 id="t-mapa">{{ resumenMapa() }}</h2>
              <p>Ve en el mapa dónde está cada barda y cómo llegar.</p>
            </div>
            <a class="btn btn--contorno btn--chico" [routerLink]="['/', a.handle, 'mapa']">Abrir el mapa</a>
          </section>
        }

        @if (proceso(); as pr) {
          <section class="p-seccion" id="proceso" aria-labelledby="t-proceso">
            <div class="wrap">
              <div class="p-cabeza">
                <h2 id="t-proceso">Del digital al muro</h2>
                <p>Así nació «{{ pr.obra.titulo }}», y así nace cada encargo: primero se dibuja, luego se pinta.</p>
              </div>
              <ol class="p-pasos">
                @for (paso of pr.pasos; track paso.titulo; let i = $index) {
                  <li>
                    <img [src]="img(paso.media.id, 960)" [alt]="paso.media.alt" loading="lazy" />
                    <h3><span>{{ i + 1 }}</span> {{ paso.titulo }}</h3>
                    <p>{{ paso.texto }}</p>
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
                <h2 id="t-ilus">Ilustración</h2>
                <p>Cada ilustración puede quedarse en digital… o saltar a una barda.</p>
              </div>
              <ul class="p-ilus" role="list">
                @for (o of datos().ilustraciones; track o.slug) {
                  <li>
                    <a [routerLink]="['/m', o.slug]">
                      <img [src]="img(portada(o).id, 960)" [srcset]="srcset(portada(o).id)" sizes="(min-width: 860px) 30vw, 92vw" [alt]="portada(o).alt" loading="lazy" />
                      <h3>{{ o.titulo }}</h3>
                    </a>
                    <p>{{ o.descripcion }}</p>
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
                <h2 id="t-firma">Detrás de la firma</h2>
                @for (parrafo of bio(); track $index) { <p>{{ parrafo }}</p> }
                @if (ig) { <a class="p-link" [href]="ig" target="_blank" rel="noopener">&#64;{{ a.instagram }} en Instagram</a> }
              </div>
            </div>
          </section>
        }

        @if (hayContacto()) {
          <section class="p-seccion p-contacto" id="contacto" aria-labelledby="t-contacto">
            <div class="wrap">
              <div>
                <h2 id="t-contacto">¿Tienes una barda?</h2>
                <p>Para negocios, escuelas, festivales y municipios. El boceto va primero en digital, sin compromiso hasta que te guste.</p>
                <div class="fila-botones">
                  @if (contacto(); as c) { <a class="btn btn--acento" [href]="c.url" target="_blank" rel="noopener">{{ c.etiqueta }}</a> }
                  @if (a.dossierUrl) { <a class="btn btn--contorno" [href]="a.dossierUrl" target="_blank" rel="noopener">Descargar presentación (PDF)</a> }
                </div>
                <ul class="p-canales" role="list">
                  @if (a.email) { <li><a [href]="'mailto:' + a.email">{{ a.email }}</a></li> }
                  @if (contacto()?.alterno; as alt) { <li><a [href]="alt.url" target="_blank" rel="noopener">{{ alt.etiqueta }}</a></li> }
                </ul>
              </div>
              @if (a.pasosEncargo?.length) {
                <ol class="p-como">
                  @for (paso of a.pasosEncargo; track paso; let i = $index) { <li><span>{{ i + 1 }}</span> {{ paso }}</li> }
                </ol>
              }
            </div>
          </section>
        }

        <section class="p-seccion p-comunidad" id="artistas" aria-labelledby="t-comunidad">
          <div class="wrap">
            <div class="p-cabeza">
              <h2 id="t-comunidad">Más artistas en Animura</h2>
              <p>Animura es un mapa de murales hecho por artistas. Estamos en beta y sumando artistas poco a poco.</p>
            </div>
            <ul class="p-otros" role="list">
              @for (o of otros(); track o.handle) {
                <li><a [routerLink]="['/', o.handle]"><b>{{ o.nombre }}</b>@if (o.ciudad) { <span>{{ o.ciudad }}</span> }</a></li>
              }
            </ul>
            <a class="p-link" [href]="unirseUrl" target="_blank" rel="noopener">Quiero unirme a la beta →</a>
          </div>
        </section>
      </main>

      <footer class="p-pie">
        <div class="wrap">
          <p><b>{{ a.nombre }}</b> · {{ oficio() }}@if (a.ciudad) { · {{ a.ciudad }} }</p>
          <nav aria-label="Enlaces">
            @if (ig) { <a [href]="ig" target="_blank" rel="noopener">Instagram</a> }
            @for (e of a.enlaces ?? []; track e.url) { <a [href]="e.url" target="_blank" rel="noopener">{{ e.etiqueta }}</a> }
            <a routerLink="/">Hecho con Animura</a>
          </nav>
        </div>
      </footer>

      @if (hayContacto()) {
        <div class="p-cta-fijo" [class.p-cta-fijo--oculto]="contactoVisible()" [attr.inert]="contactoVisible() ? '' : null">
          <a class="btn btn--acento" href="#contacto">Encargar un mural</a>
        </div>
      }
    </div>
  `,
})
export class PerfilPage {
  readonly datos = input.required<DatosPerfil>();
  private readonly seo = inject(SeoService);
  private readonly tema = inject(TemaService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** En el celular, el botón fijo de encargar se esconde cuando la sección de contacto ya está a la vista. */
  protected readonly contactoVisible = signal(false);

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

  /** Contacto de la beta de Animura (mientras no exista el registro con Instagram). */
  protected readonly unirseUrl = 'https://ig.me/m/btaj_mx';

  protected readonly frase = computed(() => this.datos().artista.frase ?? this.lema()?.[0] ?? this.datos().artista.nombre);
  protected readonly subtitulo = computed(() => (this.datos().artista.frase ? '' : (this.lema()?.[1] ?? '')));

  /** Una sola línea de credibilidad: reconocimientos, eventos y alcance. */
  protected readonly confianza = computed(() => {
    const m = this.datos().murales.length;
    const mun = this.municipios().length;
    const alcance = m && mun ? [`${m} ${m === 1 ? 'mural' : 'murales'} en ${mun} ${mun === 1 ? 'municipio' : 'municipios'}`] : [];
    return [...(this.datos().artista.reconocimientos ?? []), ...this.eventos(), ...alcance];
  });

  protected readonly resumenMapa = computed(() => {
    const n = this.municipios().length;
    return n > 1 ? `${numeroEnLetra(n)} municipios, un mapa` : 'Encuéntralos en el mapa';
  });

  /** Otros artistas con portafolio: la puerta a la comunidad. */
  protected readonly otros = computed(() =>
    this.datos().artistas.filter((x) => x.tienePortafolio && x.handle !== this.datos().artista.handle),
  );

  protected readonly hayContacto = computed(() => {
    const a = this.datos().artista;
    return !!(a.whatsapp || a.email || a.instagram || a.pasosEncargo?.length);
  });

  protected readonly bio = computed(() => (this.datos().artista.bioLarga ?? '').split(/\n{2,}/).filter(Boolean));

  protected readonly resumenMurales = computed(() => {
    const m = this.datos().murales;
    const temas = unirNombres([...new Set(m.map((o) => o.categoria.toLowerCase()))]);
    const n = numeroEnLetra(m.length);
    return m.length === 1 ? `Un mural en la calle: ${temas}.` : `${n} murales en la calle: ${temas}. Toca uno para ver su historia.`;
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

  /**
   * Cómo pedir un mural: WhatsApp con mensaje listo si el artista tiene número;
   * si no, el DM de Instagram directo (ig.me/m), no el perfil.
   */
  protected readonly contacto = computed(() => {
    const a = this.datos().artista;
    const dm = a.instagram ? { url: `https://ig.me/m/${a.instagram}`, etiqueta: 'Escríbeme por DM', canal: 'DM' } : null;
    if (a.whatsapp) {
      const texto = encodeURIComponent(`Hola ${a.nombre}, vi tu portafolio en Animura y me interesa un mural.`);
      const wa = { url: `https://wa.me/${a.whatsapp}?text=${texto}`, etiqueta: 'Escríbeme por WhatsApp', canal: 'WhatsApp' };
      return { ...wa, alterno: dm };
    }
    return dm ? { ...dm, alterno: null } : null;
  });

  /** Prueba social: eventos y municipios donde ha pintado, sacados de las fichas. */
  protected readonly eventos = computed(() => [
    ...new Set([...this.datos().murales, ...this.datos().ilustraciones].map((o) => o.evento).filter((e): e is string => !!e)),
  ]);
  protected readonly municipios = computed(() => [
    ...new Set(this.datos().murales.map((o) => o.ubicacion?.municipio).filter((m): m is string => !!m)),
  ]);
  protected readonly unir = unirNombres;

  /** Créditos iguales en todo el sitio: 'BTAJ MX y Eva (@bta.eva)'. Sin el dueño si `conDuenio` es false. */
  protected creditos(o: Obra, conDuenio = true): string {
    const duenio = conDuenio ? undefined : this.datos().artista.handle;
    return unirNombres(
      coautores(o, this.datos().artistas, duenio).map((c) =>
        c.instagram && c.handle !== this.datos().artista.handle ? `${c.nombre} (@${c.instagram})` : c.nombre,
      ),
    );
  }

  protected img(id: string, w: 480 | 960 | 1600): string {
    return imageUrl(id, w);
  }

  protected srcset(id: string): string {
    return `${imageUrl(id, 480)} 480w, ${imageUrl(id, 960)} 960w, ${imageUrl(id, 1600)} 1600w`;
  }

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const contacto = this.host.nativeElement.querySelector('#contacto');
      if (!contacto || typeof IntersectionObserver === 'undefined') return;
      const io = new IntersectionObserver(([e]) => this.contactoVisible.set(e.isIntersecting), { rootMargin: '0px 0px -80px 0px' });
      io.observe(contacto);
      destroyRef.onDestroy(() => io.disconnect());
    });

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

import { srcsetDe } from '../../shared/imagenes';
import { Component, DOCUMENT, DestroyRef, ElementRef, afterNextRender, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { Idioma } from '../../core/i18n/idioma';
import { Location } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { imageUrl, type Handle, type Obra, type TipoObra } from '@animura/shared';
import { SeoService, absoluta } from '../../core/seo/seo.service';
import { ldSitio } from '../../core/seo/datos-estructurados';
import { tituloMapa } from '../../core/seo/textos-seo';
import { TemaService } from '../../core/tema/tema.service';
import type { DatosMapa } from '../../core/data/resolvers';
import { estadoUbicacion, nombresDeAutores, tienePin } from '../../core/data/filtros';
import {
  ETIQUETA_TIPO,
  FILTROS_VACIOS,
  filtrarObras,
  filtrosActivos,
  filtrosDesdeQuery,
  hayFiltros,
  opcionesExplorer,
  queryDesdeFiltros,
  type FiltrosExplorer,
} from '../../core/data/explorer';
import { Icono } from '../../shared/ui/icono';
import { Saltar } from '../../shared/ui/saltar';
import { MapaMurales, type EstadoMapa, type MarcaPin } from '../../shared/ui/mapa-murales';
import { portadaDe, unirNombres } from '../../shared/texto';

type EstadoHoja = 'contraido' | 'medio' | 'expandido';

/**
 * Rutas / (Explorer global) y /:artista/mapa (Explorer del artista). ANIMURA-EXPLORER-SPEC.
 * Coordina estado: filtros (y su URL), selección mapa ↔ lista y la hoja inferior del celular.
 * MapaMurales solo dibuja. La lista está en el HTML prerenderizado y funciona aunque el mapa falle.
 */
@Component({
  selector: 'app-mapa-page',
  imports: [MapaMurales, RouterLink, Icono, Saltar],
  host: { '(document:keydown.escape)': 'filtrosAbiertos.set(false)' },
  template: `
    @let a = datos().artista;
    @let op = opciones();
    <app-saltar />
    <div class="m-pantalla" #pantalla [attr.data-hoja]="hoja()" [class.m-pantalla--con-activos]="activos() > 0">
      <div class="m-mapa">
        <app-mapa-murales #mapa [obras]="visibles()" [marcas]="marcas()" [seleccionada]="seleccionada()" [resaltada]="resaltada()"
          (seleccion)="elegirDesdeMapa($event)" (cambioEstado)="alCambiarMapa($event)" />
      </div>

      <header class="m-cabeza">
        <div class="m-buscador">
          @if (a) {
            <a class="m-volver" [routerLink]="idioma.ruta(a.handle)" [attr.aria-label]="'Volver al portafolio de ' + a.nombre"><app-icono nombre="volver" /></a>
          }
          <a class="marca" [routerLink]="idioma.ruta()" aria-label="Animura, mapa de obras">Ani<em>mura</em></a>
          <label for="buscar" class="solo-lector">Buscar por obra, artista, categoría o municipio</label>
          <input id="buscar" type="search" placeholder="Buscar obras" autocomplete="off" enterkeyhint="search"
            [value]="filtros().q" (input)="cambiar({ q: $any($event.target).value })" />
          @if (hayOpciones()) {
            <button type="button" class="m-boton-filtros" aria-controls="m-filtros" [attr.aria-expanded]="filtrosAbiertos()"
              (click)="filtrosAbiertos.set(!filtrosAbiertos())">
              Filtros@if (activos()) { <span class="m-boton-filtros__n">{{ activos() }}<span class="solo-lector"> activos</span></span> }
            </button>
          }
        </div>

        @if (activos()) {
          <ul class="m-activos" role="list" aria-label="Filtros aplicados">
            @for (c of chipsActivos(); track c.clave) {
              <li><button type="button" class="m-chip m-chip--quitar" (click)="cambiar(c.quitar)" [attr.aria-label]="'Quitar filtro ' + c.texto">{{ c.texto }} <app-icono nombre="cerrar" [tamano]="14" /></button></li>
            }
            <li><button type="button" class="m-limpiar" (click)="limpiar()">Limpiar</button></li>
          </ul>
        }

        <div id="m-filtros" class="m-filtros" [class.m-filtros--abierto]="filtrosAbiertos()" role="group" aria-label="Filtros">
          @if (!a && op.artistas.length > 1) {
            <fieldset>
              <legend>Artista</legend>
              @for (x of op.artistas; track x.handle) {
                <button type="button" class="m-chip" [attr.aria-pressed]="filtros().artista === x.handle" (click)="alternar('artista', x.handle)">
                  @if (x.tema) { <span class="m-chip__punto" aria-hidden="true" [style.background]="x.tema.acento">{{ inicial(x.nombre) }}</span> }
                  {{ x.nombre }}
                </button>
              }
            </fieldset>
          }
          @if (op.tipos.length > 1) {
            <fieldset>
              <legend>Tipo</legend>
              @for (t of op.tipos; track t) {
                <button type="button" class="m-chip" [attr.aria-pressed]="filtros().tipo === t" (click)="alternar('tipo', t)">{{ etiquetaTipo[t].varias }}</button>
              }
            </fieldset>
          }
          @if (op.categorias.length > 1) {
            <fieldset>
              <legend>Categoría</legend>
              @for (c of op.categorias; track c) {
                <button type="button" class="m-chip" [attr.aria-pressed]="filtros().categoria === c" (click)="alternar('categoria', c)">{{ c }}</button>
              }
            </fieldset>
          }
          @if (op.hayUbicaciones || op.hayAr) {
            <fieldset>
              <legend>Mostrar solo</legend>
              @if (op.hayUbicaciones) {
                <button type="button" class="m-chip" [attr.aria-pressed]="filtros().conUbicacion" (click)="cambiar({ conUbicacion: !filtros().conUbicacion })">
                  <app-icono nombre="llegar" [tamano]="16" /> En el mapa
                </button>
              }
              @if (op.hayAr) {
                <button type="button" class="m-chip" [attr.aria-pressed]="filtros().conAr" (click)="cambiar({ conAr: !filtros().conAr })">
                  <app-icono nombre="vivo" [tamano]="16" /> Con realidad aumentada
                </button>
              }
            </fieldset>
          }
          <div class="m-filtros__pie">
            @if (activos()) { <button type="button" class="btn btn--contorno btn--chico" (click)="limpiar()">Limpiar filtros</button> }
            <button type="button" class="btn btn--acento btn--chico m-filtros__ver" (click)="filtrosAbiertos.set(false)">Ver {{ conteo(visibles().length) }}</button>
          </div>
        </div>
      </header>

      <main class="m-hoja" id="contenido" tabindex="-1" aria-labelledby="t-mapa">
        <button type="button" class="m-hoja__asa" aria-controls="m-lista" [attr.aria-expanded]="hoja() === 'expandido'"
          (click)="alternarHoja()" (pointerdown)="arrastrarInicio($event)" (pointermove)="arrastrar($event)"
          (pointerup)="arrastrarFin($event)" (pointercancel)="arrastrarFin($event)">
          <span class="solo-lector">{{ hoja() === 'expandido' ? 'Ver más mapa' : 'Ver la lista completa' }}</span>
        </button>
        <div class="m-hoja__cabeza">
          <h1 id="t-mapa">{{ titulo() }}</h1>
          <p class="m-hoja__resumen" aria-live="polite">{{ resumen() }}</p>
          @if (a) {
            <a class="m-portafolio" [routerLink]="idioma.ruta(a.handle)">Ver el portafolio de {{ a.nombre }} →</a>
          } @else if (artistaFiltrado(); as af) {
            <a class="m-portafolio" [routerLink]="idioma.ruta(af.handle)">Ver el portafolio de {{ af.nombre }} →</a>
          }
        </div>
        @if (visibles().length) {
          <ul class="m-lista" id="m-lista" role="list">
            @for (o of visibles(); track o.slug) {
              @let p = portada(o);
              @let ubic = estadoUbicacion(o);
              <li [id]="'obra-' + o.slug" (mouseenter)="resaltada.set(o.slug)" (mouseleave)="resaltada.set(null)"
                (focusin)="resaltada.set(o.slug)" (focusout)="resaltada.set(null)">
                <article class="m-tarjeta" [class.m-tarjeta--activa]="seleccionada() === o.slug">
                  <a class="m-tarjeta__enlace" [routerLink]="idioma.ruta('m', o.slug)">
                    @if (p) { <img [src]="img(p.id)" [srcset]="srcset(p.id)" sizes="84px" alt="" loading="lazy" width="84" height="84" /> }
                    @else { <span class="m-tarjeta__sin-foto" aria-hidden="true">{{ inicial(o.titulo) }}</span> }
                    <span class="m-tarjeta__texto">
                      <strong>{{ o.titulo }}</strong>
                      <span>{{ autoresDe(o) }}@if (o.ubicacion?.municipio && !ubic) { · {{ o.ubicacion!.municipio }} }</span>
                      <span class="m-tarjeta__meta">
                        @if (o.tipo !== 'mural') { <span>{{ etiquetaTipo[o.tipo].una }}</span> }
                        @if (ubic) { <span class="m-tarjeta__nota">{{ ubic === 'privada' ? 'Ubicación privada' : (o.tipo === 'mural' ? 'Ubicación por confirmar' : 'Sin ubicación en el mapa') }}</span> }
                      </span>
                      @if (o.ar) { <span class="chip chip--acento"><app-icono nombre="vivo" [tamano]="14" /> Cobra vida con Animura</span> }
                    </span>
                  </a>
                  @if (!ubic && mapaListo()) {
                    <button type="button" class="m-tarjeta__ver" [attr.aria-label]="'Ver ' + o.titulo + ' en el mapa'"
                      [attr.aria-pressed]="seleccionada() === o.slug" (click)="verEnMapa(o.slug)">
                      <app-icono nombre="llegar" />
                    </button>
                  }
                </article>
              </li>
            }
          </ul>
        } @else {
          <div class="m-vacio" id="m-lista">
            <p>No hay obras con {{ hayFiltros_() ? 'esos filtros' : 'esa búsqueda' }}@if (hayFiltros_() && filtros().q.trim()) { ni con «{{ filtros().q.trim() }}» }.</p>
            <button type="button" class="btn btn--contorno btn--chico" (click)="limpiar()">Limpiar búsqueda y filtros</button>
          </div>
        }
      </main>
    </div>
  `,
})
export class MapaPage {
  protected readonly idioma = inject(Idioma);
  readonly datos = input.required<DatosMapa>();
  private readonly seo = inject(SeoService);
  private readonly tema = inject(TemaService);
  private readonly doc = inject(DOCUMENT);
  private readonly location = inject(Location);
  private readonly ruta = inject(ActivatedRoute);
  private readonly mapa = viewChild<MapaMurales>('mapa');
  private readonly pantalla = viewChild.required<ElementRef<HTMLElement>>('pantalla');

  protected readonly portada = (o: Obra) => (o.media.length ? portadaDe(o) : null);
  protected readonly estadoUbicacion = estadoUbicacion;
  protected readonly etiquetaTipo = ETIQUETA_TIPO;

  protected readonly filtros = signal<FiltrosExplorer>(FILTROS_VACIOS);
  protected readonly filtrosAbiertos = signal(false);
  protected readonly seleccionada = signal<string | null>(null);
  protected readonly resaltada = signal<string | null>(null);
  protected readonly hoja = signal<EstadoHoja>('medio');
  private readonly estadoMapa = signal<EstadoMapa>('cargando');
  protected readonly mapaListo = computed(() => this.estadoMapa() === 'listo');

  protected readonly opciones = computed(() => opcionesExplorer(this.datos().obras, this.datos().artistas));
  protected readonly hayOpciones = computed(() => {
    const op = this.opciones();
    return (!this.datos().artista && op.artistas.length > 1) || op.tipos.length > 1 || op.categorias.length > 1 || op.hayUbicaciones || op.hayAr;
  });
  protected readonly visibles = computed(() => filtrarObras(this.datos().obras, this.filtros(), this.datos().artistas));
  protected readonly activos = computed(() => filtrosActivos(this.filtros()));
  protected readonly hayFiltros_ = computed(() => this.activos() > 0);
  protected readonly artistaFiltrado = computed(() => this.opciones().artistas.find((x) => x.handle === this.filtros().artista) ?? null);

  protected readonly chipsActivos = computed(() => {
    const f = this.filtros();
    const chips: { clave: string; texto: string; quitar: Partial<FiltrosExplorer> }[] = [];
    if (f.artista) chips.push({ clave: 'artista', texto: this.artistaFiltrado()?.nombre ?? f.artista, quitar: { artista: null } });
    if (f.tipo) chips.push({ clave: 'tipo', texto: ETIQUETA_TIPO[f.tipo].varias, quitar: { tipo: null } });
    if (f.categoria) chips.push({ clave: 'categoria', texto: f.categoria, quitar: { categoria: null } });
    if (f.conUbicacion) chips.push({ clave: 'ubicacion', texto: 'En el mapa', quitar: { conUbicacion: false } });
    if (f.conAr) chips.push({ clave: 'ar', texto: 'Con realidad aumentada', quitar: { conAr: false } });
    return chips;
  });

  protected readonly titulo = computed(() => {
    const a = this.datos().artista;
    return a ? `Las obras de ${a.nombre}` : 'Murales y obras';
  });

  /** Alcance real de los datos: cuántas obras, cuántas en el mapa y dónde. */
  protected readonly resumen = computed(() => {
    const todas = this.datos().obras;
    const vis = this.visibles();
    const enMapa = vis.filter(tienePin);
    const municipios = [...new Set(enMapa.map((o) => o.ubicacion!.municipio))];
    const estados = [...new Set(enMapa.map((o) => o.ubicacion!.estado))];
    const donde = municipios.length ? ` en ${unirNombres(municipios)}${estados.length === 1 ? ` (${estados[0]})` : ''}` : '';
    const mapa = enMapa.length ? `${enMapa.length === vis.length ? 'Todas' : enMapa.length} en el mapa${donde}.` : 'Ninguna tiene ubicación en el mapa.';
    if (hayFiltros(this.filtros())) return `${vis.length} de ${this.conteo(todas.length)}. ${vis.length ? mapa : ''}`.trim();
    return `${this.conteo(todas.length)}. ${mapa}${enMapa.length ? ' Toca un pin para encontrarla en la lista.' : ''}`;
  });

  /** Cada pin con el acento y la inicial de su autor principal (el primero con portafolio). */
  protected readonly marcas = computed(() => {
    const { obras, artistas } = this.datos();
    const marcas: Record<string, MarcaPin> = {};
    for (const o of obras) {
      const autor = o.autores.map((au) => artistas.find((a) => a.handle === au.handle)).find((a) => a?.tienePortafolio && a.tema);
      if (autor?.tema) marcas[o.slug] = { color: autor.tema.acento, inicial: this.inicial(autor.nombre), artista: autor.nombre };
    }
    return marcas;
  });

  protected conteo(n: number): string {
    return `${n} ${n === 1 ? 'obra' : 'obras'}`;
  }

  protected inicial(nombre: string): string {
    return nombre.trim().charAt(0).toUpperCase();
  }

  protected autoresDe(o: Obra): string {
    return unirNombres(nombresDeAutores(o, this.datos().artistas));
  }

  protected img(id: string): string {
    return imageUrl(id, 240);
  }
  protected readonly srcset = srcsetDe;

  // ---------- filtros ----------

  protected cambiar(cambios: Partial<FiltrosExplorer>): void {
    this.filtros.update((f) => ({ ...f, ...cambios }));
  }

  /** Filtros de una sola opción: tocar la activa la quita. */
  protected alternar(clave: 'artista' | 'tipo' | 'categoria', valor: Handle | TipoObra | string): void {
    this.filtros.update((f) => ({ ...f, [clave]: f[clave] === valor ? null : valor }));
  }

  protected limpiar(): void {
    this.filtros.set(FILTROS_VACIOS);
    this.doc.getElementById('buscar')?.focus();
  }

  // ---------- selección mapa ↔ lista ----------

  /** Tocar un pin: marca la tarjeta y la trae a la vista. El foco se queda en el pin. */
  protected elegirDesdeMapa(slug: string): void {
    this.seleccionada.set(slug);
    if (this.hoja() === 'contraido') this.hoja.set('medio');
    const reducido = this.doc.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.doc.getElementById(`obra-${slug}`)?.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'nearest' });
  }

  /** Botón de la tarjeta: marca el pin y lleva el mapa hacia él; en el celular deja ver el mapa. */
  protected verEnMapa(slug: string): void {
    this.seleccionada.set(slug);
    if (this.hoja() === 'expandido') this.hoja.set('medio');
    this.mapa()?.enfocar(slug);
  }

  /** Obra pedida con ?obra=: se centra cuando el mapa termina de cargar. */
  private porEnfocar: string | null = null;

  protected alCambiarMapa(estado: EstadoMapa): void {
    this.estadoMapa.set(estado);
    if (estado === 'listo' && this.porEnfocar) {
      this.mapa()?.enfocar(this.porEnfocar);
      this.porEnfocar = null;
    }
    // Sin mapa, la lista es la vista principal.
    if (estado === 'error') this.hoja.set('expandido');
  }

  // ---------- hoja inferior (celular) ----------

  private arrastre: { y: number; alto: number; movio: boolean; id: number } | null = null;

  protected alternarHoja(): void {
    if (this.arrastre?.movio) return; // el click que sigue a un arrastre no cuenta
    this.hoja.update((h) => (h === 'expandido' ? 'medio' : 'expandido'));
  }

  protected arrastrarInicio(e: PointerEvent): void {
    const hoja = (e.currentTarget as HTMLElement).closest('.m-hoja') as HTMLElement | null;
    if (!hoja || e.button !== 0) return;
    this.arrastre = { y: e.clientY, alto: hoja.getBoundingClientRect().height, movio: false, id: e.pointerId };
  }

  protected arrastrar(e: PointerEvent): void {
    const a = this.arrastre;
    if (!a || a.id !== e.pointerId) return;
    const dy = a.y - e.clientY;
    if (!a.movio && Math.abs(dy) < 6) return;
    if (!a.movio) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    a.movio = true;
    const max = (this.doc.defaultView?.innerHeight ?? 800) - 80;
    this.pantalla().nativeElement.style.setProperty('--alto-hoja', `${Math.min(max, Math.max(96, a.alto + dy))}px`);
  }

  protected arrastrarFin(e: PointerEvent): void {
    const a = this.arrastre;
    if (!a || a.id !== e.pointerId) return;
    const pantalla = this.pantalla().nativeElement;
    if (a.movio) {
      const alto = a.alto + (a.y - e.clientY);
      const vh = this.doc.defaultView?.innerHeight ?? 800;
      // Al estado más cercano a donde se soltó
      const estados: [EstadoHoja, number][] = [['contraido', 132], ['medio', vh * 0.46], ['expandido', vh - (this.activos() ? 130 : 84)]];
      this.hoja.set(estados.reduce((m, s) => (Math.abs(s[1] - alto) < Math.abs(m[1] - alto) ? s : m))[0]);
    }
    pantalla.style.removeProperty('--alto-hoja');
    // Se limpia después del click que dispara el navegador al soltar
    setTimeout(() => (this.arrastre = null));
  }

  constructor() {
    const destroyRef = inject(DestroyRef);

    effect(() => {
      const a = this.datos().artista;
      const primera = this.datos().obras.find((o) => tienePin(o) && o.media.length) ?? this.datos().obras.find((o) => o.media.length);
      this.tema.aplicar(a);
      this.seo.aplicar({
        titulo: tituloMapa(this.datos().obras, a),
        descripcion: a
          ? `Encuentra en el mapa las obras de ${a.nombre}, conoce su historia y ve cómo llegar.`
          : 'Mapa de murales, ilustraciones y obras de artistas de Hidalgo: encuéntralas, conoce su historia y velas cobrar vida.',
        ruta: a ? this.idioma.url(a.handle, 'mapa') : this.idioma.url(),
        imagen: primera ? portadaDe(primera) : undefined,
        // WebSite en el mapa global; el del artista ya lo describe su perfil
        datosEstructurados: a ? null : ldSitio(absoluta(''), this.idioma.actual()),
      });
    });

    // Una selección que quedó fuera de los filtros se suelta.
    effect(() => {
      const sel = this.seleccionada();
      if (sel && !this.visibles().some((o) => o.slug === sel)) this.seleccionada.set(null);
    });

    // URL compartible (§5.7). Se lee después de hidratar, para que el HTML prerenderizado (sin query)
    // y el primer render del navegador coincidan; luego cada cambio reemplaza la URL sin navegar.
    let urlLista = false;
    let espera: ReturnType<typeof setTimeout> | undefined;
    afterNextRender(() => {
      const params = this.ruta.snapshot.queryParamMap;
      const crudos = Object.fromEntries(params.keys.map((k) => [k, params.get(k)]));
      this.filtros.set(filtrosDesdeQuery(crudos, this.opciones()));
      // ?obra=<slug> (desde «Ver en el mapa» de la ficha): selecciona su tarjeta y centra su pin.
      // Solo si existe, tiene pin y pasa los filtros; si no, el mapa se abre como siempre.
      const pedida = params.get('obra');
      const obra = pedida ? this.visibles().find((o) => o.slug === pedida && tienePin(o)) : undefined;
      if (obra) {
        this.elegirDesdeMapa(obra.slug);
        if (this.mapaListo()) this.mapa()?.enfocar(obra.slug);
        else this.porEnfocar = obra.slug;
      }
      urlLista = true;
    });
    effect(() => {
      const sel = this.seleccionada();
      const query = [queryDesdeFiltros(this.filtros()), sel ? `obra=${encodeURIComponent(sel)}` : ''].filter(Boolean).join('&');
      if (!urlLista) return;
      clearTimeout(espera);
      espera = setTimeout(() => {
        const ruta = this.location.path().split('?')[0];
        if (this.location.path() !== (query ? `${ruta}?${query}` : ruta)) this.location.replaceState(ruta, query);
      }, 250);
    });
    destroyRef.onDestroy(() => clearTimeout(espera));
  }
}

import { Component, DOCUMENT, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { imageUrl, type Obra } from '@animura/shared';
import { SeoService } from '../../core/seo/seo.service';
import { TemaService } from '../../core/tema/tema.service';
import type { DatosMapa } from '../../core/data/resolvers';
import { Icono } from '../../shared/ui/icono';
import { MapaMurales, type MarcaPin } from '../../shared/ui/mapa-murales';
import { normalizar, portadaDe, unirNombres } from '../../shared/texto';

/** Rutas / y /:artista/mapa — mapa a pantalla completa con hoja inferior (lienzo, artboard 01). */
@Component({
  selector: 'app-mapa-page',
  imports: [MapaMurales, RouterLink, Icono],
  template: `
    @let a = datos().artista;
    <div class="m-pantalla">
      <div class="m-mapa">
        <app-mapa-murales [obras]="visibles()" [marcas]="marcas()" [seleccionada]="seleccionada()" (seleccion)="elegir($event)" />
      </div>

      <header class="m-cabeza">
        <div class="m-buscador">
          @if (a) {
            <a class="m-volver" [routerLink]="['/', a.handle]" [attr.aria-label]="'Volver al portafolio de ' + a.nombre"><app-icono nombre="volver" /></a>
          }
          <a class="marca" routerLink="/">Ani<em>mura</em></a>
          <label for="buscar" class="solo-lector">Buscar mural, artista o municipio</label>
          <input id="buscar" type="search" placeholder="Buscar murales" autocomplete="off"
            [value]="busqueda()" (input)="busqueda.set($any($event.target).value)" />
        </div>
        @if (conPortafolio().length > 1) {
          <nav class="m-filtros" aria-label="Filtrar por artista">
            <a routerLink="/" [attr.aria-current]="a ? null : 'page'">Todos</a>
            @for (x of conPortafolio(); track x.handle) {
              <a [routerLink]="['/', x.handle, 'mapa']" [attr.aria-current]="a?.handle === x.handle ? 'page' : null">
                @if (x.tema) { <span class="m-filtros__punto" aria-hidden="true" [style.background]="x.tema.acento">{{ inicial(x.nombre) }}</span> }
                {{ x.nombre }}
              </a>
            }
          </nav>
        }
      </header>

      <section class="m-hoja" aria-labelledby="t-mapa">
        <div class="m-hoja__asa" aria-hidden="true"></div>
        <h1 id="t-mapa">{{ titulo() }}</h1>
        <p class="m-hoja__resumen" aria-live="polite">{{ resumen() }}</p>
        @if (visibles().length) {
          <ul class="m-lista" role="list">
            @for (o of visibles(); track o.slug) {
              @let p = portada(o);
              <li [id]="'mural-' + o.slug">
                <a class="m-tarjeta" [class.m-tarjeta--activa]="seleccionada() === o.slug" [routerLink]="['/m', o.slug]">
                  <img [src]="img(p.id)" alt="" loading="lazy" />
                  <div>
                    <strong>{{ o.titulo }}</strong>
                    <span>{{ autoresDe(o) }}@if (o.ubicacion; as u) { · {{ u.municipio }} }</span>
                    @if (!enMapa(o)) { <span class="m-tarjeta__nota">{{ o.ubicacion?.publica === false ? 'Ubicación privada' : 'Ubicación por confirmar' }}</span> }
                    @if (o.ar) { <span class="chip chip--acento"><app-icono nombre="vivo" [tamano]="14" /> Cobra vida con Animura</span> }
                  </div>
                </a>
              </li>
            }
          </ul>
        } @else {
          <p class="m-vacio">Nada con «{{ busqueda() }}». Prueba con otro nombre o municipio.</p>
        }
      </section>
    </div>
  `,
})
export class MapaPage {
  readonly datos = input.required<DatosMapa>();
  private readonly seo = inject(SeoService);
  private readonly tema = inject(TemaService);
  private readonly doc = inject(DOCUMENT);

  protected readonly portada = portadaDe;
  protected readonly busqueda = signal('');
  protected readonly seleccionada = signal<string | null>(null);

  protected readonly conPortafolio = computed(() => this.datos().artistas.filter((a) => a.tienePortafolio));

  protected readonly titulo = computed(() => {
    const a = this.datos().artista;
    return a ? `Los murales de ${a.nombre}` : 'Murales de Hidalgo';
  });

  protected readonly visibles = computed(() => {
    const q = normalizar(this.busqueda().trim());
    if (!q) return this.datos().obras;
    return this.datos().obras.filter((o) =>
      normalizar([o.titulo, o.categoria, o.ubicacion?.lugar, o.ubicacion?.municipio, this.autoresDe(o)].join(' ')).includes(q),
    );
  });

  protected readonly resumen = computed(() => {
    const n = this.visibles().length;
    const total = this.datos().obras.length;
    if (this.busqueda().trim()) return `${n} de ${total} murales`;
    const municipios = [...new Set(this.datos().obras.map((o) => o.ubicacion?.municipio).filter((m): m is string => !!m))];
    const sinPin = this.datos().obras.filter((o) => !this.enMapa(o)).length;
    const pendientes = !sinPin
      ? ''
      : sinPin === total
        ? ` Su ubicación en el mapa está por confirmar.`
        : ` ${sinPin === 1 ? 'Uno aún no está' : `${sinPin} aún no están`} en el mapa.`;
    const pista = sinPin < total ? ' Toca un pin para encontrarlo en la lista.' : '';
    return `${n} ${n === 1 ? 'mural' : 'murales'} en ${unirNombres(municipios)}.${pendientes}${pista}`;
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

  protected inicial(nombre: string): string {
    return nombre.trim().charAt(0).toUpperCase();
  }

  /** Igual que el filtro de pines de MapaMurales. */
  protected enMapa(o: Obra): boolean {
    return !!(o.ubicacion?.punto && o.ubicacion.publica);
  }

  protected autoresDe(o: Obra): string {
    return unirNombres(o.autores.map((au) => this.datos().artistas.find((a) => a.handle === au.handle)?.nombre ?? au.handle));
  }

  protected img(id: string): string {
    return imageUrl(id, 480);
  }

  /** Viene del click en un pin: solo corre en el navegador. */
  protected elegir(slug: string): void {
    this.seleccionada.set(slug);
    this.doc.getElementById(`mural-${slug}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  constructor() {
    effect(() => {
      const a = this.datos().artista;
      this.tema.aplicar(a);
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

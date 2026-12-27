import { Component, DestroyRef, ElementRef, afterNextRender, computed, effect, inject, input, signal } from '@angular/core';
import { SeoService, absoluta } from '../../core/seo/seo.service';
import { Idioma, alternativasDe } from '../../core/i18n/idioma';
import { ldMigas, ldPerfil } from '../../core/seo/datos-estructurados';
import { descripcionPerfil, tituloPerfil } from '../../core/seo/textos-seo';
import { TemaService } from '../../core/tema/tema.service';
import type { DatosPerfil } from '../../core/data/resolvers';
import { resolverPortafolio, type BloqueResuelto } from '../../core/portafolio/portafolio';
import { RouterLink } from '@angular/router';
import { BarraAnimura } from '../../shared/ui/barra-animura';
import { Saltar } from '../../shared/ui/saltar';
import { portadaDe } from '../../shared/texto';
import { vistaPerfil } from './perfil.vista';
import { PCabecera } from './secciones/cabecera';
import { PComunidad } from './secciones/comunidad';
import { PConfianza } from './secciones/confianza';
import { PContacto } from './secciones/contacto';
import { PCifras } from './secciones/cifras';
import { PCita } from './secciones/cita';
import { PDestacada } from './secciones/destacada';
import { PFirma } from './secciones/firma';
import { PIlustraciones } from './secciones/ilustraciones';
import { PMapa } from './secciones/mapa';
import { PMurales } from './secciones/murales';
import { PPie } from './secciones/pie';
import { PPortada } from './secciones/portada';
import { PProceso } from './secciones/proceso';

/**
 * Ruta /:artista — portafolio Standard o Premium (docs/ANIMURA-PORTAFOLIOS.md).
 * resolverPortafolio() decide la variante y los bloques con datos; aquí solo se pintan en orden
 * con las secciones de features/perfil/secciones. `data-bloque` marca el orden (lo usan las pruebas e2e). Colores, acento y tipografía: TemaService.
 */
@Component({
  selector: 'app-perfil-page',
  imports: [RouterLink, Saltar, BarraAnimura, PCabecera, PPortada, PConfianza, PMurales, PMapa, PProceso, PIlustraciones, PFirma, PContacto, PComunidad, PPie, PCifras, PDestacada, PCita],
  template: `
    @let v = vista();
    @let pf = portafolio();
    <div class="perfil">
      <app-saltar />
      <app-barra-animura [conArtistas]="v.otros.length > 0" />
      <app-p-cabecera [vista]="v" [conMurales]="tiene('murales')" [conProceso]="tiene('proceso')" [conContacto]="tiene('contacto')" />

      <main id="contenido" tabindex="-1" [attr.data-variante]="pf.variante">
        <app-p-portada [vista]="v" [obra]="pf.portada.obra" [estilo]="pf.portada.estilo" />
        @if (pf.variante === 'standard') { <app-p-confianza [vista]="v" /> }
        @for (b of pf.bloques; track $index) {
          @switch (b.tipo) {
            @case ('murales') { <app-p-murales data-bloque="murales" [vista]="v" [obras]="b.obras" [compacto]="b.compacto" [presentacion]="pf.galeria" /> }
            @case ('ilustraciones') { <app-p-ilustraciones data-bloque="ilustraciones" [obras]="b.obras" [compacto]="b.compacto" [presentacion]="pf.galeria" /> }
            @case ('cifras') { <app-p-cifras data-bloque="cifras" [vista]="v" /> }
            @case ('destacada') { <app-p-destacada data-bloque="destacada" [vista]="v" [obra]="b.obra" [compacto]="b.compacto" /> }
            @case ('cita') { <app-p-cita data-bloque="cita" [texto]="b.texto" [fuente]="b.fuente" /> }
            @case ('proceso') { <app-p-proceso data-bloque="proceso" [obra]="b.obra" /> }
            @case ('mapa') { <app-p-mapa data-bloque="mapa" [vista]="v" /> }
            @case ('firma') { <app-p-firma data-bloque="firma" [vista]="v" /> }
            @case ('contacto') { <app-p-contacto data-bloque="contacto" [vista]="v" [destacado]="pf.variante === 'premium'" /> }
          }
        }
        <app-p-comunidad [vista]="v" />
      </main>

      <app-p-pie [vista]="v" />

      @if (tiene('contacto')) {
        <aside class="p-cta-fijo" [attr.aria-label]="t().comun.encargarMural" [class.p-cta-fijo--premium]="pf.variante === 'premium'" [class.p-cta-fijo--oculto]="contactoVisible()" [class.p-cta-fijo--arriba]="cabeceraVisible()" [attr.inert]="contactoVisible() ? '' : null">
          <a class="btn btn--acento" [routerLink]="[]" fragment="contacto">{{ t().comun.encargarMural }}</a>
        </aside>
      }
    </div>
  `,
})
export class PerfilPage {
  protected readonly t = inject(Idioma).textos;
  readonly datos = input.required<DatosPerfil>();
  private readonly seo = inject(SeoService);
  private readonly idioma = inject(Idioma);
  private readonly tema = inject(TemaService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly vista = computed(() => vistaPerfil(this.datos(), this.t()));
  /** Standard o Premium, según artistas.json → portafolio (docs/ANIMURA-PORTAFOLIOS.md). */
  protected readonly portafolio = computed(() => {
    const { artista, murales, ilustraciones } = this.datos();
    return resolverPortafolio(artista, [...murales, ...ilustraciones]);
  });
  private readonly tipos = computed(() => new Set(this.portafolio().bloques.map((b) => b.tipo)));

  protected tiene(tipo: BloqueResuelto['tipo']): boolean {
    return this.tipos().has(tipo);
  }

  /** En el celular, el botón fijo de encargar se esconde cuando la sección de contacto ya está a la vista. */
  protected readonly contactoVisible = signal(false);
  /** Premium en escritorio: el botón flotante espera a que la cabecera (con su botón) salga de la vista. */
  protected readonly cabeceraVisible = signal(true);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const raiz = this.host.nativeElement;
      const contacto = raiz.querySelector('#contacto');
      const cabecera = raiz.querySelector('.p-barra');
      if (!contacto || typeof IntersectionObserver === 'undefined') return;
      const io = new IntersectionObserver(([e]) => this.contactoVisible.set(e.isIntersecting), { rootMargin: '0px 0px -80px 0px' });
      io.observe(contacto);
      const ioCabecera = new IntersectionObserver(([e]) => this.cabeceraVisible.set(e.isIntersecting));
      if (cabecera) ioCabecera.observe(cabecera);
      destroyRef.onDestroy(() => {
        io.disconnect();
        ioCabecera.disconnect();
      });
    });

    effect(() => {
      const { artista } = this.datos();
      const portada = this.portafolio().portada.obra;
      this.tema.aplicar(artista);
      this.seo.aplicar({
        titulo: tituloPerfil(artista, this.vista().oficio, this.t()),
        descripcion: descripcionPerfil(artista, this.vista().oficio, this.t()),
        ruta: this.idioma.url(artista.handle),
        alternativas: alternativasDe([artista.handle], artista),
        imagen: portada ? portadaDe(portada) : artista.fotoId ? { id: artista.fotoId, alt: artista.nombre } : undefined,
        datosEstructurados: [
          ldPerfil(artista, absoluta(''), this.idioma.actual()),
          ldMigas([
            { nombre: 'Animura', url: absoluta(this.idioma.url()) },
            { nombre: artista.nombre, url: absoluta(this.idioma.url(artista.handle)) },
          ]),
        ],
      });
    });
  }
}

import { Component, DestroyRef, ElementRef, afterNextRender, computed, effect, inject, input, signal } from '@angular/core';
import { imageUrl } from '@animura/shared';
import { SeoService } from '../../core/seo/seo.service';
import { TemaService } from '../../core/tema/tema.service';
import type { DatosPerfil } from '../../core/data/resolvers';
import { resolverPortafolio, type BloqueResuelto } from '../../core/portafolio/portafolio';
import { BarraAnimura } from '../../shared/ui/barra-animura';
import { portadaDe } from '../../shared/texto';
import { vistaPerfil } from './perfil.vista';
import { PCabecera } from './secciones/cabecera';
import { PComunidad } from './secciones/comunidad';
import { PConfianza } from './secciones/confianza';
import { PContacto } from './secciones/contacto';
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
 * con las secciones de features/perfil/secciones. Colores, acento y tipografía: TemaService.
 */
@Component({
  selector: 'app-perfil-page',
  imports: [BarraAnimura, PCabecera, PPortada, PConfianza, PMurales, PMapa, PProceso, PIlustraciones, PFirma, PContacto, PComunidad, PPie],
  template: `
    @let v = vista();
    @let pf = portafolio();
    <div class="perfil">
      <app-barra-animura [conArtistas]="v.otros.length > 0" />
      <app-p-cabecera [vista]="v" [conMurales]="tiene('murales')" [conProceso]="tiene('proceso')" [conContacto]="tiene('contacto')" />

      <main [attr.data-variante]="pf.variante">
        <app-p-portada [vista]="v" [obra]="pf.portada.obra" />
        @if (pf.variante === 'standard') { <app-p-confianza [vista]="v" /> }
        @for (b of pf.bloques; track $index) {
          @switch (b.tipo) {
            @case ('murales') { <app-p-murales [vista]="v" [obras]="b.obras" [compacto]="b.compacto" /> }
            @case ('ilustraciones') { <app-p-ilustraciones [obras]="b.obras" [compacto]="b.compacto" /> }
            @case ('proceso') { <app-p-proceso [obra]="b.obra" /> }
            @case ('mapa') { <app-p-mapa [vista]="v" /> }
            @case ('firma') { <app-p-firma [vista]="v" /> }
            @case ('contacto') { <app-p-contacto [vista]="v" /> }
          }
        }
        <app-p-comunidad [vista]="v" />
      </main>

      <app-p-pie [vista]="v" />

      @if (tiene('contacto')) {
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

  protected readonly vista = computed(() => vistaPerfil(this.datos()));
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
      const portada = this.portafolio().portada.obra;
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

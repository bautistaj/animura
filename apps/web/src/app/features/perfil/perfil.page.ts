import { Component, DestroyRef, ElementRef, afterNextRender, computed, effect, inject, input, signal } from '@angular/core';
import { imageUrl } from '@animura/shared';
import { SeoService } from '../../core/seo/seo.service';
import { TemaService } from '../../core/tema/tema.service';
import type { DatosPerfil } from '../../core/data/resolvers';
import { obraDePortada, tieneProceso } from '../../core/portafolio/portafolio';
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
import { tienePin } from '../../core/data/filtros';

/**
 * Ruta /:artista — portafolio. Orquesta las secciones de features/perfil/secciones;
 * colores, acento y tipografía salen del tema del artista (TemaService).
 * Cada sección se omite si no hay datos.
 */
@Component({
  selector: 'app-perfil-page',
  imports: [BarraAnimura, PCabecera, PPortada, PConfianza, PMurales, PMapa, PProceso, PIlustraciones, PFirma, PContacto, PComunidad, PPie],
  template: `
    @let v = vista();
    <div class="perfil">
      <app-barra-animura [conArtistas]="v.otros.length > 0" />
      <app-p-cabecera [vista]="v" [conMurales]="v.murales.length > 0" [conProceso]="!!proceso()" [conContacto]="v.hayContacto" />

      <main>
        <app-p-portada [vista]="v" [obra]="portada()" />
        <app-p-confianza [vista]="v" />
        @if (v.murales.length) { <app-p-murales [vista]="v" [obras]="v.murales" /> }
        @if (hayMapa()) { <app-p-mapa [vista]="v" /> }
        @if (proceso(); as obra) { <app-p-proceso [obra]="obra" /> }
        @if (v.ilustraciones.length) { <app-p-ilustraciones [obras]="v.ilustraciones" /> }
        @if (v.artista.bioLarga) { <app-p-firma [vista]="v" /> }
        @if (v.hayContacto) { <app-p-contacto [vista]="v" /> }
        <app-p-comunidad [vista]="v" />
      </main>

      <app-p-pie [vista]="v" />

      @if (v.hayContacto) {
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
  protected readonly portada = computed(() => {
    const { artista, murales, ilustraciones } = this.datos();
    return obraDePortada(artista, [...murales, ...ilustraciones]);
  });
  protected readonly hayMapa = computed(() => this.datos().murales.some(tienePin));
  /** El primer mural que tenga boceto y trazo muestra el proceso completo. */
  protected readonly proceso = computed(() => this.datos().murales.find(tieneProceso) ?? null);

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
      const portada = this.portada();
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

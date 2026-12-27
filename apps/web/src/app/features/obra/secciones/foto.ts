import { Component, inject, input, output, signal } from '@angular/core';
import { Location } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { imageUrl, type Media } from '@animura/shared';
import { absoluta } from '../../../core/seo/seo.service';
import { Idioma } from '../../../core/i18n/idioma';
import { srcsetDe } from '../../../shared/imagenes';
import { Icono } from '../../../shared/ui/icono';
import type { VistaFicha } from '../ficha.vista';

/** Foto principal con los botones flotantes de volver y compartir. */
@Component({
  selector: 'app-f-foto',
  imports: [RouterLink, Icono],
  host: { style: 'display: contents' },
  template: `
    @let v = vista();
    <figure class="f-foto">
      <button type="button" class="f-foto__abrir" (click)="ver.emit(v.portada)">
        <img [src]="img(v.portada.id)" [srcset]="srcset(v.portada.id)" sizes="(min-width: 760px) 1180px, 100vw" [alt]="v.portada.alt" fetchpriority="high" />
      </button>
      <a class="f-flotante f-flotante--izq" [routerLink]="idioma.rutaDe(v.volverA.ruta)" [attr.aria-label]="v.volverA.etiqueta" (click)="volver($event)"><app-icono nombre="volver" /></a>
      <button type="button" class="f-flotante f-flotante--der" [attr.aria-label]="t().ficha.compartir" (click)="compartir()"><app-icono nombre="compartir" /></button>
      @if (aviso()) { <span class="f-aviso" role="status">{{ aviso() }}</span> }
    </figure>
  `,
})
export class FFoto {
  protected readonly t = inject(Idioma).textos;
  readonly vista = input.required<VistaFicha>();
  readonly ver = output<Media>();
  protected readonly idioma = inject(Idioma);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  protected readonly aviso = signal('');
  protected readonly srcset = srcsetDe;
  protected img(id: string): string {
    return imageUrl(id, 960);
  }

  /** Si se llegó navegando dentro de Animura, regresa a esa página (perfil, mapa del artista…). */
  protected volver(e: MouseEvent): void {
    if (this.router.lastSuccessfulNavigation()?.previousNavigation) {
      e.preventDefault();
      this.location.back();
    }
  }

  /** Se llama desde un click: solo corre en el navegador. */
  protected async compartir(): Promise<void> {
    const o = this.vista().obra;
    const url = absoluta(this.idioma.url('m', o.slug));
    try {
      if (navigator.share) {
        await navigator.share({ title: o.titulo, text: o.descripcion, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      this.avisar(this.t().ficha.enlaceCopiado);
    } catch (e) {
      if ((e as DOMException)?.name !== 'AbortError') this.avisar(this.t().ficha.noSePudoCompartir);
    }
  }

  private avisar(texto: string): void {
    this.aviso.set(texto);
    setTimeout(() => this.aviso.set(''), 2200);
  }
}

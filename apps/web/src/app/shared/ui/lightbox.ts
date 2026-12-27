import { Component, ElementRef, signal, viewChild, inject } from '@angular/core';
import { Idioma } from '../../core/i18n/idioma';
import { Icono } from './icono';

export interface FotoGrande {
  src: string;
  alt: string;
  pie?: string;
}

/** Foto en grande con <dialog> nativo (cierra con Esc, con la X o tocando fuera). */
@Component({
  selector: 'app-lightbox',
  imports: [Icono],
  template: `
    <dialog #dialogo class="lightbox" [attr.aria-label]="t().comun.fotoEnGrande" (click)="alTocarFondo($event)" (close)="foto.set(null)">
      @if (foto(); as f) {
        <figure class="lightbox__marco">
          <img [src]="f.src" [alt]="f.alt" />
          <button type="button" class="lightbox__cerrar" [attr.aria-label]="t().comun.cerrar" (click)="cerrar()">
            <app-icono nombre="cerrar" />
          </button>
          @if (f.pie) { <figcaption>{{ f.pie }}</figcaption> }
        </figure>
      }
    </dialog>
  `,
})
export class Lightbox {
  protected readonly t = inject(Idioma).textos;
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');
  protected readonly foto = signal<FotoGrande | null>(null);

  /** Se llama desde un (click): solo corre en el navegador. */
  abrir(foto: FotoGrande): void {
    this.foto.set(foto);
    this.dialogo().nativeElement.showModal();
  }

  protected cerrar(): void {
    this.dialogo().nativeElement.close();
  }

  protected alTocarFondo(e: MouseEvent): void {
    if (e.target === this.dialogo().nativeElement) this.cerrar();
  }
}

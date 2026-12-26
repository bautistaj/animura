import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import type { Artista, PresetTema } from '@animura/shared';
import { ModoService } from './modo.service';

/** Color de la barra del navegador por preset (igual a --bg en styles/tema.css). */
const FONDO_ANIMURA = '#15100e';
const FONDO: Record<PresetTema, string> = {
  papel: '#f4f0e8',
  noche: '#17110f',
  barda: '#f5f1e8',
  cempasuchil: '#fff1de',
  maguey: '#13302d',
};

/**
 * Aplica el tema del artista (preset + acento + tipografía) en <html>, para que el fondo,
 * el overscroll y la barra del navegador también lo tomen. Usa DOCUMENT de
 * Angular, así que funciona igual en el prerender que en el navegador.
 * Sin artista (mapa global, 404, fichas sin portafolio) queda el tema fijo de Animura, siempre oscuro.
 */
@Injectable({ providedIn: 'root' })
export class TemaService {
  private readonly doc = inject(DOCUMENT);
  private readonly meta = inject(Meta);
  private readonly modo = inject(ModoService);

  aplicar(artista: Pick<Artista, 'tema'> | null | undefined): void {
    const html = this.doc.documentElement;
    const tema = artista?.tema;
    if (tema) {
      html.setAttribute('data-tema', tema.preset);
      html.style.setProperty('--acento', tema.acento);
      html.setAttribute('data-tipografia', tema.tipografia ?? 'cartel');
      this.meta.updateTag({ name: 'theme-color', content: FONDO[tema.preset] });
    } else {
      html.removeAttribute('data-tema');
      html.removeAttribute('data-tipografia');
      html.style.removeProperty('--acento');
      this.meta.updateTag({ name: 'theme-color', content: FONDO_ANIMURA });
    }
    this.modo.preset.set(tema?.preset ?? null);
    this.modo.sincronizarBarra();
  }
}

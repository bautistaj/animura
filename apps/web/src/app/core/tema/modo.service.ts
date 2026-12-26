import { DOCUMENT, Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Meta } from '@angular/platform-browser';
import type { PresetTema } from '@animura/shared';

export type Modo = 'sistema' | 'claro' | 'oscuro';

const CLAVE = 'animura-modo';

/** Presets claros con variante oscura en styles/tema.css. Noche y Maguey ya son oscuros. */
const CON_OSCURO: ReadonlySet<PresetTema | null> = new Set<PresetTema | null>(['papel', 'barda']);

/**
 * Modo claro/oscuro. Por defecto sigue al celular (prefers-color-scheme); si el visitante usa el
 * botón, su elección queda en localStorage y en <html data-modo>. El script inline de index.html
 * restaura data-modo antes de pintar. En el prerender no hace nada: el HTML sale con el preset claro
 * y el CSS decide con la media query.
 */
@Injectable({ providedIn: 'root' })
export class ModoService {
  private readonly doc = inject(DOCUMENT);
  private readonly meta = inject(Meta);
  private readonly navegador = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly consulta = this.navegador ? this.doc.defaultView?.matchMedia('(prefers-color-scheme: dark)') : undefined;

  readonly modo = signal<Modo>(this.leerInicial());
  private readonly sistemaOscuro = signal(this.consulta?.matches ?? false);
  /** Preset del tema actual (TemaService lo actualiza); null = tema fijo de Animura (oscuro, sin botón). */
  readonly preset = signal<PresetTema | null>(null);

  readonly disponible = computed(() => CON_OSCURO.has(this.preset()));
  readonly oscuro = computed(() => {
    const preset = this.preset();
    if (preset === null || preset === 'noche' || preset === 'maguey') return true;
    if (!this.disponible()) return false;
    const m = this.modo();
    return m === 'oscuro' || (m === 'sistema' && this.sistemaOscuro());
  });

  constructor() {
    this.consulta?.addEventListener('change', (e) => {
      this.sistemaOscuro.set(e.matches);
      this.sincronizarBarra();
    });
  }

  alternar(): void {
    this.elegir(this.oscuro() ? 'claro' : 'oscuro');
  }

  elegir(modo: Modo): void {
    this.modo.set(modo);
    const html = this.doc.documentElement;
    if (modo === 'sistema') html.removeAttribute('data-modo');
    else html.setAttribute('data-modo', modo);
    if (this.navegador) {
      try {
        if (modo === 'sistema') localStorage.removeItem(CLAVE);
        else localStorage.setItem(CLAVE, modo);
      } catch {
        // Modo privado o almacenamiento bloqueado: la elección dura solo esta visita.
      }
    }
    this.sincronizarBarra();
  }

  /** La barra del navegador toma el --bg efectivo (ya resuelto por el CSS). Solo en el navegador. */
  sincronizarBarra(): void {
    const vista = this.doc.defaultView;
    if (!this.navegador || !vista) return;
    const bg = vista.getComputedStyle(this.doc.documentElement).getPropertyValue('--bg').trim();
    if (bg) this.meta.updateTag({ name: 'theme-color', content: bg });
  }

  private leerInicial(): Modo {
    if (!this.navegador) return 'sistema';
    const m = this.doc.documentElement.getAttribute('data-modo');
    return m === 'claro' || m === 'oscuro' ? m : 'sistema';
  }
}

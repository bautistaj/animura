import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

export interface DatosSeo {
  titulo: string;
  descripcion: string;
  ruta: string; // '/m/ixchel'
  imagen?: string; // '/media/ixchel/terminado-1600.webp'
}

/** Título, descripción, Open Graph y canonical de cada página (se prerenderizan). */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly doc = inject(DOCUMENT);

  aplicar({ titulo, descripcion, ruta, imagen }: DatosSeo): void {
    const url = absoluta(ruta);
    const tituloCompleto = `${titulo} · Animura`;
    this.title.setTitle(tituloCompleto);
    this.meta.updateTag({ name: 'description', content: descripcion });
    this.meta.updateTag({ property: 'og:title', content: tituloCompleto });
    this.meta.updateTag({ property: 'og:description', content: descripcion });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:locale', content: 'es_MX' });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    if (imagen) {
      this.meta.updateTag({ property: 'og:image', content: absoluta(imagen) });
    } else {
      this.meta.removeTag("property='og:image'");
    }

    let link = this.doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.doc.createElement('link');
      link.rel = 'canonical';
      this.doc.head.appendChild(link);
    }
    link.href = url;
  }
}

export function absoluta(ruta: string): string {
  return `${PUBLIC_BASE_URL.replace(/\/$/, '')}${ruta}`;
}

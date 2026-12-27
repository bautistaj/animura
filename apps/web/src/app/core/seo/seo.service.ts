import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { OG_IMAGEN, ogImageUrl } from '@animura/shared';
import { Idioma } from '../i18n/idioma';

export interface DatosSeo {
  titulo: string;
  descripcion: string;
  ruta: string; // '/m/ixchel'
  /** Media para compartir: se publica su JPG de 1200×630 (scripts/optimize-images.mjs) */
  imagen?: { id: string; alt: string };
  /** Datos estructurados schema.org (core/seo/datos-estructurados.ts); null los quita */
  datosEstructurados?: Record<string, unknown> | Record<string, unknown>[] | null;
  /** hreflang (core/i18n/idioma.ts → alternativasDe); vacío con un solo idioma activo */
  alternativas?: { hreflang: string; ruta: string }[];
}

/** Título, descripción, Open Graph, canonical y JSON-LD de cada página (se prerenderizan). */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly doc = inject(DOCUMENT);
  private readonly idioma = inject(Idioma);

  aplicar({ titulo, descripcion, ruta, imagen, datosEstructurados = null, alternativas = [] }: DatosSeo): void {
    const url = absoluta(ruta);
    const tituloCompleto = `${titulo} · Animura`;
    this.title.setTitle(tituloCompleto);
    this.meta.updateTag({ name: 'description', content: descripcion });
    this.meta.updateTag({ property: 'og:title', content: tituloCompleto });
    this.meta.updateTag({ property: 'og:description', content: descripcion });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    // Idioma de la página según su URL (/es/…): <html lang> y og:locale
    this.doc.documentElement.lang = this.idioma.bcp47();
    this.meta.updateTag({ property: 'og:locale', content: this.idioma.ogLocale() });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    if (imagen) {
      this.meta.updateTag({ property: 'og:image', content: absoluta(ogImageUrl(imagen.id)) });
      this.meta.updateTag({ property: 'og:image:type', content: OG_IMAGEN.tipo });
      this.meta.updateTag({ property: 'og:image:width', content: String(OG_IMAGEN.ancho) });
      this.meta.updateTag({ property: 'og:image:height', content: String(OG_IMAGEN.alto) });
      this.meta.updateTag({ property: 'og:image:alt', content: imagen.alt });
    } else {
      for (const p of ['og:image', 'og:image:type', 'og:image:width', 'og:image:height', 'og:image:alt']) this.meta.removeTag(`property='${p}'`);
    }

    let link = this.doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.doc.createElement('link');
      link.rel = 'canonical';
      this.doc.head.appendChild(link);
    }
    link.href = url;

    // hreflang: se reescriben en cada página; sin equivalentes en otro idioma, ninguno
    this.doc.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((l) => l.remove());
    for (const a of alternativas) {
      const alt = this.doc.createElement('link');
      alt.rel = 'alternate';
      alt.hreflang = a.hreflang;
      alt.href = absoluta(a.ruta);
      this.doc.head.appendChild(alt);
    }

    let ld = this.doc.head.querySelector<HTMLScriptElement>('script#datos-estructurados');
    if (!datosEstructurados) {
      ld?.remove();
      return;
    }
    if (!ld) {
      ld = this.doc.createElement('script');
      ld.id = 'datos-estructurados';
      ld.type = 'application/ld+json';
      this.doc.head.appendChild(ld);
    }
    // < escapado: el texto viene de los datos y no debe poder cerrar el <script>
    ld.textContent = JSON.stringify(datosEstructurados).replace(/</g, '\\u003c');
  }
}

export function absoluta(ruta: string): string {
  return `${PUBLIC_BASE_URL.replace(/\/$/, '')}${ruta}`;
}

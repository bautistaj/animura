import { Injectable, computed, inject, signal } from '@angular/core';
import { CanMatchFn } from '@angular/router';
import { IDIOMAS, esLocaleActivo, tieneTraduccion, type Locale, type Traducciones } from '@animura/shared';
import { ES, MENSAJES, type Mensajes } from './mensajes';

/**
 * Idioma de la página actual. La URL manda (/es/…): el guard `localeActivo` lo fija al hacer match
 * de la ruta `:locale`, antes de crear la página, así el prerender y el navegador coinciden.
 * Las rutas internas se construyen aquí para que todas lleven el prefijo del idioma.
 */
@Injectable({ providedIn: 'root' })
export class Idioma {
  private readonly _actual = signal<Locale>(IDIOMAS.porDefecto);
  readonly actual = this._actual.asReadonly();
  /** Textos de interfaz del idioma actual (core/i18n/mensajes.ts). Un idioma activo siempre tiene catálogo. */
  readonly textos = computed<Mensajes>(() => MENSAJES[this._actual()] ?? ES);

  fijar(locale: Locale): void {
    this._actual.set(locale);
  }

  /** Para [routerLink]: ruta(handle) → ['/', 'es', handle]; ruta() → inicio del idioma. */
  ruta(...partes: string[]): string[] {
    return ['/', this._actual(), ...partes];
  }

  /** Igual que ruta(), con las partes en un arreglo (las plantillas no admiten ...spread). */
  rutaDe(partes: readonly string[]): string[] {
    return ['/', this._actual(), ...partes];
  }

  /** Para href, canonical y compartir: url('m', slug) → '/es/m/slug'; url() → '/es'. */
  url(...partes: string[]): string {
    return '/' + [this._actual(), ...partes].join('/');
  }

  /** Para <html lang> e inLanguage: 'es-MX'. */
  bcp47(): string {
    return IDIOMAS.etiquetaBcp47[this._actual()];
  }

  /** Para og:locale: 'es_MX'. */
  ogLocale(): string {
    return IDIOMAS.ogLocale[this._actual()];
  }
}

/**
 * hreflang de una página: la misma ruta en cada idioma activo donde existe (si hay entidad, solo donde
 * está traducida), más x-default al idioma por defecto. Con menos de dos idiomas, vacía: no se publica.
 */
export function alternativasDe(
  partes: readonly string[],
  entidad?: { traducciones?: Traducciones<object> },
  activos: readonly Locale[] = IDIOMAS.activos,
): { hreflang: string; ruta: string }[] {
  const existe = activos.filter((l) => !entidad || tieneTraduccion(entidad, l));
  if (existe.length < 2) return [];
  const ruta = (l: Locale) => '/' + [l, ...partes].join('/');
  return [...existe.map((l) => ({ hreflang: IDIOMAS.etiquetaBcp47[l], ruta: ruta(l) })), { hreflang: 'x-default', ruta: ruta(IDIOMAS.porDefecto) }];
}

/** Solo hacen match los idiomas activos: /en/… responde 404 hasta que el inglés se active. */
export const localeActivo: CanMatchFn = (_ruta, segmentos) => {
  const locale = segmentos[0]?.path;
  if (!esLocaleActivo(locale)) return false;
  inject(Idioma).fijar(locale);
  return true;
};

/** Para el redirect de '/' en el navegador (nginx ya responde 301 a /es). */
export function rutaInicio(): string {
  return `/${IDIOMAS.porDefecto}`;
}

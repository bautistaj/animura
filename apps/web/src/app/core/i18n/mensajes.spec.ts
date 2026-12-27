import { describe, expect, it } from 'vitest';
import { IDIOMAS, esLocaleActivo } from '@animura/shared';
import { ES, MENSAJES, numeroEnLetra, unirLista } from './mensajes';

describe('catálogo de textos', () => {
  it('todo idioma activo tiene su catálogo (un idioma sin traducir no puede activarse)', () => {
    for (const l of IDIOMAS.activos) expect(MENSAJES[l], l).not.toBeNull();
    expect(IDIOMAS.activos).toContain(IDIOMAS.porDefecto);
    expect(IDIOMAS.activos.every((l) => IDIOMAS.soportados.includes(l))).toBe(true);
  });

  it('el inglés está soportado pero inactivo y sin catálogo (no se publica nada en inglés)', () => {
    expect(IDIOMAS.soportados).toContain('en');
    expect(esLocaleActivo('en')).toBe(false);
    expect(MENSAJES.en).toBeNull();
  });

  it('cada idioma soportado tiene etiqueta BCP 47 y og:locale', () => {
    for (const l of IDIOMAS.soportados) {
      expect(IDIOMAS.etiquetaBcp47[l]).toMatch(/^[a-z]{2}(-[A-Z]{2})?$/);
      expect(IDIOMAS.ogLocale[l]).toMatch(/^[a-z]{2}_[A-Z]{2}$/);
    }
  });

  it('utilidades del catálogo: unir listas y números en letra', () => {
    expect(unirLista(['Eva', 'Laura'])).toBe('Eva y Laura');
    expect(unirLista(['A', 'B', 'C'], ES)).toBe('A, B y C');
    expect(numeroEnLetra(4)).toBe('Cuatro');
    expect(numeroEnLetra(12)).toBe('12');
  });

  it('textos con datos', () => {
    expect(ES.mapa.conteo(1)).toBe('1 obra');
    expect(ES.mapa.conteo(3)).toBe('3 obras');
    expect(ES.mapa.resumen({ total: 8, visibles: 8, enMapa: 5, municipios: 'Apan y Pachuca', estado: 'Hidalgo', conFiltros: false })).toBe(
      '8 obras. 5 en el mapa en Apan y Pachuca (Hidalgo). Toca un pin para encontrarla en la lista.',
    );
    expect(ES.mapa.sinResultados(true, 'ixchel')).toBe('No hay obras con esos filtros ni con «ixchel».');
  });
});

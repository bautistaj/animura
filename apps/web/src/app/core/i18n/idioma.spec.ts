import { describe, expect, it } from 'vitest';
import { localizarArtista, localizarObra, tieneTraduccion, type Artista, type Obra } from '@animura/shared';
import { alternativasDe } from './idioma';

const obra = (o: Partial<Obra> = {}): Obra => ({
  slug: 'ixchel',
  tipo: 'mural',
  titulo: 'Ixchel',
  categoria: 'Identidad',
  descripcion: 'La diosa maya de la luna.',
  historia: 'Pintada en Pachuca.',
  autores: [{ handle: 'ana', rol: 'autor' }],
  media: [
    { id: 'ixchel/terminado', etapa: 'terminado', alt: 'Mural de Ixchel', esPortada: true },
    { id: 'ixchel/detalle', etapa: 'detalle', alt: 'Detalle del rostro' },
  ],
  estado: 'publicado',
  orden: 1,
  ...o,
});
const ana: Artista = { handle: 'ana', nombre: 'Ana', tienePortafolio: true, bioCorta: 'Pinto bardas.' };
const traducida = obra({
  traducciones: { en: { titulo: 'Ixchel', descripcion: 'The Maya moon goddess.', historia: 'Painted in Pachuca.', alt: { 'ixchel/terminado': 'Ixchel mural' } } },
});

describe('contenido por idioma (sin respaldo silencioso)', () => {
  it('en el idioma por defecto, la entidad tal cual', () => {
    expect(localizarObra(traducida, 'es')).toBe(traducida);
    expect(localizarArtista(ana, 'es')).toBe(ana);
  });

  it('sin traducción (ausente o null): null, nunca el español', () => {
    expect(localizarObra(obra(), 'en')).toBeNull();
    expect(localizarObra(obra({ traducciones: { en: null } }), 'en')).toBeNull();
    expect(localizarArtista(ana, 'en')).toBeNull();
    expect(tieneTraduccion(obra(), 'en')).toBe(false);
    expect(tieneTraduccion(obra(), 'es')).toBe(true);
  });

  it('con traducción: textos y alt traducidos; lo demás (slug, autores, fotos) es la misma entidad', () => {
    const en = localizarObra(traducida, 'en')!;
    expect(en.descripcion).toBe('The Maya moon goddess.');
    expect(en.slug).toBe('ixchel');
    expect(en.autores).toEqual(traducida.autores);
    expect(en.media.map((m) => m.alt)).toEqual(['Ixchel mural', 'Detalle del rostro']);
    expect(en.media.map((m) => m.id)).toEqual(traducida.media.map((m) => m.id));
  });
});

describe('hreflang (alternativasDe)', () => {
  it('con solo español activo: ninguna alternativa', () => {
    expect(alternativasDe(['ana'], ana)).toEqual([]);
    expect(alternativasDe([])).toEqual([]);
  });

  it('con inglés activo: recíprocas solo donde hay traducción, más x-default', () => {
    expect(alternativasDe(['m', 'ixchel'], traducida, ['es', 'en'])).toEqual([
      { hreflang: 'es-MX', ruta: '/es/m/ixchel' },
      { hreflang: 'en', ruta: '/en/m/ixchel' },
      { hreflang: 'x-default', ruta: '/es/m/ixchel' },
    ]);
    expect(alternativasDe(['m', 'ixchel'], obra(), ['es', 'en'])).toEqual([]); // sin traducir
    expect(alternativasDe([], undefined, ['es', 'en'])).toHaveLength(3); // el mapa existe en ambos
  });
});

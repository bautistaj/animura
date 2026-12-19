import { describe, expect, it } from 'vitest';
import type { Artista, Obra } from '@animura/shared';
import { coautores, lugarYMunicipio, normalizar, numeroEnLetra, partirNombre, portadaDe, unirNombres } from './texto';

describe('texto', () => {
  it('parte el nombre para acentuar la última palabra', () => {
    expect(partirNombre('BTAJ MX')).toEqual(['BTAJ', 'MX']);
    expect(partirNombre('La Calle del Café')).toEqual(['La Calle del', 'Café']);
    expect(partirNombre('Eva')).toEqual(['Eva', '']);
  });

  it('une nombres en español', () => {
    expect(unirNombres([])).toBe('');
    expect(unirNombres(['Eva'])).toBe('Eva');
    expect(unirNombres(['BTAJ MX', 'Eva'])).toBe('BTAJ MX y Eva');
    expect(unirNombres(['A', 'B', 'C'])).toBe('A, B y C');
  });

  it('escribe números chicos con letra', () => {
    expect(numeroEnLetra(4)).toBe('Cuatro');
    expect(numeroEnLetra(12)).toBe('12');
  });

  it('normaliza acentos para el buscador', () => {
    expect(normalizar('Drä Hñähñu')).toBe('dra hnahnu');
    expect(normalizar('Día de Muertos')).toContain('dia');
  });

  it('elige la portada y quita al dueño de los coautores', () => {
    const obra = {
      autores: [{ handle: 'btaj', rol: 'autor' }, { handle: 'eva', rol: 'coautor' }],
      media: [{ id: 'x/trazo', etapa: 'trazo', alt: 't' }, { id: 'x/terminado', etapa: 'terminado', alt: 'f', esPortada: true }],
    } as unknown as Obra;
    const artistas = [
      { handle: 'btaj', nombre: 'BTAJ MX', tienePortafolio: true },
      { handle: 'eva', nombre: 'Eva', tienePortafolio: false },
    ] as Artista[];
    expect(portadaDe(obra).id).toBe('x/terminado');
    expect(coautores(obra, artistas, 'btaj').map((a) => a.nombre)).toEqual(['Eva']);
  });

  it('no repite el municipio cuando es el lugar', () => {
    expect(lugarYMunicipio({ lugar: 'Apan', municipio: 'Apan' })).toBe('Apan');
    expect(lugarYMunicipio({ lugar: 'Parque Maestranza', municipio: 'Pachuca' })).toBe('Parque Maestranza, Pachuca');
  });
});

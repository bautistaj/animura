import { describe, expect, it } from 'vitest';
import type { Artista, Obra, Ubicacion } from '@animura/shared';
import { LARGO_DESCRIPCION, LARGO_TITULO, descripcionObra, descripcionPerfil, recortar, tituloMapa, tituloObra, tituloPerfil } from './textos-seo';

const ubicacion = (u: Partial<Ubicacion> = {}): Ubicacion => ({
  punto: { type: 'Point', coordinates: [-98.7, 20.1] },
  lugar: 'Parque',
  municipio: 'Pachuca',
  estado: 'Hidalgo',
  publica: true,
  ...u,
});
const obra = (o: Partial<Obra> = {}): Obra => ({
  slug: 'ixchel',
  tipo: 'mural',
  titulo: 'Ixchel',
  categoria: 'Identidad',
  descripcion: 'La diosa maya de la luna',
  historia: '',
  autores: [],
  media: [],
  estado: 'publicado',
  orden: 1,
  ...o,
});
const ana: Artista = { handle: 'ana', nombre: 'BTAJ MX', tienePortafolio: true, ciudad: 'Pachuca, Hidalgo' };

describe('recortar', () => {
  it('no toca lo que cabe y corta en palabra con «…»', () => {
    expect(recortar('Hola mundo', 20)).toBe('Hola mundo');
    const r = recortar('uno dos tres cuatro cinco seis siete', 20);
    expect(r).toBe('uno dos tres cuatro…');
    expect(r.length).toBeLessThanOrEqual(20);
  });
});

describe('tituloObra', () => {
  it('qué es, de quién y dónde', () => {
    expect(tituloObra(obra({ ubicacion: ubicacion() }), ['BTAJ MX'])).toBe('Ixchel, mural de BTAJ MX en Pachuca');
  });
  it('si no cabe, quita el lugar; luego los coautores', () => {
    const larga = obra({ titulo: 'Luchador frente a la catrina', ubicacion: ubicacion({ municipio: 'Haciendas de Tizayuca' }) });
    expect(tituloObra(larga, ['BTAJ MX', 'Eva'])).toBe('Luchador frente a la catrina, mural de BTAJ MX y Eva');
    const conCoautora = obra({ titulo: 'Un título de obra algo largo', ubicacion: ubicacion() });
    expect(tituloObra(conCoautora, ['BTAJ MX', 'Laura Campos'])).toBe('Un título de obra algo largo, mural de BTAJ MX');
    const muyLarga = obra({ titulo: 'Un título de obra tan largo que no cabe nada más que el título' });
    expect(tituloObra(muyLarga, ['BTAJ MX'])).toBe('Un título de obra tan largo que no cabe nada más que el título');
  });
  it('ubicación privada: sin lugar; ilustración: su tipo', () => {
    expect(tituloObra(obra({ ubicacion: ubicacion({ publica: false }) }), ['BTAJ MX'])).toBe('Ixchel, mural de BTAJ MX');
    expect(tituloObra(obra({ tipo: 'ilustracion', titulo: 'Duplas' }), ['BTAJ MX', 'Laura Campos'])).toBe('Duplas, ilustración de BTAJ MX y Laura Campos');
  });
  it('nunca pasa de 60 si hay una opción que quepa', () => {
    expect(tituloObra(obra({ titulo: 'x'.repeat(40), ubicacion: ubicacion() }), ['Nombre largo de artista'])!.length).toBeLessThanOrEqual(LARGO_TITULO);
  });
});

describe('descripcionObra', () => {
  it('suma qué es, de quién y dónde', () => {
    expect(descripcionObra(obra({ ubicacion: ubicacion() }), ['BTAJ MX'])).toBe('La diosa maya de la luna. Mural de BTAJ MX en Pachuca, Hidalgo.');
  });
  it('no repite el lugar si la descripción ya lo dice', () => {
    expect(descripcionObra(obra({ descripcion: 'Mural en Pachuca, Hidalgo.', ubicacion: ubicacion() }), ['La Calle del Café'])).toBe(
      'Mural en Pachuca, Hidalgo. Mural de La Calle del Café.',
    );
  });
  it('se recorta a 160', () => {
    expect(descripcionObra(obra({ descripcion: 'palabra '.repeat(40) }), ['BTAJ MX']).length).toBeLessThanOrEqual(LARGO_DESCRIPCION);
  });
});

describe('perfil y mapa', () => {
  it('título del perfil con oficio y ciudad', () => {
    expect(tituloPerfil(ana, 'Murales e ilustración')).toBe('BTAJ MX: murales e ilustración en Pachuca, Hidalgo');
    expect(tituloPerfil({ ...ana, ciudad: undefined }, 'Murales')).toBe('BTAJ MX: murales');
  });
  it('descripción del perfil: su bio o qué hace y dónde', () => {
    expect(descripcionPerfil({ ...ana, bioCorta: 'Pinto bardas.' }, 'Murales')).toBe('Pinto bardas.');
    expect(descripcionPerfil(ana, 'Murales')).toMatch(/^Murales de BTAJ MX en Pachuca, Hidalgo: /);
  });
  it('título del mapa con los estados que tienen obras en el mapa', () => {
    expect(tituloMapa([obra({ ubicacion: ubicacion() })], null)).toBe('Mapa de murales y obras en Hidalgo');
    expect(tituloMapa([obra()], null)).toBe('Mapa de murales y obras');
    expect(tituloMapa([], ana)).toBe('Mapa de las obras de BTAJ MX');
  });
});

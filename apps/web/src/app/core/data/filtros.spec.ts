import { describe, expect, it } from 'vitest';
import type { Artista, Obra, Ubicacion } from '@animura/shared';
import { coincideBusqueda, coordenadasValidas, esDeArtista, estadoUbicacion, nombresDeAutores, tienePin } from './filtros';

const ubicacion = (u: Partial<Ubicacion> = {}): Ubicacion => ({
  punto: { type: 'Point', coordinates: [-98.74726, 20.11269] },
  lugar: 'Parque Maestranza',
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
  descripcion: '',
  historia: '',
  autores: [{ handle: 'btaj', rol: 'autor' }],
  ubicacion: ubicacion(),
  media: [],
  estado: 'publicado',
  orden: 1,
  ...o,
});

const artistas: Artista[] = [
  { handle: 'btaj', nombre: 'BTAJ MX', tienePortafolio: true },
  { handle: 'eva', nombre: 'Eva', tienePortafolio: false },
];

describe('coordenadasValidas', () => {
  it('acepta [lng, lat] en rango', () => {
    expect(coordenadasValidas([-98.74726, 20.11269])).toBe(true);
    expect(coordenadasValidas([180, -90])).toBe(true);
  });

  it('rechaza fuera de rango, no finitos o incompletos', () => {
    expect(coordenadasValidas([20.1, -198.7])).toBe(false); // [lat, lng] al revés con lng fuera de rango
    expect(coordenadasValidas([-98.7, 95])).toBe(false);
    expect(coordenadasValidas([Number.NaN, 20])).toBe(false);
    expect(coordenadasValidas([-98.7])).toBe(false);
    expect(coordenadasValidas(null)).toBe(false);
  });
});

describe('tienePin', () => {
  it('pública, confirmada y con punto válido lleva pin', () => {
    expect(tienePin(obra())).toBe(true);
  });

  it('privada no lleva pin aunque tenga coordenadas', () => {
    expect(tienePin(obra({ ubicacion: ubicacion({ publica: false }) }))).toBe(false);
  });

  it('por confirmar no lleva pin aunque tenga coordenadas', () => {
    expect(tienePin(obra({ ubicacion: ubicacion({ porConfirmar: true }) }))).toBe(false);
  });

  it('sin punto, sin ubicación o con coordenadas inválidas no lleva pin', () => {
    expect(tienePin(obra({ ubicacion: ubicacion({ punto: null }) }))).toBe(false);
    expect(tienePin(obra({ ubicacion: undefined }))).toBe(false);
    expect(tienePin(obra({ ubicacion: ubicacion({ punto: { type: 'Point', coordinates: [0, 120] } }) }))).toBe(false);
  });
});

describe('estadoUbicacion', () => {
  it('explica por qué una obra no tiene pin', () => {
    expect(estadoUbicacion(obra())).toBeNull();
    expect(estadoUbicacion(obra({ ubicacion: ubicacion({ publica: false }) }))).toBe('privada');
    expect(estadoUbicacion(obra({ ubicacion: ubicacion({ porConfirmar: true }) }))).toBe('por-confirmar');
    expect(estadoUbicacion(obra({ tipo: 'ilustracion', ubicacion: undefined }))).toBe('por-confirmar');
  });
});

describe('esDeArtista', () => {
  it('incluye autor, coautor y colaborador', () => {
    const o = obra({
      autores: [
        { handle: 'btaj', rol: 'autor' },
        { handle: 'eva', rol: 'coautor' },
        { handle: 'laura-campos', rol: 'colaborador' },
      ],
    });
    expect(esDeArtista(o, 'btaj')).toBe(true);
    expect(esDeArtista(o, 'eva')).toBe(true);
    expect(esDeArtista(o, 'laura-campos')).toBe(true);
    expect(esDeArtista(o, 'lacalledelcafe')).toBe(false);
  });
});

describe('nombresDeAutores', () => {
  it('usa el nombre del artista y, si no existe, el handle', () => {
    const o = obra({ autores: [{ handle: 'btaj', rol: 'autor' }, { handle: 'desconocido', rol: 'colaborador' }] });
    expect(nombresDeAutores(o, artistas)).toEqual(['BTAJ MX', 'desconocido']);
  });
});

describe('coincideBusqueda', () => {
  const o = obra({ titulo: 'Drä Hñähñu', categoria: 'Box', ubicacion: ubicacion({ lugar: 'Unidad Deportiva', municipio: 'Ixmiquilpan' }), autores: [{ handle: 'btaj', rol: 'autor' }, { handle: 'eva', rol: 'coautor' }] });

  it('consulta vacía o con espacios coincide con todo', () => {
    expect(coincideBusqueda(o, '', artistas)).toBe(true);
    expect(coincideBusqueda(o, '   ', artistas)).toBe(true);
  });

  it('busca por título sin acentos ni mayúsculas', () => {
    expect(coincideBusqueda(o, 'hnahnu', artistas)).toBe(true);
    expect(coincideBusqueda(o, 'DRÄ', artistas)).toBe(true);
  });

  it('busca por municipio, lugar, categoría y autores', () => {
    expect(coincideBusqueda(o, 'ixmiquilpan', artistas)).toBe(true);
    expect(coincideBusqueda(o, 'deportiva', artistas)).toBe(true);
    expect(coincideBusqueda(o, 'box', artistas)).toBe(true);
    expect(coincideBusqueda(o, 'eva', artistas)).toBe(true);
    expect(coincideBusqueda(o, 'btaj mx', artistas)).toBe(true);
  });

  it('no coincide con texto ajeno', () => {
    expect(coincideBusqueda(o, 'apan', artistas)).toBe(false);
  });
});

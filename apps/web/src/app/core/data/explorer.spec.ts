import { describe, expect, it } from 'vitest';
import type { Artista, Obra } from '@animura/shared';
import {
  FILTROS_VACIOS,
  filtrarObras,
  filtrosActivos,
  filtrosDesdeQuery,
  hayFiltros,
  opcionesExplorer,
  queryDesdeFiltros,
  type FiltrosExplorer,
} from './explorer';

const punto = (lng: number, lat: number) => ({ type: 'Point' as const, coordinates: [lng, lat] as [number, number] });

const obra = (o: Partial<Obra> & Pick<Obra, 'slug'>): Obra => ({
  tipo: 'mural',
  titulo: o.slug,
  categoria: 'Identidad',
  descripcion: '',
  historia: '',
  autores: [{ handle: 'btaj', rol: 'autor' }],
  media: [],
  estado: 'publicado',
  orden: 1,
  ...o,
});

const OBRAS: Obra[] = [
  obra({ slug: 'ixchel', titulo: 'Ixchel', ubicacion: { punto: punto(-98.74, 20.11), lugar: 'Parque Maestranza', municipio: 'Pachuca', estado: 'Hidalgo', publica: true } }),
  obra({
    slug: 'la-ofrenda',
    titulo: 'La ofrenda que regresa',
    categoria: 'Día de Muertos',
    autores: [{ handle: 'btaj', rol: 'autor' }, { handle: 'eva', rol: 'coautor' }],
    ubicacion: { punto: punto(-98.45, 19.7), lugar: 'Panteón Municipal', municipio: 'Apan', estado: 'Hidalgo', publica: true },
    ar: {} as Obra['ar'],
  }),
  obra({ slug: 'el-viento', titulo: 'El viento dulce de Apan', categoria: 'Día de Muertos', autores: [{ handle: 'lacalle', rol: 'autor' }], ubicacion: { punto: null, lugar: 'Apan', municipio: 'Apan', estado: 'Hidalgo', publica: true, porConfirmar: true }, ar: {} as Obra['ar'] }),
  obra({ slug: 'fresero', titulo: 'Fresero', tipo: 'ilustracion', categoria: 'Lucha libre' }),
];

const ARTISTAS: Artista[] = [
  { handle: 'btaj', nombre: 'BTAJ MX', tienePortafolio: true },
  { handle: 'lacalle', nombre: 'La Calle del Café', tienePortafolio: true },
  { handle: 'eva', nombre: 'Eva', tienePortafolio: false },
  { handle: 'sin-obras', nombre: 'Sin obras', tienePortafolio: true },
];

const f = (cambios: Partial<FiltrosExplorer>): FiltrosExplorer => ({ ...FILTROS_VACIOS, ...cambios });
const slugs = (obras: Obra[]) => obras.map((o) => o.slug);

describe('opcionesExplorer', () => {
  const op = opcionesExplorer(OBRAS, ARTISTAS);

  it('solo ofrece artistas con portafolio y con obras en el ámbito', () => {
    expect(op.artistas.map((a) => a.handle)).toEqual(['btaj', 'lacalle']);
  });

  it('tipos y categorías salen de los datos, en orden estable', () => {
    expect(op.tipos).toEqual(['mural', 'ilustracion']);
    expect(op.categorias).toEqual(['Día de Muertos', 'Identidad', 'Lucha libre']);
  });

  it('indica si hay ubicaciones y AR que filtrar', () => {
    expect(op.hayUbicaciones).toBe(true);
    expect(op.hayAr).toBe(true);
    expect(opcionesExplorer([OBRAS[3]], ARTISTAS)).toMatchObject({ hayUbicaciones: false, hayAr: false });
  });
});

describe('filtrarObras', () => {
  it('sin filtros devuelve todo', () => {
    expect(slugs(filtrarObras(OBRAS, FILTROS_VACIOS, ARTISTAS))).toEqual(['ixchel', 'la-ofrenda', 'el-viento', 'fresero']);
  });

  it('filtra por artista incluyendo coautorías', () => {
    expect(slugs(filtrarObras(OBRAS, f({ artista: 'eva' }), ARTISTAS))).toEqual(['la-ofrenda']);
    expect(slugs(filtrarObras(OBRAS, f({ artista: 'lacalle' }), ARTISTAS))).toEqual(['el-viento']);
  });

  it('filtra por tipo, categoría, ubicación y AR', () => {
    expect(slugs(filtrarObras(OBRAS, f({ tipo: 'ilustracion' }), ARTISTAS))).toEqual(['fresero']);
    expect(slugs(filtrarObras(OBRAS, f({ categoria: 'Día de Muertos' }), ARTISTAS))).toEqual(['la-ofrenda', 'el-viento']);
    expect(slugs(filtrarObras(OBRAS, f({ conUbicacion: true }), ARTISTAS))).toEqual(['ixchel', 'la-ofrenda']);
    expect(slugs(filtrarObras(OBRAS, f({ conAr: true }), ARTISTAS))).toEqual(['la-ofrenda', 'el-viento']);
  });

  it('combina filtros y búsqueda', () => {
    expect(slugs(filtrarObras(OBRAS, f({ categoria: 'Día de Muertos', conUbicacion: true }), ARTISTAS))).toEqual(['la-ofrenda']);
    expect(slugs(filtrarObras(OBRAS, f({ q: 'apan', conAr: true }), ARTISTAS))).toEqual(['la-ofrenda', 'el-viento']);
    expect(slugs(filtrarObras(OBRAS, f({ q: 'apan', artista: 'btaj' }), ARTISTAS))).toEqual(['la-ofrenda']);
  });

  it('una combinación sin resultados devuelve una lista vacía', () => {
    expect(filtrarObras(OBRAS, f({ tipo: 'ilustracion', conUbicacion: true }), ARTISTAS)).toEqual([]);
  });
});

describe('filtrosActivos / hayFiltros', () => {
  it('cuenta filtros sin la búsqueda', () => {
    expect(filtrosActivos(FILTROS_VACIOS)).toBe(0);
    expect(filtrosActivos(f({ artista: 'btaj', conAr: true, q: 'x' }))).toBe(2);
  });

  it('la búsqueda sola cuenta como filtro aplicado, los espacios no', () => {
    expect(hayFiltros(f({ q: 'ixchel' }))).toBe(true);
    expect(hayFiltros(f({ q: '   ' }))).toBe(false);
  });
});

describe('URL compartible', () => {
  const op = opcionesExplorer(OBRAS, ARTISTAS);

  it('ida y vuelta conserva el estado', () => {
    const estado = f({ q: 'día', artista: 'btaj', tipo: 'mural', categoria: 'Día de Muertos', conUbicacion: true, conAr: true });
    const query = queryDesdeFiltros(estado);
    expect(filtrosDesdeQuery(Object.fromEntries(new URLSearchParams(query)), op)).toEqual(estado);
  });

  it('sin filtros no deja query', () => {
    expect(queryDesdeFiltros(FILTROS_VACIOS)).toBe('');
  });

  it('ignora valores desconocidos o inválidos', () => {
    expect(
      filtrosDesdeQuery({ artista: 'sin-obras', tipo: 'escultura', categoria: 'Otra', ubicacion: 'si', ar: 'true', otro: 'x' }, op),
    ).toEqual(FILTROS_VACIOS);
    expect(filtrosDesdeQuery({ artista: 'eva' }, op).artista).toBeNull(); // sin portafolio
  });

  it('recorta búsquedas largas y espacios', () => {
    expect(filtrosDesdeQuery({ q: '  ixchel  ' }, op).q).toBe('ixchel');
    expect(filtrosDesdeQuery({ q: 'x'.repeat(200) }, op).q).toHaveLength(80);
  });
});

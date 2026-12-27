import { describe, expect, it } from 'vitest';
import type { Artista, Media, Obra, Ubicacion } from '@animura/shared';
import { vistaFicha } from './ficha.vista';

const m = (etapa: Media['etapa'], esPortada = false): Media => ({ id: `x/${etapa}`, etapa, alt: etapa, ...(esPortada ? { esPortada } : {}) });
const ubicacion = (u: Partial<Ubicacion> = {}): Ubicacion => ({
  punto: { type: 'Point', coordinates: [-98.7, 20.1] },
  lugar: 'Parque',
  municipio: 'Pachuca',
  estado: 'Hidalgo',
  publica: true,
  ...u,
});
const obra = (o: Partial<Obra> = {}): Obra => ({
  slug: 'mural',
  tipo: 'mural',
  titulo: 'Mural',
  categoria: 'Identidad',
  descripcion: '',
  historia: '',
  autores: [{ handle: 'eva', rol: 'coautor' }, { handle: 'ana', rol: 'autor' }],
  media: [m('terminado', true)],
  estado: 'publicado',
  orden: 1,
  ...o,
});
const ana: Artista = { handle: 'ana', nombre: 'Ana', tienePortafolio: true };
const eva: Artista = { handle: 'eva', nombre: 'Eva', tienePortafolio: false };
const vista = (o: Obra, artistas: Artista[] = [ana, eva]) => vistaFicha({ obra: o, artistas });

describe('vistaFicha', () => {
  it('ordena las fotos del boceto al muro sin repetir la portada', () => {
    const v = vista(obra({ media: [m('terminado', true), m('detalle'), m('artista'), m('trazo'), m('boceto')] }));
    expect(v.portada.etapa).toBe('terminado');
    expect(v.fotos.map((f) => f.etapa)).toEqual(['boceto', 'trazo', 'artista', 'detalle']);
    expect(v.hayProceso).toBe(true);
  });

  it('sin boceto ni trazo no hay proceso', () => {
    expect(vista(obra({ media: [m('terminado', true), m('detalle')] })).hayProceso).toBe(false);
  });

  it('autores con su rol, en orden; los desconocidos se omiten', () => {
    const v = vista(obra({ autores: [{ handle: 'eva', rol: 'coautor' }, { handle: 'nadie', rol: 'autor' }, { handle: 'ana', rol: 'autor' }] }));
    expect(v.autores.map((a) => [a.artista.handle, a.rol])).toEqual([
      ['eva', 'coautor'],
      ['ana', 'autor'],
    ]);
  });

  it('el principal es el primer autor con portafolio; volver lleva a su portafolio', () => {
    const v = vista(obra());
    expect(v.principal?.handle).toBe('ana');
    expect(v.volverA.ruta).toEqual(['/', 'ana']);
  });

  it('sin autores con portafolio: principal es el primero y volver lleva al mapa', () => {
    const v = vista(obra({ autores: [{ handle: 'eva', rol: 'autor' }] }));
    expect(v.principal?.handle).toBe('eva');
    expect(v.volverA.ruta).toEqual(['/']);
    expect(vista(obra({ autores: [] })).principal).toBeNull();
  });

  it('cómo llegar solo con ubicación pública y coordenadas válidas', () => {
    expect(vista(obra({ ubicacion: ubicacion() })).comoLlegar).toBe('https://www.google.com/maps/dir/?api=1&destination=20.1,-98.7');
    expect(vista(obra({ ubicacion: ubicacion({ publica: false }) })).comoLlegar).toBeNull();
    expect(vista(obra({ ubicacion: ubicacion({ punto: null }) })).comoLlegar).toBeNull();
    expect(vista(obra({ ubicacion: ubicacion({ punto: { type: 'Point', coordinates: [500, 20] } }) })).comoLlegar).toBeNull();
    expect(vista(obra()).comoLlegar).toBeNull();
  });
});

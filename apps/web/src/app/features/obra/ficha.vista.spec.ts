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
  it('separa el proceso numerado de las demás fotos, sin repetir la portada', () => {
    const v = vista(obra({ media: [m('terminado', true), m('detalle'), m('artista'), m('proceso'), m('trazo'), m('boceto')] }));
    expect(v.portada.etapa).toBe('terminado');
    expect(v.proceso.map((f) => f.etapa)).toEqual(['boceto', 'trazo', 'proceso']);
    expect(v.masFotos.map((f) => f.etapa)).toEqual(['artista', 'detalle']);
  });

  it('solo con la portada no hay proceso ni más fotos', () => {
    const v = vista(obra());
    expect(v.proceso).toEqual([]);
    expect(v.masFotos).toEqual([]);
  });

  it('autores con su rol, en orden; los desconocidos se omiten', () => {
    const v = vista(obra({ autores: [{ handle: 'eva', rol: 'coautor' }, { handle: 'nadie', rol: 'autor' }, { handle: 'ana', rol: 'autor' }] }));
    expect(v.autores.map((a) => [a.artista.handle, a.rol])).toEqual([
      ['eva', 'coautor'],
      ['ana', 'autor'],
    ]);
  });

  it('enlace de cada autor: su portafolio; si no tiene, su Instagram; si tampoco, ninguno', () => {
    const conIg: Artista = { ...eva, instagram: 'bta.eva' };
    const v = vista(obra(), [ana, conIg]);
    expect(v.autores.find((a) => a.artista.handle === 'ana')).toMatchObject({ ruta: ['/', 'ana'], url: null });
    expect(v.autores.find((a) => a.artista.handle === 'eva')).toMatchObject({ ruta: null, url: 'https://www.instagram.com/bta.eva/' });
    expect(vista(obra()).autores.find((a) => a.artista.handle === 'eva')).toMatchObject({ ruta: null, url: null });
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

  it('datos técnicos: solo los que existen, siempre con el tipo', () => {
    expect(vista(obra({ tipo: 'ilustracion' })).datosTecnicos).toEqual([{ etiqueta: 'Tipo', valor: 'Ilustración' }]);
    const v = vista(obra({ anio: 2026, tecnica: 'Acrílico', tema: 'Box', evento: 'Festival', esFotomontaje: true }));
    expect(v.datosTecnicos.map((d) => d.etiqueta)).toEqual(['Año', 'Tipo', 'Técnica', 'Tema', 'Evento']);
    expect(v.datosTecnicos[1].valor).toBe('Mural (fotomontaje)');
  });

  it('ubicación pública con pin: lugar completo, cómo llegar y ver en el mapa', () => {
    const v = vista(obra({ ubicacion: ubicacion({ direccion: 'Calle 1' }) }));
    expect(v.lugarCorto).toBe('Parque, Pachuca');
    expect(v.ubicacion).toEqual({
      lugar: 'Parque',
      direccion: 'Calle 1',
      municipio: 'Pachuca',
      estado: 'Hidalgo',
      comoLlegar: 'https://www.google.com/maps/dir/?api=1&destination=20.1,-98.7',
      enMapa: { obra: 'mural' },
    });
  });

  it('ubicación pública sin pin (por confirmar o sin coordenadas): sin cómo llegar ni mapa', () => {
    for (const u of [ubicacion({ porConfirmar: true }), ubicacion({ punto: null }), ubicacion({ punto: { type: 'Point', coordinates: [500, 20] } })]) {
      expect(vista(obra({ ubicacion: u })).ubicacion).toMatchObject({ comoLlegar: null, enMapa: null });
    }
  });

  it('ubicación privada: sin bloque y el encabezado solo dice el municipio', () => {
    const v = vista(obra({ ubicacion: ubicacion({ publica: false }) }));
    expect(v.ubicacion).toBeNull();
    expect(v.lugarCorto).toBe('Pachuca');
    expect(vista(obra()).lugarCorto).toBeNull();
  });

  it('relacionadas: hasta 3, sin la obra actual', () => {
    const otras = ['a', 'mural', 'b', 'c', 'd'].map((slug) => obra({ slug }));
    expect(vistaFicha({ obra: obra(), artistas: [ana], relacionadas: otras }).relacionadas.map((o) => o.slug)).toEqual(['a', 'b', 'c']);
    expect(vista(obra()).relacionadas).toEqual([]);
  });
});

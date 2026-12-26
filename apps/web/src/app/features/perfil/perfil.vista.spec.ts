import { describe, expect, it } from 'vitest';
import type { Artista, Obra } from '@animura/shared';
import { creditos, vistaPerfil } from './perfil.vista';

const obra = (o: Partial<Obra> & Pick<Obra, 'slug'>): Obra => ({
  tipo: 'mural',
  titulo: o.slug,
  categoria: 'Identidad',
  descripcion: '',
  historia: '',
  autores: [{ handle: 'ana', rol: 'autor' }],
  media: [],
  estado: 'publicado',
  orden: 1,
  ...o,
});
const ana: Artista = { handle: 'ana', nombre: 'Ana Ruiz', tienePortafolio: true, instagram: 'ana.pinta', bioCorta: 'Pinto bardas. Desde Pachuca, para el barrio.' };
const eva: Artista = { handle: 'eva', nombre: 'Eva', tienePortafolio: false, instagram: 'bta.eva' };
const otra: Artista = { handle: 'otra', nombre: 'Otra', tienePortafolio: true };
const mural = obra({ slug: 'm', evento: 'Festival X', ubicacion: { punto: null, lugar: 'Centro', municipio: 'Apan', estado: 'Hidalgo', publica: true } });
const ilus = obra({ slug: 'i', tipo: 'ilustracion', evento: 'Festival X' });

const vista = (artista: Artista, murales: Obra[] = [mural], ilustraciones: Obra[] = [ilus]) =>
  vistaPerfil({ artista, artistas: [ana, eva, otra], murales, ilustraciones });

describe('vistaPerfil', () => {
  it('parte el nombre, deriva el oficio y quita repetidos de eventos y municipios', () => {
    const v = vista(ana);
    expect(v.nombre).toEqual(['Ana', 'Ruiz']);
    expect(v.oficio).toBe('Murales e ilustración');
    expect(vista(ana, [mural], []).oficio).toBe('Murales');
    expect(vista(ana, [], [ilus]).oficio).toBe('Ilustración');
    expect(v.eventos).toEqual(['Festival X']);
    expect(v.municipios).toEqual(['Apan']);
  });

  it('sin frase: lema y subtítulo salen de bioCorta; con frase, no hay subtítulo', () => {
    expect(vista(ana)).toMatchObject({ frase: 'Pinto bardas.', subtitulo: 'Desde Pachuca, para el barrio.' });
    expect(vista({ ...ana, frase: 'Bardas con historia.' })).toMatchObject({ frase: 'Bardas con historia.', subtitulo: '' });
    expect(vista({ ...ana, bioCorta: undefined }).frase).toBe('Ana Ruiz');
  });

  it('contacto: WhatsApp con mensaje y DM como alterno; solo DM si no hay WhatsApp', () => {
    const conWa = vista({ ...ana, whatsapp: '5217711234567' }).contacto!;
    expect(conWa.canal).toBe('WhatsApp');
    expect(conWa.url).toMatch(/^https:\/\/wa\.me\/5217711234567\?text=Hola%20Ana%20Ruiz/);
    expect(conWa.alterno?.url).toBe('https://ig.me/m/ana.pinta');
    expect(vista(ana).contacto).toMatchObject({ canal: 'DM', url: 'https://ig.me/m/ana.pinta', alterno: null });
    expect(vista({ ...ana, instagram: undefined }).contacto).toBeNull();
  });

  it('otros: artistas con portafolio, sin el dueño', () => {
    expect(vista(ana).otros.map((a) => a.handle)).toEqual(['otra']);
  });
});

describe('creditos', () => {
  const conEva = obra({ slug: 'c', autores: [{ handle: 'ana', rol: 'autor' }, { handle: 'eva', rol: 'coautor' }] });
  it('nombra a los coautores con su Instagram, con o sin el dueño', () => {
    const v = vista(ana);
    expect(creditos(conEva, v)).toBe('Ana Ruiz y Eva (@bta.eva)');
    expect(creditos(conEva, v, false)).toBe('Eva (@bta.eva)');
  });
});

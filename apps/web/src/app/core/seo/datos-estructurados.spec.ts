import { describe, expect, it } from 'vitest';
import type { Artista, Obra, Ubicacion } from '@animura/shared';
import { ldMigas, ldObra, ldPerfil, ldSitio } from './datos-estructurados';

const BASE = 'https://ejemplo.mx';
const ana: Artista = { handle: 'ana', nombre: 'Ana', tienePortafolio: true, instagram: 'ana.pinta', bioCorta: 'Pinto bardas.', fotoId: 'artistas/ana', ciudad: 'Pachuca' };
const eva: Artista = { handle: 'eva', nombre: 'Eva', tienePortafolio: false };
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
  descripcion: 'Una barda.',
  historia: '',
  autores: [],
  media: [{ id: 'mural/terminado', etapa: 'terminado', alt: 'x', esPortada: true }],
  estado: 'publicado',
  orden: 1,
  ...o,
});

describe('datos estructurados', () => {
  it('migas de pan con posición y URL', () => {
    expect(ldMigas([{ nombre: 'Animura', url: 'https://ejemplo.mx/es' }, { nombre: 'Ana', url: 'https://ejemplo.mx/es/ana' }])).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Animura', item: 'https://ejemplo.mx/es' },
        { '@type': 'ListItem', position: 2, name: 'Ana', item: 'https://ejemplo.mx/es/ana' },
      ],
    });
  });

  it('sitio', () => {
    expect(ldSitio(BASE)).toMatchObject({ '@type': 'WebSite', name: 'Animura', url: 'https://ejemplo.mx/es' });
  });

  it('perfil: persona con portafolio, Instagram, bio, foto y ciudad', () => {
    expect(ldPerfil(ana, BASE)).toEqual({
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      url: 'https://ejemplo.mx/es/ana',
      inLanguage: 'es-MX',
      mainEntity: {
        '@type': 'Person',
        name: 'Ana',
        url: 'https://ejemplo.mx/es/ana',
        sameAs: ['https://www.instagram.com/ana.pinta/'],
        description: 'Pinto bardas.',
        image: 'https://ejemplo.mx/media/artistas/ana-og.jpg',
        homeLocation: { '@type': 'Place', name: 'Pachuca' },
      },
    });
  });

  it('obra pública: autores (sin url si no tienen portafolio), datos y lugar con coordenadas', () => {
    const ld = ldObra(obra({ anio: 2026, tecnica: 'Acrílico', ubicacion: ubicacion() }), [ana, eva], BASE);
    expect(ld).toMatchObject({
      '@type': 'VisualArtwork',
      name: 'Mural',
      url: 'https://ejemplo.mx/es/m/mural',
      image: 'https://ejemplo.mx/media/mural/terminado-og.jpg',
      artform: 'Mural',
      dateCreated: '2026',
      artMedium: 'Acrílico',
      genre: 'Identidad',
      locationCreated: { name: 'Parque', address: { addressLocality: 'Pachuca', addressCountry: 'MX' }, geo: { latitude: 20.1, longitude: -98.7 } },
    });
    expect((ld['creator'] as object[])[1]).toEqual({ '@type': 'Person', name: 'Eva' });
  });

  it('obra con ubicación privada: sin lugar; por confirmar: lugar sin coordenadas', () => {
    expect(ldObra(obra({ ubicacion: ubicacion({ publica: false }) }), [ana], BASE)).not.toHaveProperty('locationCreated');
    const porConfirmar = ldObra(obra({ ubicacion: ubicacion({ porConfirmar: true }) }), [ana], BASE);
    expect(porConfirmar['locationCreated']).not.toHaveProperty('geo');
  });

  it('sin año ni técnica no inventa esos campos', () => {
    const ld = ldObra(obra({ tipo: 'ilustracion' }), [ana], BASE);
    expect(ld).not.toHaveProperty('dateCreated');
    expect(ld).not.toHaveProperty('artMedium');
    expect(ld['artform']).toBe('Ilustración');
  });
});

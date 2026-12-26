import { describe, expect, it } from 'vitest';
import type { Artista, BloquePremium, Media, Obra } from '@animura/shared';
import { BLOQUES_STANDARD, obraDePortada, resolverPortafolio, tieneProceso } from './portafolio';

const media = (...etapas: Media['etapa'][]): Media[] => etapas.map((etapa, i) => ({ id: `x/${etapa}`, etapa, alt: etapa, esPortada: i === 0 }));
const ubicacion = { punto: { type: 'Point' as const, coordinates: [-98.7, 20.1] as [number, number] }, lugar: 'Parque', municipio: 'Pachuca', estado: 'Hidalgo', publica: true };

const obra = (o: Partial<Obra> & Pick<Obra, 'slug'>): Obra => ({
  tipo: 'mural',
  titulo: o.slug,
  categoria: 'Identidad',
  descripcion: '',
  historia: '',
  autores: [{ handle: 'ana', rol: 'autor' }],
  media: media('terminado'),
  estado: 'publicado',
  orden: 1,
  ...o,
});

const conProceso = obra({ slug: 'con-proceso', ubicacion, media: media('terminado', 'boceto', 'trazo') });
const sinProceso = obra({ slug: 'sin-proceso', ubicacion });
const ilustracion = obra({ slug: 'ilus', tipo: 'ilustracion' });
const OBRAS = [sinProceso, conProceso, ilustracion];

const artista = (a: Partial<Artista> = {}): Artista => ({
  handle: 'ana',
  nombre: 'Ana',
  tienePortafolio: true,
  instagram: 'ana',
  bioLarga: 'Pinto murales.',
  ...a,
});
const premium = (bloques?: BloquePremium[], extra: object = {}): Partial<Artista> => ({
  portafolio: { variante: 'premium', premium: { ...(bloques ? { bloques } : {}), ...extra } },
});
const tipos = (r: ReturnType<typeof resolverPortafolio>) => r.bloques.map((b) => b.tipo);

describe('tieneProceso', () => {
  it('pide boceto, trazo y muro (terminado o artista)', () => {
    expect(tieneProceso(conProceso)).toBe(true);
    expect(tieneProceso(obra({ slug: 'a', media: media('artista', 'boceto', 'trazo') }))).toBe(true);
    expect(tieneProceso(obra({ slug: 'b', media: media('terminado', 'boceto') }))).toBe(false);
  });
});

describe('obraDePortada', () => {
  it('usa la destacada si es del artista; si no, el primer mural', () => {
    expect(obraDePortada(artista({ destacada: 'con-proceso' }), OBRAS)?.slug).toBe('con-proceso');
    expect(obraDePortada(artista({ destacada: 'ajena' }), OBRAS)?.slug).toBe('sin-proceso');
    expect(obraDePortada(artista(), [ilustracion])?.slug).toBe('ilus');
    expect(obraDePortada(artista(), [])).toBeNull();
  });
});

describe('Standard', () => {
  it('sin `portafolio` es Standard con su orden fijo', () => {
    const r = resolverPortafolio(artista(), OBRAS);
    expect(r.variante).toBe('standard');
    expect(r.portada.estilo).toBe('standard');
    expect(r.galeria).toBe('cuadricula');
    expect(tipos(r)).toEqual(BLOQUES_STANDARD);
  });

  it('no incluye bloques de Premium aunque haya datos (proceso, cifras)', () => {
    expect(tipos(resolverPortafolio(artista(), OBRAS))).not.toContain('proceso');
    expect(tipos(resolverPortafolio(artista(), OBRAS))).not.toContain('cifras');
  });

  it('omite los bloques sin datos', () => {
    const r = resolverPortafolio(artista({ bioLarga: undefined, instagram: undefined }), [ilustracion]);
    expect(tipos(r)).toEqual(['ilustraciones']);
  });

  it('variante "standard" explícita ignora la config premium', () => {
    const r = resolverPortafolio(artista({ portafolio: { variante: 'standard', premium: { bloques: [{ tipo: 'cifras' }] } } }), OBRAS);
    expect(r.variante).toBe('standard');
  });
});

describe('no repetir la foto de portada', () => {
  it('un bloque cuya única obra es la de la portada va compacto', () => {
    const r = resolverPortafolio(artista({ bioLarga: undefined }), [sinProceso]);
    expect(r.portada.obra).toBe(sinProceso);
    expect(r.bloques[0]).toEqual({ tipo: 'murales', obras: [sinProceso], compacto: true });
  });

  it('con más obras, o si la portada es otra, no va compacto', () => {
    const r = resolverPortafolio(artista(), OBRAS);
    expect(r.bloques.find((b) => b.tipo === 'murales')).toMatchObject({ compacto: false });
    // la única ilustración no es la portada (la portada es el primer mural)
    expect(r.bloques.find((b) => b.tipo === 'ilustraciones')).toMatchObject({ compacto: false });
  });

  it('aplica igual a ilustraciones cuando la portada es la ilustración', () => {
    const r = resolverPortafolio(artista(), [ilustracion]);
    expect(r.bloques.find((b) => b.tipo === 'ilustraciones')).toMatchObject({ compacto: true });
  });
});

describe('Premium', () => {
  it('respeta el orden y resuelve cada bloque con sus datos', () => {
    const r = resolverPortafolio(
      artista(premium([{ tipo: 'cita', texto: '  Pinto lo que el barrio reconoce. ', fuente: 'Ana' }, { tipo: 'destacada', obra: 'sin-proceso' }, { tipo: 'proceso' }, { tipo: 'contacto' }])),
      OBRAS,
    );
    expect(r.variante).toBe('premium');
    expect(r.bloques).toEqual([
      { tipo: 'cita', texto: 'Pinto lo que el barrio reconoce.', fuente: 'Ana' },
      { tipo: 'destacada', obra: sinProceso, compacto: true }, // es la obra de la portada
      { tipo: 'proceso', obra: conProceso }, // sin `obra`: la primera con proceso
      { tipo: 'contacto' },
    ]);
  });

  it('sin `bloques` usa el orden Premium por defecto', () => {
    expect(tipos(resolverPortafolio(artista(premium()), OBRAS))).toEqual(['cifras', 'murales', 'proceso', 'ilustraciones', 'mapa', 'firma', 'contacto']);
  });

  it('omite bloques sin datos, de otras obras o desconocidos, y no repite los únicos', () => {
    const r = resolverPortafolio(
      artista(
        premium([
          { tipo: 'proceso', obra: 'sin-proceso' }, // la obra no tiene proceso
          { tipo: 'destacada', obra: 'de-otro-artista' },
          { tipo: 'cita', texto: '   ' },
          { tipo: 'escultura' } as unknown as BloquePremium,
          { tipo: 'murales' },
          { tipo: 'murales' },
          { tipo: 'cita', texto: 'Una' },
          { tipo: 'cita', texto: 'Dos' },
        ]),
      ),
      OBRAS,
    );
    expect(tipos(r)).toEqual(['murales', 'cita', 'cita']);
  });

  it('estilos inválidos usan los de Premium por defecto', () => {
    const r = resolverPortafolio(artista(premium(undefined, { portada: { estilo: 'neón' }, galeria: { presentacion: 'carrusel' } })), OBRAS);
    expect(r.portada.estilo).toBe('foto-completa');
    expect(r.galeria).toBe('mosaico');
  });

  it('estilos válidos se respetan', () => {
    const r = resolverPortafolio(artista(premium(undefined, { portada: { estilo: 'dividida' }, galeria: { presentacion: 'lista-grande' } })), OBRAS);
    expect(r.portada.estilo).toBe('dividida');
    expect(r.galeria).toBe('lista-grande');
  });
});

describe('caída a Standard', () => {
  it('premium sin objeto `premium`', () => {
    const r = resolverPortafolio(artista({ portafolio: { variante: 'premium' } }), OBRAS);
    expect(r.variante).toBe('standard');
    expect(r.motivo).toBe('premium sin configuración');
    expect(tipos(r)).toEqual(BLOQUES_STANDARD);
  });

  it('premium cuyos bloques no tienen datos', () => {
    const r = resolverPortafolio(artista(premium([{ tipo: 'destacada', obra: 'no-existe' }])), OBRAS);
    expect(r.variante).toBe('standard');
    expect(r.motivo).toBe('premium sin bloques con datos');
  });

  it('variante desconocida', () => {
    const r = resolverPortafolio(artista({ portafolio: { variante: 'oro' as 'premium' } }), OBRAS);
    expect(r.variante).toBe('standard');
  });

  it('no depende del handle: dos artistas con la misma config resuelven igual', () => {
    const config = premium([{ tipo: 'murales' }]);
    const a = resolverPortafolio(artista({ handle: 'btaj', ...config }), OBRAS);
    const b = resolverPortafolio(artista({ handle: 'otra', ...config }), OBRAS);
    expect(a).toEqual(b);
  });
});

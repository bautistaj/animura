import { JsonObrasRepository } from './json-obras.repository';

describe('JsonObrasRepository', () => {
  const repo = new JsonObrasRepository();

  it('encuentra una obra por slug', async () => {
    const obra = await repo.porSlug('ixchel');
    expect(obra?.titulo).toBe('Ixchel');
  });

  it('devuelve null si el slug no existe', async () => {
    expect(await repo.porSlug('no-existe')).toBeNull();
  });

  it('incluye murales donde el artista es coautor', async () => {
    const deEva = await repo.listar({ artista: 'eva' });
    expect(deEva.map((o) => o.slug)).toContain('la-ofrenda-que-regresa');
  });

  it('el mapa solo recibe obras públicas con coordenadas', async () => {
    const enMapa = await repo.listar({ soloConUbicacion: true });
    expect(enMapa.every((o) => o.ubicacion?.publica && o.ubicacion.punto)).toBe(true);
    expect(enMapa.map((o) => o.slug)).not.toContain('fresero'); // ilustración, sin ubicación
  });

  it('las coordenadas van como [lng, lat]', async () => {
    const [lng, lat] = (await repo.porSlug('ixchel'))!.ubicacion!.punto!.coordinates;
    expect(lng).toBeLessThan(-86);
    expect(lat).toBeGreaterThan(14);
  });
});

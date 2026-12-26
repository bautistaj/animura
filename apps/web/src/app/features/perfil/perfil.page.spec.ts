import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import type { Artista, PortafolioArtista } from '@animura/shared';
import { SeoService } from '../../core/seo/seo.service';
import { JsonObrasRepository } from '../../core/data/json-obras.repository';
import type { DatosPerfil } from '../../core/data/resolvers';
import { PerfilPage } from './perfil.page';

/**
 * Render real del perfil con datos de data/*.json, cambiando solo `portafolio`.
 * Cubre lo que el e2e no puede (el build prerenderiza la config real): un Premium inválido cae a Standard.
 */
async function datosCon(portafolio: PortafolioArtista | undefined): Promise<DatosPerfil> {
  const repo = new JsonObrasRepository();
  const artistas = await repo.artistas();
  const base = artistas.find((a) => a.tienePortafolio && a.portafolio?.variante === 'premium') ?? artistas.find((a) => a.tienePortafolio)!;
  const artista: Artista = { ...base, portafolio };
  const obras = await repo.listar({ artista: artista.handle });
  return {
    artista,
    artistas,
    murales: obras.filter((o) => o.tipo === 'mural'),
    ilustraciones: obras.filter((o) => o.tipo !== 'mural'),
  };
}

async function render(portafolio: PortafolioArtista | undefined) {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: SeoService, useValue: { aplicar: () => {} } }],
  });
  const f = TestBed.createComponent(PerfilPage);
  f.componentRef.setInput('datos', await datosCon(portafolio));
  f.detectChanges();
  await f.whenStable();
  const raiz = f.nativeElement as HTMLElement;
  return {
    variante: raiz.querySelector('main')?.getAttribute('data-variante'),
    bloques: [...raiz.querySelectorAll('main [data-bloque]')].map((e) => e.getAttribute('data-bloque')),
    raiz,
  };
}

const STANDARD = ['murales', 'mapa', 'ilustraciones', 'firma', 'contacto'];

describe('PerfilPage: Standard / Premium', () => {
  it('sin `portafolio` pinta Standard con la línea de trayectoria y sin bloques Premium', async () => {
    const r = await render(undefined);
    expect(r.variante).toBe('standard');
    expect(r.bloques.every((b) => STANDARD.includes(b!))).toBe(true);
    expect(r.raiz.querySelector('.p-confianza, [aria-label="Trayectoria"]')).not.toBeNull();
    expect(r.raiz.querySelector('#proceso, .p-cifras, .p-destacada, .p-cita')).toBeNull();
  });

  it('Premium válido pinta los bloques en el orden configurado', async () => {
    const r = await render({ variante: 'premium', premium: { bloques: [{ tipo: 'contacto' }, { tipo: 'cita', texto: 'Una cita' }, { tipo: 'murales' }] } });
    expect(r.variante).toBe('premium');
    expect(r.bloques).toEqual(['contacto', 'cita', 'murales']);
    expect(r.raiz.querySelector('.p-portada--foto-completa')).not.toBeNull();
  });

  it('Premium sin objeto `premium` cae a Standard', async () => {
    const r = await render({ variante: 'premium' });
    expect(r.variante).toBe('standard');
    expect(r.raiz.querySelector('.p-cifras, .p-destacada, .p-cita')).toBeNull();
  });

  it('Premium cuyos bloques no tienen datos cae a Standard', async () => {
    const r = await render({ variante: 'premium', premium: { bloques: [{ tipo: 'destacada', obra: 'no-existe' }, { tipo: 'cita', texto: '  ' }] } });
    expect(r.variante).toBe('standard');
    expect(r.raiz.querySelector('.p-portada--standard')).not.toBeNull();
  });
});

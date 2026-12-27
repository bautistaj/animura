import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarTraducciones } from './validar-traducciones.mjs';

const obra = (traducciones) => ({ slug: 'ixchel', media: [{ id: 'ixchel/terminado' }], traducciones });

test('sin traducciones, o con null explícito: válido', () => {
  assert.deepEqual(validarTraducciones(obra(undefined), 'obra'), []);
  assert.deepEqual(validarTraducciones(obra({ en: null }), 'obra'), []);
  assert.deepEqual(validarTraducciones({ handle: 'ana', traducciones: { en: null } }, 'artista'), []);
});

test('obra traducida completa: válida', () => {
  const t = { en: { titulo: 'Ixchel', descripcion: 'The Maya goddess.', historia: 'Painted in Pachuca.', alt: { 'ixchel/terminado': 'Ixchel mural' } } };
  assert.deepEqual(validarTraducciones(obra(t), 'obra'), []);
});

test('errores: idioma, campos, obligatorios, vacíos y fotos inexistentes', () => {
  const errores = validarTraducciones(
    obra({ fr: { titulo: 'x' }, es: { titulo: 'x' }, en: { titulo: ' ', descripcion: 'ok', slug: 'otro', alt: { 'ixchel/otra': 'x' } } }),
    'obra',
  );
  assert.ok(errores.some((e) => e.includes('(fr): idioma no soportado')));
  assert.ok(errores.some((e) => e.includes('(es): el idioma por defecto va en los campos base')));
  assert.ok(errores.some((e) => e.includes('(en): falta «historia»')));
  assert.ok(errores.some((e) => e.includes('(en): «titulo» está vacío')));
  assert.ok(errores.some((e) => e.includes('(en): «slug» no se traduce')));
  assert.ok(errores.some((e) => e.includes('la foto «ixchel/otra», que la obra no tiene')));
});

test('artista: listas de textos', () => {
  assert.deepEqual(validarTraducciones({ handle: 'ana', traducciones: { en: { bioCorta: 'I paint walls.', pasosEncargo: ['Write me'] } } }, 'artista'), []);
  assert.equal(validarTraducciones({ handle: 'ana', traducciones: { en: { pasosEncargo: 'no es lista' } } }, 'artista').length, 1);
});

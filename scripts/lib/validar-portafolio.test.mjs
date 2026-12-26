import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarPortafolio } from './validar-portafolio.mjs';

const obras = [
  { slug: 'suya', autores: [{ handle: 'ana' }] },
  { slug: 'de-otro', autores: [{ handle: 'otro' }] },
];
const con = (portafolio) => validarPortafolio({ handle: 'ana', portafolio }, obras);

test('sin portafolio o con una config válida no hay errores', () => {
  assert.deepEqual(validarPortafolio({ handle: 'ana' }, obras), []);
  assert.deepEqual(con({ variante: 'standard' }), []);
  assert.deepEqual(con({ variante: 'premium' }), []);
  assert.deepEqual(
    con({
      variante: 'premium',
      premium: {
        portada: { estilo: 'dividida' },
        galeria: { presentacion: 'mosaico' },
        bloques: [{ tipo: 'cifras' }, { tipo: 'proceso' }, { tipo: 'proceso', obra: 'suya' }, { tipo: 'destacada', obra: 'suya' }, { tipo: 'cita', texto: 'Hola', fuente: 'Ana' }],
      },
    }),
    [],
  );
});

test('variante, estilos y presentación inválidos', () => {
  const e = con({ variante: 'oro', premium: { portada: { estilo: 'neón' }, galeria: { presentacion: 'carrusel' } } });
  assert.equal(e.length, 3);
  assert.match(e[0], /variante/);
  assert.match(e[1], /portada\.estilo/);
  assert.match(e[2], /galeria\.presentacion/);
});

test('formas inválidas', () => {
  assert.match(con('premium')[0], /debe ser un objeto/);
  assert.match(con({ variante: 'premium', premium: [] })[0], /premium debe ser un objeto/);
  assert.match(con({ variante: 'premium', premium: { bloques: {} } })[0], /bloques debe ser una lista/);
});

test('bloques: tipo desconocido, obras ajenas o inexistentes, destacada sin obra, cita vacía', () => {
  const e = con({
    variante: 'premium',
    premium: {
      bloques: [{ tipo: 'escultura' }, { tipo: 'destacada', obra: 'de-otro' }, { tipo: 'proceso', obra: 'no-existe' }, { tipo: 'destacada' }, { tipo: 'cita', texto: '  ' }],
    },
  });
  assert.equal(e.length, 5);
  assert.match(e[0], /bloque 1: tipo desconocido \(escultura\)/);
  assert.match(e[1], /"de-otro" no es suya/);
  assert.match(e[2], /"no-existe" no existe/);
  assert.match(e[3], /destacada.*falta "obra"/);
  assert.match(e[4], /cita.*no puede estar vacío/);
});

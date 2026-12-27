import { test } from 'node:test';
import assert from 'node:assert/strict';
import { destinoDe, nginxRedirecciones } from './redirecciones.mjs';

const artistas = [
  { handle: 'ana', tienePortafolio: true },
  { handle: 'eva', tienePortafolio: false },
];

test('cada URL vieja va a su equivalente en /es con un solo salto', () => {
  assert.equal(destinoDe('/', artistas), '/es');
  assert.equal(destinoDe('/es/', artistas), '/es');
  assert.equal(destinoDe('/ana', artistas), '/es/ana');
  assert.equal(destinoDe('/ana/', artistas), '/es/ana');
  assert.equal(destinoDe('/ana/mapa', artistas), '/es/ana/mapa');
  assert.equal(destinoDe('/m/mural', artistas), '/es/m/mural');
  assert.equal(destinoDe('/m/mural/vivo', artistas), '/es/m/mural/vivo');
  assert.equal(destinoDe('/ar/mural/', artistas), '/es/m/mural/vivo');
});

test('lo que nunca existió no se redirige (sigue siendo 404)', () => {
  assert.equal(destinoDe('/eva', artistas), null); // sin portafolio
  assert.equal(destinoDe('/no-existe', artistas), null);
  assert.equal(destinoDe('/es/ana', artistas), null); // ya es la URL actual
  assert.equal(destinoDe('/es', artistas), null);
});

test('ningún destino es a su vez una URL vieja (sin cadenas)', () => {
  for (const r of ['/', '/es/', '/ana', '/ana/mapa', '/m/x', '/m/x/vivo', '/ar/x/']) {
    assert.equal(destinoDe(destinoDe(r, artistas), artistas), null, r);
  }
});

test('config de Nginx con locations exactas y de patrón', () => {
  const conf = nginxRedirecciones(artistas);
  assert.match(conf, /^location = \/ \{ return 301 \/es; \}$/m);
  assert.match(conf, /^location = \/ana\/ \{ return 301 \/es\/ana; \}$/m);
  assert.match(conf, /^location ~ "\^\/m\/\(\[\^\/\]\+\)\/\?\$" \{ return 301 \/es\/m\/\$1; \}$/m);
  assert.doesNotMatch(conf, /\/eva/);
});

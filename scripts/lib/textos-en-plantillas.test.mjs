/**
 * Ningún componente de apps/web escribe texto de interfaz a mano: todo sale del catálogo
 * (apps/web/src/app/core/i18n/mensajes.ts) con Idioma.textos(). Revisa el texto visible y los
 * atributos accesibles (aria-label, alt, title, placeholder) de cada plantilla.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = new URL('../../apps/web/src/app/', import.meta.url).pathname;
/** Marca y símbolos que no se traducen */
const PERMITIDOS = new Set(['Animura', 'Ani', 'mura', 'Instagram']);

function* componentes(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) yield* componentes(p);
    else if (n.endsWith('.ts') && !n.endsWith('.spec.ts')) yield p;
  }
}

/** Quita las cabeceras de control: @if (…), @for (…; track …), @let x = …; @else, @empty… */
function sinControl(t) {
  let r = '';
  for (let i = 0; i < t.length; i++) {
    const m = t.slice(i).match(/^@(if|else if|for|switch|case|defer|let|else|empty|default)\b/);
    if (!m) { r += t[i]; continue; }
    i += m[0].length;
    if (m[1] === 'let') { while (i < t.length && t[i] !== ';') i++; continue; }
    while (t[i] === ' ') i++;
    if (t[i] === '(') {
      let n = 0;
      for (; i < t.length; i++) { if (t[i] === '(') n++; else if (t[i] === ')' && --n === 0) break; }
    } else i--;
    r += ' ';
  }
  return r;
}

export function textosFijos(plantilla) {
  const hallados = [];
  // Texto entre etiquetas, sin interpolaciones {{ }}, comentarios ni cabeceras de control
  const sinInterp = sinControl(plantilla.replace(/\{\{[\s\S]*?\}\}/g, ' ').replace(/<!--[\s\S]*?-->/g, ' '));
  for (const m of sinInterp.matchAll(/>([^<>]+)</g)) {
    for (const palabra of m[1].split(/[\s·•|,.:;!?¿¡()«»"'→↗←—–-]+/)) {
      if (/\p{L}{2,}/u.test(palabra) && !PERMITIDOS.has(palabra) && !/[{}()=]/.test(palabra)) hallados.push(palabra);
    }
  }
  for (const m of plantilla.matchAll(/\s(aria-label|alt|title|placeholder)="([^"]*)"/g)) {
    if (/\p{L}{2,}/u.test(m[2]) && !PERMITIDOS.has(m[2])) hallados.push(`${m[1]}="${m[2]}"`);
  }
  return hallados;
}

test('las plantillas no tienen texto de interfaz escrito a mano', () => {
  const problemas = [];
  for (const f of componentes(RAIZ)) {
    for (const m of readFileSync(f, 'utf8').matchAll(/template:\s*`([\s\S]*?)`,?\n/g)) {
      const fijos = textosFijos(m[1]);
      if (fijos.length) problemas.push(`${f.replace(RAIZ, '')}: ${[...new Set(fijos)].join(', ')}`);
    }
  }
  assert.deepEqual(problemas, []);
});

test('el detector encuentra texto fijo y deja pasar lo interpolado', () => {
  assert.deepEqual(textosFijos('<a>Hola mundo</a>'), ['Hola', 'mundo']);
  assert.deepEqual(textosFijos('<button aria-label="Cerrar"></button>'), ['aria-label="Cerrar"']);
  assert.deepEqual(textosFijos('<a>{{ t().comun.cerrar }}</a> <b>Animura</b>'), []);
  assert.deepEqual(textosFijos('@if (x) { <span>{{ y }}</span> }'), []);
  assert.deepEqual(textosFijos('@for (o of obras(); track o.slug; let i = $index) { <b>{{ o }}</b> } @if (a; as b) { <i>{{ b }}</i> }'), []);
  assert.deepEqual(textosFijos('@let v = vista(); <p>@if (o.n > 1) { · con {{ x }} }</p>'), ['con']);
});

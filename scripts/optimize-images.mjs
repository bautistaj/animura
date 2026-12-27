#!/usr/bin/env node
/**
 * Genera las imágenes públicas a partir de data/media-src/**.jpg:
 *   apps/web/public/media/<id>-<ancho>.webp  (240, 480, 960 y 1600 px; los mismos que TAMANOS_IMAGEN)
 *
 * WebP calidad 72 con effort 6: ~15 % menos que calidad 78 sin diferencia visible. Si cambian los
 * anchos o la calidad, todo se regenera (se guardan en media/.ajustes.json).
 *
 * sharp no copia metadatos (EXIF/GPS) salvo que se le pida, así que las
 * fotos públicas no revelan la ubicación de quien las tomó.
 *
 * Uso: node scripts/optimize-images.mjs
 */
import sharp from 'sharp';
import { readdirSync, statSync, mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(root, 'data/media-src');
const OUT = join(root, 'apps/web/public/media');
const ANCHOS = [240, 480, 960, 1600];
const WEBP = { quality: 72, effort: 6 };
const AJUSTES = JSON.stringify({ ANCHOS, WEBP });
const archivoAjustes = join(OUT, '.ajustes.json');
const ajustesCambiaron = !existsSync(archivoAjustes) || readFileSync(archivoAjustes, 'utf8') !== AJUSTES;

function* jpgs(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) yield* jpgs(p);
    else if (/\.jpe?g$/i.test(n)) yield p;
  }
}

let hechas = 0;
let saltadas = 0;
for (const src of jpgs(SRC)) {
  const id = relative(SRC, src).replace(/\.jpe?g$/i, '').split('\\').join('/');
  const mtime = statSync(src).mtimeMs;
  for (const w of ANCHOS) {
    const out = join(OUT, `${id}-${w}.webp`);
    if (!ajustesCambiaron && existsSync(out) && statSync(out).mtimeMs >= mtime) {
      saltadas++;
      continue;
    }
    mkdirSync(dirname(out), { recursive: true });
    await sharp(src).rotate().resize({ width: w, withoutEnlargement: true }).webp(WEBP).toFile(out);
    hechas++;
  }
}
mkdirSync(OUT, { recursive: true });
writeFileSync(archivoAjustes, AJUSTES);
console.log(`✓ imágenes: ${hechas} generadas, ${saltadas} al día`);

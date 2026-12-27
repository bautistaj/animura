#!/usr/bin/env node
/**
 * Genera las imágenes públicas a partir de data/media-src/**.jpg:
 *   apps/web/public/media/<id>-<ancho>.webp  (240, 480, 960 y 1600 px; los mismos que TAMANOS_IMAGEN)
 *
 * Además, para compartir en redes (og:image): <id>-og.jpg de 1200×630, JPG porque WhatsApp y otras
 * apps no siempre muestran WebP en la vista previa. Solo para portadas de obras y fotos de artistas.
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
const OG = { ancho: 1200, alto: 630, jpeg: { quality: 80, mozjpeg: true }, version: 2 };

/**
 * og:image de 1200×630. Las horizontales se recortan al centro. Las verticales o casi cuadradas
 * (ilustraciones, fotos de murales en vertical, retratos) se muestran completas sobre la misma
 * imagen desenfocada y oscurecida: un recorte a 1.9:1 les cortaría la cabeza o el rostro.
 */
async function imagenOg(src, out) {
  const base = sharp(src).rotate();
  const { width, height } = await base.clone().metadata().then((m) => (m.orientation >= 5 ? { width: m.height, height: m.width } : m));
  if (width / height >= 1.5) {
    await base.resize(OG.ancho, OG.alto, { fit: 'cover' }).jpeg(OG.jpeg).toFile(out);
    return;
  }
  const fondo = await base.clone().resize(OG.ancho, OG.alto, { fit: 'cover' }).blur(28).modulate({ brightness: 0.55 }).toBuffer();
  const frente = await base.clone().resize({ height: OG.alto, width: OG.ancho, fit: 'inside' }).toBuffer();
  await sharp(fondo).composite([{ input: frente, gravity: 'centre' }]).jpeg(OG.jpeg).toFile(out);
}
const AJUSTES = JSON.stringify({ ANCHOS, WEBP, OG });
const archivoAjustes = join(OUT, '.ajustes.json');
const ajustesCambiaron = !existsSync(archivoAjustes) || readFileSync(archivoAjustes, 'utf8') !== AJUSTES;

function* jpgs(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) yield* jpgs(p);
    else if (/\.jpe?g$/i.test(n)) yield p;
  }
}

/** Ids que salen como og:image: portada de cada obra (esPortada o la primera) y foto de cada artista. */
const leer = (f) => JSON.parse(readFileSync(join(root, 'data', f), 'utf8'));
const CON_OG = new Set([
  ...leer('obras.json').obras.map((o) => (o.media.find((m) => m.esPortada) ?? o.media[0])?.id),
  ...leer('artistas.json').artistas.map((a) => a.fotoId),
].filter(Boolean));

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
  if (CON_OG.has(id)) {
    const out = join(OUT, `${id}-og.jpg`);
    if (!ajustesCambiaron && existsSync(out) && statSync(out).mtimeMs >= mtime) saltadas++;
    else {
      await imagenOg(src, out);
      hechas++;
    }
  }
}
mkdirSync(OUT, { recursive: true });
writeFileSync(archivoAjustes, AJUSTES);
console.log(`✓ imágenes: ${hechas} generadas, ${saltadas} al día`);

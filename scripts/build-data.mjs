#!/usr/bin/env node
/**
 * Valida data/*.json y genera apps/ar/artworks.json para el visor AR, y robots.txt y sitemap.xml
 * en apps/web/public/ (Angular los copia a la raíz del sitio).
 *
 * data/obras.json es la fuente de verdad. apps/ar/artworks.json se genera
 * con la misma forma que el visor ya leía, así el visor no cambia.
 *
 * Uso:  node scripts/build-data.mjs
 * Env:  PUBLIC_BASE_URL (por defecto https://animura.bautistaj.dev)
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { validarPortafolio } from './lib/validar-portafolio.mjs';
import { alternosPorRuta, imagenesPorRuta, robotsTxt, rutasPublicas, sitemapXml } from './lib/sitemap.mjs';
import { IDIOMAS, nginxRedirecciones } from './lib/redirecciones.mjs';
import { validarTraducciones } from './lib/validar-traducciones.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = (process.env.PUBLIC_BASE_URL ?? 'https://animura.bautistaj.dev').replace(/\/$/, '');

const ACENTO_POR_CATEGORIA = {
  Box: '#D92B20',
  'Lucha libre': '#F2C230',
  Rap: '#7136D9',
  Identidad: '#178F82',
  'Día de Muertos': '#E87820',
};
// Los códigos de idioma también: /es y /en son prefijos de ruta
const HANDLES_RESERVADOS = ['m', 'ar', 'api', 'assets', 'media', 'panel', ...IDIOMAS.soportados];
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const { artistas } = JSON.parse(readFileSync(join(root, 'data/artistas.json'), 'utf8'));
const { obras } = JSON.parse(readFileSync(join(root, 'data/obras.json'), 'utf8'));

const errores = [];
const avisos = [];

// ── Artistas ───────────────────────────────────────────────
const handles = new Set();
for (const a of artistas) {
  if (!SLUG_RE.test(a.handle)) errores.push(`Artista "${a.handle}": handle inválido (minúsculas, números y guiones).`);
  if (HANDLES_RESERVADOS.includes(a.handle)) errores.push(`Artista "${a.handle}": handle reservado.`);
  if (handles.has(a.handle)) errores.push(`Artista "${a.handle}": handle duplicado.`);
  handles.add(a.handle);
  if (a.whatsapp && !/^\d{10,15}$/.test(a.whatsapp)) errores.push(`Artista "${a.handle}": whatsapp debe ser solo dígitos con lada (ej. 5217711234567).`);
  if (a.fotoId && !existsSync(join(root, 'data/media-src', `${a.fotoId}.jpg`))) {
    errores.push(`Artista "${a.handle}": no existe data/media-src/${a.fotoId}.jpg`);
  }
}

// ── Obras ──────────────────────────────────────────────────
const slugs = new Set();
for (const o of obras) {
  const id = `Obra "${o.slug}"`;
  if (!SLUG_RE.test(o.slug)) errores.push(`${id}: slug inválido (sin acentos, minúsculas y guiones).`);
  if (slugs.has(o.slug)) errores.push(`${id}: slug duplicado.`);
  slugs.add(o.slug);

  if (!o.autores?.length) errores.push(`${id}: necesita al menos un autor.`);
  for (const au of o.autores ?? []) {
    if (!handles.has(au.handle)) errores.push(`${id}: el autor "${au.handle}" no está en artistas.json.`);
  }

  if (!o.media?.length) errores.push(`${id}: necesita al menos una imagen.`);
  if ((o.media ?? []).filter((m) => m.esPortada).length !== 1) errores.push(`${id}: debe tener exactamente una imagen con esPortada.`);
  for (const m of o.media ?? []) {
    if (!m.alt?.trim()) errores.push(`${id}: la imagen ${m.id} no tiene texto alternativo.`);
    if (!existsSync(join(root, 'data/media-src', `${m.id}.jpg`))) errores.push(`${id}: no existe data/media-src/${m.id}.jpg`);
  }

  if (o.tipo === 'mural' && !o.ubicacion) errores.push(`${id}: un mural necesita ubicación.`);
  const p = o.ubicacion?.punto;
  if (p) {
    const [lng, lat] = p.coordinates;
    // México: lng entre -118 y -86, lat entre 14 y 33. Detecta coordenadas invertidas.
    if (lng < -118 || lng > -86 || lat < 14 || lat > 33) {
      errores.push(`${id}: coordenadas fuera de México. ¿Van como [lng, lat]?`);
    }
  } else if (o.ubicacion) {
    avisos.push(`${id}: sin coordenadas; no saldrá en el mapa.`);
  }

  if (o.ar) {
    for (const f of [o.ar.target, o.ar.poster, o.ar.videos?.stackedMp4]) {
      if (!f || !existsSync(join(root, 'apps/ar', f))) errores.push(`${id}: falta el archivo AR ${f}`);
    }
  }
}

for (const a of artistas) {
  if (!a.destacada) continue;
  const o = obras.find((x) => x.slug === a.destacada);
  if (!o) errores.push(`Artista "${a.handle}": la obra destacada "${a.destacada}" no existe.`);
  else if (!o.autores.some((au) => au.handle === a.handle)) errores.push(`Artista "${a.handle}": la obra destacada "${a.destacada}" no es suya.`);
}

// Portafolio Standard / Premium (docs/ANIMURA-PORTAFOLIOS.md)
for (const a of artistas) errores.push(...validarPortafolio(a, obras));
for (const a of artistas) errores.push(...validarTraducciones(a, 'artista'));
for (const o of obras) errores.push(...validarTraducciones(o, 'obra'));

if (avisos.length) console.warn(avisos.map((a) => `⚠ ${a}`).join('\n'));
if (errores.length) {
  console.error(errores.map((e) => `✗ ${e}`).join('\n'));
  process.exit(1);
}

// ── apps/ar/artworks.json ──────────────────────────────────
const porHandle = Object.fromEntries(artistas.map((a) => [a.handle, a]));
const artworks = obras
  .filter((o) => o.ar && o.estado === 'publicado')
  .map((o) => {
    const autor = porHandle[o.autores[0].handle];
    const ig = autor.instagram ? `https://instagram.com/${autor.instagram}` : o.instagramUrl;
    return {
      slug: o.slug,
      title: o.titulo,
      artist: autor.nombre,
      year: o.anio ?? null,
      description: o.descripcion,
      story: o.historia,
      technique: o.tecnica ?? '',
      location: o.ubicacion ? `${o.ubicacion.municipio}, ${o.ubicacion.estado}` : '',
      category: o.categoria,
      accent: o.acento ?? ACENTO_POR_CATEGORIA[o.categoria] ?? '#E8892B',
      ...o.ar,
      cta: {
        instagram: ig,
        commissions: autor.tienePortafolio ? `${BASE}/${IDIOMAS.porDefecto}/${autor.handle}#contacto` : `${BASE}/${IDIOMAS.porDefecto}`,
        label: 'Ver más en Instagram',
      },
    };
  });

writeFileSync(join(root, 'apps/ar/artworks.json'), JSON.stringify({ artworks }, null, 2) + '\n');
console.log(`✓ ${obras.length} obras y ${artistas.length} artistas válidos`);
console.log(`✓ apps/ar/artworks.json con ${artworks.length} obras AR`);

const rutas = rutasPublicas(artistas, obras, IDIOMAS.activos);
mkdirSync(join(root, 'apps/web/public'), { recursive: true }); // en un clon nuevo no existe (media/ va en .gitignore)
writeFileSync(join(root, 'apps/web/public/sitemap.xml'), sitemapXml(BASE, rutas, imagenesPorRuta(obras, BASE, IDIOMAS.activos), alternosPorRuta(artistas, obras, IDIOMAS.activos)));
writeFileSync(join(root, 'apps/web/public/robots.txt'), robotsTxt(BASE));
console.log(`✓ sitemap.xml con ${rutas.length} rutas y robots.txt`);

// Redirecciones 301 de las URLs anteriores (sin idioma) para Nginx; el Dockerfile la copia junto a nginx.conf
writeFileSync(join(root, 'docker/redirecciones.generadas.conf'), nginxRedirecciones(artistas));
console.log('✓ docker/redirecciones.generadas.conf');

// Servidor estático para la prueba de humo. Replica las reglas de docker/nginx.conf que importan
// a las rutas públicas, con la misma distribución de archivos que el contenedor (Dockerfile):
//   /es/…                → build prerenderizado de Angular (try_files $uri $uri/index.html)
//   /:idioma/m/:slug/vivo → apps/ar/viewer.html (visor AR, no es Angular)
//   URLs anteriores      → 301 a /es/… con el mismo mapa que Nginx (scripts/lib/redirecciones.mjs)
//   /es/x/               → 301 a /es/x (sin barra final)
//   /assets/…, /artworks.json → apps/ar
//   404                  → /404/index.html con estado 404
// Sin dependencias: node:http.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { destinoDe } from '../scripts/lib/redirecciones.mjs';

const RAIZ = resolve(fileURLToPath(new URL('..', import.meta.url)));
const WEB = join(RAIZ, 'apps/web/dist/web/browser');
const AR = join(RAIZ, 'apps/ar');
const PUERTO = Number(process.env.PUERTO ?? 4300);
const ARTISTAS = JSON.parse(await readFile(join(RAIZ, 'data/artistas.json'), 'utf8')).artistas;

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.mind': 'application/octet-stream',
};

async function archivo(base, ruta) {
  const destino = normalize(join(base, ruta));
  if (!destino.startsWith(base)) return null; // sin ../
  try {
    const s = await stat(destino);
    if (s.isFile()) return destino;
    if (s.isDirectory()) {
      const indice = join(destino, 'index.html');
      if ((await stat(indice).catch(() => null))?.isFile()) return indice;
    }
  } catch {
    // no existe
  }
  return null;
}

async function enviar(res, ruta, estado = 200) {
  res.writeHead(estado, { 'Content-Type': TIPOS[extname(ruta)] ?? 'application/octet-stream' });
  res.end(await readFile(ruta));
}

createServer(async (req, res) => {
  const ruta = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);

  const redirigir = (destino) => {
    res.writeHead(301, { Location: destino });
    res.end();
  };
  if (/^\/[a-z]{2}\/m\/[^/]+\/vivo\/?$/.test(ruta)) return enviar(res, join(AR, 'viewer.html'));
  const viejo = destinoDe(ruta, ARTISTAS);
  if (viejo) return redirigir(viejo);
  const conBarra = ruta.match(/^\/([a-z]{2}\/.+)\/$/);
  if (conBarra) return redirigir(`/${conBarra[1]}`);
  if (ruta === '/artworks.json' || ruta.startsWith('/assets/')) {
    const f = await archivo(AR, ruta);
    if (f) return enviar(res, f);
  }

  const f = await archivo(WEB, ruta);
  if (f) return enviar(res, f);
  return enviar(res, join(WEB, '404/index.html'), 404);
}).listen(PUERTO, () => console.log(`e2e: http://localhost:${PUERTO}`));

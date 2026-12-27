import { test, type Page } from '@playwright/test';

/**
 * MapLibre necesita WebGL. Algunos navegadores sin GPU (Firefox en el runner de CI) no lo tienen:
 * ahí el mapa muestra su aviso y la lista sigue funcionando, que se prueba aparte. Las pruebas que
 * necesitan el mapa dibujado llaman a esto y se omiten con el motivo, en vez de fallar.
 */
export async function requiereWebgl(page: Page): Promise<void> {
  const hay = await page.evaluate(() => {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  });
  test.skip(!hay, 'este navegador no tiene WebGL: el mapa no puede dibujarse (la lista de respaldo se prueba aparte)');
}

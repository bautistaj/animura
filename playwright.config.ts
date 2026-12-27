import { defineConfig, devices } from '@playwright/test';

/**
 * Prueba de humo sobre el build prerenderizado (npm run build), servido con las reglas de Nginx.
 * Local: `npm run test:e2e` (usa el build que ya exista; con CHROME_DEL_SISTEMA=1 usa Google Chrome
 * instalado en lugar del Chromium de Playwright; con OTROS_NAVEGADORES=1 suma Firefox y WebKit).
 */
const PUERTO = 4300;
const OTROS_MOTORES = /(rutas|fichas|explorer)\.spec\.ts$/;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://localhost:${PUERTO}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'movil', use: { ...devices['Pixel 7'], ...(process.env.CHROME_DEL_SISTEMA ? { channel: 'chrome' } : {}) } },
    { name: 'escritorio', use: { ...devices['Desktop Chrome'], ...(process.env.CHROME_DEL_SISTEMA ? { channel: 'chrome' } : {}) } },
    // Otros motores: Firefox en escritorio y WebKit (el de Safari) con perfil de iPhone. Corren las rutas,
    // las fichas y el Explorer. Siempre en CI; en local, con OTROS_NAVEGADORES=1
    // (después de `npx playwright install firefox webkit`).
    ...(process.env.CI || process.env.OTROS_NAVEGADORES
      ? [
          // Sin GPU (runner de CI), Firefox desactiva WebGL y MapLibre no arranca; se fuerza el de software.
          { name: 'firefox', testMatch: OTROS_MOTORES, use: { ...devices['Desktop Firefox'], launchOptions: { firefoxUserPrefs: { 'webgl.force-enabled': true, 'webgl.disabled': false } } } },
          { name: 'safari-movil', testMatch: OTROS_MOTORES, use: { ...devices['iPhone 14'] } },
        ]
      : []),
  ],
  webServer: {
    command: 'node e2e/servidor.mjs',
    env: { PUERTO: String(PUERTO) },
    url: `http://localhost:${PUERTO}/404/`,
    reuseExistingServer: !process.env.CI,
  },
});

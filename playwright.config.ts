import { defineConfig, devices } from '@playwright/test';

/**
 * Prueba de humo sobre el build prerenderizado (npm run build), servido con las reglas de Nginx.
 * Local: `npm run test:e2e` (usa el build que ya exista; con CHROME_DEL_SISTEMA=1 usa Google Chrome
 * instalado en lugar del Chromium de Playwright).
 */
const PUERTO = 4300;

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
  ],
  webServer: {
    command: 'node e2e/servidor.mjs',
    env: { PUERTO: String(PUERTO) },
    url: `http://localhost:${PUERTO}/404/`,
    reuseExistingServer: !process.env.CI,
  },
});

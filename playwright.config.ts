import { defineConfig } from '@playwright/test';

// Requiere un build previo: npm run build && npm run test:e2e
// El contenido se importa también desde las pruebas; allí no pasa por Vite.
Object.assign(globalThis, { __DRAFTS__: false });
const port = Number(process.env.E2E_PORT ?? 4322);
const base = `/${(process.env.BASE_PATH ?? '').replace(/^\/+|\/+$/g, '')}/`.replace('//', '/');
const ci = !!process.env.CI;
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: ci ? 2 : 4,
  retries: ci ? 1 : 0,
  timeout: 40_000,
  expect: { timeout: 8000 },
  reporter: [['line']],
  use: {
    baseURL: `http://localhost:${port}${base}`,
    channel: 'chromium',
    locale: 'es-MX',
    viewport: { width: 1440, height: 900 },
    screenshot: 'only-on-failure',
    launchOptions: { args: ci ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] },
  },
  webServer: { command: `npx astro preview --ignore-lock --port ${port}`, url: `http://localhost:${port}${base}`, reuseExistingServer: !ci, timeout: 30_000 },
});

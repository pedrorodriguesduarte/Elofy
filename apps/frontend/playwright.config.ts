import { defineConfig, devices } from '@playwright/test';

/**
 * E2E (issue #28): páginas principais em 1440, 768 e 390 px.
 * Sobe a API (dist) e o site (next start) em portas próprias (4100 e 3100), contra o banco
 * de teste preparado por `pnpm --filter @elofy/backend e2e:seed`. Rode `pnpm build` antes.
 */
const API_PORT = 4100;
const WEB_PORT = 3100;
const db =
  process.env.TEST_DATABASE_URL ||
  'postgresql://elofy:elofy_dev_change_me@localhost:5432/elofy_test';

export default defineConfig({
  testDir: './e2e',
  outputDir: './e2e-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [['list'], ['html', { open: 'never', outputFolder: 'e2e-report' }]]
    : 'list',
  use: { baseURL: `http://localhost:${WEB_PORT}`, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'desktop-1440',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'tablet-768',
      use: { ...devices['Desktop Chrome'], viewport: { width: 768, height: 1024 } },
    },
    {
      name: 'mobile-390',
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: [
    {
      command: 'node ../backend/dist/main.js',
      url: `http://localhost:${API_PORT}/health`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        NODE_ENV: 'production',
        LOG_LEVEL: 'warn',
        API_PORT: String(API_PORT),
        DATABASE_URL: db,
        CORS_ORIGINS: `http://localhost:${WEB_PORT}`,
      },
    },
    {
      command: `pnpm exec next start --port ${WEB_PORT}`,
      url: `http://localhost:${WEB_PORT}/pt-BR`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: { API_INTERNAL_URL: `http://localhost:${API_PORT}` },
    },
  ],
});

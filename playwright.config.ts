import { defineConfig, devices } from '@playwright/test';

const PORT = 5173;
export const BASE_URL = `http://127.0.0.1:${PORT}`;

/**
 * Browser checks for the officially embedded TradingView Web Components.
 * These are not part of `npm run verify` because they need Chromium and a
 * network route to widgets.tradingview-widget.com.
 *
 *   npx playwright install chromium   # once
 *   npm run test:e2e
 */
export default defineConfig({
  testDir: './e2e',
  // `*.e2e.ts` keeps the specs out of the Vitest run.
  testMatch: '**/*.e2e.ts',
  timeout: 90_000,
  expect: { timeout: 25_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  outputDir: 'test-results',
  use: {
    baseURL: BASE_URL,
    trace: 'off',
    screenshot: 'off',
    viewport: { width: 1440, height: 1000 },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } } }],
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});

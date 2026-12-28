import { defineConfig } from '@playwright/test';

const PORT = 4173;
const CI = !!process.env.CI;

export default defineConfig({
  // Browser tests live here, apart from the unit tests in tests/ (which Vitest runs).
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',

  fullyParallel: true,
  forbidOnly: CI, // a stray test.only must never pass CI
  retries: CI ? 1 : 0,
  reporter: CI ? [['github'], ['html', { open: 'never' }]] : 'list',

  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    // Locally, PW_CHANNEL=msedge uses the Edge that is already installed (no browser download).
    // In CI it is unset and Playwright uses the Chromium it installed.
    channel: process.env.PW_CHANNEL || undefined,
    viewport: { width: 1600, height: 900 },
    trace: 'retain-on-failure',
  },

  // Test the production build, served with the same security headers as Vercel.
  webServer: {
    command: `npm run build && npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !CI,
    timeout: 120_000,
  },
});

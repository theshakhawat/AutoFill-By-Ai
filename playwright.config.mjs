import { defineConfig } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30000,
  fullyParallel: true,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Locally use the installed Google Chrome (no browser download); CI installs Chromium.
    channel: process.env.CI ? undefined : 'chrome',
    viewport: { width: 1280, height: 800 }
  },
  webServer: {
    command: 'node tests/server.mjs',
    url: `http://localhost:${PORT}/test/test-form.html`,
    reuseExistingServer: !process.env.CI,
    env: { PORT: String(PORT) }
  }
});

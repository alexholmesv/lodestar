import {defineConfig, devices} from '@playwright/test';

// Exercise the real packaged app and an isolated SQLite workspace on loopback.
const baseURL = 'http://127.0.0.1:41737';

export default defineConfig({
  testDir: './browser-tests',
  timeout: 45_000,
  forbidOnly: Boolean(process.env.CI),
  workers: 1,
  use: {...devices['Desktop Chrome'], baseURL},
  webServer: {
    command: 'python3 -B browser-tests/serve.py',
    url: baseURL,
    reuseExistingServer: false,
    gracefulShutdown: {signal: 'SIGTERM', timeout: 3_000}
  }
});

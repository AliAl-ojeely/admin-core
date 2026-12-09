import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './tests/public-demo-e2e',
  use: { baseURL: 'http://127.0.0.1:4177/admin-core/', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium-public-demo', use: { ...devices['Desktop Chrome'] } }],
  outputDir: 'test-results/public-demo',
  webServer: {
    command: 'node tests/serve-public-demo.mjs',
    url: 'http://127.0.0.1:4177/admin-core/',
    reuseExistingServer: false,
  },
});

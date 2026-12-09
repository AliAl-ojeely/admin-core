import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/modules-e2e',
  use: { baseURL: 'http://127.0.0.1:4175', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium-modules', use: { ...devices['Desktop Chrome'] } }],
  outputDir: 'test-results/modules',
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4175 --strictPort',
    url: 'http://127.0.0.1:4175',
    reuseExistingServer: false,
    env: {
      VITE_DATA_MODE: 'demo',
      VITE_DEFAULT_LOCALE: 'en',
      VITE_APP_NAME: 'AdminCore',
      VITE_API_BASE_PATH: '/api',
      VITE_ENABLED_MODULES: 'activity,access,settings',
    },
  },
});

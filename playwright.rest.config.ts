import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/rest-e2e',
  use: { baseURL: 'http://127.0.0.1:4174', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium-rest', use: { ...devices['Desktop Chrome'] } }],
  outputDir: 'test-results/rest',
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4174 --strictPort',
    url: 'http://127.0.0.1:4174',
    reuseExistingServer: false,
    env: {
      VITE_ENABLED_MODULES: '*',
      VITE_DATA_MODE: 'rest',
      VITE_API_BASE_PATH: '/api',
      VITE_DEFAULT_LOCALE: 'en',
      VITE_APP_NAME: 'AdminCore',
    },
  },
});

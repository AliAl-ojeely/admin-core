import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './tests/branding-e2e',
  use: { baseURL: 'http://127.0.0.1:4176', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium-branding', use: { ...devices['Desktop Chrome'] } }],
  outputDir: 'test-results/branding',
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4176 --strictPort',
    url: 'http://127.0.0.1:4176',
    reuseExistingServer: false,
    env: {
      VITE_DATA_MODE: 'demo',
      VITE_APP_NAME: 'Atlas Operations',
      VITE_APP_SHORT_NAME: 'AO',
      VITE_APP_LOGO: 'logo.svg',
      VITE_DEFAULT_LOCALE: 'en',
      VITE_DEFAULT_THEME: 'dark',
      VITE_DEFAULT_ACCENT: 'teal',
      VITE_ALLOW_ACCENT_CUSTOMIZATION: 'false',
      VITE_API_BASE_PATH: '/api',
      VITE_ENABLED_MODULES: '*',
    },
  },
});

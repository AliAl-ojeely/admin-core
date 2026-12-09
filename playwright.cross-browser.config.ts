import { defineConfig, devices } from '@playwright/test';
import publicConfig from './playwright.public-demo.config';
export default defineConfig({
  ...publicConfig,
  projects: [
    { name: 'firefox-public-demo', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit-public-demo', use: { ...devices['Desktop Safari'] } },
  ],
  outputDir: 'test-results/cross-browser',
});

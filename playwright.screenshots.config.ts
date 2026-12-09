import { defineConfig } from '@playwright/test';
import publicConfig from './playwright.public-demo.config';

export default defineConfig({
  ...publicConfig,
  testDir: './tests/release-e2e',
  outputDir: 'test-results/release-screenshots',
  workers: 1,
});

import { spawnSync } from 'node:child_process';

// Explicit environment avoids accidentally running demo regressions against a real API.
const npm = process.env.npm_execpath;
if (!npm) throw new Error('Run this entry point with npm run test:e2e');
for (const task of [
  'test:e2e:demo',
  'test:e2e:rest',
  'test:e2e:modules',
  'test:e2e:branding',
  'test:e2e:public-demo',
]) {
  const result = spawnSync(process.execPath, [npm, 'run', task], {
    stdio: 'inherit',
    env: {
      ...process.env,
      VITE_DATA_MODE: 'demo',
      VITE_DEFAULT_LOCALE: 'en',
      VITE_APP_NAME: 'AdminCore',
      VITE_API_BASE_PATH: '/api',
      VITE_ENABLED_MODULES: '*',
      VITE_APP_SHORT_NAME: 'AC',
      VITE_APP_LOGO: '',
      VITE_DEFAULT_THEME: 'system',
      VITE_DEFAULT_ACCENT: 'indigo',
      VITE_ALLOW_ACCENT_CUSTOMIZATION: 'true',
    },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    process.exitCode = result.status || 1;
    break;
  }
}

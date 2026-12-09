import { spawnSync } from 'node:child_process';
const npm = process.env.npm_execpath;
if (!npm) throw new Error('Run with npm run test:e2e:public-demo');
// Intentionally incompatible local settings exercise the public-mode override.
const env = {
  ...process.env,
  VITE_DATA_MODE: 'rest',
  VITE_APP_NAME: 'Unexpected deployment',
  VITE_API_BASE_PATH: '/unexpected-api',
  VITE_ENABLED_MODULES: 'missing',
  VITE_DEFAULT_LOCALE: 'ar',
  VITE_DEFAULT_THEME: 'light',
  VITE_DEFAULT_ACCENT: 'rose',
  VITE_ALLOW_ACCENT_CUSTOMIZATION: 'false',
};
for (const args of [
  ['run', 'build:public-demo'],
  ['run', 'test:e2e:public-demo:browser'],
]) {
  const result = spawnSync(process.execPath, [npm, ...args], { stdio: 'inherit', env });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    process.exitCode = result.status || 1;
    break;
  }
}

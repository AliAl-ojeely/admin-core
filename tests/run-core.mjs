import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const output = resolve('.test-build');
rmSync(output, { recursive: true, force: true });
try {
  const compiler = process.env.TSC_JS_PATH || require.resolve('typescript/bin/tsc');
  const compile = spawnSync(process.execPath, [compiler, '-p', 'tsconfig.test.json'], {
    stdio: 'inherit',
  });
  if (compile.error) throw compile.error;
  if (compile.status !== 0) process.exitCode = compile.status || 1;
  else {
    mkdirSync(output, { recursive: true });
    writeFileSync(resolve(output, 'package.json'), '{"type":"commonjs"}\n');
    const test = spawnSync(
      process.execPath,
      [
        '--test',
        'tests/core.test.mjs',
        'tests/analytics.test.mjs',
        'tests/providers.test.mjs',
        'tests/table.test.mjs',
        'tests/modules.test.mjs',
        'tests/widgets.test.mjs',
        'tests/branding.test.mjs',
        'tests/public-demo.test.mjs',
        'tests/quality.test.mjs',
      ],
      { stdio: 'inherit' },
    );
    if (test.error) throw test.error;
    process.exitCode = test.status ?? 1;
  }
} finally {
  rmSync(output, { recursive: true, force: true });
}

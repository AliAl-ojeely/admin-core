import { readFileSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, relative, sep, extname, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { spawnSync } from 'node:child_process';

const KiB = 1024;
const budget = {
  entryJs: 320 * KiB,
  entryJsGzip: 110 * KiB,
  entryCss: 40 * KiB,
  entryCssGzip: 12 * KiB,
  lazyJs: 220 * KiB,
  totalJs: 600 * KiB,
  totalJsGzip: 220 * KiB,
};
const measure = (files) =>
  files.reduce(
    (sum, data) => ({ raw: sum.raw + data.length, gzip: sum.gzip + gzipSync(data).length }),
    { raw: 0, gzip: 0 },
  );
export function forbiddenTrackedPath(name) {
  const parts = name
    .replaceAll('\\', '/')
    .split('/')
    .map((part) => part.toLowerCase());
  return parts.some(
    (part) =>
      [
        'node_modules',
        'dist',
        'dist-demo',
        'test-results',
        'playwright-report',
        '.test-build',
      ].includes(part) ||
      (part !== '.env.example' && (part === '.env' || part.startsWith('.env.'))),
  );
}
function filesIn(root, dir = root) {
  const out = new Map();
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = resolve(dir, entry.name);
    const name = relative(root, full).split(sep).join('/');
    if (
      entry.isSymbolicLink() ||
      entry.name.toLowerCase() === '.git' ||
      entry.name.toLowerCase().startsWith('.env') ||
      forbiddenTrackedPath(name)
    )
      throw Error('Unexpected artifact: ' + name);
    if (entry.isDirectory()) {
      for (const [key, value] of filesIn(root, full)) out.set(key, value);
    } else if (
      entry.isFile() &&
      !/\.map$/i.test(name) &&
      !['package.json', 'package-lock.json'].includes(basename(name).toLowerCase())
    )
      out.set(name, readFileSync(full));
    else throw Error('Unexpected artifact: ' + name);
  }
  return out;
}
function attr(tag, key) {
  return new RegExp('(?:^|\\s)' + key + '\\s*=\\s*(["\'])' + '([^"\']*)\\1', 'i').exec(tag)?.[2];
}
export function inspectArtifact(directory) {
  if (!lstatSync(directory).isDirectory() || lstatSync(directory).isSymbolicLink())
    throw Error('Expected build directory');
  const files = filesIn(realpathSync(directory));
  const html = files.get('index.html')?.toString('utf8');
  if (!html) throw Error('Missing index.html');
  const js = new Set(),
    css = new Set();
  for (const [tag] of html.matchAll(/<(?:script|link)\b[^>]*>/gi)) {
    const script = /^<script\b/i.test(tag);
    const kind = attr(tag, script ? 'type' : 'rel');
    const ref = attr(tag, script ? 'src' : 'href');
    if (!ref) {
      if (script) throw Error('Unexpected inline script reference');
      continue;
    }
    // Vite's relative base emits local relative references. No external or root-absolute assets.
    const clean = ref.replace(/^\.\//, '');
    if (
      !/^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/.test(clean) ||
      clean.split('/').some((part) => part === '.' || part === '..') ||
      !files.has(clean)
    )
      throw Error('Invalid artifact reference: ' + ref);
    if ((script && kind === 'module') || (!script && kind === 'modulepreload')) js.add(clean);
    if (!script && kind === 'stylesheet') css.add(clean);
  }
  if (!js.size || !css.size) throw Error('Missing entry script or stylesheet reference');
  const entryJs = measure([...js].map((name) => files.get(name)));
  const entryCss = measure([...css].map((name) => files.get(name)));
  const allJs = [...files].filter(([name]) => extname(name) === '.js');
  const totalJs = measure(allJs.map(([, data]) => data));
  const lazyJs = Math.max(
    0,
    ...allJs.filter(([name]) => !js.has(name)).map(([, data]) => data.length),
  );
  const actual = {
    entryJs: entryJs.raw,
    entryJsGzip: entryJs.gzip,
    entryCss: entryCss.raw,
    entryCssGzip: entryCss.gzip,
    lazyJs,
    totalJs: totalJs.raw,
    totalJsGzip: totalJs.gzip,
  };
  for (const [key, limit] of Object.entries(budget))
    if (actual[key] > limit) throw Error(`${key} budget exceeded: ${actual[key]} > ${limit} bytes`);
  return { entryJs, entryCss, totalJs, largestLazyJs: lazyJs, jsFiles: allJs.length };
}
function main() {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--repository') {
    const result = spawnSync('git', ['ls-files', '-z'], {
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    });
    if (result.error || result.status !== 0) throw Error('Could not inspect tracked files');
    const forbidden = result.stdout.split('\0').filter(Boolean).filter(forbiddenTrackedPath);
    if (forbidden.length)
      throw Error(
        'Forbidden tracked paths (remove from Git index after review): ' + forbidden.join(', '),
      );
    console.log('[REPOSITORY_PASS] Tracked filename policy. Not a secret-content scan.');
    return;
  }
  if (!args.length || args.some((arg) => !['dist', 'dist-demo'].includes(arg)))
    throw Error('Usage: node tests/artifact-budget.mjs dist [dist-demo] | --repository');
  for (const arg of args)
    console.log('[ARTIFACT_PASS] ' + arg + ' ' + JSON.stringify(inspectArtifact(resolve(arg))));
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    main();
  } catch (error) {
    console.error('[QUALITY_FAILED] ' + error.message);
    process.exitCode = 1;
  }
}

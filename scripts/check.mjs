// Syntax-checks every extension JS file and validates manifest.json.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const SKIP = new Set(['node_modules', 'dist', '.git', 'test-results', 'playwright-report']);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(m?js)$/.test(name)) out.push(p);
  }
  return out;
}

let failed = 0;
for (const file of walk(root)) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    failed++;
    console.error('✗ ' + relative(root, file) + '\n' + err.stderr.toString());
  }
}

// Every shipped text file must be plain UTF-8: no BOM, no mojibake from a wrong-encoding save.
for (const file of [...walk(root), ...['manifest.json', 'privacy.html'].map((f) => join(root, f))]) {
  const buf = readFileSync(file);
  const text = buf.toString('utf8');
  if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    failed++;
    console.error('✗ ' + relative(root, file) + ' starts with a UTF-8 BOM');
  } else if (/\u00e2\u20ac|\u00c3[\u0080-\u00bf]|\ufffd/.test(text)) {
    failed++;
    console.error('✗ ' + relative(root, file) + ' contains garbled characters (saved with the wrong encoding?)');
  }
}

const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
if (manifest.version !== pkg.version) {
  failed++;
  console.error(`✗ manifest.json version ${manifest.version} != package.json version ${pkg.version}`);
}

if (failed) {
  console.error(`${failed} problem(s) found`);
  process.exit(1);
}
console.log('✓ all JS files parse, manifest is valid (v' + manifest.version + ')');

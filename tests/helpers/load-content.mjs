// Loads the extension's classic content scripts into an isolated Node `vm` context
// so their pure logic (phone rules, data generator, classifier) can be unit-tested.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = fileURLToPath(new URL('../../', import.meta.url));

export function loadContent(files = ['phone-rules.js', 'fake-data.js', 'locale.js']) {
  const ctx = { console, Intl, Math, Date, navigator: { language: 'en-US' } };
  ctx.self = ctx;
  vm.createContext(ctx);
  for (const f of files) {
    const code = readFileSync(root + 'content/' + f, 'utf8');
    vm.runInContext(code, ctx, { filename: f });
  }
  return ctx.__AFBA;
}

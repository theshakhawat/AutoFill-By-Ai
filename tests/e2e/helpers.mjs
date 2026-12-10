// Loads the content scripts into a page the same way the service worker injects them,
// then drives scan()/fill() directly (no AI, no extension APIs needed).
export const CONTENT_FILES = [
  'content/phone-rules.js',
  'content/fake-data.js',
  'content/locale.js',
  'content/scanner.js',
  'content/widgets.js',
  'content/filler.js',
  'content/files.js',
  'content/toast.js',
  'content/main.js'
];

export async function injectContent(page) {
  for (const f of CONTENT_FILES) await page.addScriptTag({ url: '/' + f });
  await page.waitForFunction(() => self.__AFBA && self.__AFBA.fill);
}

// Runs a full local fill (optionally with fake "AI" values). Returns the fill result + scan info.
export async function localFill(page, { values = {}, persona = null, prefs = {}, mode = 'all' } = {}) {
  return page.evaluate(
    async ({ values, persona, prefs, mode }) => {
      const A = self.__AFBA;
      const p = { onlyEmpty: true, highlight: true, skipPasswords: false, country: 'auto', fillFiles: true, watchNewFields: false, ...prefs };
      const scan = A.scan(p, mode);
      const byGuess = {};
      for (const f of scan.fields) byGuess[f.guess] = byGuess[f.guess] || f.id;
      // Map "values" keyed by guess (e.g. {email: 'x'}) to field ids, like the AI would answer.
      const mapped = {};
      for (const [k, v] of Object.entries(values)) if (byGuess[k]) mapped[byGuess[k]] = v;
      const res = await A.fill({ values: mapped, persona, countryCode: scan.country.code, prefs: p, reusePersona: mode !== 'all' });
      return { ...res, country: scan.country.code, fields: scan.fields.map((f) => ({ id: f.id, kind: f.kind, guess: f.guess, label: f.label })) };
    },
    { values, persona, prefs, mode }
  );
}

// Replaces chrome.runtime.sendMessage on the page so tests can see what the content script sends.
export async function captureMessages(page) {
  await page.evaluate(() => {
    window.__sent = [];
    window.chrome = window.chrome || {};
    window.chrome.runtime = { sendMessage: (m) => window.__sent.push(m) };
  });
}

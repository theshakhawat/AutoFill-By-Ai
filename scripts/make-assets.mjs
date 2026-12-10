// Makes the Chrome Web Store images from the real extension code:
//   store/assets/out/1-filled-form.png … 5-survey.png (1280×800), promo-small.png (440×280), promo-marquee.png (1400×560)
// Usage: npm run assets   (needs Playwright's Chromium: npx playwright install chromium)
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = root + 'store/assets/out/';
const PORT = 4190;
const BASE = `http://localhost:${PORT}`;
const SIZE = { width: 1280, height: 800 };
const CONTENT = ['phone-rules', 'fake-data', 'locale', 'scanner', 'widgets', 'filler', 'files', 'toast', 'main'];

await mkdir(out, { recursive: true });
const server = spawn(process.execPath, [root + 'tests/server.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 600));
const icon = 'data:image/png;base64,' + (await readFile(root + 'icons/icon128.png')).toString('base64');

async function openDemo(page, path) {
  await page.goto(BASE + path);
  for (const f of CONTENT) await page.addScriptTag({ url: `/content/${f}.js` });
  await page.waitForFunction(() => self.__AFBA && self.__AFBA.fill);
  await page.evaluate(() => {
    const s = document.createElement('style');
    s.textContent = self.__AFBA.filler.HIGHLIGHT_CSS; // the service worker injects this with insertCSS
    document.head.appendChild(s);
  });
}

// Same steps as a real fill. `values` stands in for the AI's answer to open questions.
async function fill(page, persona, values = {}) {
  return page.evaluate(async ({ persona, values }) => {
    const A = self.__AFBA;
    const prefs = { onlyEmpty: true, highlight: true, skipPasswords: false, country: 'BD', fillFiles: true, watchNewFields: false };
    const scan = A.scan(prefs);
    const mapped = {};
    for (const f of scan.fields) {
      const el = A.elements.get(f.id);
      const key = el && (el.id || (el.els && el.els[0] && el.els[0].id));
      if (key && values[key] !== undefined) mapped[f.id] = values[key];
    }
    const res = await A.fill({ values: mapped, persona, countryCode: 'BD', prefs });
    document.activeElement && document.activeElement.blur();
    return res;
  }, { persona, values });
}

async function toast(page, filled) {
  await page.evaluate((filled) => {
    self.__AFBA.toast.show({
      state: 'success',
      title: 'Filled ' + filled + ' fields',
      sub: 'Google Gemini · Bangladesh',
      actions: [{ label: 'Undo', onClick() {} }, { label: 'Regenerate', onClick() {} }],
      duration: 1e9
    });
  }, filled);
  await page.waitForTimeout(700);
}

const shot = (page, name) => page.screenshot({ path: out + name });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: SIZE });

// 1. Sign-up form filled, with the notification.
await openDemo(page, '/store/assets/signup.html');
const before = await page.screenshot({ clip: { x: 200, y: 94, width: 880, height: 706 } });
const res1 = await fill(page, { firstName: 'Rahim', lastName: 'Uddin', gender: 'male' }, {
  about: 'I run a small online shop and want to keep track of orders, customers and deliveries in one place.'
});
const after = await page.screenshot({ clip: { x: 200, y: 94, width: 880, height: 706 } });
await toast(page, res1.filled);
await shot(page, '1-filled-form.png');

// 3. Right-click menu on an empty form (Chrome's native menu can't be captured, so it is drawn to match).
await openDemo(page, '/store/assets/signup.html');
await page.evaluate((icon) => {
  const m = document.createElement('div');
  m.style.cssText = 'position:fixed;left:560px;top:250px;width:290px;background:#fff;border-radius:8px;box-shadow:0 2px 6px rgba(0,0,0,.18),0 8px 24px rgba(0,0,0,.18);padding:6px 0;font:13px "Segoe UI",system-ui,sans-serif;color:#1f1f1f;z-index:9';
  const items = [['Back', 'Alt+Left Arrow'], ['Forward', 'Alt+Right Arrow'], ['Reload', 'Ctrl+R'], '-', ['Save as…', 'Ctrl+S'], ['Print…', 'Ctrl+P'], ['Cast…'], '-', ['Translate to English'], '-', ['Fill all inputs', '', true], '-', ['View page source', 'Ctrl+U'], ['Inspect']];
  for (const it of items) {
    if (it === '-') { const s = document.createElement('div'); s.style.cssText = 'height:1px;background:#e3e3e3;margin:5px 0'; m.appendChild(s); continue; }
    const r = document.createElement('div');
    r.style.cssText = 'display:flex;align-items:center;gap:10px;padding:6px 16px 6px 14px;' + (it[2] ? 'background:#e8e8ec;' : '');
    const ic = document.createElement(it[2] ? 'img' : 'span');
    ic.style.cssText = 'width:16px;height:16px;flex:none';
    if (it[2]) ic.src = icon;
    const t = document.createElement('span'); t.textContent = it[0]; t.style.flex = '1';
    const k = document.createElement('span'); k.textContent = it[1] || ''; k.style.color = '#5f5f5f';
    r.append(ic, t, k); m.appendChild(r);
  }
  const cur = document.createElement('div');
  cur.innerHTML = '<svg width="22" height="30" viewBox="0 0 22 30"><path d="M2 2 L2 24 L8 18.5 L12 27 L15.5 25.5 L11.6 17.2 L19 17.2 Z" fill="#fff" stroke="#000" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  cur.style.cssText = 'position:fixed;left:640px;top:520px;z-index:10';
  document.body.append(m, cur);
}, icon);
await shot(page, '3-right-click-menu.png');

// 4. Before / after.
const b64 = (buf) => 'data:image/png;base64,' + buf.toString('base64');
await page.setContent(`<body style="margin:0;width:1280px;height:800px;background:linear-gradient(135deg,#7c3aed,#4f46e5);font-family:'Segoe UI',system-ui,sans-serif;color:#fff;overflow:hidden">
  <h1 style="text-align:center;margin:34px 0 26px;font-size:36px;font-weight:700">One click. Every field filled.</h1>
  <div style="display:flex;justify-content:center;align-items:center;gap:26px">
    ${[['Before', before], ['After', after]].map(([l, img], i) => `
      ${i ? '<div style="font-size:42px;font-weight:700">→</div>' : ''}
      <figure style="margin:0;text-align:center">
        <figcaption style="font-size:20px;font-weight:600;margin-bottom:10px">${l}</figcaption>
        <img src="${b64(img)}" style="width:540px;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.35);display:block">
      </figure>`).join('')}
  </div></body>`);
await shot(page, '4-before-after.png');

// 5. Survey with custom radio buttons, checkboxes and a drop-down.
await openDemo(page, '/store/assets/survey.html');
const res5 = await fill(page, { firstName: 'Nusrat', lastName: 'Jahan', gender: 'female' }, {
  why: 'I love books and want to help young readers find stories they enjoy.'
});
await toast(page, res5.filled);
await shot(page, '5-survey.png');

// Promo tiles.
const tile = (w, h, big) => `<body style="margin:0;width:${w}px;height:${h}px;overflow:hidden;background:linear-gradient(135deg,#7c3aed,#4f46e5);font-family:'Segoe UI',system-ui,sans-serif;color:#fff;display:flex;align-items:center;justify-content:center;gap:${big ? 48 : 22}px">
  <img src="${icon}" style="width:${big ? 200 : 104}px;height:${big ? 200 : 104}px;border-radius:${big ? 44 : 24}px;box-shadow:0 10px 30px rgba(0,0,0,.3)">
  <div><div style="font-size:${big ? 72 : 34}px;font-weight:800;line-height:1.05">AutoFill By AI</div>
  <div style="font-size:${big ? 30 : 17}px;opacity:.92;margin-top:${big ? 14 : 8}px">${big ? 'Realistic test data for any form, in one click' : 'Fill forms in one click'}</div></div></body>`;
const small = await browser.newPage({ viewport: { width: 440, height: 280 } });
await small.setContent(tile(440, 280, false));
await shot(small, 'promo-small.png');
const wide = await browser.newPage({ viewport: { width: 1400, height: 560 } });
await wide.setContent(tile(1400, 560, true));
await shot(wide, 'promo-marquee.png');
await browser.close();

// 2. The real Settings page, from the extension loaded in Chromium.
const ctx = await chromium.launchPersistentContext('', {
  channel: 'chromium', headless: true, viewport: SIZE,
  args: [`--disable-extensions-except=${root}`, `--load-extension=${root}`]
});
let [sw] = ctx.serviceWorkers();
if (!sw) sw = await ctx.waitForEvent('serviceworker');
await sw.evaluate(async () => {
  const models = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemma-3-27b-it', 'gemma-3-12b-it', 'gemma-3n-e4b-it', 'gemini-flash-latest'].map((id) => ({ id }));
  await chrome.storage.local.set({ settings: {
    provider: 'gemini',
    apiKeys: { gemini: 'demo-key-not-real-000000000000000' },
    models: { gemini: 'gemini-2.5-flash' },
    modelLists: { gemini: models }
  } });
});
const opt = await ctx.newPage();
await opt.goto(sw.url().replace('background/service-worker.js', 'options/options.html'));
await opt.waitForTimeout(600);
await opt.evaluate(() => {
  const s = document.getElementById('modelStatus');
  s.className = 'help ok';
  s.textContent = '8 fast text models available. Pick one and click Save.';
});
await shot(opt, '2-settings.png');
await ctx.close();

server.kill();
console.log('Images written to store/assets/out/');

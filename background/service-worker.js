import { getSettings, isAIReady, PROVIDERS } from '../lib/settings.js';
import { getProvider } from './providers/index.js';
import { buildPrompt, parseAIResponse } from './prompt.js';
import { startSpinner, stopSpinner } from './spinner.js';

const CONTENT_FILES = [
  'content/phone-rules.js',
  'content/fake-data.js',
  'content/locale.js',
  'content/scanner.js',
  'content/filler.js',
  'content/toast.js',
  'content/main.js'
];

const RESTRICTED_MSG = "Chrome doesn't allow extensions on this page (browser pages, the Web Store, PDF viewer).";
const NO_AI = 'No API key or model set up';
const busyTabs = new Set();

// ---------- Injection helpers ----------

// Highlight style for filled fields. Injected by the extension, so the page's CSP can't block it.
const HIGHLIGHT_CSS =
  '.afba-filled{outline:2px solid #22c55e !important;outline-offset:1px !important;' +
  'box-shadow:0 0 0 4px rgba(34,197,94,.18) !important;transition:outline-color .3s ease;}';

// Returns true if injected into all frames, false if only the top frame. Throws on restricted pages.
async function inject(tabId) {
  let allFrames = true;
  try {
    await chrome.scripting.executeScript({ target: { tabId, allFrames: true }, files: CONTENT_FILES });
  } catch {
    allFrames = false;
    try {
      await chrome.scripting.executeScript({ target: { tabId }, files: CONTENT_FILES });
    } catch {
      throw new Error(RESTRICTED_MSG);
    }
  }
  chrome.scripting.insertCSS({ target: allFrames ? { tabId, allFrames: true } : { tabId }, css: HIGHLIGHT_CSS }).catch(() => {});
  return allFrames;
}

async function runInFrames(tabId, allFrames, func, args = []) {
  const target = allFrames ? { tabId, allFrames: true } : { tabId };
  const results = await chrome.scripting.executeScript({ target, func, args });
  return results.filter((r) => r && r.result);
}

async function showToast(tabId, data) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId, frameIds: [0] },
      func: (d) => self.__AFBA && self.__AFBA.toast && self.__AFBA.toast.showFromWorker(d),
      args: [data]
    });
  } catch {
    // Page navigated away or is restricted.
  }
}

// ---------- Sound (offscreen document) ----------

async function ensureOffscreen() {
  const url = chrome.runtime.getURL('offscreen/offscreen.html');
  if (chrome.runtime.getContexts) {
    const existing = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'], documentUrls: [url] });
    if (existing.length) return;
  }
  try {
    await chrome.offscreen.createDocument({
      url: 'offscreen/offscreen.html',
      reasons: ['AUDIO_PLAYBACK'],
      justification: 'Play a short notification sound when a form fill finishes.'
    });
  } catch (err) {
    if (!/single offscreen|already/i.test(String(err && err.message))) throw err;
  }
}

async function playSound(kind) {
  try {
    const { playSound: enabled } = await getSettings();
    if (!enabled) return;
    await ensureOffscreen();
    await chrome.runtime.sendMessage({ target: 'offscreen', type: 'PLAY_SOUND', kind });
  } catch {
    // Sound is a nice-to-have.
  }
}

// ---------- Badge ----------

async function flashBadge(tabId, text, color) {
  try {
    await chrome.action.setBadgeBackgroundColor({ tabId, color });
    await chrome.action.setBadgeText({ tabId, text });
    setTimeout(() => chrome.action.setBadgeText({ tabId, text: '' }).catch(() => {}), 4000);
  } catch {
    // Tab closed.
  }
}

// ---------- Fill flow ----------

async function fillTab(tabId, allFrames, settings) {
  const prefs = {
    onlyEmpty: settings.onlyEmpty,
    skipPasswords: settings.skipPasswords,
    highlight: settings.highlight,
    country: settings.country
  };

  const scans = await runInFrames(tabId, allFrames, (p) => self.__AFBA && self.__AFBA.scan(p), [prefs]);
  const frames = scans.map((r) => ({ frameId: r.frameId, ...r.result })).filter((f) => f.fields && f.fields.length);

  if (!frames.length) return { filled: 0 };

  // Use the top frame's page info / country when available.
  const main = frames.find((f) => f.frameId === 0) || frames[0];
  const country = main.country;

  let aiValues = {};
  let persona = null;
  let aiError = null;
  let usedAI = false;

  const aiFields = [];
  for (const f of frames) {
    for (const field of f.fields) {
      if (field.localOnly) continue; // passwords never leave the page
      aiFields.push({ ...field, id: f.frameId + ':' + field.id });
    }
  }

  if (isAIReady(settings) && aiFields.length) {
    try {
      const provider = getProvider(settings.provider);
      const prompt = buildPrompt({ page: main.page, country, fields: aiFields });
      const text = await provider.generate(settings.apiKeys[settings.provider], settings.models[settings.provider], prompt);
      const parsed = parseAIResponse(text);
      aiValues = parsed.values || {};
      persona = parsed.persona;
      usedAI = true;
    } catch (err) {
      aiError = err.message || String(err);
    }
  } else if (settings.useAI && !isAIReady(settings)) {
    aiError = NO_AI;
  }

  // Send each frame its own values; the content script validates and fills gaps locally.
  let filled = 0;
  let fromAI = 0;
  let fromLocal = 0;
  for (const f of frames) {
    const prefix = f.frameId + ':';
    const values = {};
    for (const [key, val] of Object.entries(aiValues)) {
      if (key.startsWith(prefix)) values[key.slice(prefix.length)] = val;
    }
    try {
      const [res] = await chrome.scripting.executeScript({
        target: { tabId, frameIds: [f.frameId] },
        func: (payload) => self.__AFBA && self.__AFBA.fill(payload),
        args: [{ values, persona, countryCode: country.code, prefs }]
      });
      if (res && res.result) {
        filled += res.result.filled;
        fromAI += res.result.fromAI;
        fromLocal += res.result.fromLocal;
      }
    } catch {
      // Frame went away (navigation); ignore.
    }
  }

  return { filled, fromAI, fromLocal, usedAI, aiError, country: country.name };
}

function plural(n, word) {
  return n + ' ' + word + (n === 1 ? '' : 's');
}

function resultToast(res, settings) {
  const undo = { label: 'Undo', message: 'UNDO' };
  const openSettings = { label: 'Settings', message: 'OPEN_SETTINGS' };

  if (!res.filled) {
    return {
      state: 'warn',
      title: 'No empty fields to fill',
      sub: 'Only visible, empty fields are filled. You can change this in Settings.',
      actions: [openSettings]
    };
  }
  if (res.aiError && res.aiError !== NO_AI) {
    return {
      state: 'warn',
      title: 'Filled ' + plural(res.filled, 'field') + ' with built-in data',
      sub: 'AI unavailable: ' + res.aiError,
      actions: [undo, openSettings],
      duration: 9000
    };
  }
  if (!res.usedAI) {
    return {
      state: 'success',
      title: 'Filled ' + plural(res.filled, 'field'),
      sub: 'Built-in data · ' + res.country + (settings.useAI ? ' · Connect an AI provider for smarter answers.' : ''),
      actions: settings.useAI ? [undo, { label: 'Set up AI', message: 'OPEN_SETTINGS', primary: true }] : [undo]
    };
  }
  const parts = [PROVIDERS[settings.provider].label, res.country];
  if (res.fromLocal) parts.push(res.fromAI + ' by AI, ' + res.fromLocal + ' built-in');
  return { state: 'success', title: 'Filled ' + plural(res.filled, 'field'), sub: parts.join(' · '), actions: [undo] };
}

// Single entry point for the toolbar button, context menu and keyboard shortcut.
async function runFill(tabId) {
  if (!tabId || busyTabs.has(tabId)) return;
  busyTabs.add(tabId);
  startSpinner(tabId);
  try {
    const settings = await getSettings();
    let allFrames;
    try {
      allFrames = await inject(tabId);
    } catch (err) {
      stopSpinner(tabId);
      await flashBadge(tabId, '!', '#dc2626');
      chrome.action.setTitle({ tabId, title: 'AutoFill By AI – ' + err.message }).catch(() => {});
      playSound('error');
      return;
    }

    const aiOn = isAIReady(settings);
    await showToast(tabId, {
      state: 'loading',
      title: 'Filling form…',
      sub: aiOn ? 'Using ' + PROVIDERS[settings.provider].label + ' · ' + settings.models[settings.provider] : 'Using built-in realistic data'
    });

    let res;
    try {
      res = await fillTab(tabId, allFrames, settings);
    } catch (err) {
      stopSpinner(tabId);
      await showToast(tabId, { state: 'error', title: "Couldn't fill this page", sub: err.message || String(err) });
      await flashBadge(tabId, '!', '#dc2626');
      playSound('error');
      return;
    }

    stopSpinner(tabId);
    const toast = resultToast(res, settings);
    await showToast(tabId, toast);
    await flashBadge(tabId, String(res.filled || 0), toast.state === 'success' ? '#16a34a' : '#d97706');
    playSound(toast.state === 'success' ? 'success' : 'warn');
  } finally {
    stopSpinner(tabId);
    busyTabs.delete(tabId);
  }
}

async function clearTab(tabId) {
  let results = [];
  try {
    results = await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      func: () => (self.__AFBA ? self.__AFBA.clear() : 0)
    });
  } catch {
    try {
      results = await chrome.scripting.executeScript({ target: { tabId }, func: () => (self.__AFBA ? self.__AFBA.clear() : 0) });
    } catch {
      return 0;
    }
  }
  return results.reduce((n, r) => n + (r.result || 0), 0);
}

async function undoTab(tabId) {
  const cleared = await clearTab(tabId);
  await showToast(
    tabId,
    cleared
      ? { state: 'success', title: 'Restored ' + plural(cleared, 'field'), sub: 'The form is back to how it was.', duration: 3500 }
      : { state: 'warn', title: 'Nothing to undo', sub: 'No fields filled by AutoFill By AI on this page.', duration: 3500 }
  );
}

// ---------- Triggers ----------

chrome.action.onClicked.addListener((tab) => runFill(tab.id));

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== 'fill-page') return;
  const target = tab || (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  if (target) runFill(target.id);
});

function createMenus() {
  chrome.contextMenus.removeAll(() => {
    // A single page item stays top-level (shown with the extension icon).
    chrome.contextMenus.create({ id: 'afba-fill', title: 'Fill all inputs', contexts: ['page', 'editable', 'frame'] });
    // Right-click on the toolbar icon.
    chrome.contextMenus.create({ id: 'afba-settings', title: 'Settings', contexts: ['action'] });
    chrome.contextMenus.create({ id: 'afba-undo', title: 'Undo last fill', contexts: ['action'] });
  });
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'afba-settings') chrome.runtime.openOptionsPage();
  else if (!tab || tab.id === undefined || tab.id < 0) return;
  else if (info.menuItemId === 'afba-fill') runFill(tab.id);
  else if (info.menuItemId === 'afba-undo') undoTab(tab.id);
});

chrome.runtime.onInstalled.addListener((details) => {
  createMenus();
  if (details.reason === 'install') chrome.runtime.openOptionsPage();
});

// ---------- Messages (options page + in-page toast buttons) ----------

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.target === 'offscreen') return false;
  (async () => {
    switch (msg.type) {
      case 'UNDO':
        if (sender.tab) await undoTab(sender.tab.id);
        return { ok: true };
      case 'OPEN_SETTINGS':
        await chrome.runtime.openOptionsPage();
        return { ok: true };
      case 'LOAD_MODELS': {
        const models = await getProvider(msg.provider).listModels(msg.apiKey, { showAll: Boolean(msg.showAll) });
        if (!models.length) throw new Error('No text models were found for this key.');
        return { ok: true, models };
      }
      case 'TEST_AI': {
        const text = await getProvider(msg.provider).generate(msg.apiKey, msg.model, {
          system: 'Reply with ONLY a JSON object.',
          user: 'Return {"status":"ok","name":"<a realistic first name>"}'
        });
        const parsed = parseAIResponse(text);
        return { ok: true, sample: parsed.values };
      }
      default:
        throw new Error('Unknown request');
    }
  })()
    .then(sendResponse)
    .catch((err) => sendResponse({ ok: false, error: err.message || String(err) }));
  return true; // keep the channel open for the async answer
});

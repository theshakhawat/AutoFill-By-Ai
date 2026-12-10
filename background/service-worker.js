import { getSettings, isAIReady, PROVIDERS } from '../lib/settings.js';
import { getProvider } from './providers/index.js';
import { buildPrompt, parseAIResponse } from './prompt.js';

const CONTENT_FILES = [
  'content/phone-rules.js',
  'content/fake-data.js',
  'content/locale.js',
  'content/scanner.js',
  'content/filler.js',
  'content/main.js'
];

// ---------- Injection helpers ----------

async function inject(tabId) {
  try {
    await chrome.scripting.executeScript({ target: { tabId, allFrames: true }, files: CONTENT_FILES });
    return true;
  } catch (err) {
    // Some frames may be off-limits; fall back to the top frame only.
    try {
      await chrome.scripting.executeScript({ target: { tabId }, files: CONTENT_FILES });
      return false;
    } catch (err2) {
      throw new Error(
        "This page can't be filled. Chrome blocks extensions on browser pages (chrome://, the Web Store, PDF viewer)."
      );
    }
  }
}

async function runInFrames(tabId, allFrames, func, args = []) {
  const target = allFrames ? { tabId, allFrames: true } : { tabId };
  const results = await chrome.scripting.executeScript({ target, func, args });
  return results.filter((r) => r && r.result);
}

// ---------- Fill flow ----------

async function fillTab(tabId) {
  const settings = await getSettings();
  const prefs = {
    onlyEmpty: settings.onlyEmpty,
    skipPasswords: settings.skipPasswords,
    highlight: settings.highlight,
    country: settings.country
  };

  const allFrames = await inject(tabId);
  const scans = await runInFrames(tabId, allFrames, (p) => self.__AFBA && self.__AFBA.scan(p), [prefs]);

  const frames = scans
    .map((r) => ({ frameId: r.frameId, ...r.result }))
    .filter((f) => f.fields && f.fields.length);

  const totalFields = frames.reduce((n, f) => n + f.fields.length, 0);
  if (!totalFields) {
    return { ok: true, filled: 0, message: 'No empty fillable fields found on this page.' };
  }

  // Use the top frame's page info / country when available.
  const main = frames.find((f) => f.frameId === 0) || frames[0];
  const country = main.country;

  // Ask the AI once for every field across all frames.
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
    aiError = 'No API key or model set up';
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

  return {
    ok: true,
    filled,
    fromAI,
    fromLocal,
    usedAI,
    aiError,
    country: country.name,
    provider: usedAI ? PROVIDERS[settings.provider].label : null
  };
}

async function clearTab(tabId) {
  let results = [];
  try {
    results = await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      func: () => (self.__AFBA ? self.__AFBA.clear() : 0)
    });
  } catch {
    results = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => (self.__AFBA ? self.__AFBA.clear() : 0)
    });
  }
  const cleared = results.reduce((n, r) => n + (r.result || 0), 0);
  return { ok: true, cleared };
}

// ---------- Badge feedback (used by the keyboard shortcut) ----------

async function flashBadge(tabId, text, color) {
  try {
    await chrome.action.setBadgeBackgroundColor({ tabId, color });
    await chrome.action.setBadgeText({ tabId, text });
    setTimeout(() => chrome.action.setBadgeText({ tabId, text: '' }).catch(() => {}), 4000);
  } catch {
    // Tab closed.
  }
}

// ---------- Message router ----------

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    switch (msg && msg.type) {
      case 'FILL_PAGE':
        return fillTab(msg.tabId);
      case 'CLEAR_PAGE':
        return clearTab(msg.tabId);
      case 'LOAD_MODELS': {
        const models = await getProvider(msg.provider).listModels(msg.apiKey);
        if (!models.length) throw new Error('No usable chat models were found for this key.');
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

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== 'fill-page') return;
  const target = tab || (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  if (!target) return;
  try {
    const res = await fillTab(target.id);
    await flashBadge(target.id, String(res.filled || 0), res.aiError ? '#d97706' : '#16a34a');
  } catch {
    await flashBadge(target.id, '!', '#dc2626');
  }
});

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') chrome.runtime.openOptionsPage();
});

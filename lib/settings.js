// Shared settings helpers (ES module) used by the service worker, popup and options page.
// Everything is kept in chrome.storage.local so API keys never sync off this device.

export const PROVIDERS = {
  openai: { label: 'OpenAI (ChatGPT)', keyHint: 'sk-...', keyUrl: 'https://platform.openai.com/api-keys' },
  anthropic: { label: 'Anthropic (Claude)', keyHint: 'sk-ant-...', keyUrl: 'https://console.anthropic.com/settings/keys' },
  gemini: { label: 'Google Gemini', keyHint: 'AIza...', keyUrl: 'https://aistudio.google.com/app/apikey' }
};

export const DEFAULT_SETTINGS = {
  provider: 'openai',
  apiKeys: { openai: '', anthropic: '', gemini: '' },
  models: { openai: '', anthropic: '', gemini: '' },
  modelLists: { openai: [], anthropic: [], gemini: [] },
  useAI: true,
  onlyEmpty: true,
  highlight: true,
  skipPasswords: false,
  country: 'auto'
};

export async function getSettings() {
  const stored = await chrome.storage.local.get('settings');
  const s = stored.settings || {};
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    apiKeys: { ...DEFAULT_SETTINGS.apiKeys, ...(s.apiKeys || {}) },
    models: { ...DEFAULT_SETTINGS.models, ...(s.models || {}) },
    modelLists: { ...DEFAULT_SETTINGS.modelLists, ...(s.modelLists || {}) }
  };
}

export async function saveSettings(patch) {
  const current = await getSettings();
  const next = { ...current, ...patch };
  await chrome.storage.local.set({ settings: next });
  return next;
}

export function isAIReady(s) {
  return Boolean(s.useAI && s.apiKeys[s.provider] && s.models[s.provider]);
}

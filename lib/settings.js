// Shared settings helpers (ES module) used by the service worker and options page.
// Everything is kept in chrome.storage.local so API keys never sync off this device.

// `free`: provider offers a free tier / free models / free credits.
export const PROVIDERS = {
  gemini: { label: 'Google Gemini', free: true, keyHint: 'AIza...', keyUrl: 'https://aistudio.google.com/app/apikey' },
  openrouter: { label: 'OpenRouter', free: true, keyHint: 'sk-or-...', keyUrl: 'https://openrouter.ai/settings/keys' },
  groq: { label: 'Groq', free: true, keyHint: 'gsk_...', keyUrl: 'https://console.groq.com/keys' },
  cerebras: { label: 'Cerebras', free: true, keyHint: 'csk-...', keyUrl: 'https://cloud.cerebras.ai/platform' },
  sambanova: { label: 'SambaNova', free: true, keyHint: 'API key', keyUrl: 'https://cloud.sambanova.ai/apis' },
  nvidia: { label: 'NVIDIA NIM', free: true, keyHint: 'nvapi-...', keyUrl: 'https://build.nvidia.com/settings/api-keys' },
  mistral: { label: 'Mistral AI', free: true, keyHint: 'API key', keyUrl: 'https://console.mistral.ai/api-keys' },
  huggingface: { label: 'Hugging Face', free: true, keyHint: 'hf_...', keyUrl: 'https://huggingface.co/settings/tokens' },
  openai: { label: 'OpenAI (ChatGPT)', free: false, keyHint: 'sk-...', keyUrl: 'https://platform.openai.com/api-keys' },
  anthropic: { label: 'Anthropic (Claude)', free: false, keyHint: 'sk-ant-...', keyUrl: 'https://console.anthropic.com/settings/keys' },
  deepseek: { label: 'DeepSeek', free: false, keyHint: 'sk-...', keyUrl: 'https://platform.deepseek.com/api_keys' },
  together: { label: 'Together AI', free: false, keyHint: 'API key', keyUrl: 'https://api.together.ai/settings/api-keys' }
};

const perProvider = (value) => Object.fromEntries(Object.keys(PROVIDERS).map((k) => [k, typeof value === 'function' ? value() : value]));

export const DEFAULT_SETTINGS = {
  provider: 'gemini',
  apiKeys: perProvider(''),
  models: perProvider(''),
  modelLists: perProvider(() => []),
  useAI: true,
  onlyEmpty: true,
  highlight: true,
  skipPasswords: false,
  playSound: true,
  watchNewFields: true,
  fillFiles: true,
  showAllModels: false,
  country: 'auto'
};

export async function getSettings() {
  const stored = await chrome.storage.local.get('settings');
  const s = stored.settings || {};
  const merged = {
    ...DEFAULT_SETTINGS,
    ...s,
    apiKeys: { ...DEFAULT_SETTINGS.apiKeys, ...(s.apiKeys || {}) },
    models: { ...DEFAULT_SETTINGS.models, ...(s.models || {}) },
    modelLists: { ...DEFAULT_SETTINGS.modelLists, ...(s.modelLists || {}) }
  };
  if (!PROVIDERS[merged.provider]) merged.provider = DEFAULT_SETTINGS.provider;
  return merged;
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

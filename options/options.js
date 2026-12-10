import { getSettings, saveSettings, PROVIDERS } from '../lib/settings.js';

const $ = (id) => document.getElementById(id);
const el = {
  provider: $('provider'),
  apiKey: $('apiKey'),
  toggleKey: $('toggleKey'),
  keyLink: $('keyLink'),
  model: $('model'),
  loadModels: $('loadModels'),
  modelStatus: $('modelStatus'),
  save: $('save'),
  test: $('test'),
  removeKey: $('removeKey'),
  saveStatus: $('saveStatus'),
  country: $('country'),
  useAI: $('useAI'),
  onlyEmpty: $('onlyEmpty'),
  highlight: $('highlight'),
  skipPasswords: $('skipPasswords'),
  playSound: $('playSound'),
  watchNewFields: $('watchNewFields'),
  fillFiles: $('fillFiles'),
  showAllModels: $('showAllModels'),
  providerNote: $('providerNote')
};

const PROVIDER_NOTES = {
  gemini: 'Free tier with generous limits. Recommended: a "flash" or "flash-lite" model.',
  openrouter: 'Many free models (marked "free"). Free models have daily rate limits.',
  groq: 'Free tier, extremely fast responses.',
  cerebras: 'Free tier, extremely fast responses.',
  sambanova: 'Free tier, very fast responses.',
  nvidia: 'Free credits for developers on build.nvidia.com.',
  mistral: 'Free "Experiment" plan available.',
  huggingface: 'Monthly free credits for Inference Providers.',
  openai: 'Paid API. Fast & cheap: a "mini" or "nano" model.',
  anthropic: 'Paid API. Fastest: a Haiku model.',
  deepseek: 'Paid API, very low cost.',
  together: 'Paid API with low-cost small models.'
};

function buildProviderSelect() {
  el.provider.textContent = '';
  const groups = [
    ['Free / free tier', (p) => p.free],
    ['Paid', (p) => !p.free]
  ];
  for (const [label, test] of groups) {
    const og = document.createElement('optgroup');
    og.label = label;
    for (const [id, p] of Object.entries(PROVIDERS)) if (test(p)) og.appendChild(new Option(p.label, id));
    el.provider.appendChild(og);
  }
}

// Countries supported for phone/address formats (kept in sync with content/phone-rules.js).
const COUNTRIES = [
  ['BD', 'Bangladesh'], ['IN', 'India'], ['PK', 'Pakistan'], ['NP', 'Nepal'], ['LK', 'Sri Lanka'],
  ['US', 'United States'], ['CA', 'Canada'], ['GB', 'United Kingdom'], ['IE', 'Ireland'], ['AU', 'Australia'], ['NZ', 'New Zealand'],
  ['AE', 'United Arab Emirates'], ['SA', 'Saudi Arabia'], ['QA', 'Qatar'], ['KW', 'Kuwait'], ['OM', 'Oman'], ['EG', 'Egypt'],
  ['MY', 'Malaysia'], ['SG', 'Singapore'], ['ID', 'Indonesia'], ['PH', 'Philippines'],
  ['NG', 'Nigeria'], ['KE', 'Kenya'], ['ZA', 'South Africa'],
  ['DE', 'Germany'], ['FR', 'France'], ['ES', 'Spain'], ['IT', 'Italy'], ['NL', 'Netherlands'], ['TR', 'Turkey'],
  ['BR', 'Brazil'], ['MX', 'Mexico'], ['JP', 'Japan'], ['CN', 'China'], ['KR', 'South Korea']
].sort((a, b) => a[1].localeCompare(b[1]));

let settings;
// Unsaved per-provider edits so switching the dropdown doesn't lose what was typed.
const draft = { apiKeys: {}, models: {}, modelLists: {} };

function setBusy(btn, busy) {
  btn.disabled = busy;
  btn.classList.toggle('loading', busy);
}

function flash(node, kind, text) {
  node.className = node.classList.contains('help') ? 'help ' + kind : 'status ' + kind;
  node.textContent = text;
}

function fillModelSelect(models, selected) {
  el.model.textContent = '';
  if (!models || !models.length) {
    const o = new Option('Load models first', '');
    el.model.add(o);
    el.model.disabled = true;
    return;
  }
  el.model.add(new Option('Choose a model…', ''));
  for (const m of models) el.model.add(new Option(m.name && m.name !== m.id ? m.name : m.id, m.id));
  el.model.disabled = false;
  if (selected && models.some((m) => m.id === selected)) el.model.value = selected;
}

function currentKey(p) {
  return p in draft.apiKeys ? draft.apiKeys[p] : settings.apiKeys[p];
}
function currentModel(p) {
  return p in draft.models ? draft.models[p] : settings.models[p];
}
function currentList(p) {
  return p in draft.modelLists ? draft.modelLists[p] : settings.modelLists[p];
}

function renderProvider() {
  const p = el.provider.value;
  el.apiKey.value = currentKey(p) || '';
  el.apiKey.placeholder = 'Paste your ' + PROVIDERS[p].label + ' key (' + PROVIDERS[p].keyHint + ')';
  el.keyLink.href = PROVIDERS[p].keyUrl;
  el.keyLink.textContent = PROVIDERS[p].label + ' dashboard';
  el.providerNote.textContent = PROVIDER_NOTES[p] || '';
  fillModelSelect(currentList(p), currentModel(p));
  el.modelStatus.textContent = '';
  el.modelStatus.className = 'help';
}

async function load() {
  settings = await getSettings();
  for (const [code, name] of COUNTRIES) el.country.add(new Option(name, code));
  buildProviderSelect();
  el.provider.value = settings.provider;
  el.playSound.checked = settings.playSound;
  el.watchNewFields.checked = settings.watchNewFields;
  el.fillFiles.checked = settings.fillFiles;
  el.showAllModels.checked = settings.showAllModels;
  el.country.value = settings.country;
  el.useAI.checked = settings.useAI;
  el.onlyEmpty.checked = settings.onlyEmpty;
  el.highlight.checked = settings.highlight;
  el.skipPasswords.checked = settings.skipPasswords;
  $('version').textContent = chrome.runtime.getManifest().version;
  renderProvider();
}

el.provider.addEventListener('change', renderProvider);

el.apiKey.addEventListener('input', () => {
  const p = el.provider.value;
  draft.apiKeys[p] = el.apiKey.value.trim();
  // A new key invalidates the old model list.
  draft.modelLists[p] = [];
  draft.models[p] = '';
  fillModelSelect([], '');
});

el.model.addEventListener('change', () => {
  draft.models[el.provider.value] = el.model.value;
});

el.toggleKey.addEventListener('click', () => {
  const show = el.apiKey.type === 'password';
  el.apiKey.type = show ? 'text' : 'password';
  el.toggleKey.textContent = show ? 'Hide' : 'Show';
  el.toggleKey.setAttribute('aria-label', show ? 'Hide API key' : 'Show API key');
});

el.loadModels.addEventListener('click', async () => {
  const p = el.provider.value;
  const key = el.apiKey.value.trim();
  if (!key) {
    flash(el.modelStatus, 'err', 'Enter your API key first.');
    el.apiKey.focus();
    return;
  }
  setBusy(el.loadModels, true);
  flash(el.modelStatus, '', 'Loading models…');
  try {
    const res = await chrome.runtime.sendMessage({ type: 'LOAD_MODELS', provider: p, apiKey: key, showAll: el.showAllModels.checked });
    if (!res || !res.ok) throw new Error((res && res.error) || 'Could not load models.');
    draft.apiKeys[p] = key;
    draft.modelLists[p] = res.models;
    const keep = currentModel(p);
    fillModelSelect(res.models, keep);
    if (!el.model.value) {
      el.model.selectedIndex = 1; // first real model
      draft.models[p] = el.model.value;
    }
    const kind = el.showAllModels.checked ? 'text' : 'fast text';
    flash(el.modelStatus, 'ok', res.models.length + ' ' + kind + ' model' + (res.models.length === 1 ? '' : 's') + ' available. Pick one and click Save.');
  } catch (err) {
    fillModelSelect([], '');
    flash(el.modelStatus, 'err', err.message);
  } finally {
    setBusy(el.loadModels, false);
  }
});

async function persist() {
  const p = el.provider.value;
  const apiKeys = { ...settings.apiKeys, ...draft.apiKeys };
  const models = { ...settings.models, ...draft.models };
  const modelLists = { ...settings.modelLists, ...draft.modelLists };
  apiKeys[p] = el.apiKey.value.trim();
  models[p] = el.model.value;
  settings = await saveSettings({
    provider: p,
    apiKeys,
    models,
    modelLists,
    country: el.country.value,
    useAI: el.useAI.checked,
    onlyEmpty: el.onlyEmpty.checked,
    highlight: el.highlight.checked,
    skipPasswords: el.skipPasswords.checked,
    playSound: el.playSound.checked,
    watchNewFields: el.watchNewFields.checked,
    fillFiles: el.fillFiles.checked,
    showAllModels: el.showAllModels.checked
  });
  draft.apiKeys = {};
  draft.models = {};
  draft.modelLists = {};
}

el.save.addEventListener('click', async () => {
  const p = el.provider.value;
  if (el.apiKey.value.trim() && !el.model.value) {
    flash(el.saveStatus, 'err', 'Load models and choose one before saving.');
    return;
  }
  await persist();
  flash(el.saveStatus, 'ok', el.apiKey.value.trim() ? 'Saved. ' + PROVIDERS[p].label + ' is ready.' : 'Saved.');
});

el.test.addEventListener('click', async () => {
  const p = el.provider.value;
  const key = el.apiKey.value.trim();
  const model = el.model.value;
  if (!key || !model) {
    flash(el.saveStatus, 'err', 'Enter a key and choose a model first.');
    return;
  }
  setBusy(el.test, true);
  flash(el.saveStatus, '', 'Testing…');
  try {
    const res = await chrome.runtime.sendMessage({ type: 'TEST_AI', provider: p, apiKey: key, model });
    if (!res || !res.ok) throw new Error((res && res.error) || 'Test failed.');
    flash(el.saveStatus, 'ok', 'Connection works ✓');
  } catch (err) {
    flash(el.saveStatus, 'err', err.message);
  } finally {
    setBusy(el.test, false);
  }
});

el.removeKey.addEventListener('click', async () => {
  const p = el.provider.value;
  el.apiKey.value = '';
  draft.apiKeys[p] = '';
  draft.models[p] = '';
  draft.modelLists[p] = [];
  fillModelSelect([], '');
  await persist();
  flash(el.saveStatus, 'ok', PROVIDERS[p].label + ' key removed.');
});

// Preferences save instantly.
for (const id of ['country', 'useAI', 'onlyEmpty', 'highlight', 'skipPasswords', 'playSound', 'watchNewFields', 'fillFiles', 'showAllModels']) {
  el[id].addEventListener('change', async () => {
    settings = await saveSettings({
      country: el.country.value,
      useAI: el.useAI.checked,
      onlyEmpty: el.onlyEmpty.checked,
      highlight: el.highlight.checked,
      skipPasswords: el.skipPasswords.checked,
      playSound: el.playSound.checked,
      watchNewFields: el.watchNewFields.checked,
      fillFiles: el.fillFiles.checked,
      showAllModels: el.showAllModels.checked
    });
    if (id === 'showAllModels') {
      // Re-load the list with the new filter if a key is present.
      if (el.apiKey.value.trim()) el.loadModels.click();
      return;
    }
    flash(el.saveStatus, 'ok', 'Preferences saved.');
  });
}

load();

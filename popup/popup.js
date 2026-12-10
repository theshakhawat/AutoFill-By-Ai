import { getSettings, isAIReady, PROVIDERS } from '../lib/settings.js';

const $ = (id) => document.getElementById(id);
const fillBtn = $('fill');
const undoBtn = $('undo');
const resultEl = $('result');

function showResult(kind, title, sub) {
  resultEl.hidden = false;
  resultEl.className = 'result ' + kind;
  resultEl.textContent = title;
  if (sub) {
    const s = document.createElement('span');
    s.className = 'sub';
    s.textContent = sub;
    resultEl.appendChild(s);
  }
}

async function activeTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function renderMode() {
  const s = await getSettings();
  const mode = $('mode');
  mode.textContent = '';
  const dot = document.createElement('span');
  dot.className = 'dot';
  mode.appendChild(dot);
  if (isAIReady(s)) {
    mode.appendChild(document.createTextNode(PROVIDERS[s.provider].label + ' · ' + s.models[s.provider]));
    mode.title = mode.textContent;
    $('setupHint').hidden = true;
  } else {
    dot.classList.add('off');
    mode.appendChild(document.createTextNode(s.useAI ? 'Built-in data (AI not set up)' : 'Built-in data (AI off)'));
    $('setupHint').hidden = !s.useAI;
  }
}

async function send(type) {
  const tab = await activeTab();
  if (!tab || !tab.id) throw new Error('No active tab.');
  const res = await chrome.runtime.sendMessage({ type, tabId: tab.id });
  if (!res || !res.ok) throw new Error((res && res.error) || 'Something went wrong.');
  return res;
}

fillBtn.addEventListener('click', async () => {
  fillBtn.disabled = true;
  fillBtn.classList.add('loading');
  fillBtn.querySelector('.label').textContent = 'Filling…';
  resultEl.hidden = true;
  try {
    const res = await send('FILL_PAGE');
    if (!res.filled) {
      showResult('warn', res.message || 'Nothing was filled.', 'Only empty, visible fields are filled. You can change this in Settings.');
    } else {
      const parts = [];
      if (res.fromAI) parts.push(res.fromAI + ' by AI');
      if (res.fromLocal) parts.push(res.fromLocal + ' with built-in data');
      const sub = 'Country: ' + res.country + (parts.length ? ' · ' + parts.join(', ') : '');
      if (res.aiError && res.aiError !== 'No API key or model set up') {
        showResult('warn', 'Filled ' + res.filled + ' field' + (res.filled === 1 ? '' : 's') + ' with built-in data.', 'AI unavailable: ' + res.aiError);
      } else {
        showResult('ok', 'Filled ' + res.filled + ' field' + (res.filled === 1 ? '' : 's') + '.', sub);
      }
    }
  } catch (err) {
    showResult('err', err.message);
  } finally {
    fillBtn.disabled = false;
    fillBtn.classList.remove('loading');
    fillBtn.querySelector('.label').textContent = 'Fill this page';
  }
});

undoBtn.addEventListener('click', async () => {
  try {
    const res = await send('CLEAR_PAGE');
    showResult(res.cleared ? 'ok' : 'warn', res.cleared ? 'Restored ' + res.cleared + ' field' + (res.cleared === 1 ? '' : 's') + '.' : 'Nothing to undo on this page.');
  } catch (err) {
    showResult('err', err.message);
  }
});

const openOptions = (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
  window.close();
};
$('openSettings').addEventListener('click', openOptions);
$('setupLink').addEventListener('click', openOptions);

renderMode();

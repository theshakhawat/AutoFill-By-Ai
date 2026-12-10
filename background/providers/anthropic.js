import { requestJSON } from './http.js';
import { filterModels } from './model-filter.js';

const BASE = 'https://api.anthropic.com/v1';

function headers(apiKey) {
  return {
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01',
    'anthropic-dangerous-direct-browser-access': 'true',
    'Content-Type': 'application/json'
  };
}

export async function listModels(apiKey, { showAll = false } = {}) {
  const models = [];
  let afterId = null;
  // Paginate through all models available to this key.
  for (let page = 0; page < 10; page++) {
    const url = BASE + '/models?limit=100' + (afterId ? '&after_id=' + encodeURIComponent(afterId) : '');
    const body = await requestJSON(url, { headers: headers(apiKey) });
    for (const m of body.data || []) models.push({ id: m.id, name: m.display_name || m.id });
    if (!body.has_more || !body.last_id) break;
    afterId = body.last_id;
  }
  return filterModels(models, { showAll });
}

export async function generate(apiKey, model, { system, user }) {
  const body = await requestJSON(
    BASE + '/messages',
    {
      method: 'POST',
      headers: headers(apiKey),
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        system,
        messages: [{ role: 'user', content: user }]
      })
    },
    60000
  );
  return (body.content || [])
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('');
}

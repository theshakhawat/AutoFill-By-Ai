import { requestJSON } from './http.js';
import { filterModels } from './model-filter.js';

const BASE = 'https://generativelanguage.googleapis.com/v1beta';
const EXCLUDE = /(embedding|aqa|imagen|veo|tts|image|native-audio|live|robotics|computer-use)/i;

function headers(apiKey) {
  return { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' };
}

export async function listModels(apiKey, { showAll = false } = {}) {
  const models = [];
  let pageToken = '';
  for (let page = 0; page < 10; page++) {
    const url = BASE + '/models?pageSize=1000' + (pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : '');
    const body = await requestJSON(url, { headers: headers(apiKey) });
    for (const m of body.models || []) {
      const id = (m.name || '').replace(/^models\//, '');
      if (!id || EXCLUDE.test(id)) continue;
      if (!(m.supportedGenerationMethods || []).includes('generateContent')) continue;
      models.push({ id, name: m.displayName ? m.displayName + ' (' + id + ')' : id });
    }
    if (!body.nextPageToken) break;
    pageToken = body.nextPageToken;
  }
  // Newest first (gemini-2.5 before gemini-2.0) after keeping only fast text models.
  return filterModels(models, { showAll }).sort((a, b) => b.id.localeCompare(a.id));
}

export async function generate(apiKey, model, { system, user }) {
  const call = (payload) =>
    requestJSON(
      BASE + '/models/' + encodeURIComponent(model) + ':generateContent',
      { method: 'POST', headers: headers(apiKey), body: JSON.stringify(payload) },
      60000
    );

  let body;
  try {
    body = await call({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.9 }
    });
  } catch (err) {
    // Some models (e.g. Gemma) reject system instructions or JSON mode; retry with a plain prompt.
    if (err.status !== 400) throw err;
    body = await call({ contents: [{ role: 'user', parts: [{ text: system + '\n\n' + user }] }] });
  }
  const parts = body.candidates?.[0]?.content?.parts || [];
  return parts.map((p) => p.text || '').join('');
}

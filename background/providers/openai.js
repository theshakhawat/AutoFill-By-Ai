import { requestJSON } from './http.js';

const BASE = 'https://api.openai.com/v1';
const EXCLUDE = /(embedding|tts|whisper|dall-e|image|realtime|audio|moderation|transcribe|search|computer-use|davinci|babbage|instruct|codex)/i;
const INCLUDE = /^(gpt-|o\d|chatgpt-)/i;

function headers(apiKey) {
  return { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' };
}

export async function listModels(apiKey) {
  const body = await requestJSON(BASE + '/models', { headers: headers(apiKey) });
  return (body.data || [])
    .map((m) => m.id)
    .filter((id) => INCLUDE.test(id) && !EXCLUDE.test(id))
    .sort((a, b) => b.localeCompare(a))
    .map((id) => ({ id, name: id }));
}

export async function generate(apiKey, model, { system, user }) {
  const isReasoning = /^o\d/i.test(model) || /^gpt-5/i.test(model);
  const payload = {
    model,
    messages: [
      { role: isReasoning ? 'developer' : 'system', content: system },
      { role: 'user', content: user }
    ],
    response_format: { type: 'json_object' }
  };
  if (!isReasoning) payload.temperature = 0.9;

  const call = (p) =>
    requestJSON(BASE + '/chat/completions', { method: 'POST', headers: headers(apiKey), body: JSON.stringify(p) }, 60000);

  let body;
  try {
    body = await call(payload);
  } catch (err) {
    // Some models don't support JSON mode or temperature; retry once without them.
    if (err.status !== 400) throw err;
    const { response_format, temperature, ...plain } = payload;
    body = await call(plain);
  }
  return body.choices?.[0]?.message?.content || '';
}

// Factory for providers that speak the OpenAI Chat Completions API
// (OpenAI, OpenRouter, Groq, Cerebras, SambaNova, NVIDIA NIM, DeepSeek, Mistral, Hugging Face, Together).
import { requestJSON } from './http.js';
import { filterModels } from './model-filter.js';

/**
 * @param {object} cfg
 * @param {string} cfg.baseUrl            e.g. https://api.groq.com/openai/v1
 * @param {(body:any)=>{id:string,name?:string,free?:boolean}[]} [cfg.mapModels]  turn /models response into a list
 * @param {boolean} [cfg.allFast]         every text model of this provider is fast
 * @param {object}  [cfg.extraHeaders]
 * @param {(model:string, payload:object)=>object} [cfg.adjustPayload]
 */
export function createProvider(cfg) {
  const headers = (apiKey) => ({
    Authorization: 'Bearer ' + apiKey,
    'Content-Type': 'application/json',
    ...(cfg.extraHeaders || {})
  });

  const defaultMap = (body) => {
    const list = Array.isArray(body) ? body : body.data || body.models || [];
    return list.map((m) => ({ id: m.id, name: m.name || m.display_name || m.id }));
  };

  async function listModels(apiKey, { showAll = false } = {}) {
    const body = await requestJSON(cfg.baseUrl + '/models', { headers: headers(apiKey) });
    const models = (cfg.mapModels || defaultMap)(body);
    return filterModels(models, { allFast: cfg.allFast, showAll });
  }

  async function generate(apiKey, model, { system, user }) {
    let payload = {
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.9,
      max_tokens: 4096
    };
    if (cfg.adjustPayload) payload = cfg.adjustPayload(model, payload);

    const call = (p) =>
      requestJSON(cfg.baseUrl + '/chat/completions', { method: 'POST', headers: headers(apiKey), body: JSON.stringify(p) }, 60000);

    let body;
    try {
      body = await call(payload);
    } catch (err) {
      // Some models reject JSON mode / temperature / max_tokens; retry once with a plain request.
      if (err.status !== 400 && err.status !== 422) throw err;
      body = await call({ model, messages: payload.messages });
    }
    const content = body.choices?.[0]?.message?.content;
    if (Array.isArray(content)) return content.map((c) => c.text || '').join('');
    return content || '';
  }

  return { listModels, generate };
}

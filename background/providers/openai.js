import { createProvider } from './openai-compatible.js';

const CHAT_RE = /^(gpt-|o\d|chatgpt-)/i;
const isReasoning = (model) => /^o\d/i.test(model) || /^gpt-5/i.test(model);

export const { listModels, generate } = createProvider({
  baseUrl: 'https://api.openai.com/v1',
  mapModels: (body) => (body.data || []).filter((m) => CHAT_RE.test(m.id)).map((m) => ({ id: m.id, name: m.id })),
  adjustPayload: (model, payload) => {
    if (!isReasoning(model)) return payload;
    // Reasoning models: no temperature, and max_completion_tokens instead of max_tokens.
    const { temperature, max_tokens, ...rest } = payload;
    return { ...rest, max_completion_tokens: 8000, reasoning_effort: /^gpt-5/i.test(model) ? 'minimal' : 'low' };
  }
});

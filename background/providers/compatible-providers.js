// Free-tier / low-cost providers that use the OpenAI-compatible API.
import { createProvider } from './openai-compatible.js';

const list = (body) => (Array.isArray(body) ? body : body.data || body.models || []);

export const openrouter = createProvider({
  baseUrl: 'https://openrouter.ai/api/v1',
  extraHeaders: { 'X-Title': 'AutoFill By AI' },
  mapModels: (body) =>
    list(body)
      .filter((m) => {
        const arch = m.architecture || {};
        const out = arch.output_modalities || ['text'];
        const inp = arch.input_modalities || ['text'];
        return out.length === 1 && out[0] === 'text' && inp.includes('text') && m.id !== 'openrouter/auto';
      })
      .map((m) => {
        const free = /:free$/.test(m.id) || (m.pricing && Number(m.pricing.prompt) === 0 && Number(m.pricing.completion) === 0);
        const name = (m.name || m.id).replace(/\s*\(free\)\s*$/i, '');
        return { id: m.id, name: free ? name + ' (free)' : name, free };
      })
});

export const groq = createProvider({
  baseUrl: 'https://api.groq.com/openai/v1',
  allFast: true,
  mapModels: (body) => list(body).filter((m) => m.active !== false).map((m) => ({ id: m.id, name: m.id }))
});

export const cerebras = createProvider({
  baseUrl: 'https://api.cerebras.ai/v1',
  allFast: true
});

export const sambanova = createProvider({
  baseUrl: 'https://api.sambanova.ai/v1',
  allFast: true
});

export const nvidia = createProvider({
  baseUrl: 'https://integrate.api.nvidia.com/v1'
});

export const deepseek = createProvider({
  baseUrl: 'https://api.deepseek.com'
});

export const mistral = createProvider({
  baseUrl: 'https://api.mistral.ai/v1',
  mapModels: (body) =>
    list(body)
      .filter((m) => !m.capabilities || m.capabilities.completion_chat)
      .filter((m) => !/pixtral|voxtral|magistral|devstral|codestral/i.test(m.id))
      .map((m) => ({ id: m.id, name: m.id }))
});

export const huggingface = createProvider({
  baseUrl: 'https://router.huggingface.co/v1',
  mapModels: (body) =>
    list(body)
      .filter((m) => {
        const arch = m.architecture || {};
        return !arch.output_modalities || arch.output_modalities.includes('text');
      })
      .map((m) => ({ id: m.id, name: m.id }))
});

export const together = createProvider({
  baseUrl: 'https://api.together.xyz/v1',
  mapModels: (body) =>
    list(body)
      .filter((m) => !m.type || m.type === 'chat')
      .map((m) => ({ id: m.id, name: m.display_name || m.id }))
});

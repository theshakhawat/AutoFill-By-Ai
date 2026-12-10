import * as openai from './openai.js';
import * as anthropic from './anthropic.js';
import * as gemini from './gemini.js';

const registry = { openai, anthropic, gemini };

export function getProvider(name) {
  const p = registry[name];
  if (!p) throw new Error('Unknown AI provider: ' + name);
  return p;
}

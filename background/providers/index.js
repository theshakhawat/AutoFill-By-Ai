import * as openai from './openai.js';
import * as anthropic from './anthropic.js';
import * as gemini from './gemini.js';
import { openrouter, groq, cerebras, sambanova, nvidia, deepseek, mistral, huggingface, together } from './compatible-providers.js';

const registry = { openai, anthropic, gemini, openrouter, groq, cerebras, sambanova, nvidia, deepseek, mistral, huggingface, together };

export function getProvider(name) {
  const p = registry[name];
  if (!p) throw new Error('Unknown AI provider: ' + name);
  return p;
}

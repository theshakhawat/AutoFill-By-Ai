import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterModels } from '../../background/providers/model-filter.js';
import { buildPrompt, parseAIResponse } from '../../background/prompt.js';

const ids = (list) => list.map((id) => (typeof id === 'string' ? { id } : id));
const filtered = (list, opts) => filterModels(ids(list), opts).map((m) => m.id);

test('model filter keeps fast text models only', () => {
  assert.deepEqual(
    filtered(['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.5-flash-preview-tts', 'gemini-embedding-001', 'gemma-3-27b-it']),
    ['gemini-2.5-flash', 'gemma-3-27b-it']
  );
  assert.deepEqual(
    filtered(['gpt-4o', 'gpt-4o-mini', 'gpt-image-1', 'o3', 'o3-mini', 'gpt-4o-realtime-preview']),
    ['gpt-4o-mini', 'o3-mini']
  );
  assert.deepEqual(filtered(['deepseek-chat', 'deepseek-reasoner']), ['deepseek-chat']);
});

test('allFast providers keep every text model but still drop non-text ones', () => {
  assert.deepEqual(
    filtered(['llama-3.3-70b-versatile', 'whisper-large-v3', 'meta-llama/llama-guard-4-12b'], { allFast: true }),
    ['llama-3.3-70b-versatile']
  );
});

test('free OpenRouter models come first', () => {
  const out = filtered([{ id: 'openai/gpt-4o-mini' }, { id: 'meta-llama/llama-3.3-70b-instruct:free', free: true }]);
  assert.deepEqual(out, ['meta-llama/llama-3.3-70b-instruct:free', 'openai/gpt-4o-mini']);
});

test('filter never returns an empty list when text models exist', () => {
  assert.deepEqual(filtered(['mistral-medium-latest']), ['mistral-medium-latest']);
});

test('showAll returns every text model', () => {
  assert.deepEqual(filtered(['gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-embedding-001'], { showAll: true }), ['gemini-2.5-flash', 'gemini-2.5-pro']);
});

test('prompt contains only field metadata, never page values', () => {
  const { system, user } = buildPrompt({
    page: { title: 'Sign up', host: 'example.org' },
    country: { code: 'BD', name: 'Bangladesh', phoneRule: 'rule', phoneExample: 'ex' },
    fields: [{ id: '0:f1', kind: 'text', label: 'Name', placeholder: '', maxLength: -1, guess: 'full_name', value: 'SECRET' }]
  });
  assert.match(system, /JSON/);
  const data = JSON.parse(user);
  assert.equal(data.fields[0].label, 'Name');
  assert.ok(!user.includes('SECRET'));
  assert.ok(!('maxLength' in data.fields[0])); // -1 means "no limit" and is dropped
});

test('AI response parsing tolerates code fences and bare objects', () => {
  assert.deepEqual(parseAIResponse('```json\n{"values":{"a":1},"persona":{"firstName":"R"}}\n```'), { values: { a: 1 }, persona: { firstName: 'R' } });
  assert.deepEqual(parseAIResponse('Sure! {"a":"b"}').values, { a: 'b' });
  assert.throws(() => parseAIResponse(''), /empty/);
  assert.throws(() => parseAIResponse('no json'), /JSON/);
});

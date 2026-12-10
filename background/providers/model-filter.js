// Keeps only fast, text-in/text-out chat models in the model dropdown.

// Anything that is not a plain text chat model.
export const NON_TEXT_RE = new RegExp(
  [
    'embed', 'tts', 'whisper', 'audio', 'speech', 'transcri', 'image', 'vision', '-vl\\b', '\\bvl-', 'dall-e', 'flux',
    'diffusion', 'sdxl', 'guard', 'moderation', 'rerank', 'reward', 'safety', 'ocr', 'clip', 'retriev', 'video',
    'veo', 'imagen', 'realtime', 'search', 'computer-use', 'codex', 'live', 'aqa', 'parse', 'detector', 'kosmos',
    'deplot', 'neva', 'fuyu', 'paligemma', 'babbage', 'davinci', 'instruct-0', 'nv-embed', 'bge', 'e5-',
    'pixtral', 'voxtral', 'llava', 'orpheus', 'playai', 'lyria', 'gpt-oss-safeguard'
  ].join('|'),
  'i'
);

// Big or "thinking" models: accurate but slow for a quick form fill.
export const SLOW_RE = /opus|\bpro\b|-pro-|reason|thinking|\br1\b|-r1-|\bo1\b|\bo1-|\bo3(?!-mini)\b|\bo3-(?!mini)|405b|480b|235b|deep-research|ultra|\blarge\b|-large|nemotron-4-340b|671b|\bqwq\b|magistral|-thinking/i;

// Small/fast model families and sizes up to ~32B parameters.
export const FAST_RE = /flash|mini|nano|haiku|lite|small|tiny|instant|turbo|fast|ministral|nemo|gemma|scout|deepseek-chat|llama-3\.[1-3]-8b|\b(0\.5|1|1\.5|2|3|4|7|8|9|11|12|14|17|20|22|24|27|30|32)b\b|-(0\.5|1|1\.5|2|3|4|7|8|9|11|12|14|17|20|22|24|27|30|32)b\b|a3b|a22b/i;

/**
 * @param {{id:string,name?:string,free?:boolean}[]} models
 * @param {{allFast?:boolean, showAll?:boolean}} opts
 *   allFast: every text model of this provider is fast (Groq, Cerebras, SambaNova)
 *   showAll: user asked to see every text model, fast or not
 */
export function filterModels(models, { allFast = false, showAll = false } = {}) {
  const seen = new Set();
  const text = models.filter((m) => {
    if (!m || !m.id || seen.has(m.id)) return false;
    seen.add(m.id);
    return !NON_TEXT_RE.test(m.id);
  });
  if (showAll) return sortModels(text);
  const fast = text.filter((m) => !SLOW_RE.test(m.id) && (allFast || m.free || FAST_RE.test(m.id)));
  // Never leave the dropdown empty: fall back to all text models.
  return sortModels(fast.length ? fast : text);
}

function sortModels(list) {
  return list.slice().sort((a, b) => {
    if (Boolean(b.free) !== Boolean(a.free)) return b.free ? 1 : -1;
    return a.id.localeCompare(b.id);
  });
}

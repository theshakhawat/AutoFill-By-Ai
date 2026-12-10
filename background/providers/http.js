// Small fetch wrapper: timeout + readable error messages.

export class ProviderError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ProviderError';
    this.status = status;
  }
}

function friendlyMessage(status, apiMessage) {
  if (status === 401 || status === 403) return 'Invalid API key or no access (' + status + ').';
  if (status === 404) return 'Model or endpoint not found (404).';
  if (status === 429) return 'Rate limit or quota exceeded (429). Check your plan/billing.';
  if (status >= 500) return 'The AI provider is having problems (' + status + '). Try again later.';
  return apiMessage || 'Request failed (' + status + ').';
}

export async function requestJSON(url, options = {}, timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err.name === 'AbortError') throw new ProviderError('The AI request timed out.', 0);
    throw new ProviderError('Network error: ' + err.message, 0);
  } finally {
    clearTimeout(timer);
  }

  let body = null;
  const text = await res.text();
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }

  if (!res.ok) {
    const apiMessage = body && (body.error?.message || body.message);
    const msg = friendlyMessage(res.status, apiMessage);
    throw new ProviderError(apiMessage && msg !== apiMessage ? msg + ' ' + apiMessage : msg, res.status);
  }
  return body;
}

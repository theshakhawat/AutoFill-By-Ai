// Entry points called by the service worker: scan() and fill().
(() => {
  const A = (self.__AFBA = self.__AFBA || {});
  if (A.scan) return;

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
  const FORMATS = {
    date: /^\d{4}-\d{2}-\d{2}$/,
    month: /^\d{4}-\d{2}$/,
    week: /^\d{4}-W\d{2}$/,
    time: /^\d{2}:\d{2}(:\d{2})?$/,
    'datetime-local': /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/,
    color: /^#[0-9a-f]{6}$/i
  };
  const JUNK_RE = /lorem ipsum|john doe|jane doe|example\.(com|org)|^test$|^asdf|^n\/?a$/i;

  function matchesPattern(pattern, value) {
    if (!pattern) return true;
    try {
      return new RegExp('^(?:' + pattern + ')$', 'v').test(value);
    } catch {
      try {
        return new RegExp('^(?:' + pattern + ')$').test(value);
      } catch {
        return true; // broken pattern on the page; don't block
      }
    }
  }

  // Build a value for simple numeric/letter patterns like \d{4}, [0-9]{5,6}, [A-Z]{3}.
  function valueFromPattern(pattern) {
    const m = String(pattern).match(/^(\\d|\[0-9\]|\[A-Z\]|\[a-z\]|\[A-Za-z\])\{(\d+)(?:,(\d*))?\}$/);
    if (!m) return null;
    const len = +m[2];
    const pool = m[1] === '[A-Z]' ? 'ABCDEFGHJKLMNPQRSTUVWXYZ' : m[1] === '[a-z]' ? 'abcdefghijkmnpqrstuvwxyz' : m[1] === '[A-Za-z]' ? 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ' : '0123456789';
    let out = '';
    for (let i = 0; i < len; i++) out += pool[Math.floor(Math.random() * pool.length)];
    if (pool === '0123456789' && out[0] === '0' && len > 1) out = String(1 + Math.floor(Math.random() * 9)) + out.slice(1);
    return out;
  }

  // Returns a cleaned value, or undefined if the AI's answer is unusable.
  function validate(field, raw, countryCode) {
    if (raw === null || raw === undefined) return undefined;

    if (field.kind === 'checkbox') {
      if (typeof raw === 'boolean') return raw;
      if (/^(true|yes|1|on|checked)$/i.test(String(raw))) return true;
      if (/^(false|no|0|off|unchecked)$/i.test(String(raw))) return false;
      return undefined;
    }

    if (field.kind === 'select' || field.kind === 'radio') {
      const opts = A.fake.realOptions(field.options || []);
      if (field.multiple && Array.isArray(raw)) {
        const vals = raw.map((r) => A.fake.matchOption(opts, [r])).filter(Boolean).map((o) => o.value);
        return vals.length ? vals : undefined;
      }
      const v = Array.isArray(raw) ? raw[0] : raw;
      const hit = A.fake.matchOption(opts, [v]);
      return hit ? (field.multiple ? [hit.value] : hit.value) : undefined;
    }

    let value = typeof raw === 'object' ? undefined : String(raw).trim();
    if (!value) return undefined;
    if (JUNK_RE.test(value)) return undefined;

    if (FORMATS[field.kind]) return FORMATS[field.kind].test(value) ? value : undefined;

    if (field.kind === 'number' || field.kind === 'range') {
      if (isNaN(Number(value))) return undefined;
      const n = Number(value);
      if (field.min !== '' && !isNaN(+field.min) && n < +field.min) return undefined;
      if (field.max !== '' && !isNaN(+field.max) && n > +field.max) return undefined;
      return value;
    }

    if (field.kind === 'email' || field.guess === 'email' || field.guess === 'confirm_email') {
      if (!EMAIL_RE.test(value)) return undefined;
    }

    if (field.kind === 'tel' || field.guess === 'phone') {
      if (!A.phone.isValid(countryCode, value) && !(field.pattern && matchesPattern(field.pattern, value))) return undefined;
    }

    if (field.maxLength > 0 && value.length > field.maxLength) {
      // Truncating emails/phones would break them; let the local generator handle those.
      if (['email', 'phone', 'confirm_email', 'website'].includes(field.guess) || field.kind === 'tel') return undefined;
      value = value.slice(0, field.maxLength);
    }
    if (field.minLength > 0 && value.length < field.minLength) return undefined;
    if (!matchesPattern(field.pattern, value)) return undefined;
    return value;
  }

  A.scan = function scan(prefs) {
    A.prefs = prefs;
    const fields = A.scanner.scan(prefs);
    return {
      page: { title: document.title.slice(0, 120), host: location.hostname },
      country: A.locale.detect(prefs.country),
      fields
    };
  };

  A.fill = function fill({ values, persona: aiPersona, countryCode, prefs }) {
    const fields = A.fields || [];
    const persona = A.fake.createPersona(countryCode, aiPersona);
    let filled = 0;
    let fromAI = 0;
    let fromLocal = 0;
    let lastPassword = null;

    for (const field of fields) {
      const target = A.elements.get(field.id);
      if (!target) continue;

      let value = field.localOnly ? undefined : validate(field, values ? values[field.id] : undefined, countryCode);
      let source = 'ai';
      if (value === undefined) {
        value = A.fake.valueFor(field, persona);
        source = 'local';
        if (typeof value === 'string' && field.pattern && !matchesPattern(field.pattern, value)) {
          value = valueFromPattern(field.pattern) || value;
        }
      }
      // Keep password + confirm-password identical.
      if (field.kind === 'password') {
        if (lastPassword && field.guess === 'confirm_password') value = lastPassword;
        lastPassword = value;
      }
      if (value === null || value === undefined) continue;

      try {
        if (A.filler.fillField(field, target, value, prefs)) {
          filled++;
          if (source === 'ai') fromAI++;
          else fromLocal++;
        }
      } catch {
        // A single misbehaving field should not stop the rest.
      }
    }
    return { filled, fromAI, fromLocal };
  };

  A.clear = function clear() {
    return A.filler.clear();
  };
})();

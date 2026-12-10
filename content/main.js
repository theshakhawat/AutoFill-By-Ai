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

  const CHOICE_KINDS = new Set(['select', 'radio', 'aria-select', 'aria-radio']);
  const BOOL_KINDS = new Set(['checkbox', 'aria-checkbox']);

  // Returns a cleaned value, or undefined if the AI's answer is unusable.
  function validate(field, raw, countryCode) {
    if (raw === null || raw === undefined) return undefined;

    if (BOOL_KINDS.has(field.kind)) {
      if (typeof raw === 'boolean') return raw;
      if (/^(true|yes|1|on|checked)$/i.test(String(raw))) return true;
      if (/^(false|no|0|off|unchecked)$/i.test(String(raw))) return false;
      return undefined;
    }

    if (CHOICE_KINDS.has(field.kind)) {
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
    if (field.kind === 'combobox') return value; // matched against the real options while filling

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

  function targetElements(target) {
    if (Array.isArray(target)) return target;
    if (target && target.els) return target.els;
    if (target && target.el) return [target.el];
    return target ? [target] : [];
  }

  // ---------- Watch for new fields (multi-step / dynamic forms) ----------

  const WATCH_MS = 3 * 60 * 1000;
  let observer = null;
  let watchUntil = 0;
  let debounce = null;

  function stopWatching() {
    if (observer) observer.disconnect();
    observer = null;
    clearTimeout(debounce);
  }

  function checkForNewFields() {
    if (A.busy || Date.now() > watchUntil) {
      if (Date.now() > watchUntil) stopWatching();
      return;
    }
    const { fields } = A.scanner.scan({ ...A.prefs, onlyEmpty: true, onlyNew: true }, { dry: true });
    if (!fields.length) return;
    try {
      chrome.runtime.sendMessage({ type: 'FILL_NEW' });
    } catch {
      stopWatching(); // extension was reloaded or removed
    }
  }

  function startWatching(prefs) {
    if (!prefs.watchNewFields) return;
    watchUntil = Date.now() + WATCH_MS;
    if (observer) return;
    observer = new MutationObserver(() => {
      clearTimeout(debounce);
      debounce = setTimeout(checkForNewFields, 700);
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'aria-hidden', 'disabled']
    });
    addEventListener('pagehide', stopWatching, { once: true });
  }

  // ---------- Entry points ----------

  // mode: 'all' (default) | 'new' (only fields not tried before) | 'one' (focused field)
  A.scan = function scan(prefs, mode = 'all') {
    A.prefs = prefs;
    let fields;
    if (mode === 'one') fields = A.scanner.scanOne(prefs);
    else fields = A.scanner.scan({ ...prefs, onlyNew: mode === 'new', onlyEmpty: mode === 'new' ? true : prefs.onlyEmpty });
    return {
      page: { title: document.title.slice(0, 120), host: location.hostname, lang: document.documentElement.lang || '' },
      country: A.locale.detect(prefs.country),
      fields
    };
  };

  A.fill = async function fill({ values, persona: seed, countryCode, prefs, reusePersona = false }) {
    const fields = A.fields || [];
    const persona = (reusePersona && A.persona) || A.fake.createPersona(countryCode, seed);
    A.persona = persona;
    A.attempted = A.attempted || new WeakSet();
    A.busy = true;
    let filled = 0;
    let fromAI = 0;
    let fromLocal = 0;
    let lastPassword = null;

    try {
      for (const field of fields) {
        const target = A.elements.get(field.id);
        if (!target) continue;
        targetElements(target).forEach((el) => A.attempted.add(el));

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
          if (await A.filler.fillField(field, target, value, prefs, persona)) {
            filled++;
            if (source === 'ai') fromAI++;
            else fromLocal++;
          }
        } catch {
          // A single misbehaving field should not stop the rest.
        }
      }
    } finally {
      // Let the DOM settle before the watcher looks again (our own changes aren't "new fields").
      setTimeout(() => (A.busy = false), 300);
    }

    startWatching(prefs);
    return {
      filled,
      fromAI,
      fromLocal,
      persona: { firstName: persona.firstName, lastName: persona.lastName, gender: persona.gender, email: persona.email, phone: persona.phoneNational }
    };
  };

  A.clear = function clear() {
    stopWatching();
    A.attempted = new WeakSet();
    return A.filler.clear();
  };
})();

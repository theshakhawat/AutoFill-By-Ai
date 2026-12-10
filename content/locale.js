// Detects which country the form most likely expects (for phone/address formats).
(() => {
  const A = (self.__AFBA = self.__AFBA || {});
  if (A.locale) return;

  const C = () => A.phone.COUNTRIES;

  // Longest dial code first so "+880" wins over "+88"/"+8".
  function byDialCode(text) {
    const m = String(text).match(/(?:\+|\b00)\s?(\d{1,4})/);
    if (!m) return null;
    const digits = m[1];
    const entries = Object.entries(C()).sort((a, b) => b[1].dial.length - a[1].dial.length);
    for (const [code, c] of entries) {
      if (digits.startsWith(c.dial)) {
        // +1 is shared by US/CA; default to US.
        if (c.dial === '1') return 'US';
        return code;
      }
    }
    return null;
  }

  // National-format hints like "01XXXXXXXXX" (BD) or "03XX-XXXXXXX" (PK).
  function byNationalPattern(text) {
    const t = String(text).replace(/[\s-]/g, '');
    if (/^01[3-9x][\dx]{8}$/i.test(t) || /^01[\dx]{9}$/i.test(t)) return 'BD';
    if (/^03[\dx]{9}$/i.test(t)) return 'PK';
    if (/^\(?\d{3}\)?\d{3}\d{4}$/.test(t) && /\(\d{3}\)/.test(text)) return 'US';
    return null;
  }

  function byName(text) {
    const t = String(text || '').trim().toLowerCase();
    if (!t) return null;
    for (const [code, c] of Object.entries(C())) {
      if (t === code.toLowerCase() || c.alias.includes(t) || t === c.name.toLowerCase()) return code;
    }
    return null;
  }

  function regionFromLang(lang) {
    const m = String(lang || '').match(/^[a-z]{2,3}[-_]([A-Za-z]{2})\b/);
    if (!m) {
      if (/^bn\b/i.test(lang || '')) return 'BD';
      return null;
    }
    const r = m[1].toUpperCase();
    return C()[r] ? r : null;
  }

  function fromTimezone() {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      for (const [code, c] of Object.entries(C())) if (c.tz.includes(tz)) return code;
    } catch {
      // ignore
    }
    return null;
  }

  function fromPhoneFields(doc) {
    const phones = doc.querySelectorAll('input[type="tel"], input[name*="phone" i], input[name*="mobile" i], input[id*="phone" i], input[id*="mobile" i], input[placeholder*="+" i]');
    for (const el of phones) {
      const parts = [el.placeholder, el.getAttribute('pattern'), el.value, el.getAttribute('aria-label')];
      // Visible text right before the input, e.g. a "+880" prefix box.
      const prev = el.previousElementSibling;
      if (prev && prev.textContent && prev.textContent.length < 20) parts.push(prev.textContent);
      const parentText = el.parentElement && el.parentElement.textContent;
      if (parentText && parentText.length < 40) parts.push(parentText);
      for (const p of parts) {
        if (!p) continue;
        const hit = byDialCode(p) || byNationalPattern(p);
        if (hit) return hit;
      }
    }
    // Dial-code selects (intl-tel-input and friends)
    const dial = doc.querySelector('.iti__selected-dial-code, .selected-dial-code, [class*="dial-code" i]');
    if (dial) {
      const hit = byDialCode(dial.textContent);
      if (hit) return hit;
    }
    return null;
  }

  function fromCountrySelect(doc) {
    for (const sel of doc.querySelectorAll('select')) {
      const key = ((sel.name || '') + ' ' + (sel.id || '') + ' ' + (sel.getAttribute('autocomplete') || '')).toLowerCase();
      if (!/country/.test(key)) continue;
      if (sel.selectedIndex <= 0) continue;
      const opt = sel.options[sel.selectedIndex];
      const hit = byName(opt.value) || byName(opt.text);
      if (hit) return hit;
    }
    return null;
  }

  function fromHost(host) {
    const tld = String(host || '').split('.').pop().toLowerCase();
    if (A.phone.TLD[tld]) return A.phone.TLD[tld];
    const up = tld.toUpperCase();
    // Generic TLDs like .com/.org/.io don't tell us anything.
    return tld.length === 2 && C()[up] ? up : null;
  }

  function detect(override) {
    let code = null;
    if (override && override !== 'auto' && C()[override]) code = override;
    const doc = document;
    code =
      code ||
      fromPhoneFields(doc) ||
      fromCountrySelect(doc) ||
      regionFromLang(doc.documentElement.lang) ||
      fromHost(location.hostname) ||
      fromTimezone() ||
      regionFromLang(navigator.language) ||
      'BD';
    return A.phone.describe(code);
  }

  A.locale = { detect, byName, byDialCode };
})();

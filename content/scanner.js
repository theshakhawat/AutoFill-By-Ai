// Finds fillable fields on the page and describes each one (label, placeholder, help text, constraints...).
// Only metadata is collected: existing field values are never read into the description.
(() => {
  const A = (self.__AFBA = self.__AFBA || {});
  if (A.scanner) return;

  const SKIP_INPUT_TYPES = new Set(['hidden', 'submit', 'button', 'reset', 'image', 'file']);
  const PAYMENT_RE = /card.?(number|no|holder|num)|cc.?(num|number|exp|csc|cvv)|credit.?card|debit.?card|\bcvv\b|\bcvc\b|\bcsc\b|security.?code|expir(y|ation)|\biban\b|routing.?number|account.?number|sort.?code|swift|\bbic\b/i;

  const clip = (s, n = 160) => {
    const t = String(s || '').replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n) + '…' : t;
  };

  function isVisible(el) {
    if (!el.isConnected) return false;
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    if (el.closest('[hidden], [aria-hidden="true"]')) return false;
    const rects = el.getClientRects();
    if (!rects.length) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 || r.height > 0;
  }

  // Custom-styled radios/checkboxes hide the real input but show a label.
  function isUsableToggle(el) {
    if (isVisible(el)) return true;
    if (el.closest('[hidden], [aria-hidden="true"]')) return false;
    const labels = el.labels ? Array.from(el.labels) : [];
    return labels.some(isVisible) || (el.parentElement && isVisible(el.parentElement));
  }

  function textOf(node) {
    if (!node) return '';
    // Ignore text from nested form controls / scripts.
    const clone = node.cloneNode(true);
    clone.querySelectorAll('input, select, textarea, script, style, option, button, svg').forEach((n) => n.remove());
    return clip(clone.textContent, 200);
  }

  function byIds(ids, root) {
    return String(ids || '')
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => root.getElementById && root.getElementById(id))
      .filter(Boolean)
      .map(textOf)
      .join(' ');
  }

  function nearbyText(el) {
    // Walk up a few levels looking for preceding text (common "<div>Label</div><input>" layouts).
    let node = el;
    for (let depth = 0; depth < 4 && node; depth++) {
      let sib = node.previousElementSibling;
      let hops = 0;
      while (sib && hops < 3) {
        if (!sib.matches('input, select, textarea, button, script, style')) {
          const t = textOf(sib);
          if (t && t.length <= 120) return t;
          if (t) break;
        } else break;
        sib = sib.previousElementSibling;
        hops++;
      }
      node = node.parentElement;
      if (node && node.matches('form, body')) break;
      // Stop if this container holds several fields (label would be ambiguous).
      if (node && node.querySelectorAll('input:not([type=hidden]), select, textarea').length > 2) break;
    }
    return '';
  }

  function labelOf(el) {
    const root = el.getRootNode();
    const parts = [];
    if (el.labels && el.labels.length) parts.push(Array.from(el.labels).map(textOf).join(' '));
    const lb = el.getAttribute('aria-labelledby');
    if (lb) parts.push(byIds(lb, root));
    const al = el.getAttribute('aria-label');
    if (al) parts.push(al);
    if (!parts.join('').trim()) {
      const wrap = el.closest('label');
      if (wrap) parts.push(textOf(wrap));
    }
    if (!parts.join('').trim() && el.title) parts.push(el.title);
    if (!parts.join('').trim()) parts.push(nearbyText(el));
    return clip(parts.filter(Boolean).join(' '), 160);
  }

  function helpOf(el) {
    const root = el.getRootNode();
    const parts = [];
    const db = el.getAttribute('aria-describedby');
    if (db) parts.push(byIds(db, root));
    // Small helper text right after the field.
    let sib = el.nextElementSibling;
    for (let i = 0; sib && i < 2; i++, sib = sib.nextElementSibling) {
      if (sib.matches('input, select, textarea, button, label')) break;
      const t = textOf(sib);
      if (t && t.length < 160) {
        parts.push(t);
        break;
      }
    }
    if (!parts.length && el.parentElement) {
      const hint = el.parentElement.parentElement && el.parentElement.parentElement.querySelector('small, .help, .hint, .form-text, .helper-text, .description, [class*="help" i], [class*="hint" i]');
      if (hint && !hint.contains(el)) parts.push(textOf(hint));
    }
    return clip(parts.join(' '), 160);
  }

  function sectionOf(el) {
    const fs = el.closest('fieldset');
    if (fs) {
      const lg = fs.querySelector('legend');
      if (lg) return clip(lg.textContent, 80);
    }
    return '';
  }

  function isPlaceholderSelected(sel) {
    if (sel.multiple) return sel.selectedOptions.length === 0;
    if (sel.selectedIndex < 0) return true;
    const opt = sel.options[sel.selectedIndex];
    return sel.selectedIndex === 0 && (opt.value === '' || A.fake.PLACEHOLDER_OPT.test(opt.text));
  }

  function collectRoots(root, out) {
    out.push(root);
    root.querySelectorAll('*').forEach((n) => {
      if (n.shadowRoot) collectRoots(n.shadowRoot, out);
    });
    return out;
  }

  function scan(prefs) {
    const fields = [];
    const elements = new Map();
    const radioGroups = new Map();
    let n = 0;
    const nextId = () => 'f' + ++n;

    const roots = collectRoots(document, []);
    const candidates = [];
    for (const r of roots) {
      r.querySelectorAll('input, select, textarea, [contenteditable=""], [contenteditable="true"]').forEach((el) => candidates.push(el));
    }

    for (const el of candidates) {
      const tag = el.tagName.toLowerCase();
      const type = tag === 'input' ? (el.getAttribute('type') || 'text').toLowerCase() : tag;
      if (tag === 'input' && SKIP_INPUT_TYPES.has(type)) continue;
      if (el.disabled || el.readOnly) continue;
      if (el.closest('fieldset[disabled]')) continue;

      const isToggle = type === 'radio' || type === 'checkbox';
      if (isToggle ? !isUsableToggle(el) : !isVisible(el)) continue;
      // Rich text editors: only top-level editable roots.
      if (el.isContentEditable && tag !== 'input' && tag !== 'textarea') {
        if (el.parentElement && el.parentElement.isContentEditable) continue;
      }

      const base = {
        label: labelOf(el),
        placeholder: clip(el.getAttribute('placeholder') || el.getAttribute('data-placeholder') || '', 100),
        name: clip(el.getAttribute('name') || el.id || '', 60),
        autocomplete: (el.getAttribute('autocomplete') || '').toLowerCase(),
        help: helpOf(el),
        section: sectionOf(el),
        required: el.required || el.getAttribute('aria-required') === 'true'
      };
      const blob = [base.label, base.name, base.placeholder, base.autocomplete].join(' ');
      if (/^cc-/.test(base.autocomplete) || PAYMENT_RE.test(blob)) continue; // never touch payment data

      if (type === 'radio') {
        const groupKey = (el.form ? 'form' + Array.from(document.forms).indexOf(el.form) : 'doc') + ':' + (el.name || el.id || nextId());
        let group = radioGroups.get(groupKey);
        if (!group) {
          // Prefer the question text right above the first option; fall back to the group container.
          const fs = el.closest('fieldset, [role="radiogroup"]');
          const containerLabel = fs
            ? (fs.getAttribute('aria-label') || byIds(fs.getAttribute('aria-labelledby'), el.getRootNode()) || textOf(fs.querySelector('legend'))).slice(0, 120)
            : '';
          group = {
            id: nextId(),
            kind: 'radio',
            ...base,
            label: clip(nearbyText(el.closest('label') || el) || containerLabel || base.name, 160),
            help: '',
            options: [],
            _els: [],
            _checked: false
          };
          radioGroups.set(groupKey, group);
        }
        const optText = clip((el.labels && el.labels.length ? Array.from(el.labels).map(textOf).join(' ') : '') || el.getAttribute('aria-label') || el.value, 80);
        group.options.push({ value: String(group.options.length), text: optText || el.value });
        group._els.push(el);
        if (el.checked) group._checked = true;
        continue;
      }

      if (prefs.onlyEmpty) {
        if (type === 'checkbox' && el.checked) continue;
        if (tag === 'select' && !isPlaceholderSelected(el)) continue;
        if (tag !== 'select' && type !== 'checkbox' && !el.isContentEditable && el.value) continue;
        if (el.isContentEditable && tag !== 'input' && tag !== 'textarea' && el.textContent.trim()) continue;
      }

      const id = nextId();
      const field = { id, ...base };
      if (tag === 'select') {
        field.kind = 'select';
        field.multiple = el.multiple;
        field.options = Array.from(el.options).map((o) => ({ value: o.value, text: clip(o.text, 80), disabled: o.disabled }));
        if (!A.fake.realOptions(field.options).length) continue;
      } else if (tag === 'textarea') {
        field.kind = 'textarea';
      } else if (el.isContentEditable && tag !== 'input') {
        field.kind = 'contenteditable';
      } else {
        field.kind = type;
      }
      if (type === 'password') {
        if (prefs.skipPasswords) continue;
        field.localOnly = true; // passwords are generated locally and never sent to the AI
      }
      if (tag === 'input' || tag === 'textarea') {
        field.maxLength = el.maxLength > 0 ? el.maxLength : -1;
        field.minLength = el.minLength > 0 ? el.minLength : -1;
        field.pattern = el.getAttribute('pattern') || '';
        field.min = el.getAttribute('min') || '';
        field.max = el.getAttribute('max') || '';
      }
      field.guess = A.fake.classify(field);
      if (field.guess === 'skip') continue;
      fields.push(field);
      elements.set(id, el);
    }

    for (const group of radioGroups.values()) {
      if (prefs.onlyEmpty && group._checked) continue;
      const { _els, _checked, ...field } = group;
      field.guess = A.fake.classify(field);
      if (field.guess === 'skip') continue;
      fields.push(field);
      elements.set(field.id, _els);
    }

    A.elements = elements;
    A.fields = fields;
    return fields;
  }

  A.scanner = { scan, isVisible };
})();

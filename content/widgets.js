// Custom form widgets that aren't native inputs:
//  - ARIA radio groups / checkboxes (Google Forms, many design systems)
//  - ARIA listboxes and comboboxes (Google Forms dropdowns, MUI Select, React-Select, Headless UI, …)
// scan() describes them for the AI; fill() drives them the way a user would (open, type, click).
(() => {
  const A = (self.__AFBA = self.__AFBA || {});
  if (A.widgets) return;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const PLACEHOLDER_TEXT = /^(\s*|select.*|choose.*|please.*|pick.*|--.*|—.*|none)$/i;

  async function waitFor(fn, timeout = 1500, step = 50) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      const v = fn();
      if (v) return v;
      await sleep(step);
    }
    return null;
  }

  function centerOf(el) {
    const r = el.getBoundingClientRect();
    return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
  }

  // Full pointer + mouse sequence, so React/MUI/Google handlers that listen to
  // pointerdown/mousedown (not just click) react like a real user click.
  function realClick(el) {
    const base = { bubbles: true, cancelable: true, composed: true, button: 0, ...centerOf(el) };
    const pointer = { ...base, pointerId: 1, pointerType: 'mouse', isPrimary: true };
    el.dispatchEvent(new PointerEvent('pointerdown', pointer));
    el.dispatchEvent(new MouseEvent('mousedown', base));
    try {
      el.focus({ preventScroll: true });
    } catch {
      // not focusable
    }
    el.dispatchEvent(new PointerEvent('pointerup', pointer));
    el.dispatchEvent(new MouseEvent('mouseup', base));
    el.dispatchEvent(new MouseEvent('click', base));
  }

  function key(el, k) {
    const init = { key: k, code: k, bubbles: true, cancelable: true, composed: true };
    el.dispatchEvent(new KeyboardEvent('keydown', init));
    el.dispatchEvent(new KeyboardEvent('keyup', init));
  }

  function typeInto(input, text) {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    input.focus({ preventScroll: true });
    setter.call(input, text);
    input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertText', data: text }));
  }

  const clean = (s) => String(s || '').replace(/[​\s]+/g, ' ').trim();

  function optionText(o) {
    return clean(o.getAttribute('aria-label') || o.textContent || o.getAttribute('data-value'));
  }

  // ---------- Scan ----------

  function questionLabel(el, ctx) {
    const lb = el.getAttribute('aria-labelledby');
    if (lb) {
      const t = ctx.byIds(lb, el.getRootNode());
      if (t) return t;
    }
    if (el.getAttribute('aria-label')) return el.getAttribute('aria-label');
    // Google Forms: question title is a role=heading inside the question's listitem.
    const item = el.closest('[role="listitem"]');
    const heading = item && item.querySelector('[role="heading"]');
    if (heading) return ctx.textOf(heading);
    return ctx.labelOf(el);
  }

  function hasSelection(el) {
    // React-Select shows the chosen value in a "singleValue"/"multiValue" element next to the input.
    const control = el.closest('[class*="-control"], [class*="__control"]');
    if (control && control.querySelector('[class*="singleValue"], [class*="single-value"], [class*="multiValue"], [class*="multi-value"]')) return true;
    if (el.tagName === 'INPUT') return Boolean(el.value);
    const selected = el.querySelector('[role="option"][aria-selected="true"]');
    if (selected) return Boolean(selected.getAttribute('data-value')) && !PLACEHOLDER_TEXT.test(clean(selected.textContent));
    const text = clean(el.textContent);
    return Boolean(text) && !PLACEHOLDER_TEXT.test(text);
  }

  function popupContainers(el) {
    const root = el.getRootNode();
    const ids = ((el.getAttribute('aria-controls') || '') + ' ' + (el.getAttribute('aria-owns') || '')).split(/\s+/).filter(Boolean);
    const out = [];
    for (const id of ids) {
      const c = (root.getElementById && root.getElementById(id)) || document.getElementById(id);
      if (c) out.push(c);
    }
    return out;
  }

  function optionsInDom(el) {
    const nodes = el.getAttribute('role') === 'listbox' ? [el] : popupContainers(el);
    const opts = [];
    for (const n of nodes) {
      n.querySelectorAll('[role="option"]').forEach((o) => {
        const text = optionText(o);
        const value = o.getAttribute('data-value') !== null ? o.getAttribute('data-value') : text;
        if (!opts.some((x) => x.value === value)) opts.push({ value, text, disabled: o.getAttribute('aria-disabled') === 'true' });
      });
    }
    return opts;
  }

  function isListInput(el) {
    const ac = el.getAttribute('aria-autocomplete');
    return ac === 'list' || ac === 'both' || /^react-select/.test(el.id) || el.getAttribute('aria-haspopup') === 'listbox';
  }

  /**
   * ctx: { roots, prefs, add(descriptor, target), claim(el), isVisible, textOf, labelOf, byIds, clip }
   */
  function scan(ctx) {
    const disabled = (el) => el.getAttribute('aria-disabled') === 'true' || el.getAttribute('aria-readonly') === 'true' || el.disabled;

    for (const root of ctx.roots) {
      // ARIA radio groups
      root.querySelectorAll('[role="radiogroup"]').forEach((g) => {
        const radios = Array.from(g.querySelectorAll('[role="radio"]')).filter((r) => r.tagName !== 'INPUT');
        if (!radios.length || disabled(g) || !ctx.isVisible(g)) return;
        radios.forEach(ctx.claim);
        if (ctx.prefs.onlyEmpty && radios.some((r) => r.getAttribute('aria-checked') === 'true')) return;
        const options = radios.map((r, i) => ({ value: String(i), text: ctx.clip(optionText(r) || 'Option ' + (i + 1), 80) }));
        ctx.add(
          { kind: 'aria-radio', label: ctx.clip(questionLabel(g, ctx), 160), options, required: g.getAttribute('aria-required') === 'true' },
          { type: 'radio', els: radios }
        );
      });

      // ARIA checkboxes (not native inputs)
      root.querySelectorAll('[role="checkbox"]').forEach((cb) => {
        if (cb.tagName === 'INPUT' || disabled(cb) || !ctx.isVisible(cb)) return;
        ctx.claim(cb);
        if (ctx.prefs.onlyEmpty && cb.getAttribute('aria-checked') === 'true') return;
        const group = cb.closest('[role="group"], [role="list"], [role="listitem"]');
        const question = group ? questionLabel(group, ctx) : '';
        const own = optionText(cb) || ctx.labelOf(cb);
        ctx.add(
          { kind: 'aria-checkbox', label: ctx.clip(own, 120), help: question && question !== own ? ctx.clip('Question: ' + question, 160) : '' },
          { type: 'checkbox', el: cb }
        );
      });

      // Listboxes / comboboxes
      root.querySelectorAll('[role="listbox"], [role="combobox"], [aria-haspopup="listbox"]').forEach((el) => {
        if (el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') return;
        if (el.tagName === 'INPUT' && !isListInput(el)) return; // free-text search boxes stay normal text fields
        // A listbox that is the popup of some combobox: the combobox handles it.
        if (el.getAttribute('role') === 'listbox') {
          if (el.parentElement && el.parentElement.closest('[role="combobox"], [aria-haspopup="listbox"]')) return;
          if (el.id && document.querySelector(`[aria-controls~="${CSS.escape(el.id)}"], [aria-owns~="${CSS.escape(el.id)}"]`)) return;
        }
        if (el.closest('[role="listbox"]') && el.getAttribute('role') !== 'listbox') return; // option inside a popup
        const visibleTarget = el.tagName === 'INPUT' ? el.closest('[class*="-control"], [class*="__control"]') || el.parentElement : el;
        if (disabled(el) || !visibleTarget || !ctx.isVisible(visibleTarget)) return;
        ctx.claim(el);
        if (ctx.prefs.onlyEmpty && hasSelection(el)) return;
        const options = optionsInDom(el);
        ctx.add(
          {
            kind: options.length ? 'aria-select' : 'combobox',
            label: ctx.clip(questionLabel(el, ctx), 160),
            placeholder: ctx.clip(el.getAttribute('placeholder') || '', 80),
            options,
            required: el.getAttribute('aria-required') === 'true'
          },
          { type: 'combo', el }
        );
      });
    }
  }

  // ---------- Fill ----------

  function visibleOptions(el) {
    let candidates = [];
    for (const c of popupContainers(el)) candidates.push(...c.querySelectorAll('[role="option"]'));
    if (!candidates.length) {
      // Portals (MUI, Google Forms popups, React-Select menus) render elsewhere in the document.
      candidates = Array.from(document.querySelectorAll('[role="option"], [class*="-menu"] [id*="-option-"]'));
    }
    const visible = candidates.filter((o) => A.scanner.isVisible(o) && o.getAttribute('aria-disabled') !== 'true');
    return visible.length ? visible : null;
  }

  async function fillCombo(field, el, value) {
    const want = String(Array.isArray(value) ? value[0] : value);
    const known = (field.options || []).find((o) => o.value === want);
    const candidates = [want, known && known.text].filter(Boolean);
    const input = el.tagName === 'INPUT' ? el : el.querySelector('input:not([type=hidden])');
    const opener = el.tagName === 'INPUT' ? el.closest('[class*="-control"], [class*="__control"]') || el : el;

    realClick(opener);
    if (input && field.kind === 'combobox') typeInto(input, want);
    let options = await waitFor(() => visibleOptions(el), 1500);
    if (!options && input) {
      // Typing filtered everything out: clear it and open the full list with the keyboard.
      typeInto(input, '');
      key(input, 'ArrowDown');
      options = await waitFor(() => visibleOptions(el), 1000);
    }
    if (!options) {
      key(input || el, 'Escape');
      return null;
    }
    const list = options.map((o, i) => ({
      value: o.getAttribute('data-value') !== null ? o.getAttribute('data-value') : String(i),
      text: optionText(o),
      node: o
    }));
    const real = A.fake.realOptions(list);
    const choice = A.fake.matchOption(real, candidates) || real[0];
    if (!choice) {
      key(input || el, 'Escape');
      return null;
    }
    try {
      choice.node.scrollIntoView({ block: 'nearest' });
    } catch {
      // detached
    }
    realClick(choice.node);
    await sleep(120);
    return el;
  }

  // Returns the element to highlight, or null if nothing was set.
  async function fill(field, target, value) {
    if (target.type === 'radio') {
      const el = target.els[Number(value)];
      if (!el) return null;
      const prev = target.els.find((r) => r.getAttribute('aria-checked') === 'true');
      if (el.getAttribute('aria-checked') !== 'true') realClick(el);
      await sleep(40);
      A.filler.track(el, () => prev && realClick(prev));
      return el;
    }
    if (target.type === 'checkbox') {
      const want = Boolean(value);
      const el = target.el;
      if ((el.getAttribute('aria-checked') === 'true') !== want) {
        realClick(el);
        await sleep(40);
        A.filler.track(el, () => realClick(el));
      }
      return el;
    }
    if (target.type === 'combo') return fillCombo(field, target.el, value);
    return null;
  }

  A.widgets = { scan, fill, realClick, waitFor, sleep };
})();

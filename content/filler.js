// Writes values into fields so React / Vue / Angular notice the change, highlights them and can undo.
(() => {
  const A = (self.__AFBA = self.__AFBA || {});
  if (A.filler) return;

  const HIGHLIGHT_CLASS = 'afba-filled';
  const history = []; // { el, restore() }

  const HIGHLIGHT_CSS =
    '.' + HIGHLIGHT_CLASS + '{outline:2px solid #22c55e !important;outline-offset:1px !important;' +
    'box-shadow:0 0 0 4px rgba(34,197,94,.18) !important;transition:outline-color .3s ease;}';
  const styledRoots = new WeakSet();

  // The document gets this CSS from the service worker (chrome.scripting.insertCSS), which a
  // page's CSP can't block. Shadow roots don't inherit it, so they get an adopted stylesheet.
  function highlight(el) {
    const root = el.getRootNode();
    if (root !== document && root instanceof ShadowRoot && !styledRoots.has(root) && A.applyStyles) {
      A.applyStyles(root, HIGHLIGHT_CSS);
      styledRoots.add(root);
    }
    el.classList.add(HIGHLIGHT_CLASS);
  }

  function nativeSetter(el) {
    const proto =
      el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype
        : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype
          : HTMLInputElement.prototype;
    return Object.getOwnPropertyDescriptor(proto, 'value').set;
  }

  function fire(el, types) {
    for (const t of types) {
      const ev = t === 'input' ? new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertText' }) : new Event(t, { bubbles: true, composed: true });
      el.dispatchEvent(ev);
    }
  }

  function setValue(el, value) {
    const prev = el.value;
    try {
      el.focus({ preventScroll: true });
    } catch {
      // ignore
    }
    nativeSetter(el).call(el, value);
    // React tracks the last value; reset its tracker so the change is detected.
    if (el._valueTracker) el._valueTracker.setValue(prev);
    fire(el, ['input', 'change']);
    el.blur();
    fire(el, ['blur', 'focusout']);
    history.push({ el, restore: () => { nativeSetter(el).call(el, prev); fire(el, ['input', 'change']); } });
  }

  function setSelect(el, value) {
    const values = Array.isArray(value) ? value.map(String) : [String(value)];
    const prevSelected = Array.from(el.options).map((o) => o.selected);
    let matched = false;
    for (const o of el.options) {
      const hit = values.includes(o.value);
      if (el.multiple) o.selected = hit;
      else if (hit && !matched) {
        nativeSetter(el).call(el, o.value);
        matched = true;
      }
      if (hit) matched = true;
    }
    if (!matched) return false;
    fire(el, ['input', 'change']);
    history.push({
      el,
      restore: () => {
        Array.from(el.options).forEach((o, i) => (o.selected = prevSelected[i]));
        fire(el, ['input', 'change']);
      }
    });
    return true;
  }

  function setChecked(el, checked) {
    if (el.checked === checked) return;
    const prev = el.checked;
    el.click(); // real click so frameworks and custom widgets react
    if (el.checked !== checked) {
      el.checked = checked;
      fire(el, ['input', 'change']);
    }
    history.push({ el, restore: () => { if (el.checked !== prev) el.click(); } });
  }

  function setRadio(els, index) {
    const el = els[Number(index)];
    if (!el) return null;
    const prev = els.find((r) => r.checked) || null;
    if (!el.checked) el.click();
    if (!el.checked) {
      el.checked = true;
      fire(el, ['input', 'change']);
    }
    history.push({
      el,
      restore: () => {
        if (prev) prev.click();
        else {
          el.checked = false;
          fire(el, ['change']);
        }
      }
    });
    return el;
  }

  function setEditable(el, text) {
    const prev = el.innerHTML;
    el.focus();
    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(el);
    sel.removeAllRanges();
    sel.addRange(range);
    const ok = document.execCommand && document.execCommand('insertText', false, text);
    if (!ok || !el.textContent.includes(text.slice(0, 10))) {
      el.textContent = text;
      fire(el, ['input']);
    }
    el.blur();
    history.push({ el, restore: () => { el.innerHTML = prev; fire(el, ['input']); } });
  }

  // Lets widgets/files register their own undo step.
  function track(el, restore) {
    history.push({ el, restore });
  }

  // Element to outline: the field itself, or the visible thing that stands for it
  // (label of a hidden custom checkbox, Select2 container, file-input button…).
  function visibleFor(el) {
    if (A.scanner.isVisible(el)) return el;
    if (el.labels && el.labels[0] && A.scanner.isVisible(el.labels[0])) return el.labels[0];
    const sib = el.nextElementSibling;
    if (sib && A.scanner.isVisible(sib)) return sib;
    return el.parentElement;
  }

  // Fill one scanned field. Returns true if something was written.
  async function fillField(field, target, value, prefs, persona) {
    if (value === null || value === undefined) return false;
    let shown = null;
    switch (field.kind) {
      case 'radio':
        shown = setRadio(target, value);
        if (!shown) return false;
        break;
      case 'checkbox':
        setChecked(target, Boolean(value));
        shown = target;
        break;
      case 'select':
        if (!setSelect(target, value)) return false;
        shown = target;
        break;
      case 'contenteditable':
        setEditable(target, String(value));
        shown = target;
        break;
      case 'aria-radio':
      case 'aria-checkbox':
      case 'aria-select':
      case 'combobox':
        shown = await A.widgets.fill(field, target, value);
        if (!shown) return false;
        break;
      case 'file':
        if (!(await A.files.attach(target, field, persona))) return false;
        shown = target;
        break;
      default:
        if (field.readonlyPicker) {
          // Date-picker inputs are read-only to force the popup; write the value directly.
          target.readOnly = false;
          setValue(target, String(value));
          target.readOnly = true;
        } else {
          setValue(target, String(value));
        }
        shown = target;
    }
    if (prefs.highlight && shown) {
      const visible = visibleFor(shown);
      if (visible) highlight(visible);
    }
    return true;
  }

  function clear() {
    let count = 0;
    while (history.length) {
      const item = history.pop();
      try {
        item.restore();
        count++;
      } catch {
        // element removed
      }
    }
    document.querySelectorAll('.' + HIGHLIGHT_CLASS).forEach((el) => el.classList.remove(HIGHLIGHT_CLASS));
    return count;
  }

  function removeHighlights() {
    document.querySelectorAll('.' + HIGHLIGHT_CLASS).forEach((el) => el.classList.remove(HIGHLIGHT_CLASS));
  }

  A.filler = { fillField, track, clear, removeHighlights, HIGHLIGHT_CSS };
})();

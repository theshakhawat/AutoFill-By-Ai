// Bottom-right toast notification, isolated from page styles with Shadow DOM.
(() => {
  const A = (self.__AFBA = self.__AFBA || {});
  if (A.toast) return;

  const HOST_ID = 'afba-toast-host';
  let hideTimer = null;
  let remaining = 0;
  let startedAt = 0;

  const CSS = `
    :host { all: initial; }
    .wrap {
      position: fixed; right: 20px; bottom: 20px; z-index: 2147483647;
      font: 14px/1.4 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      --bg: #ffffff; --text: #111827; --muted: #6b7280; --border: #e5e7eb; --btn: #f3f4f6;
    }
    @media (prefers-color-scheme: dark) {
      .wrap { --bg: #1b1e25; --text: #f3f4f6; --muted: #9ca3af; --border: #2f3440; --btn: #2a2e38; }
    }
    .toast {
      display: flex; gap: 12px; align-items: flex-start;
      width: 340px; max-width: calc(100vw - 40px); box-sizing: border-box;
      padding: 14px 14px 14px 16px; border-radius: 14px;
      background: var(--bg); color: var(--text); border: 1px solid var(--border);
      box-shadow: 0 12px 32px rgba(0,0,0,.18), 0 2px 6px rgba(0,0,0,.08);
      position: relative; overflow: hidden;
      transform: translateY(16px) scale(.98); opacity: 0;
      transition: transform .25s cubic-bezier(.2,.9,.3,1.2), opacity .2s ease;
    }
    .toast.show { transform: none; opacity: 1; }
    .toast::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--accent, #4f46e5); }
    .icon { flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; color: #fff; background: var(--accent, #4f46e5); font-size: 15px; font-weight: 700; }
    .spinner { width: 18px; height: 18px; border: 2.5px solid rgba(255,255,255,.4); border-top-color: #fff; border-radius: 50%; animation: spin .7s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .body { flex: 1; min-width: 0; }
    .title { font-weight: 650; margin: 3px 0 2px; }
    .sub { color: var(--muted); font-size: 12.5px; word-wrap: break-word; }
    .actions { display: flex; gap: 8px; margin-top: 10px; }
    .actions:empty { display: none; }
    button.act {
      all: unset; cursor: pointer; font-size: 12.5px; font-weight: 600;
      padding: 5px 11px; border-radius: 7px; background: var(--btn); color: var(--text);
    }
    button.act:hover { filter: brightness(.95); }
    button.act.primary { background: var(--accent, #4f46e5); color: #fff; }
    .close { all: unset; cursor: pointer; color: var(--muted); font-size: 18px; line-height: 1; padding: 2px 4px; border-radius: 6px; }
    .close:hover { color: var(--text); background: var(--btn); }
    .brand { font-size: 11px; color: var(--muted); margin-bottom: 1px; letter-spacing: .2px; }
    .bar { position: absolute; left: 0; bottom: 0; height: 3px; background: var(--accent, #4f46e5); opacity: .35; width: 100%; transform-origin: left; }
  `;

  // Constructable stylesheets are not blocked by a page's CSP (style-src); fall back to <style>.
  A.applyStyles =
    A.applyStyles ||
    function applyStyles(root, css) {
      try {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(css);
        root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
        return;
      } catch {
        // Older engines / cross-document issues.
      }
      const style = document.createElement('style');
      style.textContent = css;
      (root.head || root).appendChild(style);
    };

  const ACCENT = { loading: '#4f46e5', success: '#16a34a', warn: '#d97706', error: '#dc2626' };
  const ICON = { success: '✓', warn: '!', error: '✕' };

  function getRoot() {
    let host = document.getElementById(HOST_ID);
    if (!host) {
      host = document.createElement('div');
      host.id = HOST_ID;
      const shadow = host.attachShadow({ mode: 'open' });
      A.applyStyles(shadow, CSS);
      const wrap = document.createElement('div');
      wrap.className = 'wrap';
      shadow.append(wrap);
      (document.body || document.documentElement).appendChild(host);
    }
    return host.shadowRoot.querySelector('.wrap');
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function hide() {
    clearTimeout(hideTimer);
    const host = document.getElementById(HOST_ID);
    if (!host) return;
    const toast = host.shadowRoot.querySelector('.toast');
    if (toast) toast.classList.remove('show');
    setTimeout(() => {
      const h = document.getElementById(HOST_ID);
      if (h && !h.shadowRoot.querySelector('.toast.show')) h.remove();
    }, 260);
  }

  function schedule(ms, toast) {
    clearTimeout(hideTimer);
    remaining = ms;
    startedAt = Date.now();
    hideTimer = setTimeout(hide, ms);
    const bar = toast.querySelector('.bar');
    if (bar) {
      bar.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: ms, fill: 'forwards' });
    }
  }

  /**
   * @param {{state:'loading'|'success'|'warn'|'error', title:string, sub?:string,
   *          actions?:{label:string, primary?:boolean, onClick:()=>void}[], duration?:number}} opts
   */
  function show(opts) {
    const wrap = getRoot();
    let toast = wrap.querySelector('.toast');
    const isNew = !toast;
    if (isNew) {
      toast = el('div', 'toast');
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      wrap.appendChild(toast);
      toast.addEventListener('mouseenter', () => {
        if (!hideTimer) return;
        clearTimeout(hideTimer);
        hideTimer = null;
        remaining -= Date.now() - startedAt;
        toast.querySelector('.bar')?.getAnimations().forEach((a) => a.pause());
      });
      toast.addEventListener('mouseleave', () => {
        if (hideTimer || remaining <= 0 || toast.dataset.state === 'loading') return;
        startedAt = Date.now();
        hideTimer = setTimeout(hide, Math.max(remaining, 1200));
        toast.querySelector('.bar')?.getAnimations().forEach((a) => a.play());
      });
    }
    toast.dataset.state = opts.state;
    toast.style.setProperty('--accent', ACCENT[opts.state] || ACCENT.loading);
    toast.textContent = '';

    const icon = el('div', 'icon');
    if (opts.state === 'loading') icon.appendChild(el('div', 'spinner'));
    else icon.textContent = ICON[opts.state] || '✓';

    const body = el('div', 'body');
    body.appendChild(el('div', 'brand', 'AutoFill By AI'));
    body.appendChild(el('div', 'title', opts.title));
    if (opts.sub) body.appendChild(el('div', 'sub', opts.sub));
    const actions = el('div', 'actions');
    for (const a of opts.actions || []) {
      const b = el('button', 'act' + (a.primary ? ' primary' : ''), a.label);
      b.type = 'button';
      b.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        a.onClick();
      });
      actions.appendChild(b);
    }
    body.appendChild(actions);

    const close = el('button', 'close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close');
    close.addEventListener('click', hide);

    toast.append(icon, body, close);
    if (opts.state !== 'loading') toast.appendChild(el('div', 'bar'));

    if (isNew) requestAnimationFrame(() => requestAnimationFrame(() => toast.classList.add('show')));
    else toast.classList.add('show');

    clearTimeout(hideTimer);
    hideTimer = null;
    if (opts.state !== 'loading') schedule(opts.duration || 6000, toast);
  }

  // Called by the service worker with plain data (functions can't cross the boundary).
  function showFromWorker(data) {
    const actions = (data.actions || []).map((a) => ({
      label: a.label,
      primary: a.primary,
      onClick: () => {
        try {
          chrome.runtime.sendMessage({ type: a.message });
        } catch {
          // Extension was reloaded; nothing to do.
        }
        if (a.message !== 'UNDO') hide();
      }
    }));
    show({ ...data, actions });
    return true;
  }

  A.toast = { show, hide, showFromWorker };
})();

import { test, expect } from '@playwright/test';
import { injectContent, localFill } from './helpers.mjs';

async function toastInfo(page) {
  return page.evaluate(() => {
    const host = document.getElementById('afba-toast-host');
    if (!host) return null;
    const wrap = host.shadowRoot.querySelector('.wrap');
    const toast = host.shadowRoot.querySelector('.toast');
    return {
      position: getComputedStyle(wrap).position,
      zIndex: getComputedStyle(wrap).zIndex,
      state: toast.dataset.state,
      text: toast.textContent,
      buttons: [...toast.querySelectorAll('button.act')].map((b) => b.textContent)
    };
  });
}

for (const url of ['/test/test-form.html', '/tests/fixtures/csp-strict.html']) {
  test(`toast is styled and positioned on ${url}`, async ({ page }) => {
    const cspErrors = [];
    page.on('console', (m) => /Content Security Policy/i.test(m.text()) && cspErrors.push(m.text()));
    await page.goto(url);
    await injectContent(page);
    await localFill(page);

    await page.evaluate(() =>
      self.__AFBA.toast.showFromWorker({ state: 'success', title: 'Filled 2 fields', sub: 'Built-in data', actions: [{ label: 'Undo', message: 'UNDO' }] })
    );
    const info = await toastInfo(page);
    expect(info.position).toBe('fixed'); // styles applied despite the CSP
    expect(info.zIndex).toBe('2147483647');
    expect(info.state).toBe('success');
    expect(info.text).toContain('Filled 2 fields');
    expect(info.buttons).toEqual(['Undo']);
    // The toast must not trigger CSP violations (style is applied via adoptedStyleSheets).
    expect(cspErrors).toEqual([]);
  });
}

test('loading toast switches to result in place', async ({ page }) => {
  await page.goto('/test/test-form.html');
  await injectContent(page);
  await page.evaluate(() => self.__AFBA.toast.showFromWorker({ state: 'loading', title: 'Filling form…' }));
  expect((await toastInfo(page)).state).toBe('loading');
  await page.evaluate(() => self.__AFBA.toast.showFromWorker({ state: 'warn', title: 'Filled with built-in data', actions: [{ label: 'Settings', message: 'OPEN_SETTINGS' }] }));
  const info = await toastInfo(page);
  expect(info.state).toBe('warn');
  expect(await page.locator('#afba-toast-host').count()).toBe(1);
});

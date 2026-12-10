import { test, expect } from '@playwright/test';
import { injectContent, localFill, captureMessages } from './helpers.mjs';

test.describe('custom widgets', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/tests/fixtures/widgets.html');
    await injectContent(page);
  });

  test('fills ARIA, library widgets, date pickers and files', async ({ page }) => {
    const res = await localFill(page, { prefs: { country: 'BD' } });
    const kinds = Object.fromEntries(res.fields.map((f) => [f.label, f.kind]));
    expect(res.filled).toBeGreaterThanOrEqual(9);

    // Google-Forms radio: exactly one option picked.
    await expect(page.locator('#gf-gender [role=radio][aria-checked=true]')).toHaveCount(1);
    // Consent checkbox is ticked.
    await expect(page.locator('#gf-langs [aria-label="I agree to the terms"]')).toHaveAttribute('aria-checked', 'true');
    // Google-Forms dropdown got a real option.
    const division = await page.locator('#gf-division [role=option][aria-selected=true]').getAttribute('data-value');
    expect(['Dhaka', 'Chattogram', 'Sylhet']).toContain(division);
    // Headless combobox button.
    await expect(page.locator('#country-btn')).not.toHaveText('Select…');
    // React-Select-style.
    await expect(page.locator('#city-control .rs-singleValue')).toHaveCount(1);
    // Select2: hidden select has a value and the widget mirrors it.
    const blood = await page.inputValue('#blood');
    expect(['A+', 'B+', 'O+']).toContain(blood);
    await expect(page.locator('#blood-view')).toHaveText(blood);
    // Read-only date picker: filled with a date and still read-only.
    expect(await page.inputValue('#appt')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(await page.getAttribute('#appt', 'readonly')).not.toBeNull();
    // Files: image + PDF attached, .docx skipped.
    const files = await page.evaluate(() => ['photo', 'cv', 'docx'].map((id) => {
      const f = document.getElementById(id).files[0];
      return f ? { name: f.name, type: f.type, size: f.size } : null;
    }));
    expect(files[0].type).toMatch(/^image\//);
    expect(files[1].type).toBe('application/pdf');
    expect(files[1].size).toBeGreaterThan(300);
    expect(files[2]).toBeNull();
    expect(kinds).toBeTruthy();
  });

  test('pdf is a valid document', async ({ page }) => {
    await localFill(page, { prefs: { country: 'BD' } });
    const head = await page.evaluate(async () => {
      const f = document.getElementById('cv').files[0];
      const t = await f.text();
      return { start: t.slice(0, 8), end: t.trimEnd().slice(-5) };
    });
    expect(head.start).toMatch(/^%PDF-1\.\d/);
    expect(head.end).toBe('%%EOF');
  });

  test('undo clears widgets and files', async ({ page }) => {
    await localFill(page, { prefs: { country: 'BD' } });
    await page.evaluate(() => self.__AFBA.clear());
    expect(await page.inputValue('#blood')).toBe('');
    expect(await page.inputValue('#appt')).toBe('');
    expect(await page.evaluate(() => document.getElementById('photo').files.length)).toBe(0);
  });

  test('does not touch widgets that already have a value', async ({ page }) => {
    await page.click('#gf-gender [data-value=Female]');
    await localFill(page, { prefs: { country: 'BD' } });
    await expect(page.locator('#gf-gender [data-value=Female]')).toHaveAttribute('aria-checked', 'true');
  });
});

test.describe('multi-step form', () => {
  test('watches for the next step and keeps the same person', async ({ page }) => {
    await page.goto('/tests/fixtures/multistep.html');
    await injectContent(page);
    await captureMessages(page);

    await localFill(page, { prefs: { watchNewFields: true, country: 'BD' } });
    const name = await page.inputValue('#name');
    expect(name).toMatch(/\S+ \S+/);

    await page.click('#next');
    await page.waitForFunction(() => window.__sent.some((m) => m.type === 'FILL_NEW'), null, { timeout: 5000 });
    await page.waitForFunction(() => document.getElementById('country').options.length > 1);

    const res = await localFill(page, { mode: 'new', prefs: { watchNewFields: true, country: 'BD' } });
    expect(res.filled).toBeGreaterThanOrEqual(3);
    expect(await page.inputValue('#confirm-name')).toBe(name);
    expect(await page.inputValue('#phone')).toMatch(/^01[3-9]\d{8}$/);
    expect(await page.inputValue('#country')).not.toBe('');
    // Step 1 was not refilled.
    expect(await page.inputValue('#name')).toBe(name);
  });
});

test.describe('single field', () => {
  test('fills only the focused field, even if it had a value', async ({ page }) => {
    await page.goto('/test/test-form.html');
    await injectContent(page);
    await page.fill('#city', 'Old value');
    await page.focus('#city');
    const res = await localFill(page, { mode: 'one', prefs: { country: 'BD' } });
    expect(res.filled).toBe(1);
    expect(await page.inputValue('#city')).not.toBe('Old value');
    expect(await page.inputValue('#em')).toBe('');
  });
});

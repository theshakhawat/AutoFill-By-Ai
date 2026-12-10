import { test, expect } from '@playwright/test';
import { injectContent, localFill } from './helpers.mjs';

test.describe('test form', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/test/test-form.html');
    await injectContent(page);
  });

  test('fills every field with consistent, valid data', async ({ page }) => {
    const res = await localFill(page);
    expect(res.country).toBe('BD');
    expect(res.filled).toBeGreaterThanOrEqual(34);

    await page.click('button[type=submit]');
    const data = JSON.parse(await page.textContent('#log'));
    expect(data._checks).toEqual({ bdPhone11: true, gmail: true, emailsMatch: true, passwordsMatch: true, cardSkipped: true });
    expect(data.whatsapp).toMatch(/^1[3-9]\d{8}$/); // 10 digits after the +880 box
    expect(data.pin).toMatch(/^\d{4}$/); // pattern="\d{4}"
    expect(data.terms).toBe(true);
    expect(data.trackedNickname).toBe(data.ctl); // framework-style listener saw the value
    expect(data.full).toBe(data.first_name + ' ' + data.last_name);
  });

  test('bad AI values are replaced, good ones kept', async ({ page }) => {
    const res = await localFill(page, {
      values: { first_name: 'Nusrat', email: 'not-an-email', phone: '12345', city: 'Sylhet' },
      persona: { firstName: 'Nusrat', lastName: 'Jahan', gender: 'female' }
    });
    expect(res.fromAI).toBe(2); // first name + city
    await page.click('button[type=submit]');
    const data = JSON.parse(await page.textContent('#log'));
    expect(data.first_name).toBe('Nusrat');
    expect(data.city).toBe('Sylhet');
    expect(data.email).toMatch(/^[^@\s]+@gmail\.com$/);
    expect(data._checks.bdPhone11).toBe(true);
  });

  test('undo restores the form', async ({ page }) => {
    await localFill(page);
    const cleared = await page.evaluate(() => self.__AFBA.clear());
    expect(cleared).toBeGreaterThan(30);
    await expect(page.locator('#fn')).toHaveValue('');
    await expect(page.locator('#em')).toHaveValue('');
  });

  test('only empty fields are filled by default', async ({ page }) => {
    await page.fill('#fn', 'Keep me');
    await localFill(page);
    await expect(page.locator('#fn')).toHaveValue('Keep me');
  });
});

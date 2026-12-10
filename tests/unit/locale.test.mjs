import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadContent } from '../helpers/load-content.mjs';

const { locale } = loadContent(['phone-rules.js', 'fake-data.js', 'locale.js']);

test('dial codes map to countries (longest match wins)', () => {
  assert.equal(locale.byDialCode('+880 1XXX-XXXXXX'), 'BD');
  assert.equal(locale.byDialCode('+91 98765 43210'), 'IN');
  assert.equal(locale.byDialCode('+44 7700 900123'), 'GB');
  assert.equal(locale.byDialCode('+1 (555) 555-5555'), 'US');
  assert.equal(locale.byDialCode('+971 50 123 4567'), 'AE');
  assert.equal(locale.byDialCode('no code here'), null);
});

test('country names and codes are recognised', () => {
  assert.equal(locale.byName('Bangladesh'), 'BD');
  assert.equal(locale.byName('bd'), 'BD');
  assert.equal(locale.byName('United States of America'), 'US');
  assert.equal(locale.byName('UK'), 'GB');
  assert.equal(locale.byName('Atlantis'), null);
});

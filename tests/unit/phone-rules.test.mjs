import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadContent } from '../helpers/load-content.mjs';

const A = loadContent(['phone-rules.js']);
const { phone } = A;

test('every country generates numbers that pass its own validator', () => {
  for (const code of Object.keys(phone.COUNTRIES)) {
    for (let i = 0; i < 200; i++) {
      const nat = phone.national(code);
      assert.ok(phone.isValid(code, nat), `${code} national ${nat}`);
      const intl = phone.toInternational(code, nat);
      assert.ok(phone.isValid(code, '+' + intl), `${code} international +${intl}`);
    }
  }
});

test('Bangladesh mobile numbers are 11 digits starting 013-019', () => {
  for (let i = 0; i < 500; i++) {
    const n = phone.national('BD');
    assert.match(n, /^01[3-9]\d{8}$/);
  }
});

test('Bangladesh international form drops the trunk 0', () => {
  assert.equal(phone.toInternational('BD', '01712345678'), '8801712345678');
});

test('invalid numbers are rejected', () => {
  assert.equal(phone.isValid('BD', '12345'), false);
  assert.equal(phone.isValid('BD', '01212345678'), false); // 012 is not a BD mobile prefix
  assert.equal(phone.isValid('BD', '017123456789'), false); // 12 digits
});

test('formatLike follows a placeholder layout', () => {
  assert.equal(phone.formatLike('5551234567', '(555) 555-5555'), '(555) 123-4567');
  assert.equal(phone.formatLike('01712345678', '01XXX-XXXXXX'), '01712-345678');
  assert.equal(phone.formatLike('123', '(555) 555-5555'), null);
});

test('describe() returns rule text for the prompt', () => {
  const d = phone.describe('BD');
  assert.equal(d.code, 'BD');
  assert.match(d.phoneRule, /11 digits/);
  assert.equal(phone.describe('ZZ').code, 'BD'); // unknown -> default
});

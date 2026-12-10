import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadContent } from '../helpers/load-content.mjs';

const A = loadContent(['phone-rules.js', 'fake-data.js']);
const { fake, phone } = A;

const field = (label, extra = {}) => ({ kind: 'text', label, name: '', placeholder: '', help: '', autocomplete: '', options: [], maxLength: -1, ...extra });

test('classifier maps common labels to the right type', () => {
  const cases = {
    'First name': 'first_name',
    'Given name': 'first_name',
    'Last name': 'last_name',
    Surname: 'last_name',
    'Full name': 'full_name',
    'Please enter your name': 'full_name',
    "Father's name": 'father_name',
    "Mother's name": 'mother_name',
    'Email address': 'email',
    'Confirm email': 'confirm_email',
    'Mobile number': 'phone',
    'WhatsApp': 'phone',
    'Phone': 'phone',
    'Username': 'username',
    'Date of birth': 'dob',
    Age: 'age',
    Gender: 'gender',
    'Street address': 'address',
    'Address line 2': 'address2',
    'Apartment / Flat': 'address2',
    City: 'city',
    'State / Province': 'state',
    'ZIP code': 'zip',
    'Postal code': 'zip',
    'PIN code': 'zip',
    Country: 'country',
    Nationality: 'nationality',
    'Company name': 'company',
    'Law firm': 'company',
    'Confirm your full name': 'full_name',
    'Job title': 'job_title',
    Designation: 'job_title',
    Website: 'website',
    'University / College': 'university',
    Religion: 'religion',
    'Blood group': 'blood',
    'Marital status': 'marital',
    'NID number': 'national_id',
    Message: 'message',
    'Tell us about yourself': 'message',
    Subject: 'subject',
    'Verification code': 'otp',
    'Search': 'skip',
    'Coupon code': 'skip'
  };
  for (const [label, type] of Object.entries(cases)) {
    assert.equal(fake.classify(field(label)), type, label);
  }
});

test('input type and autocomplete win over label text', () => {
  assert.equal(fake.classify(field('Anything', { kind: 'email' })), 'email');
  assert.equal(fake.classify(field('Anything', { kind: 'tel' })), 'phone');
  assert.equal(fake.classify(field('Anything', { autocomplete: 'given-name' })), 'first_name');
  assert.equal(fake.classify(field('Confirm password', { kind: 'password' })), 'confirm_password');
});

test('helper text is only used when the label says nothing', () => {
  // "passport" appears only in the help text; the label decides.
  assert.equal(fake.classify(field('Full name', { help: 'As written on your passport' })), 'full_name');
});

test('persona is internally consistent', () => {
  for (let i = 0; i < 50; i++) {
    const p = fake.createPersona('BD');
    assert.match(p.email, /@gmail\.com$/);
    assert.ok(p.email.toLowerCase().includes(p.firstName.toLowerCase().replace(/[^a-z]/g, '').slice(0, 3)), p.email);
    assert.match(p.phoneNational, /^01[3-9]\d{8}$/);
    assert.equal(p.address.country, 'Bangladesh');
    assert.ok(p.age >= 22 && p.age <= 45);
  }
});

test('persona seed from the AI is respected', () => {
  const p = fake.createPersona('BD', { firstName: 'Nusrat', lastName: 'Jahan', gender: 'female', email: 'nusrat.jahan@gmail.com', phone: '+8801812345678' });
  assert.equal(p.fullName, 'Nusrat Jahan');
  assert.equal(p.email, 'nusrat.jahan@gmail.com');
  assert.equal(p.phoneNational, '01812345678');
  assert.equal(p.gender, 'female');
});

test('phone values fit placeholder and maxlength', () => {
  const p = fake.createPersona('BD');
  const v1 = fake.valueFor({ ...field('Mobile'), kind: 'tel', guess: 'phone', placeholder: '01XXXXXXXXX', maxLength: 11 }, p);
  assert.match(v1, /^01[3-9]\d{8}$/);
  const v2 = fake.valueFor({ ...field('WhatsApp'), guess: 'phone', placeholder: '1XXXXXXXXX' }, p);
  assert.match(v2, /^1[3-9]\d{8}$/);
  const v3 = fake.valueFor({ ...field('Phone'), kind: 'tel', guess: 'phone', placeholder: '+880 1XXX-XXXXXX' }, p);
  assert.ok(phone.isValid('BD', v3), v3);
  const us = fake.createPersona('US');
  const v4 = fake.valueFor({ ...field('Phone'), kind: 'tel', guess: 'phone', placeholder: '(555) 555-5555' }, us);
  assert.match(v4, /^\(\d{3}\) \d{3}-\d{4}$/);
});

test('select options: placeholders ignored, persona values matched', () => {
  const opts = [
    { value: '', text: '-- Select --' },
    { value: 'm', text: 'Male' },
    { value: 'f', text: 'Female' }
  ];
  assert.equal(fake.realOptions(opts).length, 2);
  const p = fake.createPersona('BD', { gender: 'female', firstName: 'Riya', lastName: 'Akter' });
  assert.equal(fake.valueFor({ ...field('Gender'), kind: 'select', guess: 'gender', options: opts }, p), 'f');
  const countries = [{ value: '', text: 'Choose' }, { value: 'IN', text: 'India' }, { value: 'BD', text: 'Bangladesh' }];
  assert.equal(fake.valueFor({ ...field('Country'), kind: 'select', guess: 'country', options: countries }, p), 'BD');
});

test('checkboxes: agree to terms, skip newsletter', () => {
  assert.equal(fake.valueFor({ ...field('I agree to the Terms'), kind: 'checkbox', guess: 'text' }, fake.createPersona('BD')), true);
  assert.equal(fake.valueFor({ ...field('Subscribe to newsletter'), kind: 'checkbox', guess: 'text' }, fake.createPersona('BD')), false);
});

test('date inputs use the HTML formats', () => {
  const p = fake.createPersona('BD');
  assert.match(fake.valueFor({ ...field('Date of birth'), kind: 'date', guess: 'dob' }, p), /^\d{4}-\d{2}-\d{2}$/);
  assert.match(fake.valueFor({ ...field('When'), kind: 'datetime-local', guess: 'text' }, p), /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  assert.match(fake.valueFor({ ...field('Birthday', { placeholder: 'DD/MM/YYYY' }), guess: 'dob' }, p), /^\d{2}\/\d{2}\/\d{4}$/);
});

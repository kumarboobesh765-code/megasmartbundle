import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cleanPhoneValue,
  formatPhoneForProvider,
  validateAndNormalizePhone,
} from '../src/lib/phone.js';

test('Indian 10-digit mobile 9876543210 validates cleanly to E.164 +919876543210', () => {
  const res = validateAndNormalizePhone('9876543210', 'IN');
  assert.equal(res.valid, true);
  if (res.valid) {
    assert.equal(res.e164, '+919876543210');
    assert.equal(res.country, 'IN');
    assert.equal(res.nationalNumber, '9876543210');
  }
});

test('Invalid 11-digit Indian mobile 98765433210 is rejected with clear message', () => {
  const res = validateAndNormalizePhone('98765433210', 'IN');
  assert.equal(res.valid, false);
  if (!res.valid) {
    assert.equal(res.error, 'Please enter a valid 10-digit mobile number');
  }
});

test('Leading zero 09876543210 is stripped to 9876543210 and validates', () => {
  const cleaned = cleanPhoneValue('098765 43210', 'IN');
  assert.equal(cleaned.nationalNumber, '9876543210');

  const res = validateAndNormalizePhone('09876543210', 'IN');
  assert.equal(res.valid, true);
  if (res.valid) {
    assert.equal(res.e164, '+919876543210');
    assert.equal(res.country, 'IN');
  }
});

test('Pasting +91 98765 43210 or 919876543210 does not double +91', () => {
  const plusRes = validateAndNormalizePhone('+91 98765 43210', 'IN');
  assert.equal(plusRes.valid, true);
  if (plusRes.valid) {
    assert.equal(plusRes.e164, '+919876543210');
    assert.equal(plusRes.nationalNumber, '9876543210');
  }

  const digitsRes = validateAndNormalizePhone('919876543210', 'IN');
  assert.equal(digitsRes.valid, true);
  if (digitsRes.valid) {
    assert.equal(digitsRes.e164, '+919876543210');
    assert.equal(digitsRes.nationalNumber, '9876543210');
  }
});

test('Pasting international +16014635923 switches country to US and validates', () => {
  const cleaned = cleanPhoneValue('+16014635923', 'IN');
  assert.equal(cleaned.country, 'US');
  assert.equal(cleaned.nationalNumber, '6014635923');

  const res = validateAndNormalizePhone('+16014635923', 'IN');
  assert.equal(res.valid, true);
  if (res.valid) {
    assert.equal(res.country, 'US');
    assert.equal(res.e164, '+16014635923');
    assert.equal(res.nationalNumber, '6014635923');
  }
});

test('Short or non-mobile numbers like 12345 and 5876543210 are rejected', () => {
  const shortRes = validateAndNormalizePhone('12345', 'IN');
  assert.equal(shortRes.valid, false);

  const nonMobileRes = validateAndNormalizePhone('5876543210', 'IN');
  assert.equal(nonMobileRes.valid, false);
});

test('formatPhoneForProvider consistently outputs E.164 for Cashfree and Razorpay', () => {
  assert.equal(formatPhoneForProvider('+919876543210', 'cashfree'), '+919876543210');
  assert.equal(formatPhoneForProvider('+16014635923', 'cashfree'), '+16014635923');
  assert.equal(formatPhoneForProvider('+919876543210', 'razorpay'), '+919876543210');
});

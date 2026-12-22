import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { generateAccessToken, generateNumericOtp, hashToken, safeEqualHex } from '../src/lib/crypto.js';
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '../src/lib/razorpay.js';
import { getPaymentProvider } from '../src/payments/index.js';

test('Razorpay payment signature verification succeeds for valid HMAC and rejects tampered inputs', () => {
  const secret = 'rzp_test_secret_12345';
  const orderId = 'order_Test123';
  const paymentId = 'pay_Test456';
  const validSig = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  assert.equal(
    verifyRazorpayPaymentSignature({
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: validSig,
      secret,
    }),
    true
  );

  assert.equal(
    verifyRazorpayPaymentSignature({
      razorpayOrderId: orderId,
      razorpayPaymentId: 'pay_Tampered',
      razorpaySignature: validSig,
      secret,
    }),
    false
  );

  assert.equal(
    verifyRazorpayPaymentSignature({
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: '0'.repeat(64),
      secret,
    }),
    false
  );
});

test('Razorpay webhook signature verification validates raw payload buffer', () => {
  const webhookSecret = 'whsec_test_secret';
  const rawBody = Buffer.from(JSON.stringify({ event: 'payment.captured', payload: { amount: 49900 } }));
  const validSig = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');

  assert.equal(
    verifyRazorpayWebhookSignature({
      rawBody,
      signatureHeader: validSig,
      webhookSecret,
    }),
    true
  );

  const tamperedBody = Buffer.from(JSON.stringify({ event: 'payment.captured', payload: { amount: 100 } }));
  assert.equal(
    verifyRazorpayWebhookSignature({
      rawBody: tamperedBody,
      signatureHeader: validSig,
      webhookSecret,
    }),
    false
  );
});

test('Access token generation hashes securely without storing raw token', () => {
  const { rawToken, tokenHash } = generateAccessToken();
  assert.equal(rawToken.length, 64);
  assert.equal(tokenHash.length, 64);
  assert.notEqual(rawToken, tokenHash);
  assert.equal(safeEqualHex(hashToken(rawToken), tokenHash), true);
  assert.equal(safeEqualHex(hashToken('wrong-token'), tokenHash), false);
});

test('Numeric OTP generator always returns a 6-digit string', () => {
  for (let i = 0; i < 20; i++) {
    const otp = generateNumericOtp();
    assert.match(otp, /^\d{6}$/);
  }
});

test('Payment provider registry resolves default razorpay provider and rejects unknown providers', () => {
  const provider = getPaymentProvider('razorpay');
  assert.equal(provider.name, 'razorpay');
  assert.match(provider.checkoutScriptUrl, /^https:\/\//);

  assert.throws(() => getPaymentProvider('unknown-gateway'), {
    message: 'Unsupported payment provider: unknown-gateway',
  });
});

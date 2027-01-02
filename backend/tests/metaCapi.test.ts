import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import type { Request } from 'express';
import {
  buildMetaEventPayload,
  buildMetaUserData,
  extractRequestMetaContext,
  getMetaCapiStartupStatusMessage,
  sendMetaEvent,
  sha256Hex,
} from '../src/services/metaCapi.js';

function expectedHash(val: string): string {
  return crypto.createHash('sha256').update(val, 'utf8').digest('hex');
}

test('buildMetaUserData hashes PII with SHA-256, omits empty fields, and leaves IP/UA/fbp/fbc unhashed', () => {
  const userData = buildMetaUserData({
    email: '  Buyer@Example.com ',
    phoneE164: '+919876543210',
    fullName: 'Aarav Kumar Sharma',
    country: 'IN',
    customerId: 'cust-123',
    clientIpAddress: '203.0.113.5',
    clientUserAgent: 'Mozilla/5.0 Test',
    fbp: 'fb.1.1700000000.123456',
    fbc: 'fb.1.1700000001.AbCdEf',
  });

  assert.deepEqual(userData.em, [expectedHash('buyer@example.com')]);
  assert.deepEqual(userData.ph, [expectedHash('919876543210')]);
  assert.deepEqual(userData.fn, [expectedHash('aarav')]);
  assert.deepEqual(userData.ln, [expectedHash('kumar sharma')]);
  assert.deepEqual(userData.country, [expectedHash('in')]);
  assert.deepEqual(userData.external_id, [expectedHash('cust-123')]);
  assert.equal(userData.client_ip_address, '203.0.113.5');
  assert.equal(userData.client_user_agent, 'Mozilla/5.0 Test');
  assert.equal(userData.fbp, 'fb.1.1700000000.123456');
  assert.equal(userData.fbc, 'fb.1.1700000001.AbCdEf');

  const sparse = buildMetaUserData({
    email: 'only@example.com',
    phoneE164: '',
    fullName: '   ',
    country: null,
  });
  assert.deepEqual(sparse.em, [expectedHash('only@example.com')]);
  assert.equal('ph' in sparse, false);
  assert.equal('fn' in sparse, false);
  assert.equal('ln' in sparse, false);
  assert.equal('country' in sparse, false);
  assert.equal('fbp' in sparse, false);
});

test('buildMetaEventPayload creates compliant Purchase payload with matching event_id', () => {
  const payload = buildMetaEventPayload({
    eventName: 'Purchase',
    eventId: 'ORD-2027-000123',
    eventTime: 1798870000,
    eventSourceUrl: 'https://megasmartbundle.com/checkout',
    userData: {
      email: 'test@example.com',
      phoneE164: '+919876543210',
      country: 'IN',
    },
    customData: {
      currency: 'INR',
      value: 199,
      content_ids: ['prod-1'],
      content_name: 'Kids Educational Mega Bundle',
      content_type: 'product',
      num_items: 1,
      order_id: 'ORD-2027-000123',
    },
  }) as { data: Array<Record<string, unknown>> };

  assert.equal(payload.data.length, 1);
  assert.equal(payload.data[0].event_name, 'Purchase');
  assert.equal(payload.data[0].event_id, 'ORD-2027-000123');
  assert.equal(payload.data[0].action_source, 'website');
  assert.equal((payload.data[0].custom_data as Record<string, unknown>).value, 199);
  assert.equal((payload.data[0].custom_data as Record<string, unknown>).currency, 'INR');
  assert.equal(sha256Hex('abc'), expectedHash('abc'));
});

test('extractRequestMetaContext resolves x-forwarded-for IP, UA, and cookies', () => {
  const fakeReq = {
    headers: {
      'x-forwarded-for': '198.51.100.42, 10.0.0.2',
      cookie: '_fbp=fb.1.111.222; _fbc=fb.1.333.xyz',
    },
    ip: '127.0.0.1',
    get(header: string) {
      if (header.toLowerCase() === 'user-agent') return 'Chrome/120';
      if (header.toLowerCase() === 'referer') return 'https://megasmartbundle.com/checkout';
      return undefined;
    },
  } as unknown as Request;

  const ctx = extractRequestMetaContext(fakeReq);
  assert.equal(ctx.clientIp, '198.51.100.42');
  assert.equal(ctx.userAgent, 'Chrome/120');
  assert.equal(ctx.fbp, 'fb.1.111.222');
  assert.equal(ctx.fbc, 'fb.1.333.xyz');
  assert.equal(ctx.eventSourceUrl, 'https://megasmartbundle.com/checkout');
});

test('buildMetaEventPayload omits test_event_code unless process.env.META_TEST_EVENT_CODE is non-empty', () => {
  const prevTestCode = process.env.META_TEST_EVENT_CODE;
  try {
    delete process.env.META_TEST_EVENT_CODE;
    const withoutCode = buildMetaEventPayload({
      eventName: 'InitiateCheckout',
      eventId: 'ic_123',
      userData: { email: 'buyer@example.com' },
    });
    assert.equal('test_event_code' in withoutCode, false);

    process.env.META_TEST_EVENT_CODE = '   ';
    const withWhitespace = buildMetaEventPayload({
      eventName: 'InitiateCheckout',
      eventId: 'ic_123',
      userData: { email: 'buyer@example.com' },
    });
    assert.equal('test_event_code' in withWhitespace, false);

    process.env.META_TEST_EVENT_CODE = 'DUMMY_EVENT_CODE';
    const withCode = buildMetaEventPayload({
      eventName: 'InitiateCheckout',
      eventId: 'ic_123',
      userData: { email: 'buyer@example.com' },
    });
    assert.equal(withCode.test_event_code, 'DUMMY_EVENT_CODE');
  } finally {
    if (prevTestCode === undefined) delete process.env.META_TEST_EVENT_CODE;
    else process.env.META_TEST_EVENT_CODE = prevTestCode;
  }
});

test('sendMetaEvent sends in production when META_TEST_EVENT_CODE is empty and startup log reflects test mode', async () => {
  const prevEnv = {
    NODE_ENV: process.env.NODE_ENV,
    META_PIXEL_ID: process.env.META_PIXEL_ID,
    META_CAPI_ACCESS_TOKEN: process.env.META_CAPI_ACCESS_TOKEN,
    META_TEST_EVENT_CODE: process.env.META_TEST_EVENT_CODE,
  };
  const originalFetch = globalThis.fetch;
  let capturedBody: Record<string, unknown> | null = null;

  try {
    process.env.NODE_ENV = 'production';
    process.env.META_PIXEL_ID = '1715151283333611';
    process.env.META_CAPI_ACCESS_TOKEN = 'dummy-token';
    delete process.env.META_TEST_EVENT_CODE;

    assert.equal(getMetaCapiStartupStatusMessage(), 'Meta CAPI: enabled, test mode: off');

    globalThis.fetch = (async (_input: string | URL | Request, init?: RequestInit) => {
      capturedBody = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
      return new Response(JSON.stringify({ events_received: 1 }), { status: 200 });
    }) as typeof fetch;

    const ok = await sendMetaEvent({
      eventName: 'Purchase',
      eventId: 'ORD-PROD-1',
      userData: { email: 'buyer@example.com', phoneE164: '+919876543210' },
      customData: { currency: 'INR', value: 199, order_id: 'ORD-PROD-1' },
    });

    assert.equal(ok, true);
    assert.ok(capturedBody);
    assert.equal('test_event_code' in capturedBody, false);

    process.env.META_TEST_EVENT_CODE = 'DUMMY_EVENT_CODE';
    assert.equal(getMetaCapiStartupStatusMessage(), 'Meta CAPI: enabled, test mode: on');
  } finally {
    globalThis.fetch = originalFetch;
    if (prevEnv.NODE_ENV === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevEnv.NODE_ENV;
    if (prevEnv.META_PIXEL_ID === undefined) delete process.env.META_PIXEL_ID;
    else process.env.META_PIXEL_ID = prevEnv.META_PIXEL_ID;
    if (prevEnv.META_CAPI_ACCESS_TOKEN === undefined) delete process.env.META_CAPI_ACCESS_TOKEN;
    else process.env.META_CAPI_ACCESS_TOKEN = prevEnv.META_CAPI_ACCESS_TOKEN;
    if (prevEnv.META_TEST_EVENT_CODE === undefined) delete process.env.META_TEST_EVENT_CODE;
    else process.env.META_TEST_EVENT_CODE = prevEnv.META_TEST_EVENT_CODE;
  }
});

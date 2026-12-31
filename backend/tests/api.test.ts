import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { createApp } from '../src/app.js';

async function withServer(run: (baseUrl: string) => Promise<void>) {
  const app = createApp();
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  try {
    const { port } = server.address() as AddressInfo;
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
}

test('GET /api/health returns service status cleanly', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as { ok: boolean; timestamp: string };
    assert.equal(body.ok, true);
    assert.ok(body.timestamp);
  });
});

test('GET /api/robots.txt disallows private admin and order routes', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/robots.txt`);
    assert.equal(res.status, 200);
    const text = await res.text();
    assert.match(text, /Disallow: \/admin/);
    assert.match(text, /Disallow: \/order\//);
    assert.match(text, /Disallow: \/payment\//);
  });
});

test('Admin endpoints reject unauthenticated requests with 401', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/admin/overview`);
    assert.equal(res.status, 401);
    const body = (await res.json()) as { error: string };
    assert.equal(body.error, 'Authentication required');
  });
});

test('Checkout and OTP endpoints enforce Zod input validation', async () => {
  await withServer(async (baseUrl) => {
    const checkoutRes = await fetch(`${baseUrl}/api/checkout/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: { fullName: 'A', email: 'not-an-email', mobile: '12' },
        items: [],
        acceptedTerms: false,
      }),
    });
    assert.equal(checkoutRes.status, 400);

    const otpRes = await fetch(`${baseUrl}/api/orders/lookup/request-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'invalid' }),
    });
    assert.equal(otpRes.status, 400);
  });
});

test('Unknown API endpoints return 404 JSON', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/non-existent-route`);
    assert.equal(res.status, 404);
    const body = (await res.json()) as { error: string };
    assert.equal(body.error, 'Endpoint not found');
  });
});

test('GET /api/geo reads x-vercel-ip-country header cleanly', async () => {
  await withServer(async (baseUrl) => {
    const noHeader = await fetch(`${baseUrl}/api/geo`);
    assert.equal(noHeader.status, 200);
    assert.deepEqual(await noHeader.json(), { country: null });

    const withHeader = await fetch(`${baseUrl}/api/geo`, {
      headers: { 'x-vercel-ip-country': 'us' },
    });
    assert.equal(withHeader.status, 200);
    assert.deepEqual(await withHeader.json(), { country: 'US' });
  });
});

test('POST /api/checkout/create-order blocks 11-digit Indian number 98765433210 with 400 before gateway', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/checkout/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: {
          fullName: 'Test Buyer',
          email: 'buyer@example.com',
          mobile: '98765433210',
          phoneCountry: 'IN',
        },
        items: [{ productId: '709804f4-de62-45f1-9790-9c805c52526a', quantity: 1 }],
        acceptedTerms: true,
      }),
    });
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: string };
    assert.equal(body.error, 'Please enter a valid 10-digit mobile number');
  });
});

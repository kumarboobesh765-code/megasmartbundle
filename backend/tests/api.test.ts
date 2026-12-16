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

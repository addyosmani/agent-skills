import test from 'node:test';
import assert from 'node:assert/strict';
import { deliverWebhook } from '../src/webhook.js';

test('deliverWebhook posts JSON payload and returns status', async () => {
  let seenInit;
  const fakeFetch = async (_url, init) => {
    seenInit = init;
    return { ok: true, status: 202 };
  };

  const result = await deliverWebhook(
    'https://hooks.example.test/orders',
    { orderId: 'ord_123' },
    { fetchImpl: fakeFetch },
  );

  assert.equal(result.ok, true);
  assert.equal(result.status, 202);
  assert.equal(seenInit.method, 'POST');
});

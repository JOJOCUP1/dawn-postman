import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from './server.mjs';

test('auth, idempotent retry, conflict, release and independent repeat runs', async () => {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  let token;
  async function call(path, method = 'GET', body, key, authorization = token) {
    const response = await fetch(base + path, {
      method,
      headers: {
        ...(authorization ? { Authorization: `Bearer ${authorization}` } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(key ? { 'Idempotency-Key': key } : {})
      },
      body: body ? JSON.stringify(body) : undefined
    });
    return { status: response.status, body: await response.json() };
  }
  const inventory = () => call('/inventory/WIDGET-01');
  try {
    const session = await call('/session', 'POST', { user: 'demo-engineer' });
    assert.equal(session.status, 200);
    token = session.body.token;
    const unauthorized = await call('/reservations', 'POST', { sku: 'WIDGET-01', quantity: 2 }, 'denied', 'stale-demo-token');
    assert.equal(unauthorized.status, 401);
    assert.equal((await inventory()).body.available, 10);
    for (const key of ['run-one', 'run-two']) {
      const payload = { sku: 'WIDGET-01', quantity: 2 };
      const created = await call('/reservations', 'POST', payload, key);
      assert.equal(created.status, 201);
      assert.equal(created.body.replayed, false);
      assert.equal((await inventory()).body.available, 8);
      const replay = await call('/reservations', 'POST', payload, key);
      assert.equal(replay.status, 200);
      assert.equal(replay.body.reservation.id, created.body.reservation.id);
      assert.equal(replay.body.replayed, true);
      assert.equal((await inventory()).body.available, 8);
      const conflict = await call('/reservations', 'POST', { ...payload, quantity: 3 }, key);
      assert.equal(conflict.status, 409);
      assert.equal(conflict.body.error, 'idempotency_conflict');
      assert.equal((await inventory()).body.available, 8);
      const released = await call(`/reservations/${created.body.reservation.id}`, 'DELETE');
      assert.equal(released.status, 200);
      assert.equal(released.body.alreadyReleased, false);
      assert.equal(released.body.reservation.state, 'released');
      assert.equal((await inventory()).body.available, 10);
      const twice = await call(`/reservations/${created.body.reservation.id}`, 'DELETE');
      assert.equal(twice.body.alreadyReleased, true);
      assert.equal((await inventory()).body.available, 10);
      const oldKey = await call('/reservations', 'POST', payload, key);
      assert.equal(oldKey.status, 200);
      assert.equal(oldKey.body.reservation.state, 'released');
      assert.equal((await inventory()).body.available, 10);
    }
    const invalid = await call('/reservations', 'POST', { sku: 'WIDGET-01', quantity: 0 }, 'invalid');
    assert.equal(invalid.status, 400);
    const oversell = await call('/reservations', 'POST', { sku: 'WIDGET-01', quantity: 11 }, 'oversell');
    assert.equal(oversell.status, 409);
    assert.equal(oversell.body.error, 'insufficient_stock');
    assert.equal((await inventory()).body.available, 10);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
  }
});

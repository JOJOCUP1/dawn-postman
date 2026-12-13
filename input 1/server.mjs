import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';

// Local synthetic fixture. State is intentionally in memory, not production storage.
export function createServer() {
  const tokens = new Set();
  const reservations = new Map();
  const keys = new Map();
  let available = 10;

  return http.createServer(async (req, res) => {
    const send = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(data));
    };
    const error = (status, code) => send(status, { error: code });
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (req.method === 'GET' && url.pathname === '/health') return send(200, { status: 'ok' });
      let body = {};
      if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
        let raw = '';
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 16384) return error(413, 'body_too_large');
        }
        try { body = raw ? JSON.parse(raw) : {}; }
        catch { return error(400, 'invalid_json'); }
        if (!body || typeof body !== 'object' || Array.isArray(body)) return error(400, 'invalid_body');
      }
      if (req.method === 'POST' && url.pathname === '/session') {
        if (body.user !== 'demo-engineer') return error(400, 'unknown_demo_user');
        const token = `local-demo-${randomUUID()}`;
        tokens.add(token);
        return send(200, { token, user: 'demo-engineer' });
      }
      const token = req.headers.authorization?.replace(/^Bearer /, '');
      if (!tokens.has(token)) return error(401, 'unauthorized');

      if (req.method === 'GET' && url.pathname === '/inventory/WIDGET-01') {
        return send(200, { sku: 'WIDGET-01', available, total: 10 });
      }
      if (req.method === 'GET' && url.pathname === '/reservations') {
        return send(200, { reservations: [...reservations.values()] });
      }
      if (req.method === 'POST' && url.pathname === '/reservations') {
        const key = req.headers['idempotency-key'];
        if (typeof key !== 'string' || key.trim().length < 1 || key.length > 128) return error(400, 'invalid_idempotency_key');
        if (body.sku !== 'WIDGET-01' || !Number.isInteger(body.quantity) || body.quantity < 1) return error(400, 'invalid_reservation');
        const signature = JSON.stringify([body.sku, body.quantity]);
        if (keys.has(key)) {
          const previous = keys.get(key);
          if (previous.signature !== signature) return error(409, 'idempotency_conflict');
          return send(200, { reservation: reservations.get(previous.id), replayed: true });
        }
        if (body.quantity > available) return error(409, 'insufficient_stock');
        const reservation = { id: randomUUID(), sku: body.sku, quantity: body.quantity, state: 'reserved' };
        available -= body.quantity;
        reservations.set(reservation.id, reservation);
        keys.set(key, { signature, id: reservation.id });
        return send(201, { reservation, replayed: false });
      }
      const match = /^\/reservations\/([^/]+)$/.exec(url.pathname);
      if (req.method === 'DELETE' && match) {
        const reservation = reservations.get(match[1]);
        if (!reservation) return error(404, 'reservation_not_found');
        const alreadyReleased = reservation.state === 'released';
        if (!alreadyReleased) {
          available += reservation.quantity;
          reservation.state = 'released';
        }
        return send(200, { reservation, alreadyReleased });
      }
      return error(404, 'not_found');
    } catch {
      if (!res.headersSent) error(500, 'internal_error');
      else res.end();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createServer();
  server.listen(3210, '127.0.0.1', () => console.log('Synthetic API: http://127.0.0.1:3210 (Ctrl+C to stop)'));
}

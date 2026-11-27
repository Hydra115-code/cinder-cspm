import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import { createAlertDispatcher } from '../../server/alerts/webhookAlerts';
import { MemorySnapshotStore } from '../../server/persistence/snapshotStore';
import { createMockSnapshot } from '../../src/services/cspmDataSource';

test('entrega el contrato a un receptor HTTP local real', async (context) => {
  let receivedEventId = '';
  const server = createServer((request, response) => {
    let body = '';
    request.setEncoding('utf8');
    request.on('data', (chunk) => { body += chunk; });
    request.on('end', () => {
      receivedEventId = (JSON.parse(body) as { eventId: string }).eventId;
      response.writeHead(204).end();
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  context.after(() => new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const dispatcher = createAlertDispatcher({
    CINDER_ALERT_WEBHOOK_URL: `http://127.0.0.1:${address.port}/cinder`,
    CINDER_ALERT_MIN_SEVERITY: 'CRITICAL',
  }, new MemorySnapshotStore());

  const result = await dispatcher.dispatch(createMockSnapshot());

  assert.equal(result.delivered, 1);
  assert.match(receivedEventId, /^cinder\.finding\.detected:/);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AlertConfigurationError,
  createAlertDispatcher,
} from '../server/alerts/webhookAlerts';
import { MemorySnapshotStore } from '../server/persistence/snapshotStore';
import { createMockSnapshot } from '../src/services/cspmDataSource';

test('las alertas externas quedan deshabilitadas si no existe webhook', async () => {
  const dispatcher = createAlertDispatcher({}, new MemorySnapshotStore());
  assert.deepEqual(await dispatcher.dispatch(createMockSnapshot()), {
    configured: false,
    eligible: 0,
    delivered: 0,
    deduplicated: 0,
    failed: 0,
  });
  assert.equal(dispatcher.health().status, 'disabled');
});

test('la configuración rechaza HTTP remoto y credenciales dentro de la URL', () => {
  const store = new MemorySnapshotStore();
  assert.throws(
    () => createAlertDispatcher({ CINDER_ALERT_WEBHOOK_URL: 'http://example.com/hook' }, store),
    AlertConfigurationError,
  );
  assert.throws(
    () => createAlertDispatcher({ CINDER_ALERT_WEBHOOK_URL: 'https://user:secret@example.com/hook' }, store),
    AlertConfigurationError,
  );
});

test('envía sólo hallazgos abiertos críticos y altos y deduplica por identificador estable', async () => {
  const requests: Array<{ headers: Headers; body: Record<string, unknown> }> = [];
  const fetchImpl: typeof fetch = async (_input, init) => {
    requests.push({
      headers: new Headers(init?.headers),
      body: JSON.parse(String(init?.body)) as Record<string, unknown>,
    });
    return new Response(null, { status: 204 });
  };
  const store = new MemorySnapshotStore();
  const dispatcher = createAlertDispatcher({
    CINDER_ALERT_WEBHOOK_URL: 'http://127.0.0.1:9876/cinder',
    CINDER_ALERT_WEBHOOK_TOKEN: 'test-token',
  }, store, { fetchImpl, sleep: async () => {} });
  const snapshot = createMockSnapshot();

  const first = await dispatcher.dispatch(snapshot);
  const second = await dispatcher.dispatch(snapshot);

  assert.deepEqual(first, {
    configured: true,
    eligible: 2,
    delivered: 2,
    deduplicated: 0,
    failed: 0,
  });
  assert.equal(second.delivered, 0);
  assert.equal(second.deduplicated, 2);
  assert.equal(requests.length, 2);
  assert.equal(requests[0].headers.get('authorization'), 'Bearer test-token');
  assert.equal(requests[0].headers.get('x-cinder-event-id'), requests[0].body.eventId);
  assert.equal(requests[0].body.eventType, 'cinder.finding.detected');
  assert.equal('rawJsonContext' in (requests[0].body.finding as Record<string, unknown>), false);
  assert.equal(dispatcher.health().deliveredTotal, 2);
});

test('reintenta errores temporales y permite una ejecución posterior si la entrega falla', async () => {
  let requests = 0;
  let shouldSucceed = false;
  const fetchImpl: typeof fetch = async () => {
    requests += 1;
    return new Response(null, { status: shouldSucceed ? 204 : 503 });
  };
  const store = new MemorySnapshotStore();
  const dispatcher = createAlertDispatcher({
    CINDER_ALERT_WEBHOOK_URL: 'http://localhost:9876/cinder',
    CINDER_ALERT_MIN_SEVERITY: 'CRITICAL',
    CINDER_ALERT_MAX_ATTEMPTS: '2',
  }, store, { fetchImpl, sleep: async () => {} });
  const snapshot = createMockSnapshot();

  const failed = await dispatcher.dispatch(snapshot);
  shouldSucceed = true;
  const delivered = await dispatcher.dispatch(snapshot);

  assert.equal(failed.failed, 1);
  assert.equal(delivered.delivered, 1);
  assert.equal(requests, 3);
  assert.equal(dispatcher.health().status, 'ok');
});

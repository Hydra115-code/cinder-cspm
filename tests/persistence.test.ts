import assert from 'node:assert/strict';
import test from 'node:test';
import { createMockSnapshot } from '../src/services/cspmDataSource';
import {
  createSnapshotStore,
  DisabledSnapshotStore,
  MemorySnapshotStore,
  PersistenceConfigurationError,
} from '../server/persistence/snapshotStore';

test('la persistencia queda deshabilitada de forma segura por defecto', async () => {
  const store = createSnapshotStore({});
  assert.ok(store instanceof DisabledSnapshotStore);
  assert.deepEqual(await store.health(), { status: 'disabled', kind: 'disabled' });
});

test('postgres exige DATABASE_URL y rechaza modos desconocidos', () => {
  assert.throws(
    () => createSnapshotStore({ CINDER_PERSISTENCE: 'postgres' }),
    PersistenceConfigurationError,
  );
  assert.throws(
    () => createSnapshotStore({ CINDER_PERSISTENCE: 'sqlite' }),
    PersistenceConfigurationError,
  );
});

test('el store de memoria conserva scans en orden y genera tendencia', async () => {
  const store = new MemorySnapshotStore();
  const first = createMockSnapshot();
  first.projects[0].id = 'history-project';
  first.scans = [{
    ...first.scans[0],
    id: 'scan-1',
    completedAt: '2026-10-01T10:00:00.000Z',
    findingsDelta: { newFindings: 4, criticals: 1 },
  }];
  await store.recordSnapshot(first);

  const second = structuredClone(first);
  second.generatedAt = '2026-10-02T10:00:00.000Z';
  second.scans[0] = {
    ...second.scans[0],
    id: 'scan-2',
    completedAt: second.generatedAt,
    findingsDelta: { newFindings: 2, criticals: 0 },
  };
  const persisted = await store.recordSnapshot(second);
  const latest = await store.loadLatestSnapshot('history-project');

  assert.deepEqual(persisted.scans.map((scan) => scan.id), ['scan-2', 'scan-1']);
  assert.equal(persisted.trendHistory.length, 2);
  assert.equal(persisted.trendHistory[0].totalFindings, 4);
  assert.equal(persisted.trendHistory[1].totalFindings, 2);
  assert.equal(persisted.trendHistory[1].resolvedDelta, 2);
  assert.equal(latest?.scans[0].id, 'scan-2');
  assert.notEqual(latest, second);
});

test('el store de memoria deduplica entregas exitosas y permite reintentar fallos', async () => {
  const store = new MemorySnapshotStore();
  const claim = {
    eventId: 'cinder.finding.detected:project:finding',
    projectId: 'project',
    findingId: 'finding',
    scanId: 'scan-1',
    channel: 'webhook' as const,
  };

  assert.equal(await store.claimAlertDelivery(claim), true);
  assert.equal(await store.claimAlertDelivery(claim), false);
  await store.completeAlertDelivery({ eventId: claim.eventId, status: 'FAILED' });
  assert.equal(await store.claimAlertDelivery(claim), true);
  await store.completeAlertDelivery({ eventId: claim.eventId, status: 'DELIVERED', httpStatus: 204 });
  assert.equal(await store.claimAlertDelivery(claim), false);
});

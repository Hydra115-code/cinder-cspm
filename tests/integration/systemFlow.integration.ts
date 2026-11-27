import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';
import { DisabledAlertDispatcher } from '../../server/alerts/webhookAlerts';
import { createApp } from '../../server/app';
import { createApiAuthentication } from '../../server/auth/oidcAuth';
import { createWorkspaceAccess } from '../../server/auth/workspaceAccess';
import type { GCPConnector } from '../../server/gcp/cloudAsset';
import { MemorySnapshotStore } from '../../server/persistence/snapshotStore';

const projectId = 'project-alpha';
const organizationId = 'security-team';
const headers = {
  Accept: 'application/json',
  'X-Cinder-Project-Id': projectId,
  'X-Cinder-Organization-Id': organizationId,
};

const connector = (wait?: Promise<void>, started?: () => void): GCPConnector => ({
  async discoverAssets() {
    return {
      projectId,
      scope: `projects/${projectId}`,
      assets: [{
        name: '//storage.googleapis.com/public-data',
        displayName: 'public-data',
        assetType: 'storage.googleapis.com/Bucket',
        location: 'US',
        state: 'ACTIVE',
      }],
      truncated: false,
      discoveredAt: '2026-11-27T00:00:00.000Z',
      source: 'floci-gcp',
    };
  },
  async collectSecurityAssets() {
    started?.();
    await wait;
    return {
      projectId,
      scope: `projects/${projectId}`,
      collectedAt: '2026-11-27T00:00:00.000Z',
      assets: [{
        name: '//storage.googleapis.com/public-data',
        assetType: 'storage.googleapis.com/Bucket',
        location: 'US',
        resourceData: { name: 'public-data' },
        iamPolicy: { bindings: [{ role: 'roles/storage.objectViewer', members: ['allUsers'] }] },
      }],
    };
  },
  async verifyConnection() {
    return {
      status: 'connected',
      provider: 'floci-gcp',
      projectId,
      scope: `projects/${projectId}`,
      discoveredAssets: 1,
      truncated: false,
      sampleAssets: [],
      checkedAt: '2026-11-27T00:00:00.000Z',
    };
  },
});

const createTestApp = async (cloudConnector: GCPConnector = connector()) => {
  const store = new MemorySnapshotStore();
  await store.initialize();
  return createApp({
    snapshotStore: store,
    alertDispatcher: new DisabledAlertDispatcher(),
    authentication: createApiAuthentication({ CINDER_AUTH_MODE: 'disabled' }),
    workspaceAccess: createWorkspaceAccess({
      CINDER_DEFAULT_ORGANIZATION_ID: organizationId,
      CINDER_DEFAULT_ORGANIZATION_NAME: 'Security Team',
      CINDER_AUTH_PROJECT_IDS: projectId,
    }),
    connectorFactory: () => cloudConnector,
  });
};

test('recorre conexión, primer escaneo, dashboard e historial por HTTP', async () => {
  const app = await createTestApp();
  const empty = await request(app).get('/api/v1/gcp/dashboard').set(headers);
  assert.equal(empty.status, 404);
  assert.equal(empty.body.error, 'snapshot_not_found');

  const connection = await request(app).get('/api/v1/gcp/connection').set(headers);
  assert.equal(connection.status, 200);
  assert.equal(connection.body.projectId, projectId);

  const scan = await request(app).post('/api/v1/scans/run').set(headers);
  assert.equal(scan.status, 201);
  const snapshot = scan.body as { findings: Array<{ ruleId: string }>; scans: Array<{ id: string }> };
  assert.deepEqual(snapshot.findings.map((finding) => finding.ruleId), ['GCP-STORAGE-002']);
  assert.equal(snapshot.scans.length, 1);

  const dashboard = await request(app).get('/api/v1/gcp/dashboard').set(headers);
  assert.equal(dashboard.status, 200);
  assert.deepEqual(dashboard.body, snapshot);

  const history = await request(app).get('/api/v1/gcp/history').query({ projectId }).set(headers);
  assert.equal(history.status, 200);
  assert.equal(history.body.scans.length, 1);

  const forbidden = await request(app)
    .get('/api/v1/gcp/dashboard')
    .set({ ...headers, 'X-Cinder-Project-Id': 'project-denied' });
  assert.equal(forbidden.status, 403);
  assert.equal(forbidden.body.error, 'project_access_denied');
});

test('rechaza un segundo escaneo concurrente con un estado explícito', async () => {
  let release: (() => void) | undefined;
  let signalStarted: (() => void) | undefined;
  const wait = new Promise<void>((resolve) => { release = resolve; });
  const started = new Promise<void>((resolve) => { signalStarted = resolve; });
  const app = await createTestApp(connector(wait, () => signalStarted?.()));
  try {
    const first = request(app).post('/api/v1/scans/run').set(headers).then((response) => response);
    await started;
    const duplicate = await request(app).post('/api/v1/scans/run').set(headers);
    assert.equal(duplicate.status, 409);
    assert.equal(duplicate.body.error, 'scan_already_running');
    release?.();
    assert.equal((await first).status, 201);
  } finally {
    release?.();
  }
});

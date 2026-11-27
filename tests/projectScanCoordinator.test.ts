import assert from 'node:assert/strict';
import test from 'node:test';
import { DisabledAlertDispatcher } from '../server/alerts/webhookAlerts';
import type { GCPConnector } from '../server/gcp/cloudAsset';
import { MemorySnapshotStore } from '../server/persistence/snapshotStore';
import { ProjectScanConflictError, ProjectScanCoordinator } from '../server/scanning/projectScanCoordinator';

const connector = (projectId: string, wait?: Promise<void>): GCPConnector => ({
  async discoverAssets() {
    await wait;
    return {
      projectId,
      scope: `projects/${projectId}`,
      assets: [],
      truncated: false,
      discoveredAt: '2026-11-27T00:00:00.000Z',
      source: 'google-cloud',
    };
  },
  async collectSecurityAssets() {
    return {
      projectId,
      scope: `projects/${projectId}`,
      assets: [],
      collectedAt: '2026-11-27T00:00:00.000Z',
    };
  },
  async verifyConnection() {
    return {
      status: 'connected',
      provider: 'google-cloud',
      projectId,
      scope: `projects/${projectId}`,
      discoveredAssets: 0,
      truncated: false,
      sampleAssets: [],
      checkedAt: '2026-11-27T00:00:00.000Z',
    };
  },
});

test('crea un conector aislado para el proyecto solicitado', async () => {
  const requested: Array<{ projectId: string; organizationId?: string }> = [];
  const coordinator = new ProjectScanCoordinator({
    connectorFactory: (projectId, organizationId) => {
      requested.push({ projectId, organizationId });
      return connector(projectId);
    },
    snapshotStore: new MemorySnapshotStore(),
    alertDispatcher: new DisabledAlertDispatcher(),
  });

  const snapshot = await coordinator.run('project-alpha', 'security-team');

  assert.deepEqual(requested, [{ projectId: 'project-alpha', organizationId: 'security-team' }]);
  assert.equal(snapshot.projects[0].id, 'project-alpha');
  assert.equal(coordinator.latest('project-alpha')?.projects[0].id, 'project-alpha');
  assert.equal(coordinator.latest('project-beta'), undefined);
});

test('bloquea sólo las ejecuciones simultáneas del mismo proyecto', async () => {
  let release: (() => void) | undefined;
  const wait = new Promise<void>((resolve) => { release = resolve; });
  const coordinator = new ProjectScanCoordinator({
    connectorFactory: (projectId) => connector(projectId, projectId === 'project-alpha' ? wait : undefined),
    snapshotStore: new MemorySnapshotStore(),
    alertDispatcher: new DisabledAlertDispatcher(),
  });

  const alpha = coordinator.run('project-alpha');
  await assert.rejects(coordinator.run('project-alpha'), ProjectScanConflictError);
  const beta = await coordinator.run('project-beta');
  assert.equal(beta.projects[0].id, 'project-beta');
  release?.();
  await alpha;
});

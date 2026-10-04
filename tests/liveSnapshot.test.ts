import assert from 'node:assert/strict';
import test from 'node:test';
import { createLiveSnapshot } from '../server/gcp/liveSnapshot';
import type { DetectionResult } from '../server/detection/engine';

test('el snapshot real conserva sólo recursos del alcance inicial y no inventa hallazgos', () => {
  const snapshot = createLiveSnapshot({
    projectId: 'cinder-security-lab',
    scope: 'projects/cinder-security-lab',
    truncated: false,
    discoveredAt: '2026-10-04T18:00:00.000Z',
    assets: [
      { name: '//storage.googleapis.com/live-bucket', displayName: 'live-bucket', assetType: 'storage.googleapis.com/Bucket', location: 'US', state: 'ACTIVE' },
      { name: '//compute.googleapis.com/instances/web-01', displayName: 'web-01', assetType: 'compute.googleapis.com/Instance', location: 'us-central1-a', state: 'RUNNING' },
      { name: '//serviceusage.googleapis.com/cloudasset', displayName: 'cloudasset.googleapis.com', assetType: 'serviceusage.googleapis.com/Service', location: 'global', state: 'ENABLED' },
    ],
  });

  assert.equal(snapshot.projects[0].postureStatus, 'NOT_EVALUATED');
  assert.equal(snapshot.projects[0].resourceCount, 2);
  assert.equal(snapshot.resources.length, 2);
  assert.ok(snapshot.resources.every((resource) => resource.status === 'NOT_EVALUATED'));
  assert.deepEqual(snapshot.findings, []);
  assert.deepEqual(snapshot.cisBenchmarks, []);
  assert.equal(snapshot.scans[0].trigger, 'Cloud Asset Inventory');
});

test('identifica Floci como laboratorio local y calcula postura sobre controles aplicables', () => {
  const discovery = {
    projectId: 'floci-local',
    scope: 'projects/floci-local',
    source: 'floci-gcp' as const,
    truncated: false,
    discoveredAt: '2026-10-04T18:00:00.000Z',
    assets: [
      { name: '//storage.googleapis.com/private', displayName: 'private', assetType: 'storage.googleapis.com/Bucket', location: 'US', state: 'ACTIVE' },
    ],
  };
  const detection: DetectionResult = {
    projectId: 'floci-local',
    evaluatedAt: discovery.discoveredAt,
    durationMs: 2,
    ruleCount: 2,
    assetCount: 1,
    findings: [],
    controls: [
      { id: 'bucket', code: 'B', title: 'Bucket', level: 'Level 1', service: 'Cloud Storage', description: 'bucket', targetCount: 1, findingCount: 0 },
      { id: 'disk', code: 'D', title: 'Disk', level: 'Level 2', service: 'Compute Engine', description: 'disk', targetCount: 0, findingCount: 0 },
    ],
  };

  const snapshot = createLiveSnapshot(discovery, detection);

  assert.match(snapshot.projects[0].org, /Floci GCP/);
  assert.equal(snapshot.projects[0].postureScore, 100);
  assert.match(snapshot.scans[0].trigger, /Floci/);
});

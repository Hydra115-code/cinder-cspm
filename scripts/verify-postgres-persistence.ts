import 'dotenv/config';
import assert from 'node:assert/strict';
import { Pool } from 'pg';
import { PostgresSnapshotStore } from '../server/persistence/snapshotStore';
import { createMockSnapshot } from '../src/services/cspmDataSource';
import { createWorkspaceAccess } from '../server/auth/workspaceAccess';

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) throw new Error('DATABASE_URL es obligatorio para test:postgres.');

const projectId = 'cinder-persistence-test';
const pool = new Pool({ connectionString });
const store = new PostgresSnapshotStore(pool);
const organizationId = 'cinder-persistence-org';
const access = createWorkspaceAccess({
  CINDER_PERSISTENCE: 'postgres',
  DATABASE_URL: connectionString,
  CINDER_DEFAULT_ORGANIZATION_ID: organizationId,
  CINDER_DEFAULT_ORGANIZATION_NAME: 'Cinder Persistence Test',
  CINDER_AUTH_PROJECT_IDS: projectId,
});

try {
  await store.initialize();
  await access.initialize();
  await pool.query('DELETE FROM cspm_projects WHERE project_id = $1', [projectId]);

  const vulnerable = createMockSnapshot();
  vulnerable.generatedAt = '2026-10-04T10:00:00.000Z';
  vulnerable.projects[0] = { ...vulnerable.projects[0], id: projectId, name: projectId };
  vulnerable.scans = [{
    ...vulnerable.scans[0],
    id: 'persistence-test-vulnerable',
    completedAt: vulnerable.generatedAt,
    findingsDelta: { newFindings: vulnerable.findings.length, criticals: 1 },
  }];
  await store.recordSnapshot(vulnerable);

  const safe = structuredClone(vulnerable);
  safe.generatedAt = '2026-10-04T11:00:00.000Z';
  safe.findings = [];
  safe.scans[0] = {
    ...safe.scans[0],
    id: 'persistence-test-safe',
    completedAt: safe.generatedAt,
    findingsDelta: { newFindings: 0, criticals: 0 },
  };
  const persisted = await store.recordSnapshot(safe);

  assert.deepEqual(persisted.scans.map((scan) => scan.id), ['persistence-test-safe', 'persistence-test-vulnerable']);
  assert.equal(persisted.trendHistory.at(-1)?.resolvedDelta, vulnerable.findings.length);
  const resolved = await pool.query<{ count: string }>(
    `SELECT count(*)::text AS count FROM cspm_findings
     WHERE project_id = $1 AND status = 'RESOLVED'`,
    [projectId],
  );
  assert.equal(Number(resolved.rows[0].count), vulnerable.findings.length);
  const finding = vulnerable.findings[0];
  const alertClaim = {
    eventId: `cinder.finding.detected:${projectId}:${finding.id}`,
    projectId,
    findingId: finding.id,
    scanId: vulnerable.scans[0].id,
    channel: 'webhook' as const,
  };
  assert.equal(await store.claimAlertDelivery(alertClaim), true);
  await store.completeAlertDelivery({
    eventId: alertClaim.eventId,
    status: 'DELIVERED',
    httpStatus: 204,
  });
  assert.equal(await store.claimAlertDelivery(alertClaim), false);
  const initialContext = await access.contextFor({
    subject: 'persistence-user',
    email: 'analyst@example.com',
    role: 'analyst',
  });
  const repeatedContext = await access.contextFor({
    subject: 'persistence-user',
    email: 'analyst@example.com',
    role: 'admin',
  });
  assert.equal(initialContext.organizations[0].role, 'analyst');
  assert.equal(repeatedContext.organizations[0].role, 'analyst');
  assert.deepEqual(repeatedContext.organizations[0].projects, [projectId]);
  console.log('PostgreSQL conserva escaneos, resuelve hallazgos, deduplica webhooks y aplica membresías por organización.');
} finally {
  await pool.query('DELETE FROM cspm_organizations WHERE organization_id = $1', [organizationId]);
  await pool.query('DELETE FROM cspm_projects WHERE project_id = $1', [projectId]);
  await access.close();
  await store.close();
}

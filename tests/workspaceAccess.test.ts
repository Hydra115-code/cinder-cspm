import assert from 'node:assert/strict';
import test from 'node:test';
import { createWorkspaceAccess, WorkspaceAccessConfigurationError } from '../server/auth/workspaceAccess';

test('crea un contexto local con organización, rol y proyectos configurados', async () => {
  const access = createWorkspaceAccess({
    CINDER_PERSISTENCE: 'memory',
    CINDER_DEFAULT_ORGANIZATION_ID: 'security-team',
    CINDER_DEFAULT_ORGANIZATION_NAME: 'Security Team',
    CINDER_AUTH_PROJECT_IDS: 'project-alpha,project-beta,project-alpha',
    GCP_PROJECT_ID: 'project-alpha',
  });

  const context = await access.contextFor({
    subject: 'subject-1',
    email: 'analyst@example.com',
    role: 'analyst',
  });

  assert.deepEqual(context, {
    subject: 'subject-1',
    email: 'analyst@example.com',
    organizations: [{
      id: 'security-team',
      name: 'Security Team',
      role: 'analyst',
      projects: ['project-alpha', 'project-beta'],
    }],
  });
  assert.deepEqual(access.health(), {
    mode: 'configured',
    organizationId: 'security-team',
    projectCount: 2,
  });
});

test('rechaza identificadores de organización y proyecto inválidos', () => {
  assert.throws(
    () => createWorkspaceAccess({ CINDER_DEFAULT_ORGANIZATION_ID: 'INVALID ORG' }),
    WorkspaceAccessConfigurationError,
  );
  assert.throws(
    () => createWorkspaceAccess({ CINDER_AUTH_PROJECT_IDS: 'bad!' }),
    /Proyectos con formato inválido/,
  );
});

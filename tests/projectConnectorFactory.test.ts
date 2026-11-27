import assert from 'node:assert/strict';
import test from 'node:test';
import { createProjectConnectorFactory } from '../server/gcp/flociConnector';

test('reutiliza el conector dentro de la misma organización y aísla organizaciones distintas', () => {
  const factory = createProjectConnectorFactory({
    CINDER_GCP_CONNECTOR: 'floci',
    FLOCI_GCP_ENDPOINT: 'http://127.0.0.1:4588',
  });

  const first = factory('project-alpha', 'security-team');
  assert.equal(factory('project-alpha', 'security-team'), first);
  assert.notEqual(factory('project-alpha', 'another-team'), first);
  assert.notEqual(factory('project-beta', 'security-team'), first);
});

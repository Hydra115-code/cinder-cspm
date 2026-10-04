import assert from 'node:assert/strict';
import test from 'node:test';
import { GCPConfigurationError } from '../server/gcp/cloudAsset';
import { FlociGCPConnector, createGCPConnector } from '../server/gcp/flociConnector';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
});

const fakeFetch: typeof fetch = async (input) => {
  const url = String(input);
  if (url.endsWith('/_floci-gcp/health')) return json({ version: 'test', services: { compute: 'running', gcs: 'running' } });
  if (url.includes('/storage/v1/b?')) return json({ items: [{ name: 'public-data', location: 'US' }] });
  if (url.endsWith('/storage/v1/b/public-data/iam')) return json({ bindings: [{ role: 'roles/storage.objectViewer', members: ['allUsers'] }] });
  if (url.endsWith('/global/firewalls')) return json({ items: [{ name: 'allow-ssh', sourceRanges: ['0.0.0.0/0'], allowed: [{ IPProtocol: 'tcp', ports: ['22'] }] }] });
  if (url.endsWith('/aggregated/disks')) return json({ items: { 'zones/us-central1-a': { disks: [{ name: 'data-disk' }] } } });
  if (url.endsWith('/aggregated/instances')) return json({ items: {} });
  if (url.endsWith('/serviceAccounts')) return json({ accounts: [{ email: 'worker@floci-local.iam.gserviceaccount.com' }] });
  if (url.endsWith('/v1/projects/floci-local:getIamPolicy')) return json({ bindings: [{ role: 'roles/editor', members: ['serviceAccount:worker@floci-local.iam.gserviceaccount.com'] }] });
  return json({ error: { message: `Ruta inesperada: ${url}` } }, 404);
};

test('FlociGCPConnector normaliza GCS, Compute e IAM al contrato de Cinder', async () => {
  const connector = new FlociGCPConnector({}, fakeFetch);
  const collection = await connector.collectSecurityAssets();

  assert.equal(collection.projectId, 'floci-local');
  assert.equal(collection.assets.length, 5);
  assert.deepEqual(
    collection.assets.map((asset) => asset.assetType),
    [
      'storage.googleapis.com/Bucket',
      'compute.googleapis.com/Firewall',
      'compute.googleapis.com/Disk',
      'iam.googleapis.com/ServiceAccount',
      'cloudresourcemanager.googleapis.com/Project',
    ],
  );
  assert.equal(collection.assets[0].iamPolicy?.bindings[0].members[0], 'allUsers');
  assert.equal(collection.assets[2].location, 'us-central1-a');

  const connection = await connector.verifyConnection();
  assert.equal(connection.provider, 'floci-gcp');
  assert.equal(connection.discoveredAssets, 5);
});

test('el factory elige Floci sólo cuando se solicita explícitamente', () => {
  assert.ok(createGCPConnector({ CINDER_GCP_CONNECTOR: 'floci' }) instanceof FlociGCPConnector);
});

test('Floci rechaza endpoints que no sean locales', () => {
  assert.throws(
    () => new FlociGCPConnector({ FLOCI_GCP_ENDPOINT: 'https://example.com' }, fakeFetch),
    GCPConfigurationError,
  );
});

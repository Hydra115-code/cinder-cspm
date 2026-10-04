import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CloudAssetConnector,
  GCPConfigurationError,
  GCPConnectionError,
  getGCPConfig,
  type CloudAssetSearchClient,
  type CloudAssetClient,
} from '../server/gcp/cloudAsset';

const validEnvironment = {
  GCP_PROJECT_ID: 'cinder-security-lab',
  GCP_ASSET_SCOPE: 'projects/cinder-security-lab',
};

test('la configuración GCP exige que proyecto y alcance coincidan', () => {
  assert.deepEqual(getGCPConfig(validEnvironment), {
    projectId: 'cinder-security-lab',
    scope: 'projects/cinder-security-lab',
  });
  assert.throws(
    () => getGCPConfig({ ...validEnvironment, GCP_ASSET_SCOPE: 'projects/otro-proyecto' }),
    GCPConfigurationError,
  );
});

test('el conector normaliza una respuesta real de Cloud Asset Inventory', async () => {
  const client: CloudAssetSearchClient = {
    async *searchAllResourcesAsync() {
      yield {
        name: '//storage.googleapis.com/cinder-lab-data',
        displayName: 'cinder-lab-data',
        assetType: 'storage.googleapis.com/Bucket',
        location: 'US',
        state: 'ACTIVE',
      };
      yield {
        name: '//compute.googleapis.com/projects/cinder-security-lab/zones/us-central1-a/instances/web-01',
        assetType: 'compute.googleapis.com/Instance',
      };
    },
  };

  const result = await new CloudAssetConnector(client, validEnvironment).verifyConnection();

  assert.equal(result.status, 'connected');
  assert.equal(result.discoveredAssets, 2);
  assert.equal(result.sampleAssets[0].displayName, 'cinder-lab-data');
  assert.equal(result.sampleAssets[1].displayName, 'web-01');
  assert.equal(result.sampleAssets[1].location, 'global');
});

test('el conector traduce errores IAM sin exponer la respuesta interna de Google', async () => {
  const client: CloudAssetSearchClient = {
    async *searchAllResourcesAsync() {
      throw Object.assign(new Error('contenido interno sensible'), { code: 7 });
    },
  };

  await assert.rejects(
    new CloudAssetConnector(client, validEnvironment).verifyConnection(),
    (error: unknown) => {
      assert.ok(error instanceof GCPConnectionError);
      assert.equal(error.publicCode, 'permission_denied');
      assert.equal(error.httpStatus, 403);
      assert.doesNotMatch(error.message, /contenido interno sensible/);
      return true;
    },
  );
});

test('el recolector combina RESOURCE e IAM_POLICY y decodifica protobuf Struct', async () => {
  const client: CloudAssetClient = {
    async *searchAllResourcesAsync() {},
    async *listAssetsAsync(request) {
      if (request.contentType === 'RESOURCE') {
        yield {
          name: '//compute.googleapis.com/projects/cinder-security-lab/global/firewalls/public-ssh',
          assetType: 'compute.googleapis.com/Firewall',
          resource: {
            location: 'global',
            data: {
              fields: {
                sourceRanges: { listValue: { values: [{ stringValue: '0.0.0.0/0' }] } },
                allowed: { listValue: { values: [{ structValue: { fields: { IPProtocol: { stringValue: 'tcp' } } } }] } },
              },
            },
          },
        };
      } else {
        yield {
          name: '//compute.googleapis.com/projects/cinder-security-lab/global/firewalls/public-ssh',
          assetType: 'compute.googleapis.com/Firewall',
          iamPolicy: { bindings: [{ role: 'roles/viewer', members: ['group:security@example.com'] }] },
        };
      }
    },
  };

  const result = await new CloudAssetConnector(client, validEnvironment).collectSecurityAssets();

  assert.equal(result.assets.length, 1);
  assert.deepEqual(result.assets[0].resourceData, { sourceRanges: ['0.0.0.0/0'], allowed: [{ IPProtocol: 'tcp' }] });
  assert.deepEqual(result.assets[0].iamPolicy?.bindings, [{ role: 'roles/viewer', members: ['group:security@example.com'] }]);
});

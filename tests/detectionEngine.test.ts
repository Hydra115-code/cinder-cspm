import assert from 'node:assert/strict';
import test from 'node:test';
import { runDetection, toCISRequirements } from '../server/detection/engine';
import type { GCPSecurityCollection } from '../server/gcp/cloudAsset';

const collection: GCPSecurityCollection = {
  projectId: 'cinder-security-lab',
  scope: 'projects/cinder-security-lab',
  collectedAt: '2026-10-04T20:00:00.000Z',
  assets: [
    {
      name: '//storage.googleapis.com/public-data',
      assetType: 'storage.googleapis.com/Bucket',
      location: 'US',
      resourceData: { name: 'public-data' },
      iamPolicy: { bindings: [{ role: 'roles/storage.objectViewer', members: ['allUsers'] }] },
    },
    {
      name: '//compute.googleapis.com/projects/cinder-security-lab/global/firewalls/allow-admin',
      assetType: 'compute.googleapis.com/Firewall',
      location: 'global',
      resourceData: { sourceRanges: ['0.0.0.0/0'], allowed: [{ IPProtocol: 'tcp', ports: ['22', '3389'] }] },
      iamPolicy: null,
    },
    {
      name: '//compute.googleapis.com/projects/cinder-security-lab/zones/us-central1-a/disks/data-01',
      assetType: 'compute.googleapis.com/Disk',
      location: 'us-central1-a',
      resourceData: { name: 'data-01' },
      iamPolicy: null,
    },
    {
      name: '//cloudresourcemanager.googleapis.com/projects/123456789',
      assetType: 'cloudresourcemanager.googleapis.com/Project',
      location: 'global',
      resourceData: { projectId: 'cinder-security-lab' },
      iamPolicy: { bindings: [{ role: 'roles/editor', members: ['serviceAccount:worker@cinder-security-lab.iam.gserviceaccount.com', 'user:owner@example.com'] }] },
    },
  ],
};

test('el motor genera hallazgos sólo cuando existe evidencia concreta', () => {
  const result = runDetection(collection);

  assert.equal(result.ruleCount, 4);
  assert.equal(result.findings.length, 4);
  assert.deepEqual(
    result.findings.map((finding) => finding.ruleId).sort(),
    ['GCP-DISK-004', 'GCP-FIREWALL-001', 'GCP-IAM-009', 'GCP-STORAGE-002'],
  );
  assert.ok(result.findings.every((finding) => finding.autoRemediable === false));
  assert.match(result.findings.find((finding) => finding.ruleId === 'GCP-STORAGE-002')?.rawJsonContext ?? '', /allUsers/);
  assert.match(result.findings.find((finding) => finding.ruleId === 'GCP-FIREWALL-001')?.rawJsonContext ?? '', /0\.0\.0\.0\/0/);
});

test('los controles sin objetivos se reportan como parciales, no como conformes', () => {
  const result = runDetection({ ...collection, assets: collection.assets.filter((asset) => asset.assetType === 'cloudresourcemanager.googleapis.com/Project').map((asset) => ({ ...asset, iamPolicy: { bindings: [] } })) });
  const requirements = toCISRequirements(result);

  assert.equal(result.findings.length, 0);
  assert.equal(requirements.find((control) => control.code === 'CIS GCP 1.4')?.status, 'COMPLIANT');
  assert.ok(requirements.filter((control) => control.code !== 'CIS GCP 1.4').every((control) => control.status === 'PARTIAL'));
});

test('CMEK y rangos administrativos restringidos no disparan hallazgos', () => {
  const clean = structuredClone(collection);
  clean.assets = clean.assets.map((asset) => {
    if (asset.assetType === 'storage.googleapis.com/Bucket') return { ...asset, iamPolicy: { bindings: [{ role: 'roles/storage.objectViewer', members: ['group:security@example.com'] }] } };
    if (asset.assetType === 'compute.googleapis.com/Firewall') return { ...asset, resourceData: { sourceRanges: ['203.0.113.10/32'], allowed: [{ IPProtocol: 'tcp', ports: ['22'] }] } };
    if (asset.assetType === 'compute.googleapis.com/Disk') return { ...asset, resourceData: { diskEncryptionKey: { kmsKeyName: 'projects/p/locations/global/keyRings/r/cryptoKeys/k' } } };
    return { ...asset, iamPolicy: { bindings: [] } };
  });

  assert.equal(runDetection(clean).findings.length, 0);
});

test('permite deshabilitar una regla sin evaluarla ni presentarla como control', () => {
  const result = runDetection(collection, {
    environment: { CINDER_DISABLED_RULES: 'GCP-DISK-004' },
  });

  assert.equal(result.ruleCount, 3);
  assert.ok(!result.findings.some((finding) => finding.ruleId === 'GCP-DISK-004'));
  assert.ok(!result.controls.some((control) => control.code === 'Control CMEK'));
  assert.deepEqual(result.skippedRuleIds, ['GCP-FIREWALL-002', 'GCP-DISK-004']);
});

test('una lista explícita ejecuta solamente las reglas seleccionadas', () => {
  const result = runDetection(collection, {
    environment: { CINDER_ENABLED_RULES: 'GCP-STORAGE-002,GCP-IAM-009' },
  });

  assert.deepEqual(result.executedRuleIds, ['GCP-STORAGE-002', 'GCP-IAM-009']);
  assert.deepEqual(
    result.findings.map((finding) => finding.ruleId).sort(),
    ['GCP-IAM-009', 'GCP-STORAGE-002'],
  );
});

test('la regla experimental detecta un puerto de base de datos público sólo al habilitarse', () => {
  const databaseFirewall: GCPSecurityCollection = {
    ...collection,
    assets: [{
      name: '//compute.googleapis.com/projects/cinder-security-lab/global/firewalls/public-postgres',
      assetType: 'compute.googleapis.com/Firewall',
      location: 'global',
      resourceData: { sourceRanges: ['0.0.0.0/0'], allowed: [{ IPProtocol: 'tcp', ports: ['5432'] }] },
      iamPolicy: null,
    }],
  };

  assert.equal(runDetection(databaseFirewall).findings.length, 0);
  const enabled = runDetection(databaseFirewall, {
    environment: { CINDER_ENABLED_RULES: 'GCP-FIREWALL-002' },
  });
  assert.equal(enabled.findings.length, 1);
  assert.equal(enabled.findings[0].ruleId, 'GCP-FIREWALL-002');
  assert.match(enabled.findings[0].rawJsonContext, /5432/);

  const restricted = structuredClone(databaseFirewall);
  restricted.assets[0].resourceData = { sourceRanges: ['10.20.0.0/16'], allowed: [{ IPProtocol: 'tcp', ports: ['5432'] }] };
  assert.equal(runDetection(restricted, {
    environment: { CINDER_ENABLED_RULES: 'GCP-FIREWALL-002' },
  }).findings.length, 0);
});

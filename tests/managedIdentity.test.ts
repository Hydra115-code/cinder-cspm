import assert from 'node:assert/strict';
import test from 'node:test';
import { GCPConfigurationError } from '../server/gcp/cloudAsset';
import { selectManagedIdentity, validateManagedIdentityConfiguration } from '../server/gcp/managedIdentity';

const accounts = {
  exact: 'cinder-exact@cinder-security-lab.iam.gserviceaccount.com',
  organization: 'cinder-org@cinder-security-lab.iam.gserviceaccount.com',
  project: 'cinder-project@cinder-security-lab.iam.gserviceaccount.com',
  fallback: 'cinder-default@cinder-security-lab.iam.gserviceaccount.com',
};

test('elige la identidad más específica para organización y proyecto', () => {
  const environment = {
    CINDER_GCP_SERVICE_ACCOUNT_MAP: JSON.stringify({
      'security-team/project-alpha': accounts.exact,
      'security-team/*': accounts.organization,
      'project-alpha': accounts.project,
      '*': accounts.fallback,
    }),
  };

  assert.deepEqual(selectManagedIdentity('security-team', 'project-alpha', environment), {
    serviceAccount: accounts.exact,
    selector: 'security-team/project-alpha',
  });
  assert.equal(selectManagedIdentity('security-team', 'project-beta', environment)?.serviceAccount, accounts.organization);
  assert.equal(selectManagedIdentity('another-team', 'project-alpha', environment)?.serviceAccount, accounts.project);
  assert.equal(selectManagedIdentity('another-team', 'project-beta', environment)?.serviceAccount, accounts.fallback);
});

test('permite ADC cuando no existe una identidad configurada', () => {
  assert.equal(selectManagedIdentity('security-team', 'project-alpha', {}), undefined);
});

test('rechaza mapas y correos de cuenta de servicio inválidos', () => {
  assert.throws(
    () => selectManagedIdentity('security-team', 'project-alpha', { CINDER_GCP_SERVICE_ACCOUNT_MAP: '{' }),
    GCPConfigurationError,
  );
  assert.throws(
    () => selectManagedIdentity('security-team', 'project-alpha', {
      CINDER_GCP_SERVICE_ACCOUNT_MAP: JSON.stringify({ 'security-team/project-alpha': 'usuario@gmail.com' }),
    }),
    GCPConfigurationError,
  );
});

test('falla al inicio si se exige identidad sin configurar un mapa', () => {
  assert.throws(
    () => validateManagedIdentityConfiguration({ CINDER_GCP_REQUIRE_MANAGED_IDENTITY: 'true' }),
    GCPConfigurationError,
  );
  assert.deepEqual(validateManagedIdentityConfiguration({
    CINDER_GCP_REQUIRE_MANAGED_IDENTITY: 'true',
    CINDER_GCP_SERVICE_ACCOUNT_MAP: JSON.stringify({ '*': accounts.fallback }),
    CINDER_GCP_IMPERSONATION_LIFETIME_SECONDS: '1200',
  }), { required: true, selectorCount: 1 });
});

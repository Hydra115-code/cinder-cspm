import { v1 } from '@google-cloud/asset';
import { GoogleAuth, Impersonated } from 'google-auth-library';
import {
  asGCPConnectionError,
  CloudAssetConnector,
  GCPConfigurationError,
  type GCPConnector,
} from './cloudAsset';

const CLOUD_PLATFORM_SCOPE = 'https://www.googleapis.com/auth/cloud-platform';
const SERVICE_ACCOUNT_PATTERN = /^[a-z0-9][a-z0-9-]{4,28}[a-z0-9]@[a-z][a-z0-9-]{4,28}[a-z0-9]\.iam\.gserviceaccount\.com$/;

export interface ManagedIdentityEnvironment extends NodeJS.ProcessEnv {
  CINDER_GCP_SERVICE_ACCOUNT_MAP?: string;
  CINDER_GCP_REQUIRE_MANAGED_IDENTITY?: string;
  CINDER_GCP_IMPERSONATION_LIFETIME_SECONDS?: string;
}

interface ManagedIdentitySelection {
  serviceAccount: string;
  selector: string;
}

const parseServiceAccountMap = (raw: string | undefined): Record<string, string> => {
  if (!raw?.trim()) return {};
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new GCPConfigurationError('CINDER_GCP_SERVICE_ACCOUNT_MAP debe ser un objeto JSON válido.');
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new GCPConfigurationError('CINDER_GCP_SERVICE_ACCOUNT_MAP debe ser un objeto JSON.');
  }
  const entries = Object.entries(value as Record<string, unknown>);
  for (const [selector, serviceAccount] of entries) {
    if (!selector.trim() || typeof serviceAccount !== 'string' || !SERVICE_ACCOUNT_PATTERN.test(serviceAccount)) {
      throw new GCPConfigurationError(`Identidad administrada inválida para el selector ${selector || '(vacío)'}.`);
    }
  }
  return Object.fromEntries(entries) as Record<string, string>;
};

export const selectManagedIdentity = (
  organizationId: string | undefined,
  projectId: string,
  environment: ManagedIdentityEnvironment = process.env,
): ManagedIdentitySelection | undefined => {
  const identities = parseServiceAccountMap(environment.CINDER_GCP_SERVICE_ACCOUNT_MAP);
  const selectors = [
    ...(organizationId ? [`${organizationId}/${projectId}`, `${organizationId}/*`] : []),
    projectId,
    '*',
  ];
  const selector = selectors.find((candidate) => identities[candidate]);
  return selector ? { serviceAccount: identities[selector], selector } : undefined;
};

const getLifetime = (environment: ManagedIdentityEnvironment): number => {
  const lifetime = Number.parseInt(environment.CINDER_GCP_IMPERSONATION_LIFETIME_SECONDS ?? '900', 10);
  if (!Number.isInteger(lifetime) || lifetime < 600 || lifetime > 3600) {
    throw new GCPConfigurationError('CINDER_GCP_IMPERSONATION_LIFETIME_SECONDS debe estar entre 600 y 3600.');
  }
  return lifetime;
};

class DeferredManagedIdentityConnector implements GCPConnector {
  private connector?: Promise<CloudAssetConnector>;

  constructor(
    private readonly projectId: string,
    private readonly serviceAccount: string,
    private readonly environment: ManagedIdentityEnvironment,
  ) {}

  private resolve(): Promise<CloudAssetConnector> {
    this.connector ??= (async () => {
      const sourceClient = await new GoogleAuth({ scopes: [CLOUD_PLATFORM_SCOPE] }).getClient();
      const impersonatedClient = new Impersonated({
        sourceClient,
        targetPrincipal: this.serviceAccount,
        targetScopes: [CLOUD_PLATFORM_SCOPE],
        lifetime: getLifetime(this.environment),
      });
      const auth = new GoogleAuth({ authClient: impersonatedClient });
      const client = new v1.AssetServiceClient({ auth });
      return new CloudAssetConnector(client, {
        ...this.environment,
        GCP_PROJECT_ID: this.projectId,
        GCP_ASSET_SCOPE: `projects/${this.projectId}`,
      });
    })();
    return this.connector;
  }

  async discoverAssets(limit?: number) {
    try {
      return await (await this.resolve()).discoverAssets(limit);
    } catch (error) {
      throw error instanceof GCPConfigurationError ? error : asGCPConnectionError(error);
    }
  }

  async collectSecurityAssets() {
    try {
      return await (await this.resolve()).collectSecurityAssets();
    } catch (error) {
      throw error instanceof GCPConfigurationError ? error : asGCPConnectionError(error);
    }
  }

  async verifyConnection(limit?: number) {
    try {
      return await (await this.resolve()).verifyConnection(limit);
    } catch (error) {
      throw error instanceof GCPConfigurationError ? error : asGCPConnectionError(error);
    }
  }
}

export const createManagedIdentityConnector = (
  projectId: string,
  serviceAccount: string,
  environment: ManagedIdentityEnvironment = process.env,
): GCPConnector => new DeferredManagedIdentityConnector(projectId, serviceAccount, environment);

export const managedIdentityIsRequired = (environment: ManagedIdentityEnvironment = process.env): boolean =>
  environment.CINDER_GCP_REQUIRE_MANAGED_IDENTITY?.trim().toLowerCase() === 'true';

export const validateManagedIdentityConfiguration = (
  environment: ManagedIdentityEnvironment = process.env,
): { required: boolean; selectorCount: number } => {
  const identities = parseServiceAccountMap(environment.CINDER_GCP_SERVICE_ACCOUNT_MAP);
  getLifetime(environment);
  const required = managedIdentityIsRequired(environment);
  if (required && Object.keys(identities).length === 0) {
    throw new GCPConfigurationError('Se exige identidad administrada, pero CINDER_GCP_SERVICE_ACCOUNT_MAP está vacío.');
  }
  return { required, selectorCount: Object.keys(identities).length };
};

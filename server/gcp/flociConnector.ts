import type { GCPConnectionResult, GCPDiscoveredAsset } from '../../src/types/gcpConnection';
import {
  CloudAssetConnector,
  GCPConfigurationError,
  GCPConnectionError,
  type CollectedAsset,
  type CollectedIAMBinding,
  type GCPAssetDiscovery,
  type GCPConnector,
  type GCPSecurityCollection,
} from './cloudAsset';
import {
  createManagedIdentityConnector,
  managedIdentityIsRequired,
  selectManagedIdentity,
} from './managedIdentity';

const DEFAULT_ENDPOINT = 'http://127.0.0.1:4588';
const DEFAULT_PROJECT_ID = 'floci-local';
const SAMPLE_SIZE = 5;

interface JsonRecord {
  [key: string]: unknown;
}

type FetchLike = typeof fetch;

const asRecord = (value: unknown): JsonRecord | null =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as JsonRecord : null;

const asRecords = (value: unknown): JsonRecord[] =>
  Array.isArray(value) ? value.map(asRecord).filter((entry): entry is JsonRecord => entry !== null) : [];

const stringValue = (record: JsonRecord, key: string, fallback = ''): string =>
  typeof record[key] === 'string' ? record[key] as string : fallback;

const normalizeBindings = (value: unknown): CollectedIAMBinding[] => asRecords(value).map((binding) => ({
  role: stringValue(binding, 'role', 'role-no-informado'),
  members: Array.isArray(binding.members)
    ? binding.members.filter((member): member is string => typeof member === 'string')
    : [],
}));

const zoneFromScope = (scope: string): string => scope.split('/').filter(Boolean).at(-1) ?? 'global';

export class FlociGCPConnector implements GCPConnector {
  private readonly endpoint: string;
  private readonly projectId: string;
  private readonly scope: string;

  constructor(
    environment: NodeJS.ProcessEnv = process.env,
    private readonly fetchImpl: FetchLike = fetch,
  ) {
    this.endpoint = (environment.FLOCI_GCP_ENDPOINT?.trim() || DEFAULT_ENDPOINT).replace(/\/$/, '');
    this.projectId = environment.FLOCI_GCP_PROJECT_ID?.trim() || DEFAULT_PROJECT_ID;
    this.scope = `projects/${this.projectId}`;
    if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(this.endpoint)) {
      throw new GCPConfigurationError('FLOCI_GCP_ENDPOINT debe apuntar a localhost para impedir conexiones accidentales fuera del laboratorio.');
    }
  }

  private async request(path: string, init?: RequestInit): Promise<JsonRecord> {
    let response: Response;
    try {
      response = await this.fetchImpl(`${this.endpoint}${path}`, {
        ...init,
        headers: { Accept: 'application/json', ...init?.headers },
      });
    } catch {
      throw new GCPConnectionError(
        'Floci GCP no responde en el endpoint local. Ejecuta scripts/floci.sh start gcp.',
        'floci_unavailable',
        503,
      );
    }

    const text = await response.text();
    const body = text ? asRecord(JSON.parse(text)) : {};
    if (!response.ok) {
      const error = asRecord(body?.error);
      throw new GCPConnectionError(
        stringValue(error ?? {}, 'message', `Floci GCP respondió HTTP ${response.status}.`),
        'floci_request_failed',
        response.status,
      );
    }
    return body ?? {};
  }

  private async collectBuckets(): Promise<CollectedAsset[]> {
    const response = await this.request(`/storage/v1/b?project=${encodeURIComponent(this.projectId)}`);
    return Promise.all(asRecords(response.items).map(async (bucket) => {
      const name = stringValue(bucket, 'name');
      const policy = await this.request(`/storage/v1/b/${encodeURIComponent(name)}/iam`);
      return {
        name: `//storage.googleapis.com/${name}`,
        assetType: 'storage.googleapis.com/Bucket',
        location: stringValue(bucket, 'location', 'global'),
        resourceData: bucket,
        iamPolicy: { bindings: normalizeBindings(policy.bindings) },
      };
    }));
  }

  private async collectFirewalls(): Promise<CollectedAsset[]> {
    const response = await this.request(`/compute/v1/projects/${encodeURIComponent(this.projectId)}/global/firewalls`);
    return asRecords(response.items).map((firewall) => {
      const name = stringValue(firewall, 'name');
      return {
        name: `//compute.googleapis.com/projects/${this.projectId}/global/firewalls/${name}`,
        assetType: 'compute.googleapis.com/Firewall',
        location: 'global',
        resourceData: firewall,
        iamPolicy: null,
      };
    });
  }

  private async collectAggregated(path: 'disks' | 'instances', assetType: string): Promise<CollectedAsset[]> {
    const response = await this.request(`/compute/v1/projects/${encodeURIComponent(this.projectId)}/aggregated/${path}`);
    const scopedLists = asRecord(response.items) ?? {};
    const singularKey = path === 'disks' ? 'disks' : 'instances';
    const assets: CollectedAsset[] = [];
    for (const [scope, rawList] of Object.entries(scopedLists)) {
      const list = asRecord(rawList);
      for (const resource of asRecords(list?.[singularKey])) {
        const name = stringValue(resource, 'name');
        const location = zoneFromScope(scope);
        assets.push({
          name: `//compute.googleapis.com/projects/${this.projectId}/zones/${location}/${path}/${name}`,
          assetType,
          location,
          resourceData: resource,
          iamPolicy: null,
        });
      }
    }
    return assets;
  }

  private async collectServiceAccounts(): Promise<CollectedAsset[]> {
    const response = await this.request(`/v1/projects/${encodeURIComponent(this.projectId)}/serviceAccounts`);
    return asRecords(response.accounts).map((account) => {
      const email = stringValue(account, 'email', stringValue(account, 'uniqueId', 'service-account'));
      return {
        name: `//iam.googleapis.com/projects/${this.projectId}/serviceAccounts/${email}`,
        assetType: 'iam.googleapis.com/ServiceAccount',
        location: 'global',
        resourceData: account,
        iamPolicy: null,
      };
    });
  }

  private async collectProject(): Promise<CollectedAsset> {
    const policy = await this.request(`/v1/projects/${encodeURIComponent(this.projectId)}:getIamPolicy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    return {
      name: `//cloudresourcemanager.googleapis.com/projects/${this.projectId}`,
      assetType: 'cloudresourcemanager.googleapis.com/Project',
      location: 'global',
      resourceData: { projectId: this.projectId, emulator: 'floci-gcp' },
      iamPolicy: { bindings: normalizeBindings(policy.bindings) },
    };
  }

  async collectSecurityAssets(): Promise<GCPSecurityCollection> {
    await this.request('/_floci-gcp/health');
    const [buckets, firewalls, disks, instances, serviceAccounts, project] = await Promise.all([
      this.collectBuckets(),
      this.collectFirewalls(),
      this.collectAggregated('disks', 'compute.googleapis.com/Disk'),
      this.collectAggregated('instances', 'compute.googleapis.com/Instance'),
      this.collectServiceAccounts(),
      this.collectProject(),
    ]);
    return {
      projectId: this.projectId,
      scope: this.scope,
      assets: [...buckets, ...firewalls, ...disks, ...instances, ...serviceAccounts, project],
      collectedAt: new Date().toISOString(),
    };
  }

  async discoverAssets(limit = 200): Promise<GCPAssetDiscovery> {
    const collection = await this.collectSecurityAssets();
    const allAssets: GCPDiscoveredAsset[] = collection.assets.map((asset) => ({
      name: asset.name,
      displayName: asset.name.split('/').filter(Boolean).at(-1) ?? asset.name,
      assetType: asset.assetType,
      location: asset.location,
      state: 'ACTIVE',
    }));
    return {
      projectId: this.projectId,
      scope: this.scope,
      assets: allAssets.slice(0, limit),
      truncated: allAssets.length > limit,
      discoveredAt: collection.collectedAt,
      source: 'floci-gcp',
    };
  }

  async verifyConnection(limit = 200): Promise<GCPConnectionResult> {
    const discovery = await this.discoverAssets(limit);
    return {
      status: 'connected',
      provider: 'floci-gcp',
      projectId: discovery.projectId,
      scope: discovery.scope,
      discoveredAssets: discovery.assets.length,
      truncated: discovery.truncated,
      sampleAssets: discovery.assets.slice(0, SAMPLE_SIZE),
      checkedAt: discovery.discoveredAt,
    };
  }
}

export const createGCPConnector = (environment: NodeJS.ProcessEnv = process.env): GCPConnector =>
  environment.CINDER_GCP_CONNECTOR?.trim().toLowerCase() === 'floci'
    ? new FlociGCPConnector(environment)
    : new CloudAssetConnector(undefined, environment);

export const createGCPConnectorForProject = (
  projectId: string,
  environment: NodeJS.ProcessEnv = process.env,
  organizationId?: string,
): GCPConnector => {
  const projectEnvironment = {
    ...environment,
    GCP_PROJECT_ID: projectId,
    GCP_ASSET_SCOPE: `projects/${projectId}`,
    FLOCI_GCP_PROJECT_ID: projectId,
  };
  if (environment.CINDER_GCP_CONNECTOR?.trim().toLowerCase() === 'floci') {
    return new FlociGCPConnector(projectEnvironment);
  }
  const selection = selectManagedIdentity(organizationId, projectId, environment);
  if (selection) {
    return createManagedIdentityConnector(projectId, selection.serviceAccount, projectEnvironment);
  }
  if (managedIdentityIsRequired(environment)) {
    throw new GCPConfigurationError(`No existe una identidad administrada para ${organizationId ?? 'sin-organización'}/${projectId}.`);
  }
  return new CloudAssetConnector(undefined, projectEnvironment);
};

export const createProjectConnectorFactory = (
  environment: NodeJS.ProcessEnv = process.env,
): ((projectId: string, organizationId?: string) => GCPConnector) => {
  const connectors = new Map<string, GCPConnector>();
  return (projectId, organizationId) => {
    const key = `${organizationId ?? ''}/${projectId}`;
    const existing = connectors.get(key);
    if (existing) return existing;
    const connector = createGCPConnectorForProject(projectId, environment, organizationId);
    connectors.set(key, connector);
    return connector;
  };
};

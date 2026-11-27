import { v1 } from '@google-cloud/asset';
import type { GCPConnectionResult, GCPDiscoveredAsset } from '../../src/types/gcpConnection';

const PROJECT_ID_PATTERN = /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/;
const DEFAULT_DISCOVERY_LIMIT = 200;
const SAMPLE_SIZE = 5;

export interface GCPConfig {
  projectId: string;
  scope: string;
}

export interface GCPAssetDiscovery {
  projectId: string;
  scope: string;
  assets: GCPDiscoveredAsset[];
  truncated: boolean;
  discoveredAt: string;
  source?: 'google-cloud' | 'floci-gcp';
}

export interface GCPConnector {
  discoverAssets(limit?: number): Promise<GCPAssetDiscovery>;
  collectSecurityAssets(): Promise<GCPSecurityCollection>;
  verifyConnection(limit?: number): Promise<GCPConnectionResult>;
}

export interface CollectedIAMBinding {
  role: string;
  members: string[];
}

export interface CollectedAsset {
  name: string;
  assetType: string;
  location: string;
  resourceData: Record<string, unknown> | null;
  iamPolicy: { bindings: CollectedIAMBinding[] } | null;
}

export interface GCPSecurityCollection {
  projectId: string;
  scope: string;
  assets: CollectedAsset[];
  collectedAt: string;
}

interface ResourceSearchResult {
  name?: string | null;
  displayName?: string | null;
  assetType?: string | null;
  location?: string | null;
  state?: string | null;
}

export interface CloudAssetSearchClient {
  searchAllResourcesAsync(request: { scope: string }): AsyncIterable<ResourceSearchResult>;
}

interface AssetListResult {
  name?: string | null;
  assetType?: string | null;
  resource?: {
    location?: string | null;
    data?: unknown;
  } | null;
  iamPolicy?: {
    bindings?: Array<{
      role?: string | null;
      members?: string[] | null;
    }> | null;
  } | null;
}

export interface CloudAssetClient extends CloudAssetSearchClient {
  listAssetsAsync(request: {
    parent: string;
    assetTypes: string[];
    contentType: 'RESOURCE' | 'IAM_POLICY';
  }): AsyncIterable<AssetListResult>;
}

export const SECURITY_ASSET_TYPES = [
  'storage.googleapis.com/Bucket',
  'compute.googleapis.com/Instance',
  'compute.googleapis.com/Disk',
  'compute.googleapis.com/Firewall',
  'iam.googleapis.com/ServiceAccount',
  'cloudresourcemanager.googleapis.com/Project',
] as const;

export class GCPConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GCPConfigurationError';
  }
}

export class GCPConnectionError extends Error {
  constructor(
    message: string,
    readonly publicCode: string,
    readonly httpStatus: number,
  ) {
    super(message);
    this.name = 'GCPConnectionError';
  }
}

export const getGCPConfig = (environment: NodeJS.ProcessEnv = process.env): GCPConfig => {
  const projectId = environment.GCP_PROJECT_ID?.trim() ?? '';
  const scope = environment.GCP_ASSET_SCOPE?.trim() || `projects/${projectId}`;

  if (!PROJECT_ID_PATTERN.test(projectId)) {
    throw new GCPConfigurationError('GCP_PROJECT_ID no está configurado con un Project ID válido.');
  }
  if (scope !== `projects/${projectId}`) {
    throw new GCPConfigurationError('GCP_ASSET_SCOPE debe coincidir con projects/GCP_PROJECT_ID.');
  }

  return { projectId, scope };
};

const normalizeAsset = (asset: ResourceSearchResult): GCPDiscoveredAsset => {
  const name = asset.name?.trim() || 'recurso-sin-nombre';
  const fallbackDisplayName = name.split('/').filter(Boolean).at(-1) ?? name;

  return {
    name,
    displayName: asset.displayName?.trim() || fallbackDisplayName,
    assetType: asset.assetType?.trim() || 'Tipo no informado',
    location: asset.location?.trim() || 'global',
    state: asset.state?.trim() || 'STATE_UNSPECIFIED',
  };
};

const decodeProtobufValue = (value: unknown): unknown => {
  if (value === null || value === undefined || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(decodeProtobufValue);

  const object = value as Record<string, unknown>;
  if ('nullValue' in object) return null;
  if ('stringValue' in object) return object.stringValue;
  if ('numberValue' in object) return object.numberValue;
  if ('boolValue' in object) return object.boolValue;
  if ('structValue' in object) return decodeProtobufValue(object.structValue);
  if ('listValue' in object) {
    const listValue = object.listValue as { values?: unknown[] } | null;
    return (listValue?.values ?? []).map(decodeProtobufValue);
  }
  if ('fields' in object) {
    const fields = object.fields as Record<string, unknown> | null;
    return Object.fromEntries(Object.entries(fields ?? {}).map(([key, entry]) => [key, decodeProtobufValue(entry)]));
  }

  return Object.fromEntries(Object.entries(object).map(([key, entry]) => [key, decodeProtobufValue(entry)]));
};

const normalizeResourceData = (value: unknown): Record<string, unknown> | null => {
  const decoded = decodeProtobufValue(value);
  return decoded && typeof decoded === 'object' && !Array.isArray(decoded)
    ? decoded as Record<string, unknown>
    : null;
};

export const asGCPConnectionError = (error: unknown): GCPConnectionError => {
  const candidate = error as { code?: number | string; message?: string };
  const code = String(candidate?.code ?? '');
  const message = candidate?.message ?? '';

  if (code === '16' || /default credentials|unauthenticated|could not load/i.test(message)) {
    return new GCPConnectionError(
      'No se encontraron credenciales ADC en la máquina donde se ejecuta el backend.',
      'authentication_required',
      401,
    );
  }
  if (code === '7' || /permission denied|permission_denied/i.test(message)) {
    return new GCPConnectionError(
      'La identidad autenticada no tiene permisos suficientes para consultar Cloud Asset Inventory.',
      'permission_denied',
      403,
    );
  }
  if (code === '5' || /not found/i.test(message)) {
    return new GCPConnectionError(
      'El proyecto configurado no existe o no es visible para la identidad autenticada.',
      'project_not_found',
      404,
    );
  }
  if (code === '3' || /invalid argument/i.test(message)) {
    return new GCPConnectionError(
      'Google Cloud rechazó el Project ID o el alcance configurado.',
      'invalid_scope',
      400,
    );
  }

  return new GCPConnectionError(
    'Cloud Asset Inventory no respondió correctamente. Revisa que la API esté habilitada y vuelve a intentarlo.',
    'gcp_unavailable',
    503,
  );
};

export class CloudAssetConnector {
  constructor(
    private readonly client: CloudAssetSearchClient | CloudAssetClient = new v1.AssetServiceClient() as unknown as CloudAssetClient,
    private readonly environment: NodeJS.ProcessEnv = process.env,
  ) {}

  async discoverAssets(limit = DEFAULT_DISCOVERY_LIMIT): Promise<GCPAssetDiscovery> {
    const config = getGCPConfig(this.environment);
    const assets: GCPDiscoveredAsset[] = [];
    let truncated = false;

    try {
      for await (const asset of this.client.searchAllResourcesAsync({ scope: config.scope })) {
        if (assets.length >= limit) {
          truncated = true;
          break;
        }
        assets.push(normalizeAsset(asset));
      }
    } catch (error) {
      throw asGCPConnectionError(error);
    }

    return {
      projectId: config.projectId,
      scope: config.scope,
      assets,
      truncated,
      discoveredAt: new Date().toISOString(),
      source: 'google-cloud',
    };
  }

  async collectSecurityAssets(): Promise<GCPSecurityCollection> {
    const config = getGCPConfig(this.environment);
    if (!('listAssetsAsync' in this.client)) {
      throw new GCPConfigurationError('El cliente de Cloud Asset Inventory no permite recolectar configuración de seguridad.');
    }

    const assets = new Map<string, CollectedAsset>();
    const getOrCreate = (asset: AssetListResult): CollectedAsset => {
      const name = asset.name?.trim() || 'recurso-sin-nombre';
      const assetType = asset.assetType?.trim() || 'Tipo no informado';
      const key = `${assetType}:${name}`;
      const current = assets.get(key) ?? {
        name,
        assetType,
        location: 'global',
        resourceData: null,
        iamPolicy: null,
      };
      assets.set(key, current);
      return current;
    };

    try {
      for await (const asset of this.client.listAssetsAsync({
        parent: config.scope,
        assetTypes: [...SECURITY_ASSET_TYPES],
        contentType: 'RESOURCE',
      })) {
        const normalized = getOrCreate(asset);
        normalized.location = asset.resource?.location?.trim() || normalized.location;
        normalized.resourceData = normalizeResourceData(asset.resource?.data);
      }

      for await (const asset of this.client.listAssetsAsync({
        parent: config.scope,
        assetTypes: [...SECURITY_ASSET_TYPES],
        contentType: 'IAM_POLICY',
      })) {
        const normalized = getOrCreate(asset);
        normalized.iamPolicy = {
          bindings: (asset.iamPolicy?.bindings ?? []).map((binding) => ({
            role: binding.role?.trim() || 'role-no-informado',
            members: [...(binding.members ?? [])],
          })),
        };
      }
    } catch (error) {
      throw asGCPConnectionError(error);
    }

    return {
      projectId: config.projectId,
      scope: config.scope,
      assets: [...assets.values()],
      collectedAt: new Date().toISOString(),
    };
  }

  async verifyConnection(limit = DEFAULT_DISCOVERY_LIMIT): Promise<GCPConnectionResult> {
    const discovery = await this.discoverAssets(limit);

    return {
      status: 'connected',
      provider: 'google-cloud',
      projectId: discovery.projectId,
      scope: discovery.scope,
      discoveredAssets: discovery.assets.length,
      truncated: discovery.truncated,
      sampleAssets: discovery.assets.slice(0, SAMPLE_SIZE),
      checkedAt: discovery.discoveredAt,
    };
  }
}

export interface GCPDiscoveredAsset {
  name: string;
  displayName: string;
  assetType: string;
  location: string;
  state: string;
}

export interface GCPConnectionResult {
  status: 'connected';
  provider: 'google-cloud' | 'floci-gcp';
  projectId: string;
  scope: string;
  discoveredAssets: number;
  truncated: boolean;
  sampleAssets: GCPDiscoveredAsset[];
  checkedAt: string;
}

export interface GCPConnectionError {
  error: string;
  message: string;
}

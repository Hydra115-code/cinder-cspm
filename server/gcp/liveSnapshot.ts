import type { CSPMDataSnapshot } from '../../src/services/cspmDataSource';
import { RESEARCH_PROTOCOL_METADATA } from '../../src/data/mockData';
import type {
  Finding,
  GCPService,
  MonitoredResource,
  SecurityNotification,
  ServiceDistribution,
} from '../../src/types/cspm';
import type { GCPDiscoveredAsset } from '../../src/types/gcpConnection';
import type { GCPAssetDiscovery } from './cloudAsset';
import { toCISRequirements, type DetectionResult } from '../detection/engine';

const SUPPORTED_ASSET_TYPES: Record<string, GCPService> = {
  'storage.googleapis.com/Bucket': 'Cloud Storage',
  'compute.googleapis.com/Instance': 'Compute Engine',
  'compute.googleapis.com/Disk': 'Compute Engine',
  'compute.googleapis.com/Firewall': 'Compute Engine',
  'iam.googleapis.com/ServiceAccount': 'IAM & Service Accounts',
  'iam.googleapis.com/Role': 'IAM & Service Accounts',
};

const SERVICE_COLORS: Record<GCPService, string> = {
  'Cloud Storage': '#60a5fa',
  'IAM & Service Accounts': '#fbbf24',
  'Google Kubernetes Engine': '#818cf8',
  'Cloud SQL': '#a78bfa',
  'Compute Engine': '#34d399',
  'Cloud Logging': '#94a3b8',
  'BigQuery': '#38bdf8',
  'Cloud KMS': '#fb7185',
};

const EVALUATED_RESOURCE_TYPES = new Set([
  'storage.googleapis.com/Bucket',
  'compute.googleapis.com/Disk',
  'compute.googleapis.com/Firewall',
]);

const toMonitoredResource = (asset: GCPDiscoveredAsset, discoveredAt: string, detection?: DetectionResult): MonitoredResource | null => {
  const service = SUPPORTED_ASSET_TYPES[asset.assetType];
  if (!service) return null;

  const resourceFindings = detection?.findings.filter((finding) => finding.targetResource === asset.name) ?? [];
  const hasCriticalOrHigh = resourceFindings.some((finding) => finding.severity === 'CRITICAL' || finding.severity === 'HIGH');

  return {
    id: asset.name,
    name: asset.displayName,
    type: asset.assetType,
    service,
    region: asset.location,
    findingsCount: resourceFindings.length,
    criticalCount: resourceFindings.filter((finding) => finding.severity === 'CRITICAL').length,
    status: resourceFindings.length > 0
      ? hasCriticalOrHigh ? 'EXPOSED' : 'DRIFT_DETECTED'
      : detection && EVALUATED_RESOURCE_TYPES.has(asset.assetType) ? 'COMPLIANT' : 'NOT_EVALUATED',
    lastScanned: discoveredAt,
  };
};

const createServiceDistributions = (resources: MonitoredResource[]): ServiceDistribution[] => {
  const counts = new Map<GCPService, number>();
  for (const resource of resources) counts.set(resource.service, (counts.get(resource.service) ?? 0) + 1);

  return [...counts.entries()].map(([service, count]) => ({
    service,
    count,
    percentage: resources.length === 0 ? 0 : Math.round((count / resources.length) * 100),
    color: SERVICE_COLORS[service],
  }));
};

const createNotifications = (findings: Finding[], scanId: string): SecurityNotification[] =>
  findings
    .filter((finding) => finding.severity === 'CRITICAL' || finding.severity === 'HIGH')
    .map((finding) => ({
      id: `notification-${finding.id}`,
      findingId: finding.id,
      scanId,
      title: finding.title,
      description: finding.description,
      resource: finding.targetResource,
      severity: finding.severity,
      timestamp: finding.detectedAt,
      isRead: false,
      category: finding.severity === 'CRITICAL'
        ? 'CRITICAL_RISK'
        : finding.service === 'IAM & Service Accounts' ? 'IAM_EXPOSURE' : 'POLICY_DRIFT',
      ruleCode: finding.ruleId,
    }));

export const createLiveSnapshot = (discovery: GCPAssetDiscovery, detection?: DetectionResult): CSPMDataSnapshot => {
  const resources = discovery.assets
    .map((asset) => toMonitoredResource(asset, discovery.discoveredAt, detection))
    .filter((resource): resource is MonitoredResource => resource !== null);
  const findings = detection?.findings ?? [];
  const activeFindings = findings.filter((finding) => finding.status !== 'RESOLVED');
  const completedAt = detection?.evaluatedAt ?? discovery.discoveredAt;
  const applicableControls = detection?.controls.filter((control) => control.targetCount > 0) ?? [];
  const compliantControls = applicableControls.filter((control) => control.findingCount === 0);
  const postureScore = applicableControls.length > 0
    ? Math.round((compliantControls.length / applicableControls.length) * 100)
    : 0;
  const isFloci = discovery.source === 'floci-gcp';
  const scanId = `${detection ? 'assessment' : 'discovery'}-${Date.parse(completedAt)}`;

  return {
    schemaVersion: 1,
    generatedAt: completedAt,
    projects: [{
      id: discovery.projectId,
      name: discovery.projectId,
      org: isFloci ? 'Floci GCP · laboratorio local desechable' : 'Google Cloud · conexión de sólo lectura',
      environment: 'staging',
      resourceCount: resources.length,
      postureScore,
      postureStatus: detection ? 'EVALUATED' : 'NOT_EVALUATED',
      activeFindings: activeFindings.length,
      criticalFindings: activeFindings.filter((finding) => finding.severity === 'CRITICAL').length,
    }],
    resources,
    findings,
    scans: [{
      id: scanId,
      name: detection ? 'Evaluación de configuración GCP' : 'Descubrimiento de recursos GCP',
      trigger: isFloci
        ? detection ? 'APIs emuladas por Floci + motor de reglas' : 'APIs emuladas por Floci'
        : detection ? 'Cloud Asset Inventory + motor de reglas' : 'Cloud Asset Inventory',
      targetScope: discovery.scope,
      assetsEvaluated: detection?.assetCount ?? resources.length,
      totalAssets: detection?.assetCount ?? resources.length,
      findingsDelta: detection
        ? { newFindings: findings.length, text: `${detection.ruleCount} reglas deterministas ejecutadas` }
        : { text: isFloci ? 'Inventario local descubierto; evaluación de políticas pendiente' : 'Inventario real descubierto; evaluación de políticas pendiente' },
      duration: detection ? `${detection.durationMs} ms` : '—',
      status: 'COMPLETED',
      completedAt,
    }],
    notifications: createNotifications(findings, scanId),
    serviceDistributions: createServiceDistributions(resources),
    trendHistory: [],
    cisBenchmarks: detection ? toCISRequirements(detection) : [],
    researchProtocol: RESEARCH_PROTOCOL_METADATA,
  };
};

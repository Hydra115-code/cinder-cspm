export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type FindingStatus = 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'SUPPRESSED';

export type GCPService = 
  | 'Cloud Storage' 
  | 'IAM & Service Accounts' 
  | 'Google Kubernetes Engine' 
  | 'Cloud SQL' 
  | 'Compute Engine' 
  | 'Cloud Logging' 
  | 'BigQuery'
  | 'Cloud KMS';

export interface Finding {
  id: string;
  ruleId: string;
  title: string;
  severity: Severity;
  service: GCPService;
  targetResource: string;
  project: string;
  assignedLead: string;
  complianceTag: string;
  cisSection: string;
  status: FindingStatus;
  description: string;
  threatVector: string;
  rawJsonContext: string;
  remediationRecipes: {
    gcloudCli: string;
    terraformHcl: string;
    explanation: string;
  };
  quickRemediationLabel: string;
  autoRemediable: boolean;
  detectedAt: string;
  firstFlagged: string;
}

export interface ScanExecution {
  id: string;
  name: string;
  trigger: string;
  targetScope: string;
  assetsEvaluated: number;
  totalAssets: number;
  findingsDelta: {
    resolved?: number;
    newFindings?: number;
    criticals?: number;
    text?: string;
  };
  duration: string;
  status: 'RUNNING' | 'COMPLETED' | 'WARNING' | 'FAILED';
  completedAt: string;
  errorMessage?: string;
}

export interface GCPProject {
  id: string;
  name: string;
  org: string;
  environment: 'production' | 'staging' | 'multi-project';
  resourceCount: number;
  postureScore: number;
  postureStatus: 'EVALUATED' | 'NOT_EVALUATED';
  activeFindings: number;
  criticalFindings: number;
}

export interface MonitoredResource {
  id: string;
  name: string;
  type: string;
  service: GCPService;
  region: string;
  findingsCount: number;
  criticalCount: number;
  status: 'COMPLIANT' | 'DRIFT_DETECTED' | 'EXPOSED' | 'NOT_EVALUATED';
  lastScanned: string;
}

export interface ServiceDistribution {
  service: GCPService;
  count: number;
  percentage: number;
  color: string;
}

export interface TrendPoint {
  date: string;
  label: string;
  totalFindings: number;
  resolvedDelta: number;
  criticals: number;
}

export interface CISRequirement {
  id: string;
  code: string;
  title: string;
  level: 'Level 1' | 'Level 2';
  service: GCPService;
  status: 'COMPLIANT' | 'NON_COMPLIANT' | 'PARTIAL';
  findingsCount: number;
  description: string;
}

export interface SecurityNotification {
  id: string;
  findingId?: string;
  scanId: string;
  title: string;
  description: string;
  resource: string;
  severity: Severity;
  timestamp: string;
  isRead: boolean;
  category: 'CRITICAL_RISK' | 'IAM_EXPOSURE' | 'SCAN_COMPLETED' | 'POLICY_DRIFT';
  ruleCode: string;
}

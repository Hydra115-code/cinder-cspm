import { createHash } from 'node:crypto';
import type { CISRequirement, Finding, GCPService, Severity } from '../../src/types/cspm';
import type { CollectedAsset, GCPSecurityCollection } from '../gcp/cloudAsset';
import {
  getEffectiveRuleCatalog,
  type DetectionRuleId,
  type DetectionRuleMetadata,
  type RuleSelectionEnvironment,
} from './ruleCatalog';

const BUCKET = 'storage.googleapis.com/Bucket';
const FIREWALL = 'compute.googleapis.com/Firewall';
const DISK = 'compute.googleapis.com/Disk';
const PROJECT = 'cloudresourcemanager.googleapis.com/Project';
const PUBLIC_MEMBERS = new Set(['allUsers', 'allAuthenticatedUsers']);
const PRIMITIVE_ROLES = new Set(['roles/owner', 'roles/editor']);

export interface DetectionControlResult {
  id: string;
  code: string;
  title: string;
  level: 'Level 1' | 'Level 2';
  service: GCPService;
  description: string;
  targetCount: number;
  findingCount: number;
}

export interface DetectionResult {
  projectId: string;
  evaluatedAt: string;
  durationMs: number;
  ruleCount: number;
  assetCount: number;
  findings: Finding[];
  controls: DetectionControlResult[];
  executedRuleIds: DetectionRuleId[];
  skippedRuleIds: DetectionRuleId[];
}

export interface DetectionOptions {
  environment?: RuleSelectionEnvironment;
}

const getValue = (object: Record<string, unknown> | null, ...keys: string[]): unknown => {
  if (!object) return undefined;
  for (const key of keys) {
    if (key in object) return object[key];
  }
  return undefined;
};

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;

const asRecords = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.map(asRecord).filter((entry): entry is Record<string, unknown> => entry !== null) : [];

const asStrings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [];

const shortName = (asset: CollectedAsset): string => asset.name.split('/').filter(Boolean).at(-1) ?? asset.name;

const stableFindingId = (ruleId: string, assetName: string, evidence: string): string =>
  `fnd-${createHash('sha256').update(`${ruleId}:${assetName}:${evidence}`).digest('hex').slice(0, 16)}`;

const safeJson = (value: unknown): string => JSON.stringify(value, null, 2);

interface FindingInput {
  ruleId: string;
  title: string;
  severity: Severity;
  service: GCPService;
  asset: CollectedAsset;
  projectId: string;
  complianceTag: string;
  cisSection: string;
  description: string;
  threatVector: string;
  evidence: unknown;
  evidenceKey: string;
  gcloudCli: string;
  terraformHcl: string;
  explanation: string;
  quickRemediationLabel: string;
  detectedAt: string;
}

const createFinding = (input: FindingInput): Finding => ({
  id: stableFindingId(input.ruleId, input.asset.name, input.evidenceKey),
  ruleId: input.ruleId,
  title: input.title,
  severity: input.severity,
  service: input.service,
  targetResource: input.asset.name,
  project: input.projectId,
  assignedLead: 'Sin asignar',
  complianceTag: input.complianceTag,
  cisSection: input.cisSection,
  status: 'OPEN',
  description: input.description,
  threatVector: input.threatVector,
  rawJsonContext: safeJson(input.evidence),
  remediationRecipes: {
    gcloudCli: input.gcloudCli,
    terraformHcl: input.terraformHcl,
    explanation: input.explanation,
  },
  quickRemediationLabel: input.quickRemediationLabel,
  autoRemediable: false,
  detectedAt: input.detectedAt,
  firstFlagged: `${input.detectedAt} · evaluación real`,
});

const evaluatePublicBuckets = (collection: GCPSecurityCollection, evaluatedAt: string): Finding[] => {
  const findings: Finding[] = [];
  for (const asset of collection.assets.filter((candidate) => candidate.assetType === BUCKET)) {
    for (const binding of asset.iamPolicy?.bindings ?? []) {
      const publicMembers = binding.members.filter((member) => PUBLIC_MEMBERS.has(member));
      if (publicMembers.length === 0) continue;
      findings.push(createFinding({
        ruleId: 'GCP-STORAGE-002',
        title: 'Bucket accesible públicamente mediante IAM',
        severity: 'CRITICAL',
        service: 'Cloud Storage',
        asset,
        projectId: collection.projectId,
        complianceTag: 'CIS GCP 5.1',
        cisSection: '5.1 Cloud Storage',
        description: `El bucket ${shortName(asset)} concede ${binding.role} a ${publicMembers.join(', ')}.`,
        threatVector: 'Permite que identidades no autenticadas o cualquier cuenta de Google accedan al bucket según el rol concedido.',
        evidence: { role: binding.role, members: publicMembers },
        evidenceKey: `${binding.role}:${publicMembers.sort().join(',')}`,
        gcloudCli: `gcloud storage buckets remove-iam-policy-binding gs://${shortName(asset)} --member="${publicMembers[0]}" --role="${binding.role}"`,
        terraformHcl: '# Elimina allUsers/allAuthenticatedUsers de los bindings IAM del bucket y conserva sólo miembros autorizados.',
        explanation: 'Retira el principal público después de validar que el contenido no depende de exposición anónima.',
        quickRemediationLabel: 'Retirar acceso público',
        detectedAt: evaluatedAt,
      }));
    }
  }
  return findings;
};

const allowedProtocol = (entry: Record<string, unknown>): string =>
  String(getValue(entry, 'IPProtocol', 'ipProtocol', 'protocol') ?? '').toLowerCase();

const evaluatePublicAdminPorts = (collection: GCPSecurityCollection, evaluatedAt: string): Finding[] => {
  const findings: Finding[] = [];
  for (const asset of collection.assets.filter((candidate) => candidate.assetType === FIREWALL)) {
    const sourceRanges = asStrings(getValue(asset.resourceData, 'sourceRanges', 'source_ranges'));
    const publicRanges = sourceRanges.filter((range) => range === '0.0.0.0/0' || range === '::/0');
    if (publicRanges.length === 0) continue;

    const riskyPorts = new Set<string>();
    for (const allowed of asRecords(getValue(asset.resourceData, 'allowed'))) {
      const protocol = allowedProtocol(allowed);
      if (protocol !== 'tcp' && protocol !== 'all') continue;
      const ports = asStrings(getValue(allowed, 'ports'));
      if (ports.length === 0 || protocol === 'all') {
        riskyPorts.add('22');
        riskyPorts.add('3389');
        continue;
      }
      for (const port of ['22', '3389']) {
        if (ports.some((candidate) => candidate === port || candidate.split('-').map(Number).length === 2 && Number(candidate.split('-')[0]) <= Number(port) && Number(candidate.split('-')[1]) >= Number(port))) {
          riskyPorts.add(port);
        }
      }
    }
    if (riskyPorts.size === 0) continue;

    const ports = [...riskyPorts].sort();
    findings.push(createFinding({
      ruleId: 'GCP-FIREWALL-001',
      title: `Firewall permite ${ports.includes('22') ? 'SSH' : 'RDP'} desde Internet`,
      severity: 'HIGH',
      service: 'Compute Engine',
      asset,
      projectId: collection.projectId,
      complianceTag: 'CIS GCP 3.6',
      cisSection: '3.6 Reglas de firewall',
      description: `La regla ${shortName(asset)} permite TCP/${ports.join(',')} desde ${publicRanges.join(', ')}.`,
      threatVector: 'Expone servicios administrativos a exploración, fuerza bruta y explotación remota desde Internet.',
      evidence: { sourceRanges: publicRanges, administrativePorts: ports, allowed: getValue(asset.resourceData, 'allowed') },
      evidenceKey: `${publicRanges.sort().join(',')}:${ports.join(',')}`,
      gcloudCli: `gcloud compute firewall-rules update ${shortName(asset)} --source-ranges=<CIDR_ADMINISTRATIVO_AUTORIZADO>`,
      terraformHcl: '# Sustituye 0.0.0.0/0 y ::/0 por rangos administrativos autorizados o utiliza IAP.',
      explanation: 'Restringe el origen antes de aplicar el cambio para evitar perder acceso administrativo.',
      quickRemediationLabel: 'Restringir origen',
      detectedAt: evaluatedAt,
    }));
  }
  return findings;
};

const DATABASE_PORTS = ['1433', '3306', '5432', '6379', '27017'] as const;

const evaluatePublicDatabasePorts = (collection: GCPSecurityCollection, evaluatedAt: string): Finding[] => {
  const findings: Finding[] = [];
  for (const asset of collection.assets.filter((candidate) => candidate.assetType === FIREWALL)) {
    const sourceRanges = asStrings(getValue(asset.resourceData, 'sourceRanges', 'source_ranges'));
    const publicRanges = sourceRanges.filter((range) => range === '0.0.0.0/0' || range === '::/0');
    if (publicRanges.length === 0) continue;

    const exposedPorts = new Set<string>();
    for (const allowed of asRecords(getValue(asset.resourceData, 'allowed'))) {
      const protocol = allowedProtocol(allowed);
      if (protocol !== 'tcp' && protocol !== 'all') continue;
      const ports = asStrings(getValue(allowed, 'ports'));
      if (ports.length === 0 || protocol === 'all') {
        DATABASE_PORTS.forEach((port) => exposedPorts.add(port));
        continue;
      }
      for (const port of DATABASE_PORTS) {
        if (ports.some((candidate) => {
          if (candidate === port) return true;
          const [start, end] = candidate.split('-').map(Number);
          return Number.isFinite(start) && Number.isFinite(end) && start <= Number(port) && end >= Number(port);
        })) exposedPorts.add(port);
      }
    }
    if (exposedPorts.size === 0) continue;

    const ports = [...exposedPorts].sort((left, right) => Number(left) - Number(right));
    findings.push(createFinding({
      ruleId: 'GCP-FIREWALL-002',
      title: 'Firewall expone puertos de bases de datos a Internet',
      severity: 'HIGH',
      service: 'Compute Engine',
      asset,
      projectId: collection.projectId,
      complianceTag: 'Cinder NET 1.1',
      cisSection: 'Exposición de servicios de datos',
      description: `La regla ${shortName(asset)} permite TCP/${ports.join(',')} desde ${publicRanges.join(', ')}.`,
      threatVector: 'Expone servicios de datos a exploración, ataques de autenticación y explotación remota desde Internet.',
      evidence: { sourceRanges: publicRanges, databasePorts: ports, allowed: getValue(asset.resourceData, 'allowed') },
      evidenceKey: `${publicRanges.sort().join(',')}:${ports.join(',')}`,
      gcloudCli: `gcloud compute firewall-rules update ${shortName(asset)} --source-ranges=<CIDR_APLICACION_AUTORIZADO>`,
      terraformHcl: '# Sustituye los rangos públicos por redes privadas o rangos de aplicaciones autorizadas.',
      explanation: 'Confirma las dependencias de la aplicación y restringe el acceso antes de retirar el rango público.',
      quickRemediationLabel: 'Restringir acceso a base de datos',
      detectedAt: evaluatedAt,
    }));
  }
  return findings;
};

const evaluatePrimitiveServiceAccountRoles = (collection: GCPSecurityCollection, evaluatedAt: string): Finding[] => {
  const findings: Finding[] = [];
  for (const asset of collection.assets.filter((candidate) => candidate.assetType === PROJECT)) {
    for (const binding of asset.iamPolicy?.bindings ?? []) {
      if (!PRIMITIVE_ROLES.has(binding.role)) continue;
      for (const member of binding.members.filter((candidate) => candidate.startsWith('serviceAccount:'))) {
        findings.push(createFinding({
          ruleId: 'GCP-IAM-009',
          title: `Cuenta de servicio con rol primitivo ${binding.role.split('/').at(-1)}`,
          severity: 'HIGH',
          service: 'IAM & Service Accounts',
          asset,
          projectId: collection.projectId,
          complianceTag: 'CIS GCP 1.4',
          cisSection: '1.4 Identidades y acceso',
          description: `${member} tiene ${binding.role} a nivel del proyecto ${collection.projectId}.`,
          threatVector: 'Una credencial comprometida heredaría permisos amplios sobre servicios y recursos del proyecto.',
          evidence: { role: binding.role, member, scope: collection.scope },
          evidenceKey: `${binding.role}:${member}`,
          gcloudCli: `gcloud projects remove-iam-policy-binding ${collection.projectId} --member="${member}" --role="${binding.role}"`,
          terraformHcl: '# Sustituye el rol primitivo por roles predefinidos de mínimo privilegio en la política IAM del proyecto.',
          explanation: 'Primero identifica los permisos que usa la carga, concede roles mínimos y después retira el rol primitivo.',
          quickRemediationLabel: 'Aplicar mínimo privilegio',
          detectedAt: evaluatedAt,
        }));
      }
    }
  }
  return findings;
};

const evaluateDiskCmek = (collection: GCPSecurityCollection, evaluatedAt: string): Finding[] => {
  const findings: Finding[] = [];
  for (const asset of collection.assets.filter((candidate) => candidate.assetType === DISK)) {
    const encryptionKey = asRecord(getValue(asset.resourceData, 'diskEncryptionKey', 'disk_encryption_key'));
    const kmsKeyName = getValue(encryptionKey, 'kmsKeyName', 'kmsKeySelfLink', 'kms_key_name');
    if (typeof kmsKeyName === 'string' && kmsKeyName.trim()) continue;
    findings.push(createFinding({
      ruleId: 'GCP-DISK-004',
      title: 'Disco persistente sin clave administrada por el cliente',
      severity: 'MEDIUM',
      service: 'Compute Engine',
      asset,
      projectId: collection.projectId,
      complianceTag: 'Control académico CMEK',
      cisSection: 'Cifrado de discos persistentes',
      description: `El disco ${shortName(asset)} no declara una clave Cloud KMS administrada por el cliente.`,
      threatVector: 'La organización no puede controlar directamente la rotación, revocación y auditoría de la clave del disco.',
      evidence: { name: shortName(asset), diskEncryptionKey: encryptionKey },
      evidenceKey: 'cmek-missing',
      gcloudCli: '# Crea un disco nuevo con --kms-key y migra los datos mediante snapshot; no modifiques el disco en sitio.',
      terraformHcl: 'disk_encryption_key {\n  kms_key_self_link = google_kms_crypto_key.disk.id\n}',
      explanation: 'CMEK es un control adicional, no un fallo del cifrado por defecto de Google. Valida que aplique a la clasificación de datos antes de migrar.',
      quickRemediationLabel: 'Evaluar migración a CMEK',
      detectedAt: evaluatedAt,
    }));
  }
  return findings;
};

const RULE_EVALUATORS: Record<DetectionRuleId, (collection: GCPSecurityCollection, evaluatedAt: string) => Finding[]> = {
  'GCP-STORAGE-002': evaluatePublicBuckets,
  'GCP-FIREWALL-001': evaluatePublicAdminPorts,
  'GCP-FIREWALL-002': evaluatePublicDatabasePorts,
  'GCP-IAM-009': evaluatePrimitiveServiceAccountRoles,
  'GCP-DISK-004': evaluateDiskCmek,
};

const toControlResult = (
  rule: DetectionRuleMetadata,
  collection: GCPSecurityCollection,
  findings: Finding[],
): DetectionControlResult => ({
  id: rule.control.id,
  code: rule.control.code,
  title: rule.control.title,
  level: rule.control.level,
  service: rule.service,
  description: rule.control.description,
  targetCount: collection.assets.filter((asset) => rule.assetTypes.includes(asset.assetType)).length,
  findingCount: findings.filter((finding) => finding.ruleId === rule.id).length,
});

export const runDetection = (collection: GCPSecurityCollection, options: DetectionOptions = {}): DetectionResult => {
  const startedAt = performance.now();
  const evaluatedAt = collection.collectedAt || new Date().toISOString();
  const catalog = getEffectiveRuleCatalog(options.environment);
  const enabledRules = catalog.filter((rule) => rule.enabled);
  const findings = enabledRules.flatMap((rule) => RULE_EVALUATORS[rule.id](collection, evaluatedAt));
  const controls = enabledRules.map((rule) => toControlResult(rule, collection, findings));

  return {
    projectId: collection.projectId,
    evaluatedAt,
    durationMs: Math.max(0, Math.round(performance.now() - startedAt)),
    ruleCount: enabledRules.length,
    assetCount: collection.assets.length,
    findings,
    controls,
    executedRuleIds: enabledRules.map((rule) => rule.id),
    skippedRuleIds: catalog.filter((rule) => !rule.enabled).map((rule) => rule.id),
  };
};

export const toCISRequirements = (result: DetectionResult): CISRequirement[] => result.controls.map((control) => ({
  id: control.id,
  code: control.code,
  title: control.title,
  level: control.level,
  service: control.service,
  status: control.findingCount > 0 ? 'NON_COMPLIANT' : control.targetCount > 0 ? 'COMPLIANT' : 'PARTIAL',
  findingsCount: control.findingCount,
  description: control.targetCount > 0
    ? `${control.description} Se evaluaron ${control.targetCount} objetivo(s).`
    : `${control.description} No se encontraron recursos aplicables en el alcance.`,
}));

import type { GCPService, Severity } from '../../src/types/cspm';

export const DETECTION_RULE_IDS = [
  'GCP-STORAGE-002',
  'GCP-FIREWALL-001',
  'GCP-FIREWALL-002',
  'GCP-IAM-009',
  'GCP-DISK-004',
] as const;

export type DetectionRuleId = typeof DETECTION_RULE_IDS[number];

export interface RuleSelectionEnvironment {
  CINDER_ENABLED_RULES?: string;
  CINDER_DISABLED_RULES?: string;
}

export interface DetectionRuleMetadata {
  id: DetectionRuleId;
  version: string;
  enabledByDefault: boolean;
  title: string;
  description: string;
  category: 'PUBLIC_EXPOSURE' | 'IAM' | 'ENCRYPTION';
  severity: Severity;
  service: GCPService;
  assetTypes: readonly string[];
  evidenceFields: readonly string[];
  control: {
    id: string;
    code: string;
    title: string;
    level: 'Level 1' | 'Level 2';
    description: string;
    source: string;
    referenceUrl: string;
  };
}

export const RULE_CATALOG: readonly DetectionRuleMetadata[] = [
  {
    id: 'GCP-STORAGE-002',
    version: '1.0.0',
    enabledByDefault: true,
    title: 'Bucket accesible públicamente mediante IAM',
    description: 'Detecta bindings para allUsers o allAuthenticatedUsers en buckets.',
    category: 'PUBLIC_EXPOSURE',
    severity: 'CRITICAL',
    service: 'Cloud Storage',
    assetTypes: ['storage.googleapis.com/Bucket'],
    evidenceFields: ['role', 'members'],
    control: {
      id: 'cis-5-1',
      code: 'CIS GCP 5.1',
      title: 'Evitar acceso público a buckets mediante IAM',
      level: 'Level 1',
      description: 'Detecta principales públicos en la política IAM de Cloud Storage.',
      source: 'CIS Google Cloud Computing Platform Benchmark',
      referenceUrl: 'https://www.cisecurity.org/benchmark/google_cloud_computing_platform',
    },
  },
  {
    id: 'GCP-FIREWALL-001',
    version: '1.0.0',
    enabledByDefault: true,
    title: 'Puertos administrativos expuestos a Internet',
    description: 'Detecta SSH o RDP expuestos a 0.0.0.0/0 o ::/0.',
    category: 'PUBLIC_EXPOSURE',
    severity: 'HIGH',
    service: 'Compute Engine',
    assetTypes: ['compute.googleapis.com/Firewall'],
    evidenceFields: ['sourceRanges', 'administrativePorts', 'allowed'],
    control: {
      id: 'cis-3-6',
      code: 'CIS GCP 3.6',
      title: 'Restringir puertos administrativos desde Internet',
      level: 'Level 1',
      description: 'Detecta reglas que permiten administración remota desde rangos públicos.',
      source: 'CIS Google Cloud Computing Platform Benchmark',
      referenceUrl: 'https://www.cisecurity.org/benchmark/google_cloud_computing_platform',
    },
  },
  {
    id: 'GCP-FIREWALL-002',
    version: '0.1.0',
    enabledByDefault: false,
    title: 'Puerto de base de datos expuesto a Internet',
    description: 'Detecta puertos comunes de bases de datos permitidos desde 0.0.0.0/0 o ::/0.',
    category: 'PUBLIC_EXPOSURE',
    severity: 'HIGH',
    service: 'Compute Engine',
    assetTypes: ['compute.googleapis.com/Firewall'],
    evidenceFields: ['sourceRanges', 'databasePorts', 'allowed'],
    control: {
      id: 'cinder-db-exposure',
      code: 'Cinder NET 1.1',
      title: 'Restringir puertos de bases de datos desde Internet',
      level: 'Level 1',
      description: 'Detecta reglas de VPC que exponen servicios de datos a rangos públicos.',
      source: 'Control contextual de Cinder-CSPM',
      referenceUrl: 'https://cloud.google.com/firewall/docs/firewall-policies-rule-details',
    },
  },
  {
    id: 'GCP-IAM-009',
    version: '1.0.0',
    enabledByDefault: true,
    title: 'Cuenta de servicio con rol primitivo',
    description: 'Detecta cuentas de servicio con Owner o Editor en la política del proyecto.',
    category: 'IAM',
    severity: 'HIGH',
    service: 'IAM & Service Accounts',
    assetTypes: ['cloudresourcemanager.googleapis.com/Project'],
    evidenceFields: ['role', 'member', 'scope'],
    control: {
      id: 'cis-1-4',
      code: 'CIS GCP 1.4',
      title: 'Evitar roles primitivos en cuentas de servicio a nivel de proyecto',
      level: 'Level 1',
      description: 'Detecta asignaciones amplias que contradicen el mínimo privilegio.',
      source: 'CIS Google Cloud Computing Platform Benchmark',
      referenceUrl: 'https://www.cisecurity.org/benchmark/google_cloud_computing_platform',
    },
  },
  {
    id: 'GCP-DISK-004',
    version: '1.0.0',
    enabledByDefault: true,
    title: 'Disco persistente sin CMEK',
    description: 'Identifica discos sin una clave Cloud KMS administrada por el cliente.',
    category: 'ENCRYPTION',
    severity: 'MEDIUM',
    service: 'Compute Engine',
    assetTypes: ['compute.googleapis.com/Disk'],
    evidenceFields: ['name', 'diskEncryptionKey'],
    control: {
      id: 'academic-cmek',
      code: 'Control CMEK',
      title: 'Usar CMEK en discos donde la clasificación lo requiera',
      level: 'Level 2',
      description: 'Control condicionado a los requisitos de custodia y clasificación de datos.',
      source: 'Control académico de Cinder-CSPM',
      referenceUrl: 'https://cloud.google.com/compute/docs/disks/customer-managed-encryption',
    },
  },
] as const;

const RULE_ID_SET = new Set<string>(DETECTION_RULE_IDS);

export class DetectionRuleConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DetectionRuleConfigurationError';
  }
}

const parseRuleList = (value: string | undefined, variableName: string): DetectionRuleId[] => {
  const values = (value ?? '').split(',').map((entry) => entry.trim()).filter(Boolean);
  const unknown = values.filter((entry) => !RULE_ID_SET.has(entry));
  if (unknown.length > 0) {
    throw new DetectionRuleConfigurationError(
      `${variableName} contiene reglas desconocidas: ${unknown.join(', ')}.`,
    );
  }
  return [...new Set(values)] as DetectionRuleId[];
};

export const resolveEnabledRuleIds = (
  environment: RuleSelectionEnvironment = {},
): DetectionRuleId[] => {
  const explicitlyEnabled = parseRuleList(environment.CINDER_ENABLED_RULES, 'CINDER_ENABLED_RULES');
  const disabled = new Set(parseRuleList(environment.CINDER_DISABLED_RULES, 'CINDER_DISABLED_RULES'));
  const candidates = explicitlyEnabled.length > 0
    ? explicitlyEnabled
    : RULE_CATALOG.filter((rule) => rule.enabledByDefault).map((rule) => rule.id);
  return candidates.filter((ruleId) => !disabled.has(ruleId));
};

export const getEffectiveRuleCatalog = (
  environment: RuleSelectionEnvironment = {},
): Array<DetectionRuleMetadata & { enabled: boolean }> => {
  const enabled = new Set(resolveEnabledRuleIds(environment));
  return RULE_CATALOG.map((rule) => ({ ...rule, enabled: enabled.has(rule.id) }));
};

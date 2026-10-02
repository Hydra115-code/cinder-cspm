import type {
  CISRequirement,
  Finding,
  GCPProject,
  ScanExecution,
  SecurityNotification,
  ServiceDistribution,
  TrendPoint,
} from '../types/cspm';
import {
  CIS_BENCHMARKS,
  INITIAL_FINDINGS,
  INITIAL_PROJECTS,
  INITIAL_SCANS,
  INITIAL_NOTIFICATIONS,
  RESEARCH_PROTOCOL_METADATA,
  SERVICE_DISTRIBUTIONS,
  TREND_HISTORY,
} from '../data/mockData';

export type DataSourceKind = 'mock' | 'api';

export interface CSPMDataSnapshot {
  schemaVersion: 1;
  generatedAt: string;
  projects: GCPProject[];
  findings: Finding[];
  scans: ScanExecution[];
  notifications: SecurityNotification[];
  serviceDistributions: ServiceDistribution[];
  trendHistory: TrendPoint[];
  cisBenchmarks: CISRequirement[];
  researchProtocol: typeof RESEARCH_PROTOCOL_METADATA;
}

export interface CSPMDataSource {
  readonly kind: DataSourceKind;
  loadDashboard(signal?: AbortSignal): Promise<CSPMDataSnapshot>;
}

export class CSPMDataSourceError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = 'CSPMDataSourceError';
  }
}

export const createMockSnapshot = (): CSPMDataSnapshot => structuredClone({
  schemaVersion: 1,
  generatedAt: '2026-09-30T14:32:00Z',
  projects: INITIAL_PROJECTS,
  findings: INITIAL_FINDINGS,
  scans: INITIAL_SCANS,
  notifications: INITIAL_NOTIFICATIONS,
  serviceDistributions: SERVICE_DISTRIBUTIONS,
  trendHistory: TREND_HISTORY,
  cisBenchmarks: CIS_BENCHMARKS,
  researchProtocol: RESEARCH_PROTOCOL_METADATA,
});

export const validateSnapshot = (value: unknown): CSPMDataSnapshot => {
  if (!value || typeof value !== 'object') {
    throw new CSPMDataSourceError('La fuente respondió con un documento inválido.');
  }

  const snapshot = value as Partial<CSPMDataSnapshot>;
  const requiredCollections = [
    snapshot.projects,
    snapshot.findings,
    snapshot.scans,
    snapshot.notifications,
    snapshot.serviceDistributions,
    snapshot.trendHistory,
    snapshot.cisBenchmarks,
  ];

  if (snapshot.schemaVersion !== 1 || requiredCollections.some((collection) => !Array.isArray(collection))) {
    throw new CSPMDataSourceError('El contrato de datos no coincide con CSPMDataSnapshot v1.');
  }
  if (!snapshot.projects?.length || !snapshot.researchProtocol) {
    throw new CSPMDataSourceError('La fuente no contiene un proyecto o protocolo válido.');
  }

  return snapshot as CSPMDataSnapshot;
};

class MockCSPMDataSource implements CSPMDataSource {
  readonly kind = 'mock' as const;

  async loadDashboard(signal?: AbortSignal): Promise<CSPMDataSnapshot> {
    if (signal?.aborted) throw new DOMException('La carga fue cancelada.', 'AbortError');
    return createMockSnapshot();
  }
}

class ApiCSPMDataSource implements CSPMDataSource {
  readonly kind = 'api' as const;

  constructor(private readonly baseUrl: string) {}

  async loadDashboard(signal?: AbortSignal): Promise<CSPMDataSnapshot> {
    if (!this.baseUrl) {
      throw new CSPMDataSourceError('VITE_CSPM_API_URL no está configurada.');
    }

    const response = await fetch(`${this.baseUrl.replace(/\/$/, '')}/dashboard`, {
      headers: { Accept: 'application/json' },
      signal,
    });
    if (!response.ok) {
      throw new CSPMDataSourceError(`El backend respondió HTTP ${response.status}.`, response.status);
    }
    return validateSnapshot(await response.json());
  }
}

export const createCSPMDataSource = (
  kind: string = import.meta.env.VITE_DATA_SOURCE ?? 'mock',
  apiUrl: string = import.meta.env.VITE_CSPM_API_URL ?? '',
): CSPMDataSource => {
  if (kind === 'mock') return new MockCSPMDataSource();
  if (kind === 'api') return new ApiCSPMDataSource(apiUrl);
  throw new CSPMDataSourceError(`Fuente de datos no soportada: ${kind}.`);
};

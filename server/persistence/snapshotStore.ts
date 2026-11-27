import type { Pool, PoolClient, PoolConfig } from 'pg';
import { Pool as PostgresPool } from 'pg';
import type { CSPMDataSnapshot } from '../../src/services/cspmDataSource';
import type { ScanExecution, TrendPoint } from '../../src/types/cspm';

export type PersistenceKind = 'disabled' | 'memory' | 'postgres';

export interface SnapshotHistory {
  scans: ScanExecution[];
  trendHistory: TrendPoint[];
}

export interface AlertDeliveryClaim {
  eventId: string;
  projectId: string;
  findingId: string;
  scanId: string;
  channel: 'webhook';
}

export interface AlertDeliveryResult {
  eventId: string;
  status: 'DELIVERED' | 'FAILED';
  httpStatus?: number;
  errorMessage?: string;
}

export interface SnapshotStore {
  readonly kind: PersistenceKind;
  initialize(): Promise<void>;
  recordSnapshot(snapshot: CSPMDataSnapshot): Promise<CSPMDataSnapshot>;
  loadLatestSnapshot(projectId: string): Promise<CSPMDataSnapshot | null>;
  loadHistory(projectId: string, limit?: number): Promise<SnapshotHistory>;
  claimAlertDelivery(claim: AlertDeliveryClaim): Promise<boolean>;
  completeAlertDelivery(result: AlertDeliveryResult): Promise<void>;
  health(): Promise<{ status: 'disabled' | 'ok' | 'error'; kind: PersistenceKind }>;
  close(): Promise<void>;
}

export class PersistenceConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PersistenceConfigurationError';
  }
}

export class PersistenceError extends Error {
  constructor(message = 'No fue posible conservar el resultado del escaneo.') {
    super(message);
    this.name = 'PersistenceError';
  }
}

const normalizeLimit = (limit = 25): number => Number.isFinite(limit)
  ? Math.min(100, Math.max(1, Math.trunc(limit)))
  : 25;

const toTrend = (scans: ScanExecution[]): TrendPoint[] => {
  const chronological = [...scans].reverse();
  let previousTotal: number | null = null;
  return chronological.map((scan) => {
    const total = scan.findingsDelta.newFindings ?? 0;
    const resolvedDelta = previousTotal === null ? 0 : Math.max(0, previousTotal - total);
    previousTotal = total;
    const completedAt = new Date(scan.completedAt);
    const validDate = !Number.isNaN(completedAt.getTime());
    return {
      date: validDate ? completedAt.toISOString().slice(0, 10) : scan.completedAt,
      label: validDate
        ? new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short' }).format(completedAt)
        : scan.completedAt,
      totalFindings: total,
      resolvedDelta,
      criticals: scan.findingsDelta.criticals ?? 0,
    };
  });
};

type MemoryAlertDeliveryStatus = 'PENDING' | 'DELIVERED' | 'FAILED';

const claimMemoryDelivery = (
  deliveries: Map<string, MemoryAlertDeliveryStatus>,
  eventId: string,
): boolean => {
  const current = deliveries.get(eventId);
  if (current === 'PENDING' || current === 'DELIVERED') return false;
  deliveries.set(eventId, 'PENDING');
  return true;
};

export class DisabledSnapshotStore implements SnapshotStore {
  readonly kind = 'disabled' as const;
  private readonly alertDeliveries = new Map<string, MemoryAlertDeliveryStatus>();

  async initialize(): Promise<void> {}

  async recordSnapshot(snapshot: CSPMDataSnapshot): Promise<CSPMDataSnapshot> {
    return snapshot;
  }

  async loadHistory(): Promise<SnapshotHistory> {
    return { scans: [], trendHistory: [] };
  }

  async loadLatestSnapshot(): Promise<null> {
    return null;
  }

  async claimAlertDelivery(claim: AlertDeliveryClaim): Promise<boolean> {
    return claimMemoryDelivery(this.alertDeliveries, claim.eventId);
  }

  async completeAlertDelivery(result: AlertDeliveryResult): Promise<void> {
    this.alertDeliveries.set(result.eventId, result.status);
  }

  async health(): Promise<{ status: 'disabled'; kind: 'disabled' }> {
    return { status: 'disabled', kind: this.kind };
  }

  async close(): Promise<void> {
    this.alertDeliveries.clear();
  }
}

export class MemorySnapshotStore implements SnapshotStore {
  readonly kind = 'memory' as const;
  private readonly snapshots = new Map<string, CSPMDataSnapshot[]>();
  private readonly alertDeliveries = new Map<string, MemoryAlertDeliveryStatus>();

  async initialize(): Promise<void> {}

  async recordSnapshot(snapshot: CSPMDataSnapshot): Promise<CSPMDataSnapshot> {
    const projectId = snapshot.projects[0]?.id;
    if (!projectId) throw new PersistenceError('El snapshot no contiene un proyecto para persistir.');
    const history = this.snapshots.get(projectId) ?? [];
    history.unshift(structuredClone(snapshot));
    this.snapshots.set(projectId, history.slice(0, 100));
    const persisted = await this.loadHistory(projectId);
    return { ...snapshot, scans: persisted.scans, trendHistory: persisted.trendHistory };
  }

  async loadHistory(projectId: string, limit = 25): Promise<SnapshotHistory> {
    const snapshots = this.snapshots.get(projectId) ?? [];
    const scans = snapshots.slice(0, normalizeLimit(limit)).map((snapshot) => snapshot.scans[0]).filter(Boolean);
    return { scans, trendHistory: toTrend(scans) };
  }

  async loadLatestSnapshot(projectId: string): Promise<CSPMDataSnapshot | null> {
    const snapshot = this.snapshots.get(projectId)?.[0];
    return snapshot ? structuredClone(snapshot) : null;
  }

  async claimAlertDelivery(claim: AlertDeliveryClaim): Promise<boolean> {
    return claimMemoryDelivery(this.alertDeliveries, claim.eventId);
  }

  async completeAlertDelivery(result: AlertDeliveryResult): Promise<void> {
    this.alertDeliveries.set(result.eventId, result.status);
  }

  async health(): Promise<{ status: 'ok'; kind: 'memory' }> {
    return { status: 'ok', kind: this.kind };
  }

  async close(): Promise<void> {
    this.snapshots.clear();
    this.alertDeliveries.clear();
  }
}

interface PgPoolLike {
  connect(): Promise<PoolClient>;
  query: Pool['query'];
  end(): Promise<void>;
}

const jsonValue = (value: unknown): string => JSON.stringify(value);

export class PostgresSnapshotStore implements SnapshotStore {
  readonly kind = 'postgres' as const;

  constructor(private readonly pool: PgPoolLike) {}

  async initialize(): Promise<void> {
    try {
      const result = await this.pool.query(
        'SELECT version FROM cspm_schema_migrations WHERE version IN (1, 2, 3)',
      );
      if (result.rowCount !== 3) throw new Error('migrations_missing');
    } catch {
      throw new PersistenceConfigurationError('PostgreSQL no está disponible o no tiene las migraciones de Cinder. Ejecuta pnpm db:migrate.');
    }
  }

  async recordSnapshot(snapshot: CSPMDataSnapshot): Promise<CSPMDataSnapshot> {
    const project = snapshot.projects[0];
    const scan = snapshot.scans[0];
    if (!project || !scan) throw new PersistenceError('El snapshot no contiene proyecto y escaneo.');

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO cspm_projects (project_id, display_name, organization, environment, source, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW())
         ON CONFLICT (project_id) DO UPDATE SET
           display_name = EXCLUDED.display_name,
           organization = EXCLUDED.organization,
           environment = EXCLUDED.environment,
           source = EXCLUDED.source,
           updated_at = NOW()`,
        [project.id, project.name, project.org, project.environment, project.org.startsWith('Floci GCP') ? 'floci-gcp' : 'google-cloud'],
      );
      await client.query(
        `INSERT INTO cspm_scan_runs
          (scan_id, project_id, name, trigger, target_scope, status, assets_evaluated, total_assets,
           findings_count, critical_findings, posture_score, duration, completed_at, payload)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb)
         ON CONFLICT (scan_id) DO UPDATE SET payload = EXCLUDED.payload`,
        [
          scan.id,
          project.id,
          scan.name,
          scan.trigger,
          scan.targetScope,
          scan.status,
          scan.assetsEvaluated,
          scan.totalAssets,
          snapshot.findings.length,
          snapshot.findings.filter((finding) => finding.severity === 'CRITICAL').length,
          project.postureScore,
          scan.duration,
          scan.completedAt,
          jsonValue(scan),
        ],
      );

      for (const resource of snapshot.resources) {
        await client.query(
          `INSERT INTO cspm_resources
            (project_id, resource_id, display_name, resource_type, service, location, status,
             findings_count, critical_count, first_seen_at, last_seen_at, last_scan_id, payload)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$10,$11,$12::jsonb)
           ON CONFLICT (project_id, resource_id) DO UPDATE SET
             display_name = EXCLUDED.display_name,
             resource_type = EXCLUDED.resource_type,
             service = EXCLUDED.service,
             location = EXCLUDED.location,
             status = EXCLUDED.status,
             findings_count = EXCLUDED.findings_count,
             critical_count = EXCLUDED.critical_count,
             last_seen_at = EXCLUDED.last_seen_at,
             last_scan_id = EXCLUDED.last_scan_id,
             payload = EXCLUDED.payload`,
          [project.id, resource.id, resource.name, resource.type, resource.service, resource.region, resource.status, resource.findingsCount, resource.criticalCount, scan.completedAt, scan.id, jsonValue(resource)],
        );
      }

      const observedFindingIds: string[] = [];
      for (const finding of snapshot.findings) {
        observedFindingIds.push(finding.id);
        await client.query(
          `INSERT INTO cspm_findings
            (project_id, finding_id, rule_id, title, severity, service, target_resource, compliance_tag,
             status, first_seen_at, last_seen_at, resolved_at, last_scan_id, evidence, remediation, payload)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$10,NULL,$11,$12::jsonb,$13::jsonb,$14::jsonb)
           ON CONFLICT (project_id, finding_id) DO UPDATE SET
             title = EXCLUDED.title,
             severity = EXCLUDED.severity,
             service = EXCLUDED.service,
             target_resource = EXCLUDED.target_resource,
             compliance_tag = EXCLUDED.compliance_tag,
             status = EXCLUDED.status,
             last_seen_at = EXCLUDED.last_seen_at,
             resolved_at = NULL,
             last_scan_id = EXCLUDED.last_scan_id,
             evidence = EXCLUDED.evidence,
             remediation = EXCLUDED.remediation,
             payload = EXCLUDED.payload`,
          [
            project.id,
            finding.id,
            finding.ruleId,
            finding.title,
            finding.severity,
            finding.service,
            finding.targetResource,
            finding.complianceTag,
            finding.status,
            finding.detectedAt,
            scan.id,
            jsonValue({ rawJsonContext: finding.rawJsonContext, description: finding.description, threatVector: finding.threatVector }),
            jsonValue(finding.remediationRecipes),
            jsonValue(finding),
          ],
        );
        await client.query(
          `INSERT INTO cspm_scan_findings (scan_id, project_id, finding_id, observed_at)
           VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING`,
          [scan.id, project.id, finding.id, scan.completedAt],
        );
      }

      await client.query(
        `UPDATE cspm_findings SET status = 'RESOLVED', resolved_at = $2
         WHERE project_id = $1 AND status <> 'RESOLVED'
           AND NOT (finding_id = ANY($3::text[]))`,
        [project.id, scan.completedAt, observedFindingIds],
      );
      await client.query(
        `INSERT INTO cspm_snapshot_history (scan_id, project_id, generated_at, snapshot)
         VALUES ($1,$2,$3,$4::jsonb)
         ON CONFLICT (scan_id) DO UPDATE SET snapshot = EXCLUDED.snapshot`,
        [scan.id, project.id, snapshot.generatedAt, jsonValue(snapshot)],
      );
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw new PersistenceError(error instanceof Error ? `PostgreSQL rechazó el snapshot: ${error.message}` : undefined);
    } finally {
      client.release();
    }

    const history = await this.loadHistory(project.id);
    return { ...snapshot, scans: history.scans, trendHistory: history.trendHistory };
  }

  async loadHistory(projectId: string, limit = 25): Promise<SnapshotHistory> {
    try {
      const result = await this.pool.query<{ payload: ScanExecution }>(
        `SELECT payload FROM cspm_scan_runs
         WHERE project_id = $1 ORDER BY completed_at DESC LIMIT $2`,
        [projectId, normalizeLimit(limit)],
      );
      const scans = result.rows.map((row) => row.payload);
      return { scans, trendHistory: toTrend(scans) };
    } catch {
      throw new PersistenceError('No fue posible leer el historial de PostgreSQL.');
    }
  }

  async loadLatestSnapshot(projectId: string): Promise<CSPMDataSnapshot | null> {
    try {
      const result = await this.pool.query<{ snapshot: CSPMDataSnapshot }>(
        `SELECT snapshot FROM cspm_snapshot_history
         WHERE project_id = $1 ORDER BY generated_at DESC LIMIT 1`,
        [projectId],
      );
      return result.rows[0]?.snapshot ?? null;
    } catch {
      throw new PersistenceError('No fue posible leer el último snapshot de PostgreSQL.');
    }
  }

  async claimAlertDelivery(claim: AlertDeliveryClaim): Promise<boolean> {
    try {
      const result = await this.pool.query(
        `INSERT INTO cspm_alert_deliveries
          (event_id, project_id, finding_id, scan_id, channel, status, attempt_count, last_attempt_at)
         VALUES ($1,$2,$3,$4,$5,'PENDING',1,NOW())
         ON CONFLICT (event_id) DO UPDATE SET
           scan_id = EXCLUDED.scan_id,
           status = 'PENDING',
           attempt_count = cspm_alert_deliveries.attempt_count + 1,
           last_attempt_at = NOW(),
           last_error = NULL,
           http_status = NULL
         WHERE cspm_alert_deliveries.status = 'FAILED'
            OR (cspm_alert_deliveries.status = 'PENDING'
                AND cspm_alert_deliveries.last_attempt_at < NOW() - INTERVAL '5 minutes')
         RETURNING event_id`,
        [claim.eventId, claim.projectId, claim.findingId, claim.scanId, claim.channel],
      );
      return result.rowCount === 1;
    } catch (error) {
      throw new PersistenceError(error instanceof Error
        ? `No fue posible reservar la alerta: ${error.message}`
        : 'No fue posible reservar la alerta.');
    }
  }

  async completeAlertDelivery(result: AlertDeliveryResult): Promise<void> {
    try {
      await this.pool.query(
        `UPDATE cspm_alert_deliveries SET
           status = $2,
           http_status = $3,
           last_error = $4,
           delivered_at = CASE WHEN $2 = 'DELIVERED' THEN NOW() ELSE delivered_at END
         WHERE event_id = $1`,
        [
          result.eventId,
          result.status,
          result.httpStatus ?? null,
          result.errorMessage?.slice(0, 500) ?? null,
        ],
      );
    } catch (error) {
      throw new PersistenceError(error instanceof Error
        ? `No fue posible registrar la entrega de la alerta: ${error.message}`
        : 'No fue posible registrar la entrega de la alerta.');
    }
  }

  async health(): Promise<{ status: 'ok' | 'error'; kind: 'postgres' }> {
    try {
      await this.pool.query('SELECT 1');
      return { status: 'ok', kind: this.kind };
    } catch {
      return { status: 'error', kind: this.kind };
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

export const createSnapshotStore = (environment: NodeJS.ProcessEnv = process.env): SnapshotStore => {
  const kind = (environment.CINDER_PERSISTENCE?.trim().toLowerCase() || 'disabled') as PersistenceKind;
  if (kind === 'disabled') return new DisabledSnapshotStore();
  if (kind === 'memory') return new MemorySnapshotStore();
  if (kind !== 'postgres') throw new PersistenceConfigurationError(`CINDER_PERSISTENCE no soportado: ${kind}.`);

  const connectionString = environment.DATABASE_URL?.trim();
  if (!connectionString) throw new PersistenceConfigurationError('DATABASE_URL es obligatorio cuando CINDER_PERSISTENCE=postgres.');
  const poolConfig: PoolConfig = {
    connectionString,
    max: Number.parseInt(environment.DATABASE_MAX_CONNECTIONS ?? '5', 10),
    ssl: environment.DATABASE_SSL === 'require' ? { rejectUnauthorized: true } : undefined,
  };
  return new PostgresSnapshotStore(new PostgresPool(poolConfig));
};

import type { CSPMDataSnapshot } from '../../src/services/cspmDataSource';
import type { Finding, Severity } from '../../src/types/cspm';
import type {
  AlertDeliveryClaim,
  AlertDeliveryResult,
  SnapshotStore,
} from '../persistence/snapshotStore';

export interface AlertDispatchReport {
  configured: boolean;
  eligible: number;
  delivered: number;
  deduplicated: number;
  failed: number;
}

export interface AlertDispatcherHealth {
  status: 'disabled' | 'ok' | 'error';
  channel: 'disabled' | 'webhook';
  lastDispatchAt?: string;
  deliveredTotal: number;
  failedTotal: number;
  lastError?: string;
}

export interface AlertDispatcher {
  dispatch(snapshot: CSPMDataSnapshot): Promise<AlertDispatchReport>;
  health(): AlertDispatcherHealth;
}

export class AlertConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AlertConfigurationError';
  }
}

interface WebhookAlertConfig {
  url: URL;
  token?: string;
  minimumSeverity: Severity;
  timeoutMs: number;
  maximumAttempts: number;
}

interface WebhookEvent {
  schemaVersion: 1;
  eventType: 'cinder.finding.detected';
  eventId: string;
  occurredAt: string;
  project: {
    id: string;
    name: string;
  };
  scan: {
    id: string;
    completedAt: string;
  };
  finding: Pick<Finding,
    | 'id'
    | 'ruleId'
    | 'title'
    | 'severity'
    | 'service'
    | 'targetResource'
    | 'complianceTag'
    | 'status'
    | 'description'
  >;
}

interface WebhookAlertDependencies {
  fetchImpl?: typeof fetch;
  sleep?: (milliseconds: number) => Promise<void>;
}

const SEVERITY_WEIGHT: Record<Severity, number> = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

const defaultSleep = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const parseInteger = (
  value: string | undefined,
  fallback: number,
  minimum: number,
  maximum: number,
  name: string,
): number => {
  if (!value?.trim()) return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < minimum || parsed > maximum) {
    throw new AlertConfigurationError(`${name} debe ser un entero entre ${minimum} y ${maximum}.`);
  }
  return parsed;
};

const parseSeverity = (value: string | undefined): Severity => {
  const severity = (value?.trim().toUpperCase() || 'HIGH') as Severity;
  if (!(severity in SEVERITY_WEIGHT)) {
    throw new AlertConfigurationError('CINDER_ALERT_MIN_SEVERITY debe ser CRITICAL, HIGH, MEDIUM o LOW.');
  }
  return severity;
};

const parseWebhookUrl = (value: string): URL => {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new AlertConfigurationError('CINDER_ALERT_WEBHOOK_URL no contiene una URL válida.');
  }
  const loopback = url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]';
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) {
    throw new AlertConfigurationError('El webhook debe usar HTTPS; HTTP sólo se permite en loopback para pruebas locales.');
  }
  if (url.username || url.password) {
    throw new AlertConfigurationError('El webhook no debe incluir credenciales en la URL.');
  }
  url.hash = '';
  return url;
};

const createEventId = (projectId: string, findingId: string): string =>
  `cinder.finding.detected:${projectId}:${findingId}`;

const createWebhookEvent = (snapshot: CSPMDataSnapshot, finding: Finding): WebhookEvent => {
  const project = snapshot.projects[0];
  const scan = snapshot.scans[0];
  if (!project || !scan) throw new Error('El snapshot no contiene proyecto y escaneo para alertar.');
  return {
    schemaVersion: 1,
    eventType: 'cinder.finding.detected',
    eventId: createEventId(project.id, finding.id),
    occurredAt: snapshot.generatedAt,
    project: { id: project.id, name: project.name },
    scan: { id: scan.id, completedAt: scan.completedAt },
    finding: {
      id: finding.id,
      ruleId: finding.ruleId,
      title: finding.title,
      severity: finding.severity,
      service: finding.service,
      targetResource: finding.targetResource,
      complianceTag: finding.complianceTag,
      status: finding.status,
      description: finding.description,
    },
  };
};

const retryableStatus = (status: number): boolean =>
  status === 408 || status === 429 || status >= 500;

const failureMessage = (error: unknown): string => {
  if (error instanceof DOMException && error.name === 'AbortError') return 'El webhook excedió el tiempo de espera.';
  if (error instanceof Error && /^HTTP \d{3}$/.test(error.message)) return `El webhook respondió ${error.message}.`;
  return 'No fue posible conectar con el webhook.';
};

export class DisabledAlertDispatcher implements AlertDispatcher {
  async dispatch(): Promise<AlertDispatchReport> {
    return { configured: false, eligible: 0, delivered: 0, deduplicated: 0, failed: 0 };
  }

  health(): AlertDispatcherHealth {
    return { status: 'disabled', channel: 'disabled', deliveredTotal: 0, failedTotal: 0 };
  }
}

export class WebhookAlertDispatcher implements AlertDispatcher {
  private readonly fetchImpl: typeof fetch;
  private readonly sleep: (milliseconds: number) => Promise<void>;
  private deliveredTotal = 0;
  private failedTotal = 0;
  private lastDispatchAt?: string;
  private lastError?: string;

  constructor(
    private readonly config: WebhookAlertConfig,
    private readonly deliveryStore: Pick<SnapshotStore, 'claimAlertDelivery' | 'completeAlertDelivery'>,
    dependencies: WebhookAlertDependencies = {},
  ) {
    this.fetchImpl = dependencies.fetchImpl ?? fetch;
    this.sleep = dependencies.sleep ?? defaultSleep;
  }

  health(): AlertDispatcherHealth {
    return {
      status: this.lastError ? 'error' : 'ok',
      channel: 'webhook',
      lastDispatchAt: this.lastDispatchAt,
      deliveredTotal: this.deliveredTotal,
      failedTotal: this.failedTotal,
      lastError: this.lastError,
    };
  }

  async dispatch(snapshot: CSPMDataSnapshot): Promise<AlertDispatchReport> {
    const project = snapshot.projects[0];
    const scan = snapshot.scans[0];
    if (!project || !scan) {
      this.lastError = 'El snapshot no contiene proyecto y escaneo para alertar.';
      this.failedTotal += 1;
      return { configured: true, eligible: 0, delivered: 0, deduplicated: 0, failed: 1 };
    }

    const eligible = snapshot.findings.filter((finding) =>
      finding.status === 'OPEN'
      && SEVERITY_WEIGHT[finding.severity] >= SEVERITY_WEIGHT[this.config.minimumSeverity]);
    const report: AlertDispatchReport = {
      configured: true,
      eligible: eligible.length,
      delivered: 0,
      deduplicated: 0,
      failed: 0,
    };

    for (const finding of eligible) {
      const event = createWebhookEvent(snapshot, finding);
      const claim: AlertDeliveryClaim = {
        eventId: event.eventId,
        projectId: project.id,
        findingId: finding.id,
        scanId: scan.id,
        channel: 'webhook',
      };

      let claimed = false;
      try {
        claimed = await this.deliveryStore.claimAlertDelivery(claim);
      } catch {
        this.lastError = 'No fue posible reservar la entrega de una alerta.';
        this.failedTotal += 1;
        report.failed += 1;
        continue;
      }
      if (!claimed) {
        report.deduplicated += 1;
        continue;
      }

      const result = await this.deliver(event);
      const deliveryResult: AlertDeliveryResult = {
        eventId: event.eventId,
        status: result.delivered ? 'DELIVERED' : 'FAILED',
        httpStatus: result.httpStatus,
        errorMessage: result.errorMessage,
      };
      try {
        await this.deliveryStore.completeAlertDelivery(deliveryResult);
      } catch {
        this.lastError = 'El webhook respondió, pero no fue posible registrar el resultado.';
        this.failedTotal += 1;
        report.failed += 1;
        continue;
      }

      if (result.delivered) {
        this.deliveredTotal += 1;
        report.delivered += 1;
      } else {
        this.failedTotal += 1;
        this.lastError = result.errorMessage;
        report.failed += 1;
      }
    }

    this.lastDispatchAt = new Date().toISOString();
    if (report.failed === 0) this.lastError = undefined;
    return report;
  }

  private async deliver(event: WebhookEvent): Promise<{
    delivered: boolean;
    httpStatus?: number;
    errorMessage?: string;
  }> {
    let lastStatus: number | undefined;
    let lastError: unknown;
    for (let attempt = 1; attempt <= this.config.maximumAttempts; attempt += 1) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), this.config.timeoutMs);
      try {
        const response = await this.fetchImpl(this.config.url, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'User-Agent': 'Cinder-CSPM/1.0',
            'X-Cinder-Event-Id': event.eventId,
            ...(this.config.token ? { Authorization: `Bearer ${this.config.token}` } : {}),
          },
          body: JSON.stringify(event),
          redirect: 'error',
          signal: controller.signal,
        });
        lastStatus = response.status;
        if (response.ok) return { delivered: true, httpStatus: response.status };
        lastError = new Error(`HTTP ${response.status}`);
        if (!retryableStatus(response.status)) break;
      } catch (error) {
        lastError = error;
      } finally {
        clearTimeout(timeout);
      }
      if (attempt < this.config.maximumAttempts) await this.sleep(250 * attempt);
    }
    return {
      delivered: false,
      httpStatus: lastStatus,
      errorMessage: failureMessage(lastError),
    };
  }
}

export const createAlertDispatcher = (
  environment: NodeJS.ProcessEnv,
  deliveryStore: Pick<SnapshotStore, 'claimAlertDelivery' | 'completeAlertDelivery'>,
  dependencies: WebhookAlertDependencies = {},
): AlertDispatcher => {
  const webhookUrl = environment.CINDER_ALERT_WEBHOOK_URL?.trim();
  if (!webhookUrl) return new DisabledAlertDispatcher();
  return new WebhookAlertDispatcher({
    url: parseWebhookUrl(webhookUrl),
    token: environment.CINDER_ALERT_WEBHOOK_TOKEN?.trim() || undefined,
    minimumSeverity: parseSeverity(environment.CINDER_ALERT_MIN_SEVERITY),
    timeoutMs: parseInteger(environment.CINDER_ALERT_TIMEOUT_MS, 5_000, 100, 30_000, 'CINDER_ALERT_TIMEOUT_MS'),
    maximumAttempts: parseInteger(environment.CINDER_ALERT_MAX_ATTEMPTS, 3, 1, 5, 'CINDER_ALERT_MAX_ATTEMPTS'),
  }, deliveryStore, dependencies);
};

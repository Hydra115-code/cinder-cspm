import type { AssessmentRunner } from '../scanning/assessmentRunner';
import type { CSPMDataSnapshot } from '../../src/services/cspmDataSource';

export type ScanTrigger = 'scheduled' | 'manual';
export type ScanRunStatus = 'COMPLETED' | 'FAILED' | 'SKIPPED';

export interface ScanSchedulerEnvironment {
  CINDER_SCAN_SCHEDULE_ENABLED?: string;
  CINDER_SCAN_INTERVAL_MINUTES?: string;
  CINDER_SCAN_RUN_ON_START?: string;
  CINDER_SCAN_HISTORY_LIMIT?: string;
}

export interface ScanSchedulerConfiguration {
  enabled: boolean;
  intervalMinutes: number;
  runOnStart: boolean;
  historyLimit: number;
}

export interface ScanRunRecord {
  trigger: ScanTrigger;
  status: ScanRunStatus;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  error?: string;
}

export interface ScanSchedulerStatus {
  enabled: boolean;
  state: 'disabled' | 'idle' | 'running' | 'error';
  intervalMinutes: number;
  runOnStart: boolean;
  nextRunAt?: string;
  lastStartedAt?: string;
  lastCompletedAt?: string;
  lastStatus?: ScanRunStatus;
  lastError?: string;
  completedRuns: number;
  failedRuns: number;
  skippedRuns: number;
  history: ScanRunRecord[];
}

export class ScanSchedulerConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ScanSchedulerConfigurationError';
  }
}

const parseBoolean = (value: string | undefined, fallback: boolean, name: string): boolean => {
  if (!value?.trim()) return fallback;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'true') return true;
  if (normalized === 'false') return false;
  throw new ScanSchedulerConfigurationError(`${name} debe ser true o false.`);
};

const parseInteger = (
  value: string | undefined,
  fallback: number,
  minimum: number,
  maximum: number,
  name: string,
): number => {
  if (!value?.trim()) return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || String(parsed) !== value.trim() || parsed < minimum || parsed > maximum) {
    throw new ScanSchedulerConfigurationError(`${name} debe ser un entero entre ${minimum} y ${maximum}.`);
  }
  return parsed;
};

export const getScanSchedulerConfiguration = (
  environment: ScanSchedulerEnvironment = process.env,
): ScanSchedulerConfiguration => ({
  enabled: parseBoolean(environment.CINDER_SCAN_SCHEDULE_ENABLED, false, 'CINDER_SCAN_SCHEDULE_ENABLED'),
  intervalMinutes: parseInteger(environment.CINDER_SCAN_INTERVAL_MINUTES, 60, 1, 10_080, 'CINDER_SCAN_INTERVAL_MINUTES'),
  runOnStart: parseBoolean(environment.CINDER_SCAN_RUN_ON_START, false, 'CINDER_SCAN_RUN_ON_START'),
  historyLimit: parseInteger(environment.CINDER_SCAN_HISTORY_LIMIT, 25, 1, 100, 'CINDER_SCAN_HISTORY_LIMIT'),
});

interface TimerHandle {
  unref?: () => void;
}

interface ScanSchedulerDependencies {
  now?: () => Date;
  setTimer?: (callback: () => void, delayMs: number) => TimerHandle;
  clearTimer?: (handle: TimerHandle) => void;
}

const publicErrorMessage = (error: unknown): string => {
  if (error instanceof Error && error.name.endsWith('ConfigurationError')) return error.message;
  return 'El escaneo programado no pudo completarse. Consulta los registros del backend.';
};

export class ScanScheduler {
  private timer?: TimerHandle;
  private running = false;
  private started = false;
  private nextRunAt?: string;
  private lastStartedAt?: string;
  private lastCompletedAt?: string;
  private lastStatus?: ScanRunStatus;
  private lastError?: string;
  private completedRuns = 0;
  private failedRuns = 0;
  private skippedRuns = 0;
  private readonly history: ScanRunRecord[] = [];
  private latestSnapshot?: CSPMDataSnapshot;
  private readonly now: () => Date;
  private readonly setTimer: (callback: () => void, delayMs: number) => TimerHandle;
  private readonly clearTimer: (handle: TimerHandle) => void;

  constructor(
    private readonly configuration: ScanSchedulerConfiguration,
    private readonly runAssessment: AssessmentRunner,
    dependencies: ScanSchedulerDependencies = {},
  ) {
    this.now = dependencies.now ?? (() => new Date());
    this.setTimer = dependencies.setTimer ?? ((callback, delayMs) => setTimeout(callback, delayMs));
    this.clearTimer = dependencies.clearTimer ?? ((handle) => clearTimeout(handle as NodeJS.Timeout));
  }

  start(): void {
    if (this.started || !this.configuration.enabled) return;
    this.started = true;
    if (this.configuration.runOnStart) {
      void this.trigger('scheduled').finally(() => this.scheduleNext());
      return;
    }
    this.scheduleNext();
  }

  stop(): void {
    this.started = false;
    this.nextRunAt = undefined;
    if (this.timer) this.clearTimer(this.timer);
    this.timer = undefined;
  }

  async trigger(trigger: ScanTrigger = 'manual'): Promise<ScanRunRecord> {
    const startedAt = this.now();
    const scheduleDisabled = trigger === 'scheduled' && !this.configuration.enabled;
    if (scheduleDisabled || this.running) {
      this.skippedRuns += 1;
      return this.record({
        trigger,
        status: 'SKIPPED',
        startedAt: startedAt.toISOString(),
        completedAt: startedAt.toISOString(),
        durationMs: 0,
        error: scheduleDisabled
          ? 'El programador está deshabilitado.'
          : 'Ya existe un escaneo en ejecución.',
      });
    }

    this.running = true;
    this.nextRunAt = undefined;
    this.lastStartedAt = startedAt.toISOString();
    try {
      this.latestSnapshot = await this.runAssessment();
      const completedAt = this.now();
      this.completedRuns += 1;
      this.lastStatus = 'COMPLETED';
      this.lastCompletedAt = completedAt.toISOString();
      this.lastError = undefined;
      return this.record({
        trigger,
        status: 'COMPLETED',
        startedAt: startedAt.toISOString(),
        completedAt: completedAt.toISOString(),
        durationMs: Math.max(0, completedAt.getTime() - startedAt.getTime()),
      });
    } catch (error) {
      const completedAt = this.now();
      this.failedRuns += 1;
      this.lastStatus = 'FAILED';
      this.lastCompletedAt = completedAt.toISOString();
      this.lastError = publicErrorMessage(error);
      return this.record({
        trigger,
        status: 'FAILED',
        startedAt: startedAt.toISOString(),
        completedAt: completedAt.toISOString(),
        durationMs: Math.max(0, completedAt.getTime() - startedAt.getTime()),
        error: this.lastError,
      });
    } finally {
      this.running = false;
    }
  }

  status(): ScanSchedulerStatus {
    return {
      enabled: this.configuration.enabled,
      state: !this.configuration.enabled
        ? 'disabled'
        : this.running
          ? 'running'
          : this.lastStatus === 'FAILED'
            ? 'error'
            : 'idle',
      intervalMinutes: this.configuration.intervalMinutes,
      runOnStart: this.configuration.runOnStart,
      nextRunAt: this.nextRunAt,
      lastStartedAt: this.lastStartedAt,
      lastCompletedAt: this.lastCompletedAt,
      lastStatus: this.lastStatus,
      lastError: this.lastError,
      completedRuns: this.completedRuns,
      failedRuns: this.failedRuns,
      skippedRuns: this.skippedRuns,
      history: [...this.history],
    };
  }

  latestResult(): CSPMDataSnapshot | undefined {
    return this.latestSnapshot ? structuredClone(this.latestSnapshot) : undefined;
  }

  private scheduleNext(): void {
    if (!this.started || !this.configuration.enabled) return;
    const delayMs = this.configuration.intervalMinutes * 60_000;
    this.nextRunAt = new Date(this.now().getTime() + delayMs).toISOString();
    this.timer = this.setTimer(() => {
      this.timer = undefined;
      void this.trigger('scheduled').finally(() => this.scheduleNext());
    }, delayMs);
    this.timer.unref?.();
  }

  private record(record: ScanRunRecord): ScanRunRecord {
    this.history.unshift(record);
    this.history.splice(this.configuration.historyLimit);
    return record;
  }
}

export const createScanScheduler = (
  environment: ScanSchedulerEnvironment,
  runAssessment: AssessmentRunner,
): ScanScheduler => new ScanScheduler(getScanSchedulerConfiguration(environment), runAssessment);

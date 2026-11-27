import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getScanSchedulerConfiguration,
  ScanScheduler,
  ScanSchedulerConfigurationError,
} from '../server/scheduling/scanScheduler';

const enabledConfiguration = {
  enabled: true,
  intervalMinutes: 15,
  runOnStart: false,
  historyLimit: 2,
};

test('la programación está deshabilitada de forma predeterminada', () => {
  assert.deepEqual(getScanSchedulerConfiguration({}), {
    enabled: false,
    intervalMinutes: 60,
    runOnStart: false,
    historyLimit: 25,
  });
});

test('rechaza valores ambiguos o intervalos fuera del límite', () => {
  assert.throws(
    () => getScanSchedulerConfiguration({ CINDER_SCAN_SCHEDULE_ENABLED: 'yes' }),
    ScanSchedulerConfigurationError,
  );
  assert.throws(
    () => getScanSchedulerConfiguration({ CINDER_SCAN_INTERVAL_MINUTES: '0' }),
    ScanSchedulerConfigurationError,
  );
});

test('programa la siguiente ejecución sin bloquear el proceso', () => {
  let scheduledDelay = 0;
  let unreferenced = false;
  const scheduler = new ScanScheduler(enabledConfiguration, async () => {
    throw new Error('no debe ejecutarse todavía');
  }, {
    now: () => new Date('2026-11-27T00:00:00.000Z'),
    setTimer: (_callback, delayMs) => {
      scheduledDelay = delayMs;
      return { unref: () => { unreferenced = true; } };
    },
    clearTimer: () => undefined,
  });

  scheduler.start();

  assert.equal(scheduledDelay, 15 * 60_000);
  assert.equal(unreferenced, true);
  assert.equal(scheduler.status().nextRunAt, '2026-11-27T00:15:00.000Z');
  scheduler.stop();
  assert.equal(scheduler.status().nextRunAt, undefined);
});

test('impide escaneos simultáneos y registra ambos intentos', async () => {
  let release: (() => void) | undefined;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  let executions = 0;
  const scheduler = new ScanScheduler(enabledConfiguration, async () => {
    executions += 1;
    await pending;
    return {} as never;
  });

  const first = scheduler.trigger('manual');
  const skipped = await scheduler.trigger('scheduled');
  assert.equal(skipped.status, 'SKIPPED');
  assert.match(skipped.error ?? '', /ejecución/);
  assert.equal(scheduler.status().state, 'running');
  release?.();
  const completed = await first;

  assert.equal(completed.status, 'COMPLETED');
  assert.equal(executions, 1);
  assert.equal(scheduler.status().completedRuns, 1);
  assert.equal(scheduler.status().skippedRuns, 1);
  assert.equal(scheduler.status().history.length, 2);
});

test('registra fallos sin exponer el mensaje interno de una dependencia', async () => {
  const scheduler = new ScanScheduler(enabledConfiguration, async () => {
    throw new Error('token-secreto-no-debe-salir');
  });

  const result = await scheduler.trigger('scheduled');

  assert.equal(result.status, 'FAILED');
  assert.doesNotMatch(result.error ?? '', /token-secreto/);
  assert.equal(scheduler.status().state, 'error');
  assert.equal(scheduler.status().failedRuns, 1);
});

test('permite un escaneo manual aunque la programación periódica esté deshabilitada', async () => {
  let executions = 0;
  const scheduler = new ScanScheduler({
    ...enabledConfiguration,
    enabled: false,
  }, async () => {
    executions += 1;
    return {} as never;
  });

  const manual = await scheduler.trigger('manual');
  const scheduled = await scheduler.trigger('scheduled');

  assert.equal(manual.status, 'COMPLETED');
  assert.equal(scheduled.status, 'SKIPPED');
  assert.equal(executions, 1);
});

import { execFile } from 'node:child_process';
import { mkdir, writeFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { promisify } from 'node:util';
import { runDetection } from '../server/detection/engine';
import { RULE_CATALOG } from '../server/detection/ruleCatalog';
import { FlociGCPConnector } from '../server/gcp/flociConnector';
import {
  calculateValidationMetrics,
  summarizeDurations,
  type ValidationObservation,
} from '../server/validation/detectionMetrics';

const execute = promisify(execFile);
const repetitions = Number.parseInt(process.env.CINDER_VALIDATION_REPETITIONS ?? '5', 10);
if (!Number.isInteger(repetitions) || repetitions < 1 || repetitions > 30) {
  throw new Error('CINDER_VALIDATION_REPETITIONS debe estar entre 1 y 30.');
}

const repositoryRoot = path.resolve(import.meta.dirname, '..');
const outputDirectory = path.join(repositoryRoot, 'output', 'validation');
const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
const jsonPath = path.join(outputDirectory, `detection-matrix-${stamp}.json`);
const csvPath = path.join(outputDirectory, `detection-matrix-${stamp}.csv`);
const enabledRules = RULE_CATALOG.filter((rule) => rule.enabledByDefault);
const observations: ValidationObservation[] = [];
const executions: Array<{
  run: number;
  scenario: 'vulnerable' | 'safe';
  assetCount: number;
  findingCount: number;
  collectionMs: number;
  detectionMs: number;
  totalMs: number;
}> = [];

const runScenario = async (run: number, scenario: 'vulnerable' | 'safe') => {
  await execute(path.join(repositoryRoot, 'scripts', 'floci-scenario.sh'), [scenario], {
    cwd: repositoryRoot,
    env: process.env,
  });
  const startedAt = performance.now();
  const collectionStartedAt = performance.now();
  const collection = await new FlociGCPConnector(process.env).collectSecurityAssets();
  const collectionMs = performance.now() - collectionStartedAt;
  const detectionStartedAt = performance.now();
  const result = runDetection(collection);
  const detectionMs = performance.now() - detectionStartedAt;
  const totalMs = performance.now() - startedAt;
  const observedByRule = new Map<string, number>();
  for (const finding of result.findings) {
    observedByRule.set(finding.ruleId, (observedByRule.get(finding.ruleId) ?? 0) + 1);
  }
  for (const rule of enabledRules) {
    observations.push({
      run,
      scenario,
      ruleId: rule.id,
      expectedCount: scenario === 'vulnerable' ? 1 : 0,
      observedCount: observedByRule.get(rule.id) ?? 0,
      collectionMs,
      detectionMs,
      totalMs,
    });
  }
  executions.push({
    run,
    scenario,
    assetCount: result.assetCount,
    findingCount: result.findings.length,
    collectionMs,
    detectionMs,
    totalMs,
  });
};

try {
  for (let run = 1; run <= repetitions; run += 1) {
    await runScenario(run, 'vulnerable');
    await runScenario(run, 'safe');
    console.log(`Repetición ${run}/${repetitions}: escenarios vulnerable y seguro completados.`);
  }
} finally {
  if (process.env.CINDER_VALIDATION_KEEP_SERVICES !== '1') {
    await execute(path.join(repositoryRoot, 'scripts', 'floci.sh'), ['stop', 'gcp'], { cwd: repositoryRoot }).catch(() => undefined);
  }
}

const metrics = calculateValidationMetrics(observations);
const report = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  laboratory: 'Floci GCP local',
  cloudResourcesCreated: false,
  repetitions,
  enabledRuleIds: enabledRules.map((rule) => rule.id),
  metrics,
  duration: {
    collection: summarizeDurations(executions.map((execution) => execution.collectionMs)),
    detection: summarizeDurations(executions.map((execution) => execution.detectionMs)),
    total: summarizeDurations(executions.map((execution) => execution.totalMs)),
  },
  executions,
  observations,
};

const csvHeader = 'run,scenario,ruleId,expectedCount,observedCount,classification,collectionMs,detectionMs,totalMs';
const csvRows = observations.map((observation) => {
  const classification = observation.expectedCount > 0
    ? observation.observedCount >= observation.expectedCount ? 'VP' : 'FN'
    : observation.observedCount > 0 ? 'FP' : 'VN';
  return [
    observation.run,
    observation.scenario,
    observation.ruleId,
    observation.expectedCount,
    observation.observedCount,
    classification,
    observation.collectionMs.toFixed(3),
    observation.detectionMs.toFixed(3),
    observation.totalMs.toFixed(3),
  ].join(',');
});

await mkdir(outputDirectory, { recursive: true });
await writeFile(jsonPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
await writeFile(csvPath, `${[csvHeader, ...csvRows].join('\n')}\n`, 'utf8');
await copyFile(jsonPath, path.join(outputDirectory, 'detection-matrix-latest.json'));
await copyFile(csvPath, path.join(outputDirectory, 'detection-matrix-latest.csv'));

console.log(JSON.stringify({ metrics, duration: report.duration, jsonPath, csvPath }, null, 2));
if (metrics.falsePositives > 0 || metrics.falseNegatives > 0) process.exitCode = 1;

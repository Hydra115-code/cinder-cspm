import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateValidationMetrics, summarizeDurations } from '../server/validation/detectionMetrics';

test('calcula VP, FP, FN, VN y métricas derivadas sin redondear la evidencia', () => {
  const base = { run: 1, collectionMs: 10, detectionMs: 2, totalMs: 12 } as const;
  const metrics = calculateValidationMetrics([
    { ...base, scenario: 'vulnerable', ruleId: 'rule-a', expectedCount: 1, observedCount: 1 },
    { ...base, scenario: 'vulnerable', ruleId: 'rule-b', expectedCount: 1, observedCount: 0 },
    { ...base, scenario: 'safe', ruleId: 'rule-a', expectedCount: 0, observedCount: 1 },
    { ...base, scenario: 'safe', ruleId: 'rule-b', expectedCount: 0, observedCount: 0 },
  ]);

  assert.deepEqual(metrics, {
    truePositives: 1,
    falsePositives: 1,
    falseNegatives: 1,
    trueNegatives: 1,
    precision: 0.5,
    sensitivity: 0.5,
    specificity: 0.5,
    f1Score: 0.5,
    accuracy: 0.5,
  });
});

test('resume tiempos con mínimo, máximo, promedio y mediana', () => {
  assert.deepEqual(summarizeDurations([4, 1, 3, 2]), {
    minimumMs: 1,
    maximumMs: 4,
    averageMs: 2.5,
    medianMs: 2.5,
  });
});

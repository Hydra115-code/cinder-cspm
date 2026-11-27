export interface ValidationObservation {
  run: number;
  scenario: 'vulnerable' | 'safe';
  ruleId: string;
  expectedCount: number;
  observedCount: number;
  collectionMs: number;
  detectionMs: number;
  totalMs: number;
}

export interface ValidationMetrics {
  truePositives: number;
  falsePositives: number;
  falseNegatives: number;
  trueNegatives: number;
  precision: number | null;
  sensitivity: number | null;
  specificity: number | null;
  f1Score: number | null;
  accuracy: number | null;
}

const ratio = (numerator: number, denominator: number): number | null =>
  denominator === 0 ? null : numerator / denominator;

export const calculateValidationMetrics = (
  observations: ValidationObservation[],
): ValidationMetrics => {
  let truePositives = 0;
  let falsePositives = 0;
  let falseNegatives = 0;
  let trueNegatives = 0;

  for (const observation of observations) {
    truePositives += Math.min(observation.expectedCount, observation.observedCount);
    falseNegatives += Math.max(0, observation.expectedCount - observation.observedCount);
    falsePositives += Math.max(0, observation.observedCount - observation.expectedCount);
    if (observation.expectedCount === 0 && observation.observedCount === 0) trueNegatives += 1;
  }

  const precision = ratio(truePositives, truePositives + falsePositives);
  const sensitivity = ratio(truePositives, truePositives + falseNegatives);
  const specificity = ratio(trueNegatives, trueNegatives + falsePositives);
  const f1Score = precision === null || sensitivity === null || precision + sensitivity === 0
    ? null
    : 2 * precision * sensitivity / (precision + sensitivity);
  const accuracy = ratio(
    truePositives + trueNegatives,
    truePositives + trueNegatives + falsePositives + falseNegatives,
  );

  return {
    truePositives,
    falsePositives,
    falseNegatives,
    trueNegatives,
    precision,
    sensitivity,
    specificity,
    f1Score,
    accuracy,
  };
};

export const summarizeDurations = (values: number[]) => {
  if (values.length === 0) return { minimumMs: 0, maximumMs: 0, averageMs: 0, medianMs: 0 };
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
  return {
    minimumMs: Math.min(...values),
    maximumMs: Math.max(...values),
    averageMs: values.reduce((sum, value) => sum + value, 0) / values.length,
    medianMs: median,
  };
};

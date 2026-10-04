import { runDetection } from '../server/detection/engine';
import { FlociGCPConnector } from '../server/gcp/flociConnector';

const expected = Number.parseInt(process.argv[2] ?? '', 10);
if (!Number.isInteger(expected) || expected < 0) {
  throw new Error('Uso: tsx scripts/verify-floci-detection.ts <hallazgos-esperados>');
}

const collection = await new FlociGCPConnector().collectSecurityAssets();
const result = runDetection(collection);

if (result.findings.length !== expected) {
  console.error(JSON.stringify({ expected, actual: result.findings.length, findings: result.findings }, null, 2));
  process.exit(1);
}

console.log(`Cinder evaluó ${result.assetCount} activos y produjo ${result.findings.length} hallazgo(s), como se esperaba.`);

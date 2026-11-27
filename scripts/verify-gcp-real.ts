import 'dotenv/config';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { runDetection } from '../server/detection/engine';
import { CloudAssetConnector } from '../server/gcp/cloudAsset';

const startedAt = Date.now();
const connector = new CloudAssetConnector();

const connection = await connector.verifyConnection();
const collection = await connector.collectSecurityAssets();
const detection = runDetection(collection);

const summary = {
  schemaVersion: 1,
  status: 'passed',
  source: 'google-cloud',
  projectId: collection.projectId,
  scope: collection.scope,
  connectionAssetsVisible: connection.discoveredAssets,
  assetsEvaluated: detection.assetCount,
  rulesExecuted: detection.ruleCount,
  findingsDetected: detection.findings.length,
  connectorDurationMs: Date.now() - startedAt,
  checkedAt: new Date().toISOString(),
};

const outputDirectory = join(process.cwd(), 'output', 'validation');
const stamp = summary.checkedAt.replace(/[-:.]/g, '').replace('Z', 'Z');
const outputPath = join(outputDirectory, `gcp-real-validation-${stamp}.json`);
await mkdir(outputDirectory, { recursive: true });
await writeFile(outputPath, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
await writeFile(join(outputDirectory, 'gcp-real-latest.json'), `${JSON.stringify(summary, null, 2)}\n`, 'utf8');

console.log(JSON.stringify({ ...summary, evidenceFile: outputPath }, null, 2));

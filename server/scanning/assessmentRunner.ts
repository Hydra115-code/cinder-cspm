import type { CSPMDataSnapshot } from '../../src/services/cspmDataSource';
import type { AlertDispatcher } from '../alerts/webhookAlerts';
import { runDetection } from '../detection/engine';
import type { RuleSelectionEnvironment } from '../detection/ruleCatalog';
import type { GCPConnector } from '../gcp/cloudAsset';
import { createLiveSnapshot } from '../gcp/liveSnapshot';
import type { SnapshotStore } from '../persistence/snapshotStore';

export type AssessmentRunner = () => Promise<CSPMDataSnapshot>;

interface AssessmentRunnerDependencies {
  cloudAssetConnector: GCPConnector;
  snapshotStore: SnapshotStore;
  alertDispatcher: AlertDispatcher;
  detectionEnvironment?: RuleSelectionEnvironment;
}

/**
 * Ejecuta el mismo flujo de sólo lectura para solicitudes manuales y programadas.
 */
export const createAssessmentRunner = ({
  cloudAssetConnector,
  snapshotStore,
  alertDispatcher,
  detectionEnvironment = process.env,
}: AssessmentRunnerDependencies): AssessmentRunner => async () => {
  const [discovery, collection] = await Promise.all([
    cloudAssetConnector.discoverAssets(),
    cloudAssetConnector.collectSecurityAssets(),
  ]);
  const snapshot = createLiveSnapshot(
    discovery,
    runDetection(collection, { environment: detectionEnvironment }),
  );
  const persistedSnapshot = await snapshotStore.recordSnapshot(snapshot);
  await alertDispatcher.dispatch(persistedSnapshot);
  return persistedSnapshot;
};

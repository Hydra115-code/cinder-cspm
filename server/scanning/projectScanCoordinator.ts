import type { CSPMDataSnapshot } from '../../src/services/cspmDataSource';
import type { AlertDispatcher } from '../alerts/webhookAlerts';
import type { RuleSelectionEnvironment } from '../detection/ruleCatalog';
import type { GCPConnector } from '../gcp/cloudAsset';
import type { SnapshotStore } from '../persistence/snapshotStore';
import { createAssessmentRunner } from './assessmentRunner';

export type ProjectConnectorFactory = (projectId: string, organizationId?: string) => GCPConnector;

interface ProjectScanCoordinatorDependencies {
  connectorFactory: ProjectConnectorFactory;
  snapshotStore: SnapshotStore;
  alertDispatcher: AlertDispatcher;
  detectionEnvironment?: RuleSelectionEnvironment;
}

export class ProjectScanConflictError extends Error {
  constructor(readonly projectId: string) {
    super(`Ya existe una evaluación activa para ${projectId}.`);
    this.name = 'ProjectScanConflictError';
  }
}

export class ProjectScanCoordinator {
  private readonly runningProjects = new Set<string>();
  private readonly latestSnapshots = new Map<string, CSPMDataSnapshot>();

  constructor(private readonly dependencies: ProjectScanCoordinatorDependencies) {}

  async run(projectId: string, organizationId?: string): Promise<CSPMDataSnapshot> {
    if (this.runningProjects.has(projectId)) throw new ProjectScanConflictError(projectId);
    this.runningProjects.add(projectId);
    try {
      const runner = createAssessmentRunner({
        cloudAssetConnector: this.dependencies.connectorFactory(projectId, organizationId),
        snapshotStore: this.dependencies.snapshotStore,
        alertDispatcher: this.dependencies.alertDispatcher,
        detectionEnvironment: this.dependencies.detectionEnvironment,
      });
      const snapshot = await runner();
      this.latestSnapshots.set(projectId, structuredClone(snapshot));
      return snapshot;
    } finally {
      this.runningProjects.delete(projectId);
    }
  }

  latest(projectId: string): CSPMDataSnapshot | undefined {
    const snapshot = this.latestSnapshots.get(projectId);
    return snapshot ? structuredClone(snapshot) : undefined;
  }

  isRunning(projectId: string): boolean {
    return this.runningProjects.has(projectId);
  }
}

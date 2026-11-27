import express, { type Express, type RequestHandler } from 'express';
import { createMockSnapshot } from '../src/services/cspmDataSource';
import {
  GCPConfigurationError,
  GCPConnectionError,
  type GCPConnector,
} from './gcp/cloudAsset';
import { createProjectConnectorFactory } from './gcp/flociConnector';
import { getEffectiveRuleCatalog, type RuleSelectionEnvironment } from './detection/ruleCatalog';
import {
  createSnapshotStore,
  PersistenceError,
  type SnapshotStore,
} from './persistence/snapshotStore';
import {
  createAlertDispatcher,
  type AlertDispatcher,
} from './alerts/webhookAlerts';
import type { ScanScheduler } from './scheduling/scanScheduler';
import {
  createApiAuthentication,
  type AuthenticatedIdentity,
  type ApiAuthentication,
  type AuthenticationEnvironment,
} from './auth/oidcAuth';
import {
  createWorkspaceAccess,
  type OrganizationMembership,
  type WorkspaceAccess,
  WorkspaceAccessError,
} from './auth/workspaceAccess';
import {
  ProjectScanConflictError,
  ProjectScanCoordinator,
  type ProjectConnectorFactory,
} from './scanning/projectScanCoordinator';

interface AppDependencies {
  cloudAssetConnector?: GCPConnector;
  snapshotStore?: SnapshotStore;
  alertDispatcher?: AlertDispatcher;
  detectionEnvironment?: RuleSelectionEnvironment;
  scanScheduler?: ScanScheduler;
  authentication?: ApiAuthentication;
  authenticationEnvironment?: AuthenticationEnvironment;
  workspaceAccess?: WorkspaceAccess;
  connectorFactory?: ProjectConnectorFactory;
  projectScanCoordinator?: ProjectScanCoordinator;
}

export const createApp = ({
  cloudAssetConnector,
  snapshotStore = createSnapshotStore(),
  alertDispatcher,
  detectionEnvironment = process.env,
  scanScheduler,
  authentication,
  authenticationEnvironment = process.env,
  workspaceAccess = createWorkspaceAccess(process.env),
  connectorFactory,
  projectScanCoordinator,
}: AppDependencies = {}): Express => {
  const app = express();
  const alerts = alertDispatcher ?? createAlertDispatcher(process.env, snapshotStore);
  const auth = authentication ?? createApiAuthentication(authenticationEnvironment);
  const connectors = connectorFactory
    ?? (cloudAssetConnector
      ? () => cloudAssetConnector
      : createProjectConnectorFactory(process.env));
  const projectScans = projectScanCoordinator ?? new ProjectScanCoordinator({
    connectorFactory: connectors,
    snapshotStore,
    alertDispatcher: alerts,
    detectionEnvironment,
  });
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  const configuredProjectId = (): string | undefined => process.env.CINDER_GCP_CONNECTOR === 'floci'
    ? process.env.FLOCI_GCP_PROJECT_ID?.trim()
    : process.env.GCP_PROJECT_ID?.trim();

  const requestProjectId = (request: express.Request): string | undefined =>
    request.header('x-cinder-project-id')?.trim() || configuredProjectId();

  const requireWorkspace: RequestHandler = async (request, response, next) => {
    try {
      const identity = response.locals.identity as AuthenticatedIdentity | undefined;
      if (!identity) {
        response.status(401).json({ error: 'authentication_required', message: 'Se requiere una sesión válida.' });
        return;
      }
      const context = await workspaceAccess.contextFor(identity);
      const requestedOrganizationId = request.header('x-cinder-organization-id')?.trim();
      const workspace = requestedOrganizationId
        ? context.organizations.find((organization) => organization.id === requestedOrganizationId)
        : context.organizations[0];
      if (!workspace) {
        response.status(403).json({
          error: 'organization_access_denied',
          message: 'La identidad no pertenece a la organización solicitada.',
        });
        return;
      }
      identity.role = workspace.role;
      response.locals.workspace = workspace;
      response.locals.workspaceContext = context;
      next();
    } catch (error) {
      response.status(503).json({
        error: 'workspace_access_unavailable',
        message: error instanceof WorkspaceAccessError ? error.message : 'No fue posible resolver la organización.',
      });
    }
  };

  const requireProject = (getProjectId: (request: express.Request) => string | undefined): RequestHandler =>
    (request, response, next) => {
      const projectId = getProjectId(request);
      const workspace = response.locals.workspace as OrganizationMembership | undefined;
      if (!projectId || !workspace?.projects.includes(projectId)) {
        response.status(403).json({
          error: 'project_access_denied',
          message: 'La sesión no tiene acceso al proyecto solicitado.',
        });
        return;
      }
      next();
    };

  const validateHistoryProjectId: RequestHandler = (request, response, next) => {
    const projectId = typeof request.query.projectId === 'string' ? request.query.projectId.trim() : '';
    if (!/^[a-z][a-z0-9-]{4,62}$/.test(projectId)) {
      response.status(400).json({ error: 'invalid_project_id', message: 'projectId no tiene un formato válido.' });
      return;
    }
    next();
  };

  app.get('/api/v1/health', async (_request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    const persistence = await snapshotStore.health();
    response.json({
      status: persistence.status === 'error' ? 'degraded' : 'ok',
      service: 'cinder-cspm-api',
      gcpConnector: 'available',
      persistence,
      alerting: alerts.health(),
      authentication: auth.health(),
      workspaceAccess: workspaceAccess.health(),
      scheduling: scanScheduler?.status() ?? {
        enabled: false,
        state: 'disabled',
      },
      schemaVersion: 1,
    });
  });

  app.get('/api/v1/session', auth.requireIdentity, async (_request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    try {
      const identity = response.locals.identity as AuthenticatedIdentity;
      response.json(await workspaceAccess.contextFor(identity));
    } catch (error) {
      response.status(503).json({
        error: 'workspace_access_unavailable',
        message: error instanceof WorkspaceAccessError ? error.message : 'No fue posible resolver la sesión.',
      });
    }
  });

  app.get('/api/v1/gcp/connection', auth.requireIdentity, requireWorkspace, auth.requirePermission('posture:read'), requireProject(requestProjectId), async (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    try {
      const workspace = response.locals.workspace as OrganizationMembership;
      response.json(await connectors(requestProjectId(request)!, workspace.id).verifyConnection());
    } catch (error) {
      if (error instanceof GCPConfigurationError) {
        response.status(503).json({ error: 'configuration_error', message: error.message });
        return;
      }
      if (error instanceof GCPConnectionError) {
        response.status(error.httpStatus).json({ error: error.publicCode, message: error.message });
        return;
      }

      response.status(503).json({
        error: 'gcp_unavailable',
        message: 'No fue posible verificar la conexión con Google Cloud.',
      });
    }
  });

  app.get('/api/v1/gcp/dashboard', auth.requireIdentity, requireWorkspace, auth.requirePermission('posture:read'), requireProject(requestProjectId), async (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    try {
      const projectId = requestProjectId(request)!;
      const snapshot = projectScans.latest(projectId)
        ?? await snapshotStore.loadLatestSnapshot(projectId);
      if (!snapshot) {
        response.status(404).json({
          error: 'snapshot_not_found',
          message: 'Todavía no existe una evaluación. Un analista debe iniciar el primer escaneo.',
        });
        return;
      }
      response.json(snapshot);
    } catch (error) {
      response.status(503).json({
        error: 'persistence_unavailable',
        message: error instanceof PersistenceError ? error.message : 'No fue posible consultar el último resultado.',
      });
    }
  });

  app.get('/api/v1/scans/schedule', auth.requireIdentity, requireWorkspace, auth.requirePermission('posture:read'), (_request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.json(scanScheduler?.status() ?? {
      enabled: false,
      state: 'disabled',
      message: 'El programador no fue inicializado por este proceso.',
    });
  });

  app.post('/api/v1/scans/run', auth.requireIdentity, requireWorkspace, auth.requirePermission('scan:run'), requireProject(requestProjectId), async (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    const projectId = requestProjectId(request)!;
    const workspace = response.locals.workspace as OrganizationMembership;
    try {
      response.status(201).json(await projectScans.run(projectId, workspace.id));
    } catch (error) {
      if (error instanceof ProjectScanConflictError) {
        response.status(409).json({ error: 'scan_already_running', message: error.message });
        return;
      }
      if (error instanceof GCPConfigurationError) {
        response.status(503).json({ error: 'configuration_error', message: error.message });
        return;
      }
      if (error instanceof GCPConnectionError) {
        response.status(error.httpStatus).json({ error: error.publicCode, message: error.message });
        return;
      }
      response.status(503).json({
        error: 'scan_failed',
        message: error instanceof PersistenceError ? error.message : 'La evaluación no pudo completarse.',
      });
    }
  });

  app.get('/api/v1/detection/rules', auth.requireIdentity, requireWorkspace, auth.requirePermission('posture:read'), (_request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    try {
      response.json({ schemaVersion: 1, rules: getEffectiveRuleCatalog(detectionEnvironment) });
    } catch (error) {
      response.status(503).json({
        error: 'rule_configuration_error',
        message: error instanceof Error ? error.message : 'La configuración del catálogo de reglas no es válida.',
      });
    }
  });

  app.get('/api/v1/gcp/history', auth.requireIdentity, requireWorkspace, auth.requirePermission('posture:read'), validateHistoryProjectId, requireProject((request) => typeof request.query.projectId === 'string' ? request.query.projectId.trim() : undefined), async (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    const projectId = typeof request.query.projectId === 'string' ? request.query.projectId.trim() : '';
    const requestedLimit = typeof request.query.limit === 'string' ? Number.parseInt(request.query.limit, 10) : 25;
    try {
      response.json(await snapshotStore.loadHistory(projectId, requestedLimit));
    } catch (error) {
      response.status(503).json({
        error: 'persistence_unavailable',
        message: error instanceof PersistenceError ? error.message : 'No fue posible consultar el historial.',
      });
    }
  });

  app.get('/api/v1/dashboard', (_request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.json(createMockSnapshot());
  });

  app.use('/api', (_request, response) => {
    response.status(404).json({
      error: 'not_found',
      message: 'El endpoint solicitado no existe.',
    });
  });

  return app;
};

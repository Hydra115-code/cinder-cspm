import 'dotenv/config';
import { existsSync } from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createApp } from './app';
import { createAlertDispatcher } from './alerts/webhookAlerts';
import { createProjectConnectorFactory } from './gcp/flociConnector';
import { validateManagedIdentityConfiguration } from './gcp/managedIdentity';
import { createSnapshotStore } from './persistence/snapshotStore';
import { createScanScheduler } from './scheduling/scanScheduler';
import { createApiAuthentication } from './auth/oidcAuth';
import { createWorkspaceAccess } from './auth/workspaceAccess';
import { ProjectScanCoordinator } from './scanning/projectScanCoordinator';

const port = Number.parseInt(process.env.CSPM_API_PORT ?? process.env.PORT ?? '3100', 10);
const host = process.env.CSPM_API_HOST?.trim() || '127.0.0.1';

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('CSPM_API_PORT debe ser un puerto válido.');
}

const snapshotStore = createSnapshotStore();
await snapshotStore.initialize();
const alertDispatcher = createAlertDispatcher(process.env, snapshotStore);
if (process.env.CINDER_GCP_CONNECTOR !== 'floci') validateManagedIdentityConfiguration(process.env);
const connectorFactory = createProjectConnectorFactory(process.env);
const projectScanCoordinator = new ProjectScanCoordinator({
  connectorFactory,
  snapshotStore,
  alertDispatcher,
});
const defaultProjectId = process.env.CINDER_GCP_CONNECTOR === 'floci'
  ? process.env.FLOCI_GCP_PROJECT_ID?.trim()
  : process.env.GCP_PROJECT_ID?.trim();
if (!defaultProjectId) throw new Error('Configura el proyecto predeterminado de Cinder.');
const defaultOrganizationId = process.env.CINDER_DEFAULT_ORGANIZATION_ID?.trim() || 'cinder-default';
const scanScheduler = createScanScheduler(
  process.env,
  () => projectScanCoordinator.run(defaultProjectId, defaultOrganizationId),
);
const authentication = createApiAuthentication(process.env);
const workspaceAccess = createWorkspaceAccess(process.env);
await workspaceAccess.initialize();

const app = createApp({
  snapshotStore,
  alertDispatcher,
  scanScheduler,
  authentication,
  workspaceAccess,
  connectorFactory,
  projectScanCoordinator,
});
const staticDirectory = path.resolve(process.cwd(), 'dist');
if (existsSync(staticDirectory)) app.use(express.static(staticDirectory));

const server = app.listen(port, host, () => {
  console.log(`Cinder-CSPM disponible en http://${host}:${port}`);
  scanScheduler.start();
});

const shutdown = () => {
  scanScheduler.stop();
  server.close(() => {
    void Promise.all([snapshotStore.close(), workspaceAccess.close()]).finally(() => process.exit(0));
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

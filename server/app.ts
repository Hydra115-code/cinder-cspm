import express, { type Express } from 'express';
import { createMockSnapshot } from '../src/services/cspmDataSource';
import {
  GCPConfigurationError,
  GCPConnectionError,
  type GCPConnector,
} from './gcp/cloudAsset';
import { createGCPConnector } from './gcp/flociConnector';
import { createLiveSnapshot } from './gcp/liveSnapshot';
import { runDetection } from './detection/engine';

interface AppDependencies {
  cloudAssetConnector?: GCPConnector;
}

export const createApp = ({ cloudAssetConnector = createGCPConnector() }: AppDependencies = {}): Express => {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/v1/health', (_request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.json({
      status: 'ok',
      service: 'cinder-cspm-api',
      dataSource: 'mock',
      gcpConnector: 'available',
      schemaVersion: 1,
    });
  });

  app.get('/api/v1/gcp/connection', async (_request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    try {
      response.json(await cloudAssetConnector.verifyConnection());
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

  app.get('/api/v1/gcp/dashboard', async (_request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    try {
      const [discovery, collection] = await Promise.all([
        cloudAssetConnector.discoverAssets(),
        cloudAssetConnector.collectSecurityAssets(),
      ]);
      response.json(createLiveSnapshot(discovery, runDetection(collection)));
    } catch (error) {
      if (error instanceof GCPConfigurationError) {
        response.status(503).json({ error: 'configuration_error', message: error.message });
        return;
      }
      if (error instanceof GCPConnectionError) {
        response.status(error.httpStatus).json({ error: error.publicCode, message: error.message });
        return;
      }
      response.status(503).json({ error: 'gcp_unavailable', message: 'No fue posible cargar el inventario de Google Cloud.' });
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

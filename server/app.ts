import express, { type Express } from 'express';
import { createMockSnapshot } from '../src/services/cspmDataSource';

export const createApp = (): Express => {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/v1/health', (_request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.json({
      status: 'ok',
      service: 'cinder-cspm-api',
      dataSource: 'mock',
      schemaVersion: 1,
    });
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

import 'dotenv/config';
import { createApp } from './app';

const port = Number.parseInt(process.env.CSPM_API_PORT ?? '3100', 10);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('CSPM_API_PORT debe ser un puerto válido.');
}

const server = createApp().listen(port, '127.0.0.1', () => {
  console.log(`Cinder-CSPM API disponible en http://127.0.0.1:${port}/api/v1`);
});

const shutdown = () => {
  server.close(() => process.exit(0));
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

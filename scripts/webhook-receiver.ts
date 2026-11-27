import express from 'express';

const port = Number.parseInt(process.env.CINDER_WEBHOOK_RECEIVER_PORT ?? '3200', 10);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('CINDER_WEBHOOK_RECEIVER_PORT debe ser un puerto válido.');
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

app.post('/cinder', (request, response) => {
  const event = request.body as {
    eventType?: string;
    eventId?: string;
    finding?: { severity?: string; ruleId?: string; title?: string; targetResource?: string };
  };
  if (event.eventType !== 'cinder.finding.detected' || !event.eventId || !event.finding) {
    response.status(400).json({ error: 'invalid_event' });
    return;
  }
  console.log(JSON.stringify({
    eventId: event.eventId,
    severity: event.finding.severity,
    ruleId: event.finding.ruleId,
    title: event.finding.title,
    targetResource: event.finding.targetResource,
  }, null, 2));
  response.status(204).end();
});

app.listen(port, '127.0.0.1', () => {
  console.log(`Receptor de prueba disponible en http://127.0.0.1:${port}/cinder`);
});

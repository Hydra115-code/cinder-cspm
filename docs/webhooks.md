# Alertas externas por webhook

Cinder envía un evento por cada hallazgo nuevo con estado `OPEN` cuya severidad sea igual o superior al umbral configurado. El valor predeterminado es `HIGH`, por lo que se notifican hallazgos `CRITICAL` y `HIGH`.

## Configuración

Las variables pertenecen exclusivamente al backend:

```env
CINDER_ALERT_WEBHOOK_URL=https://receptor.example.com/cinder
CINDER_ALERT_WEBHOOK_TOKEN=
CINDER_ALERT_MIN_SEVERITY=HIGH
CINDER_ALERT_TIMEOUT_MS=5000
CINDER_ALERT_MAX_ATTEMPTS=3
```

- `CINDER_ALERT_WEBHOOK_URL`: si está vacía, el canal permanece deshabilitado.
- `CINDER_ALERT_WEBHOOK_TOKEN`: agrega `Authorization: Bearer <token>` cuando existe.
- `CINDER_ALERT_MIN_SEVERITY`: acepta `CRITICAL`, `HIGH`, `MEDIUM` o `LOW`.
- `CINDER_ALERT_TIMEOUT_MS`: tiempo máximo por intento, entre 100 y 30000 ms.
- `CINDER_ALERT_MAX_ATTEMPTS`: entre uno y cinco intentos.

Las URL remotas deben usar HTTPS. HTTP sólo se permite para `localhost`, `127.0.0.1` o `::1` durante pruebas locales. Ninguna variable de alertamiento debe utilizar el prefijo `VITE_`.

## Contrato del evento

```json
{
  "schemaVersion": 1,
  "eventType": "cinder.finding.detected",
  "eventId": "cinder.finding.detected:project-id:fnd-id",
  "occurredAt": "2026-10-22T18:00:00.000Z",
  "project": {
    "id": "project-id",
    "name": "project-id"
  },
  "scan": {
    "id": "assessment-1792692000000",
    "completedAt": "2026-10-22T18:00:00.000Z"
  },
  "finding": {
    "id": "fnd-id",
    "ruleId": "GCP-STORAGE-002",
    "title": "Bucket accesible públicamente mediante IAM",
    "severity": "CRITICAL",
    "service": "Cloud Storage",
    "targetResource": "//storage.googleapis.com/public-data",
    "complianceTag": "CIS GCP 5.1",
    "status": "OPEN",
    "description": "El bucket concede acceso a allUsers."
  }
}
```

El payload no incluye `rawJsonContext`, tokens ni recetas de remediación. El encabezado `X-Cinder-Event-Id` contiene el mismo identificador estable del cuerpo para que el receptor también pueda deduplicar.

## Deduplicación y reintentos

Cuando PostgreSQL está activo, `cspm_alert_deliveries` conserva cada intento y evita volver a entregar un hallazgo confirmado. En los modos `disabled` y `memory`, la deduplicación se mantiene mientras la API permanezca encendida.

Los errores HTTP 408, 429 y 5xx se reintentan. Un fallo definitivo no invalida el escaneo; queda registrado como `FAILED` y puede volver a intentarse en una evaluación posterior. La entrega utiliza semántica al menos una vez, por lo que el receptor debe respetar `eventId`.

## Prueba local

Terminal 1:

```bash
pnpm webhook:receiver
```

Terminal 2:

```bash
pnpm floci:scenario:vulnerable
CINDER_ALERT_WEBHOOK_URL=http://127.0.0.1:3200/cinder \
CINDER_ALERT_MIN_SEVERITY=HIGH \
pnpm api:floci
```

Terminal 3:

```bash
curl -s -X POST http://127.0.0.1:3100/api/v1/scans/run \
  | jq '{findings: (.findings | length), notifications: (.notifications | length)}'
```

El escenario vulnerable produce tres alertas externas: bucket público, firewall administrativo abierto y rol Editor. El disco sin CMEK permanece visible como hallazgo medio, pero no cruza el umbral predeterminado. Repetir la consulta durante la misma ejecución de la API no vuelve a entregar los tres eventos.

El estado operativo puede consultarse con:

```bash
curl -s http://127.0.0.1:3100/api/v1/health | jq '.alerting'
```

La integración HTTP real se valida de manera automatizada con:

```bash
pnpm test:webhook
```

# Escaneos programados

Cinder puede repetir automáticamente el mismo flujo de evaluación de sólo lectura que utiliza `POST /api/v1/scans/run`: descubre activos, recolecta la configuración necesaria, ejecuta el catálogo de reglas, persiste el snapshot y despacha las alertas configuradas.

La programación está deshabilitada de forma predeterminada. No crea, modifica ni elimina recursos en Google Cloud o Floci.

## Configuración

```dotenv
CINDER_SCAN_SCHEDULE_ENABLED=true
CINDER_SCAN_INTERVAL_MINUTES=60
CINDER_SCAN_RUN_ON_START=false
CINDER_SCAN_HISTORY_LIMIT=25
```

- `CINDER_SCAN_SCHEDULE_ENABLED`: activa el programador sólo cuando vale `true`.
- `CINDER_SCAN_INTERVAL_MINUTES`: intervalo entre ejecuciones, de 1 a 10 080 minutos.
- `CINDER_SCAN_RUN_ON_START`: ejecuta una evaluación al iniciar la API cuando vale `true`.
- `CINDER_SCAN_HISTORY_LIMIT`: conserva entre 1 y 100 resultados operativos recientes en memoria.

Después de cambiar el entorno, reinicia la API:

```bash
pnpm api
```

Para Floci puede utilizarse:

```bash
pnpm floci:start
pnpm api:floci
```

## Estado operativo

El endpoint `GET /api/v1/scans/schedule` expone el estado del programador, la siguiente ejecución, contadores y el historial reciente. `GET /api/v1/health` incluye un resumen bajo `scheduling`.

```bash
curl -sS http://127.0.0.1:3100/api/v1/scans/schedule
```

Una identidad con rol `analyst` o `admin` puede solicitar una ejecución manual aunque el intervalo automático esté deshabilitado:

```bash
curl -sS -X POST http://127.0.0.1:3100/api/v1/scans/run \
  -H "Authorization: Bearer $CINDER_ID_TOKEN"
```

El programador impide dos evaluaciones programadas simultáneas. Si una ejecución todavía está activa, el nuevo intento queda registrado como `SKIPPED`. La programación del siguiente intervalo ocurre al finalizar el intento previo, por lo que un escaneo lento no produce una acumulación de trabajos.

El historial operativo del programador se mantiene en memoria y se reinicia con el proceso. Los snapshots exitosos sí utilizan el mecanismo de persistencia configurado por `CINDER_PERSISTENCE`.

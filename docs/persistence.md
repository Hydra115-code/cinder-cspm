# Persistencia e historial

Cinder puede conservar proyectos, escaneos, recursos, hallazgos, evidencia y snapshots completos en PostgreSQL. La persistencia está deshabilitada por defecto para que el modo demo y las pruebas sin base sigan funcionando.

## Inicio local

El repositorio incluye un PostgreSQL 17 para Podman:

```bash
pnpm db:start
export DATABASE_URL=postgresql://cinder:cinder_local@127.0.0.1:5432/cinder
pnpm db:migrate
```

Activa la persistencia al iniciar la API:

```bash
CINDER_PERSISTENCE=postgres \
DATABASE_URL=postgresql://cinder:cinder_local@127.0.0.1:5432/cinder \
pnpm api:floci
```

Para desarrollo sin PostgreSQL se puede usar `CINDER_PERSISTENCE=memory`. Este modo conserva el historial únicamente mientras el proceso de la API permanezca encendido y no debe presentarse como persistencia productiva.

## Modelo inicial

- `cspm_projects`: alcance y origen de la conexión.
- `cspm_scan_runs`: ejecución, métricas y payload de cada evaluación.
- `cspm_resources`: último estado observado de cada recurso.
- `cspm_findings`: ciclo de vida y última evidencia conocida.
- `cspm_scan_findings`: relación histórica entre escaneos y hallazgos.
- `cspm_snapshot_history`: snapshot completo para reproducibilidad.
- `cspm_alert_deliveries`: intentos, estado HTTP y deduplicación durable de webhooks.
- `cspm_organizations`: espacios de trabajo y límites de pertenencia.
- `cspm_organization_members`: identidad OIDC, rol persistente y estado de acceso.
- `cspm_organization_projects`: proyectos visibles dentro de cada organización.
- `cspm_schema_migrations`: versión aplicada del esquema.

Los hallazgos que dejan de aparecer en una evaluación completa pasan a `RESOLVED`, pero su evidencia histórica permanece asociada a los escaneos anteriores.

Los webhooks confirmados permanecen en estado `DELIVERED` y no se vuelven a enviar en evaluaciones posteriores. Las entregas fallidas pueden reservarse nuevamente; un estado `PENDING` abandonado puede recuperarse después de cinco minutos.

## API

`POST /api/v1/scans/run` ejecuta la evaluación actual y, si PostgreSQL está activo, la guarda antes de responder. `GET /api/v1/gcp/dashboard` recupera el último snapshot sin ejecutar una nueva recolección. La respuesta incluye los escaneos recientes y la tendencia calculada.

El historial también puede consultarse directamente:

```http
GET /api/v1/gcp/history?projectId=cinder-security-lab&limit=25
```

`GET /api/v1/health` informa si la persistencia está `disabled`, `memory` o `postgres` y si la conexión está saludable.

## Producción

- Utilizar Cloud SQL PostgreSQL y una identidad administrada.
- Guardar `DATABASE_URL` en Secret Manager, nunca en variables `VITE_*` ni en Git.
- Configurar TLS con `DATABASE_SSL=require` y una cadena de confianza válida.
- Ejecutar las migraciones como un paso controlado del despliegue antes de iniciar la API.

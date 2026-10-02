# Contrato de datos del dashboard v1

La interfaz no consulta Google Cloud directamente. Consume una fuente `CSPMDataSource`, que puede ser el escenario local (`mock`) o el backend propio (`api`). Esto mantiene las credenciales y llamadas a GCP fuera del navegador.

## Configuración

```env
VITE_DATA_SOURCE=mock
VITE_CSPM_API_URL=/api/v1
CSPM_API_PORT=3100
```

Con `VITE_DATA_SOURCE=api`, el frontend realiza únicamente:

```http
GET /api/v1/dashboard
Accept: application/json
```

## Respuesta requerida

```ts
interface CSPMDataSnapshot {
  schemaVersion: 1;
  generatedAt: string; // ISO 8601
  projects: GCPProject[];
  findings: Finding[];
  scans: ScanExecution[];
  notifications: SecurityNotification[];
  serviceDistributions: ServiceDistribution[];
  trendHistory: TrendPoint[];
  cisBenchmarks: CISRequirement[];
  researchProtocol: ResearchProtocol;
}
```

La respuesta debe incluir al menos un proyecto. Todas las colecciones deben existir, aunque estén vacías. El frontend rechaza documentos con otra versión de esquema o sin las colecciones obligatorias.

## Límites de responsabilidad

- El navegador no recibe llaves de servicio ni tokens de Google Cloud.
- El backend autentica al usuario y aplica autorización antes de responder.
- Los colectores de Cloud Asset Inventory, Storage, Compute e IAM permanecen detrás del backend.
- La interfaz continúa siendo de sólo lectura: las recetas de remediación son recomendaciones.
- Los timestamps enviados por la API deben estar en UTC y en formato ISO 8601.

## Estados de integración

- `loading`: la UI muestra un esqueleto mientras obtiene el snapshot.
- `ready`: el contrato v1 fue validado y puede renderizarse.
- `error`: se muestra el problema y una acción explícita para reintentar.

El adaptador vive en `src/services/cspmDataSource.ts`. El cambio de `mock` a `api` no debe exigir modificaciones en los componentes visuales.

## Backend local de referencia

La Fase 5 incluye un backend Express de referencia que sirve el mismo contrato con datos de laboratorio:

```bash
pnpm api
VITE_DATA_SOURCE=api pnpm dev
```

Vite redirige `/api/*` a `http://127.0.0.1:3100`. También está disponible `GET /api/v1/health`. Este servidor aún no consulta GCP ni persiste información; reemplaza únicamente el transporte local para validar la integración completa.

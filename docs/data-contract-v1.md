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

Cuando el usuario entra al espacio conectado (`cinder:workspace-mode=gcp`), solicita en su lugar:

```http
GET /api/v1/gcp/dashboard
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

El backend Express de referencia sirve el mismo contrato para el espacio demo y para el espacio GCP conectado:

```bash
pnpm api
VITE_DATA_SOURCE=api pnpm dev
```

Vite redirige `/api/*` a `http://127.0.0.1:3100`. También está disponible `GET /api/v1/health`. `GET /api/v1/dashboard` conserva el snapshot de laboratorio; `GET /api/v1/gcp/dashboard` consulta GCP y ejecuta la evaluación real. Todavía no existe persistencia entre ejecuciones.

## Verificación real de Google Cloud

El backend expone una comprobación de sólo lectura independiente del snapshot simulado:

```http
GET /api/v1/gcp/connection
Accept: application/json
```

La ruta utiliza Application Default Credentials (ADC) y `@google-cloud/asset` para ejecutar `searchAllResources` sobre `GCP_ASSET_SCOPE`. Devuelve el proyecto verificado, el número de recursos descubiertos hasta el límite de seguridad y una muestra normalizada del inventario. No devuelve tokens, credenciales ni la respuesta interna completa de Google.

El endpoint `/api/v1/gcp/dashboard` combina `searchAllResources` con dos lecturas `listAssets` (`RESOURCE` e `IAM_POLICY`). Incorpora únicamente los tipos soportados en el alcance inicial: buckets, instancias, discos, firewalls y recursos IAM.

Después ejecuta cuatro reglas deterministas:

- acceso público a buckets mediante `allUsers` o `allAuthenticatedUsers`;
- SSH/RDP abierto a `0.0.0.0/0` o `::/0`;
- roles primitivos `Owner` o `Editor` concedidos a cuentas de servicio en el proyecto;
- discos sin CMEK, identificado explícitamente como control académico adicional.

Un control sin recursos aplicables se devuelve como `PARTIAL`, no como `COMPLIANT`. Los hallazgos incluyen evidencia serializada y recetas de remediación, pero `autoRemediable` permanece en `false`. El espacio demo continúa separado y utiliza su snapshot controlado.

## Conector local Floci

Para pruebas desechables, el backend puede sustituir Cloud Asset Inventory por Floci GCP sin cambiar el contrato que consume el frontend:

```env
CINDER_GCP_CONNECTOR=floci
FLOCI_GCP_ENDPOINT=http://127.0.0.1:4588
FLOCI_GCP_PROJECT_ID=floci-local
```

Floci no emula Cloud Asset Inventory. El adaptador consulta directamente Storage, Compute, IAM y Resource Manager en el endpoint local, normaliza las respuestas y después ejecuta el mismo motor de reglas. El snapshot identifica su origen como `Floci GCP · laboratorio local desechable`, de modo que la interfaz no lo presenta como evidencia obtenida de una nube real.

La guía operativa y las limitaciones están en [`docs/floci-lab.md`](./floci-lab.md).

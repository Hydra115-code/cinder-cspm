# Organizaciones, miembros y proyectos

Cinder agrupa el acceso en organizaciones. Cada identidad autenticada tiene una membresía con rol y cada organización mantiene una lista explícita de proyectos GCP visibles.

## Configuración inicial

```dotenv
CINDER_DEFAULT_ORGANIZATION_ID=cinder-security
CINDER_DEFAULT_ORGANIZATION_NAME=Cinder Security
CINDER_AUTH_PROJECT_IDS=project-alpha,project-beta
```

`GCP_PROJECT_ID` se agrega automáticamente a la organización. `CINDER_AUTH_PROJECT_IDS` permite registrar proyectos adicionales para consulta histórica y crecimiento posterior del conector.

En modo `disabled` o `memory`, el contexto se genera desde estas variables y dura lo mismo que el proceso. Con `CINDER_PERSISTENCE=postgres`, la primera solicitud de una identidad permitida crea su membresía inicial y PostgreSQL se vuelve la fuente de verdad del rol.

## Modelo PostgreSQL

- `cspm_organizations`: identificador y nombre de cada organización.
- `cspm_organization_members`: relación entre `sub` OIDC, correo, rol y estado.
- `cspm_organization_projects`: proyectos que puede consultar la organización.

La migración está en `server/persistence/migrations/003_organizations.sql` y se aplica con:

```bash
pnpm db:migrate
```

El rol sólo se toma del entorno al crear la membresía. Las solicitudes posteriores actualizan el correo observado, pero no elevan el rol almacenado. Un miembro con estado `suspended` deja de obtener un contexto activo.

## Contexto de sesión

```http
GET /api/v1/session
Authorization: Bearer <ID token>
```

Respuesta abreviada:

```json
{
  "subject": "109000000000000000000",
  "email": "analista@example.com",
  "organizations": [
    {
      "id": "cinder-security",
      "name": "Cinder Security",
      "role": "analyst",
      "projects": ["project-alpha", "project-beta"]
    }
  ]
}
```

El frontend envía `X-Cinder-Organization-Id` y `X-Cinder-Project-Id` en las solicitudes posteriores. El backend comprueba que la membresía esté activa y que el proyecto solicitado pertenezca a la organización antes de consultar snapshots, historial o GCP.

Cada proyecto obtiene su propio conector y bloqueo de ejecución. Dos proyectos distintos pueden evaluarse de forma concurrente, pero Cinder rechaza un segundo escaneo del mismo proyecto con HTTP `409`. El selector del perfil conserva el proyecto activo en el navegador y recarga el snapshot correspondiente.

## Identidad administrada por organización y proyecto

En desarrollo puede conservarse ADC como identidad directa. Para producción se recomienda que ADC sólo pueda generar credenciales temporales de cuentas de servicio lectoras. No se descargan llaves JSON ni se envían credenciales al navegador.

```dotenv
CINDER_GCP_SERVICE_ACCOUNT_MAP={"cinder-security/cinder-security-lab":"cinder-reader@cinder-security-lab.iam.gserviceaccount.com"}
CINDER_GCP_REQUIRE_MANAGED_IDENTITY=true
CINDER_GCP_IMPERSONATION_LIFETIME_SECONDS=900
```

Los selectores se evalúan del más específico al más general: `organización/proyecto`, `organización/*`, `proyecto` y `*`. Cuando `CINDER_GCP_REQUIRE_MANAGED_IDENTITY=true`, una solicitud sin coincidencia se rechaza en vez de utilizar ADC directamente. Floci ignora este mapa porque no contacta Google Cloud.

La identidad base necesita `roles/iam.serviceAccountTokenCreator` sobre la cuenta de servicio destino. La cuenta destino necesita permisos de lectura sobre el proyecto auditado y la API IAM Service Account Credentials debe estar habilitada:

```bash
gcloud services enable iamcredentials.googleapis.com --project=cinder-security-lab
gcloud iam service-accounts add-iam-policy-binding \
  cinder-reader@cinder-security-lab.iam.gserviceaccount.com \
  --member="user:TU_CORREO" \
  --role="roles/iam.serviceAccountTokenCreator"
gcloud projects add-iam-policy-binding cinder-security-lab \
  --member="serviceAccount:cinder-reader@cinder-security-lab.iam.gserviceaccount.com" \
  --role="roles/cloudasset.viewer"
```

El backend solicita tokens con alcance `cloud-platform` y una duración predeterminada de 900 segundos. Los permisos efectivos siguen limitados por IAM de la cuenta destino.
La configuración se valida al iniciar la API y el cliente autenticado se reutiliza por combinación de organización y proyecto.

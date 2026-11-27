# Autenticación OIDC

Cinder protege los endpoints que consultan Google Cloud, el historial, el catálogo de reglas y el estado del programador mediante tokens OIDC enviados como `Authorization: Bearer <token>`.

El frontend puede utilizar Google Identity Services. El backend no confía en los datos decodificados por el navegador: valida la firma con JWKS, el emisor, la audiencia, la expiración y la política local de identidades permitidas.

## Desarrollo y laboratorios

La autenticación permanece deshabilitada por defecto para que la demostración y Floci funcionen sin una cuenta externa:

```dotenv
CINDER_AUTH_MODE=disabled
```

Este modo no debe utilizarse al exponer la API en una red pública.

## Configuración de Google

En Google Cloud Console crea un cliente OAuth 2.0 de tipo **Aplicación web**. Agrega los orígenes autorizados que realmente utilizará la interfaz, por ejemplo:

```text
http://localhost:3000
https://cinder.example.com
```

No se necesita ni debe copiarse el Client Secret al navegador. El Client ID es público y se configura tanto en el frontend como como audiencia del backend:

```dotenv
VITE_GOOGLE_CLIENT_ID=000000000000-example.apps.googleusercontent.com

CINDER_AUTH_MODE=oidc
CINDER_OIDC_ISSUER=https://accounts.google.com
CINDER_OIDC_AUDIENCE=000000000000-example.apps.googleusercontent.com
CINDER_OIDC_JWKS_URL=https://www.googleapis.com/oauth2/v3/certs
CINDER_AUTH_ALLOWED_EMAILS=usuario@example.com
CINDER_AUTH_ALLOWED_DOMAINS=example.com
CINDER_AUTH_ALLOWED_SUBJECTS=
CINDER_AUTH_ALLOW_ANY_VALID_IDENTITY=false
CINDER_AUTH_DEFAULT_ROLE=viewer
CINDER_AUTH_ANALYST_EMAILS=analista@example.com
CINDER_AUTH_ADMIN_EMAILS=administrador@example.com
```

Las listas aceptan valores separados por comas. Basta con que la identidad coincida con un correo verificado, dominio permitido o `sub` autorizado. Para evitar una API abierta por accidente, el modo OIDC exige una política explícita. `CINDER_AUTH_ALLOW_ANY_VALID_IDENTITY=true` sólo es apropiado si cualquier cuenta validada por el proveedor debe tener acceso.

## Roles

Cinder asigna el rol configurado en `CINDER_AUTH_DEFAULT_ROLE` a toda identidad autorizada y después aplica las listas específicas por correo. Si un correo aparece en más de una lista, `admin` tiene prioridad sobre `analyst`.

| Rol | Lectura de estado, historial y reglas | Ejecutar evaluación | Administración futura |
| --- | --- | --- | --- |
| `viewer` | Sí | No | No |
| `analyst` | Sí | Sí | No |
| `admin` | Sí | Sí | Sí |

La evaluación manual utiliza `POST /api/v1/scans/run`. `GET /api/v1/gcp/dashboard` sólo recupera el último snapshot y está disponible para los tres roles.

Las membresías y proyectos autorizados se describen en [`organizations.md`](organizations.md). En PostgreSQL el rol persistido de la membresía sustituye al rol inicial calculado desde el entorno.

Después reinicia backend y frontend:

```bash
pnpm api
VITE_DATA_SOURCE=api pnpm dev
```

## Endpoints

Permanecen públicos:

- `GET /api/v1/health`
- `GET /api/v1/dashboard`, que entrega únicamente la demostración controlada

Requieren autenticación cuando `CINDER_AUTH_MODE=oidc`:

- `GET /api/v1/gcp/connection`
- `GET /api/v1/session`
- `GET /api/v1/gcp/dashboard`
- `GET /api/v1/gcp/history`
- `GET /api/v1/detection/rules`
- `GET /api/v1/scans/schedule`

Requiere rol `analyst` o `admin`:

- `POST /api/v1/scans/run`

El endpoint de historial sólo acepta proyectos asignados a la organización activa. Una solicitud sin token devuelve `401`; una identidad, organización o proyecto sin autorización devuelve `403`.

## Separación de credenciales

El token OIDC identifica al usuario de Cinder. Las Application Default Credentials identifican al backend ante Google Cloud. Son credenciales diferentes: el token del usuario nunca sustituye a ADC y ADC nunca se entrega al navegador.

# Contenedor e infraestructura

## Imagen única

El `Dockerfile` compila la interfaz con fuente `api`, empaqueta el backend y sirve ambos en el puerto 3100. También incluye el migrador y las migraciones SQL, pero no incorpora archivos `.env`, credenciales, documentación ni resultados de prueba.

```bash
podman build -t cinder-cspm:local .
podman run --rm -p 3100:3100 \
  -e GCP_PROJECT_ID=cinder-security-lab \
  -e GCP_ASSET_SCOPE=projects/cinder-security-lab \
  -e CINDER_PERSISTENCE=memory \
  cinder-cspm:local
```

La comprobación de salud queda disponible en `http://127.0.0.1:3100/api/v1/health` y la interfaz en la raíz.

## Entorno local con PostgreSQL

```bash
docker compose up --build
```

Compose espera a PostgreSQL, ejecuta las tres migraciones y sólo entonces inicia Cinder. La contraseña incluida es exclusivamente local.

## Terraform

El módulo `infra/terraform` habilita las API, crea Artifact Registry, separa las cuentas `cinder-runtime` y `cinder-scanner`, concede lectura a la segunda y permite que la primera la impersonifique. Un `plan` sin `container_image` no crea Cloud Run.

```bash
cd infra/terraform
cp terraform.tfvars.example terraform.tfvars
terraform init
terraform plan
```

No se ejecuta `terraform apply` automáticamente. El estado, la imagen publicada, PostgreSQL administrado, secretos, dominio e IAM de acceso a Cloud Run deben definirse antes de un despliegue productivo.

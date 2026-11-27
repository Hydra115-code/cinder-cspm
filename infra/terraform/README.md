# Infraestructura de Cinder

Este módulo habilita las API necesarias, crea Artifact Registry y separa la identidad de ejecución de la identidad lectora. Sin `container_image` sólo prepara el proyecto; no despliega Cloud Run.

```bash
cd infra/terraform
cp terraform.tfvars.example terraform.tfvars
terraform init
terraform plan
terraform apply
```

Antes de `apply`, reemplaza `project_id` y el miembro autorizado. `terraform.tfvars` no debe versionarse. Para desplegar, publica primero la imagen del `Dockerfile` y asigna su URI a `container_image`.

El despliegue de ejemplo mantiene persistencia en memoria. PostgreSQL administrado, secretos y dominio quedan para el módulo productivo posterior.

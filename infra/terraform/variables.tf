variable "project_id" {
  description = "Proyecto GCP donde se desplegará Cinder."
  type        = string
}

variable "region" {
  description = "Región para Artifact Registry y Cloud Run."
  type        = string
  default     = "us-central1"
}

variable "container_image" {
  description = "Imagen completa de Cinder. Vacía para crear sólo el bootstrap."
  type        = string
  default     = ""
}

variable "impersonator_members" {
  description = "Principales adicionales autorizados para impersonar al scanner."
  type        = set(string)
  default     = []
}

variable "oidc_audience" {
  description = "Client ID de Google Identity Services."
  type        = string
  default     = ""
}

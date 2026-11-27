locals {
  services = toset([
    "artifactregistry.googleapis.com",
    "cloudasset.googleapis.com",
    "iamcredentials.googleapis.com",
    "run.googleapis.com",
  ])
  scanner_email = google_service_account.scanner.email
}

resource "google_project_service" "required" {
  for_each           = local.services
  project            = var.project_id
  service            = each.value
  disable_on_destroy = false
}

resource "google_artifact_registry_repository" "cinder" {
  location      = var.region
  repository_id = "cinder"
  description   = "Imágenes de Cinder CSPM"
  format        = "DOCKER"
  depends_on    = [google_project_service.required]
}

resource "google_service_account" "runtime" {
  account_id   = "cinder-runtime"
  display_name = "Cinder Runtime"
}

resource "google_service_account" "scanner" {
  account_id   = "cinder-scanner"
  display_name = "Cinder Scanner (read only)"
}

resource "google_project_iam_member" "scanner_cloudasset" {
  project = var.project_id
  role    = "roles/cloudasset.viewer"
  member  = "serviceAccount:${local.scanner_email}"
}

resource "google_service_account_iam_member" "runtime_impersonation" {
  service_account_id = google_service_account.scanner.name
  role               = "roles/iam.serviceAccountTokenCreator"
  member             = "serviceAccount:${google_service_account.runtime.email}"
}

resource "google_service_account_iam_member" "additional_impersonation" {
  for_each           = var.impersonator_members
  service_account_id = google_service_account.scanner.name
  role               = "roles/iam.serviceAccountTokenCreator"
  member             = each.value
}

resource "google_cloud_run_v2_service" "cinder" {
  count    = var.container_image == "" ? 0 : 1
  name     = "cinder-cspm"
  location = var.region
  ingress  = "INGRESS_TRAFFIC_ALL"

  template {
    service_account = google_service_account.runtime.email
    containers {
      image = var.container_image
      ports {
        container_port = 3100
      }
      env {
        name  = "CSPM_API_HOST"
        value = "0.0.0.0"
      }
      env {
        name  = "CSPM_API_PORT"
        value = "3100"
      }
      env {
        name  = "GCP_PROJECT_ID"
        value = var.project_id
      }
      env {
        name  = "GCP_ASSET_SCOPE"
        value = "projects/${var.project_id}"
      }
      env {
        name  = "CINDER_PERSISTENCE"
        value = "memory"
      }
      env {
        name  = "CINDER_GCP_REQUIRE_MANAGED_IDENTITY"
        value = "true"
      }
      env {
        name  = "CINDER_GCP_SERVICE_ACCOUNT_MAP"
        value = jsonencode({ "*" = local.scanner_email })
      }
      env {
        name  = "CINDER_AUTH_MODE"
        value = var.oidc_audience == "" ? "disabled" : "oidc"
      }
      env {
        name  = "CINDER_OIDC_AUDIENCE"
        value = var.oidc_audience
      }
      env {
        name  = "CINDER_AUTH_ALLOW_ANY_VALID_IDENTITY"
        value = var.oidc_audience == "" ? "false" : "true"
      }
    }
  }

  depends_on = [
    google_project_service.required,
    google_service_account_iam_member.runtime_impersonation,
  ]
}

output "artifact_repository" {
  value = google_artifact_registry_repository.cinder.name
}

output "runtime_service_account" {
  value = google_service_account.runtime.email
}

output "scanner_service_account" {
  value = google_service_account.scanner.email
}

output "cloud_run_url" {
  value = try(google_cloud_run_v2_service.cinder[0].uri, null)
}

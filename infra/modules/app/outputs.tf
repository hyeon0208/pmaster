output "prefix" {
  description = "Resource name prefix."
  value       = local.prefix
}

output "backend_image" {
  description = "Backend image this environment runs."
  value       = var.backend_image
}

output "secret_ids" {
  description = "Secret store IDs the runtime reads."
  value       = var.secret_ids
}

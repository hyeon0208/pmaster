variable "name" {
  description = "Service name, used as the prefix of every resource name."
  type        = string
}

variable "environment" {
  description = "Environment name: dev or prod."
  type        = string

  validation {
    condition     = contains(["dev", "prod"], var.environment)
    error_message = "environment must be dev or prod."
  }
}

variable "backend_image" {
  description = "Backend container image, built from backend/Dockerfile."
  type        = string
}

variable "secret_ids" {
  description = "Secret store IDs (for example Secret Manager names) by environment variable name. Values never go in Terraform."
  type        = map(string)
}

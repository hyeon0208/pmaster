variable "name" {
  description = "Service name."
  type        = string
}

variable "environment" {
  description = "Environment name: dev or prod."
  type        = string
}

variable "backend_image" {
  description = "Backend container image."
  type        = string
}

variable "secret_ids" {
  description = "Secret store IDs by environment variable name. Values never go in Terraform."
  type        = map(string)
}

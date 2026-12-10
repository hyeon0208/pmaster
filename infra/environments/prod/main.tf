# Same in every environment; only terraform.tfvars and backend.hcl differ.
module "app" {
  source = "../../modules/app"

  name          = var.name
  environment   = var.environment
  backend_image = var.backend_image
  secret_ids    = var.secret_ids
}

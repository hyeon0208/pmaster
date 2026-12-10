# Remote state per environment. The settings are in backend.hcl next to this file:
#   terraform init -backend-config=backend.hcl
terraform {
  backend "s3" {}
}

# Non-secret values only. Secrets are referenced by their secret store ID.
name          = "app"
environment   = "prod"
backend_image = "app-backend:prod"

secret_ids = {
  DATABASE_PASSWORD = "app-prod-database-password"
}

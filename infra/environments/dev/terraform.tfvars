# Non-secret values only. Secrets are referenced by their secret store ID.
name          = "app"
environment   = "dev"
backend_image = "app-backend:dev"

secret_ids = {
  DATABASE_PASSWORD = "app-dev-database-password"
}

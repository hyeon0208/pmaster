# Cloud-neutral skeleton. Add the provider resources approved in PLAN.md here (runtime, database, secret access),
# reading secret values through var.secret_ids at runtime instead of passing the values themselves.
locals {
  prefix = "${var.name}-${var.environment}"
}

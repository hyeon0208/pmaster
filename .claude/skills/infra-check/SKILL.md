---
name: infra-check
description: Infrastructure stage for infra/. Use when a task changes Terraform under infra/, from pmx-run or directly. Formats and validates every Terraform folder locally; never applies.
disable-model-invocation: true
---

# infra-check

Owns `infra/`. Also read `infra/README.md`. Before you start, read `docs/experts/infra.md` and `docs/experts/security.md` and, if they are there, `product/experts/infra.md` and `product/experts/security.md` (the same experts for this service), and work from those viewpoints.

1. Format: `terraform fmt -recursive infra` then `terraform fmt -check -recursive infra`.
2. Validate each folder that has `.tf` files: `terraform -chdir=<dir> init -backend=false -input=false && terraform -chdir=<dir> validate`. Environments (`infra/environments/<dev|prod>/`) share the same `.tf` files and differ only in `terraform.tfvars` and `backend.hcl` (remote state, read by `terraform init -backend-config=backend.hcl`); keep it that way, and put secret values in a secret store, passing only their IDs. `scripts/verify` runs the same checks when `.tf` files change.
3. If `terraform` is not installed, verify ends INCONCLUSIVE. Report `scripts/doctor` output; do not install it unless asked.
4. Never run `terraform apply`, `destroy` or `import`, or any deploy command. They need a person, and the guard blocks them. A deploy dry-run (`terraform plan`) needs cloud credentials and state access, so it is not part of this skill; say in the report that it was not run.

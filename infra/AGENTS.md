# Infrastructure Instructions

- Terraform: `modules/` and `environments/<environment>/`. Build only what `../PLAN.md` approved (provider, runtime, state backend, database).
- Secret values never go in files. `*.tfvars.example` holds key names only.
- Never apply or deploy from an agent session. Use the `infra-check` skill (fmt and validate only).

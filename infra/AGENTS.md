# Infrastructure Instructions

Expert viewpoint: `docs/experts/infra.md` (from the project root).

- Terraform: `modules/` and `environments/<environment>/`. Build only what `../PLAN.md` approved (provider, runtime, state backend, database).
- Secret values never go in files. `*.tfvars.example` holds key names only.
- Never apply or deploy from an agent session. Follow `.claude/skills/infra-check/SKILL.md` (fmt and validate only).

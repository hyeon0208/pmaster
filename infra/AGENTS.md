# Infrastructure Instructions

Before you start, read `docs/experts/infra.md` and, if it is there, `product/experts/infra.md` (paths from the project root), and work from that viewpoint.

- Terraform: `modules/` and `environments/<environment>/`. Build only what `../PLAN.md` approved (provider, runtime, state backend, database).
- Secret values never go in files. `*.tfvars.example` holds key names only.
- Never apply or deploy from an agent session. Follow `.claude/skills/infra-check/SKILL.md` (fmt and validate only).

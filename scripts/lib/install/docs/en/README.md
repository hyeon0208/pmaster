# {{name}}

Made with pmaster (`pmx-init`). Rules: `AGENTS.md`. Skills: `SKILLS.md`.

## Start

```sh
scripts/doctor          # tools this project needs
npm ci                  # root scripts (config and docs checks)
(cd web && npm ci) <!-- if:frontend -->
scripts/dev-up          # docker compose up: database, backend and frontend (dev settings) <!-- if:backend -->
scripts/verify          # VERIFIED means done
```

Planning, design and tasks: `product/PRODUCT.md`, `PLAN.md`, `TASKS.md`.
Service wiki (how it works now; also where policy, glossary, screens, plans and decisions are): [docs/wiki/index.md](docs/wiki/index.md). In Claude Code, `/pmx-ask <question>` answers from these docs.
How to use pmaster (what to say or type, how it works, settings): [docs/pmaster/README.md](docs/pmaster/README.md).

# {{name}}

Made with pmaster (`pmx-init`). Rules: `AGENTS.md`. Skills: `SKILLS.md`.

## Start

```sh
scripts/doctor          # tools this project needs
npm ci                  # root scripts (config and docs checks)
(cd frontend && npm ci) <!-- if:frontend -->
scripts/dev-up          # docker compose up: database, backend and frontend (dev settings) <!-- if:backend -->
scripts/verify          # VERIFIED means done
```

Planning, design and tasks: `product/PRODUCT.md`, `PLAN.md`, `TASKS.md`.
Docs index (topics and decisions): [docs/INDEX.md](docs/INDEX.md).

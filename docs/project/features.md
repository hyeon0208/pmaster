# Features

What each pmaster feature added, why, and what came out. In build order; the numbers are the pull requests.

| Feature | What | Why | Result |
|---|---|---|---|
| verify-loop (#1) | `scripts/verify`, Stop hook, one CI verify job, `examples/example-domain` pilot | An agent saying "done" is not evidence; completion needs a check the agent did not write | Only VERIFIED counts as done, locally and in CI |
| reference-code (#2) | `docs/reference-code/<area>/<stack>/`, version check in verify, experimental Next.js | Conventions live in one place the agent reads before coding | Build file versions fail verify when they drift from the reference |
| agent-flow (#3) | Guard hook, `judge` agent, `audit-run`, `scripts/land` | The author of a change should not be the one who approves it | Commits and landing happen only after VERIFIED, a passing audit and an independent verdict |
| self-correct (#4, #5) | Mistake log, `scripts/mistakes due`, `pmx-correct`, `scripts/prove-check` | The same mistake should not need the same correction twice | Repeats and stated rules become proven checks or guidance lines |
| pmx-init (#6) | Wizard and installer | Starting a project should give only the chosen stacks and skills, with hooks on | New projects verify on their first commit |
| pmx-adopt (#7) | `scripts/pmx-init --adopt` | Existing projects need the same checks without a rewrite | Only added lines in `AGENTS.md`, `CLAUDE.md`, `.gitignore`; existing code untouched |
| fewer-interventions (#8, #9) | `mainLanding: pr`, CI wait in `pmx-run` | People should approve outcomes, not every step | `main` moves only when a person merges a green pull request |
| oss-docs | Three-language docs, stricter `check-docs`, English rule files, `check-private` | A public release needs docs anyone can follow and no private data | v1.0.0 |

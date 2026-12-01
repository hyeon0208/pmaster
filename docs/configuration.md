# Configuration (`workflow.config.json`)

Checked by `npm run check:config` against [`workflow.schema.json`](../workflow.schema.json). Unknown keys and wrong types fail.

When a feature adds a key, it updates the schema and this table in the same change.

`$schema` only points editors at the schema for completion and warnings, so it is not listed below.

| Key | Type | Default | Owner feature | Meaning |
|---|---|---|---|---|
| `maxIterations` | integer ≥ 1 | 3 | verify-loop | Times in a row the Stop hook may block a stop on a failed `scripts/verify`; then it allows the stop and records the cause in `progress.md` |
| `maxSameFailure` | integer ≥ 1 | 3 | agent-flow | Times the same failure signature (check or acceptance id plus first error line, numbers removed) may repeat before the agent stops and records the attempts in `progress.md` |
| `branchStrategy` | `main` or `gitflow` | `main` | agent-flow | `main`: merge to main after verify. `gitflow`: feature branches go to `dev` through PRs. Also chooses the comparison base for verify |
| `mainAutoCommit` | boolean | `false` | agent-flow | With `main`, commit automatically after VERIFIED. `false` prints the commit message and waits for approval |
| `autoPush` | boolean | `false` | agent-flow | Push feature branches after commit |
| `design` | `ai` or `none` | `ai` | agent-flow | Design step before screen features. `ai`: HTML page the agent writes. `pen` is not supported yet |
| `stack.backend`, `stack.frontend` | string | — | agent-flow | Stack names that pick the reference folder. Must match the build files; `scripts/verify` fails on a mismatch |

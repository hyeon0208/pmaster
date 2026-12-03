# Configuration (`workflow.config.json`)

Checked by `npm run check:config` against [`workflow.schema.json`](../workflow.schema.json). Unknown keys and wrong types fail.

When a feature adds a key, it updates the schema and this table in the same change.

`$schema` only points editors at the schema for completion and warnings, so it is not listed below.

| Key | Type | Default | Owner feature | Meaning |
|---|---|---|---|---|
| `maxIterations` | integer ≥ 1 | 3 | verify-loop | Times in a row the Stop hook may block a stop on a failed `scripts/verify`; then it allows the stop and records the cause in `progress.md` |
| `maxSameFailure` | integer ≥ 1 | 3 | agent-flow | Times the same failure signature (check or acceptance id plus first error line, numbers removed) may repeat before the agent stops and records the attempts in `progress.md` |
| `branchStrategy` | `main` or `gitflow` | `main` | agent-flow | `main`: merge to main after verify. `gitflow`: feature branches go to `dev` through PRs. Also chooses the comparison base for verify |
| `mainAutoCommit` | boolean | `false` | agent-flow | With `main`, `scripts/land` commits on the feature branch after VERIFIED; `true` also fast-forwards main. `false` leaves main alone until a person runs `scripts/land --to-main`, which checks the branch head again |
| `autoPush` | boolean | `false` | agent-flow | With `main`, push main after it moves. `gitflow` always pushes the feature branch for its pull request |
| `design` | `ai` or `none` | `ai` | agent-flow | Design step before screen features. `ai`: HTML page the agent writes. `pen` is not supported yet |
| `docsLanguage` | `en`, `ko` or `zh` | `en` | pmx-init | Language of the project documents (PRODUCT.md, intent, progress, TASKS, PLAN). Rule files (AGENTS.md) and skills stay as shipped. `TASKS.md` headings and field names stay English because `scripts/verify` reads them |
| `selfCorrect.threshold` | integer ≥ 2 | 2 | self-correct | Distinct tasks of one root that fail with the same signature before `pmx-correct` turns it into a check or a guidance line (`scripts/mistakes due`) |
| `selfCorrect.userThreshold` | integer ≥ 1 | 1 | self-correct | Times a person states a rule to keep before `pmx-correct` acts on it |
| `selfCorrect.autoApply` | boolean | `true` | self-correct | Apply unprotected corrections directly. Protected ones (scripts, lint, Konsist, skills) are always a patch a person applies with `! git apply` |
| `stack.backend`, `stack.frontend` | string | — | agent-flow | Stack names that pick the reference folder. Must match the build files; `scripts/verify` fails on a mismatch |

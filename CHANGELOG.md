# Changelog

## Unreleased

- Skill chain: `pmx-run` is the only pmaster skill the model sees in a project; the stage skills are read by path. Planning asks, drafts, grills, restates and gets a one-page approval, and code is blocked until the approval is recorded. The Stop hook lets the agent wait for that approval. Tests edited after their red run are rerun without the implementation instead of failing, and the same-failure count starts again when more acceptance items pass. `npm run check:skills` reports duplicate skills.
- Git modes: one `git` block in `workflow.config.json` (`mode` fast | team | custom, `mergeInto`, `needPR`, `autoCommit`, `autoPush`) replaces `branchStrategy`, `mainAutoCommit`, `mainLanding` and `autoPush`. By default the AI makes no commit and no push: `scripts/land` verifies the working tree and prints the commits (criteria and tests first) and the merge or pull request command; the guard blocks the agent's `git commit`, `git push` and `gh pr create` while they are off. Without commits, verify checks red from a recorded failing run plus the test files' hashes, and the judge reruns new items with only the criteria and tests (`--red-from-tests`). pre-push now refuses force pushes to main and dev, and lets a person push `mergeInto` when no pull request is needed. `scripts/pmx-init --mode` switches modes, also inside projects; the wizard asks the mode and, once, a default folder for new projects. `scripts/land --to-main` and `--open-pr` are gone.
  - **Moving an existing project**: `npm run check:config` fails on the old keys and prints the `git` block that behaves the same. Run `scripts/pmx-init --mode custom` to keep that behavior, or `--mode fast` / `--mode team`.
- Reference guides (`docs/reference-code/`) in English, with the Korean text kept as `*.ko.md` behind a language link. Scripts read the English labels `Baseline`, `Example` and `Not followed` as well as the Korean ones; `check-docs` compares each `.ko.md` with its English base.
- Docker compose: projects with a backend get `compose.yaml` (deploy-safe: database, backend, frontend) and `compose.override.yaml` (dev only: source mounts, debug port, `.env.example` values). `docker compose up` starts everything; `scripts/compose-deploy` runs `compose.yaml` only and needs `.env`. `scripts/dev-up` uses compose when `compose.yaml` exists. Without Docker the app launch is skipped and reported; `scripts/verify` does not need Docker.
- Terraform: `infra/modules/app/` and `infra/environments/<dev|prod>/` with identical `.tf` files; environments differ only in `terraform.tfvars` and `backend.hcl` (remote state per environment). Secrets are referenced by secret store ID.

## v1.0.0

First public release. Earlier `v0.1.x` tags belong to the old template and are not compatible.

- verify loop: `scripts/verify` decides completion (VERIFIED, NOT VERIFIED, INCONCLUSIVE) from acceptance items, project checks and test counts; a Stop hook keeps the agent working until VERIFIED; one CI job runs the same verify (#1).
- Reference code: `docs/reference-code/<area>/<stack>/` layout, framework versions in build files checked against the reference baseline, experimental Next.js stack (#2).
- Agent flow: PreToolUse guard for protected paths and workflow bypasses, independent `judge` agent, `scripts/audit-run` for removed assertions and empty checks, `scripts/land` (#3).
- Self-correct: repeated failures and rules a person states become a check or a guidance line through `pmx-correct` and `scripts/prove-check` (#4, #5).
- `pmx-init`: wizard and installer for new projects, with the chosen stacks and skills only (#6).
- `pmx-adopt`: connect pmaster to an existing project without changing its code (#7).
- Fewer interventions: land on `main` through pull requests (`mainLanding: pr`, experimental), CI wait in `pmx-run` (#8). Pull request titles from the work commit, and a `pmx-plan` rule that every new criterion fails before the fix (#9).
- Documents: README and how-it-works in English, Korean and Chinese; `check-docs` compares code blocks, links and tables per section; rule files (`AGENTS.md`) in English; `check-private` keeps personal paths out of tracked files.

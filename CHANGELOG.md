# Changelog

## Unreleased

- Reference guides (`docs/reference-code/`) in English, with the Korean text kept as `*.ko.md` behind a language link. Scripts read the English labels `Baseline`, `Example` and `Not followed` as well as the Korean ones; `check-docs` compares each `.ko.md` with its English base.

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

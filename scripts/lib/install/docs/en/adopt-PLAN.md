# Plan

Technical and platform decisions for {{name}}. Product policy lives in `product/PRODUCT.md`. pmaster was connected to this existing project (`scripts/pmx-init --adopt`). The existing code is the convention; `docs/reference-code/` points at it.

## Stack

One row per choice; link the decision record (`docs/adr/NNNN-….md`) that says why. Versions follow the baseline in `docs/reference-code/`. Data ownership, auth and concurrency are not here: they go in the service wiki (`docs/wiki/`), or in the project's own docs where it keeps those.

| Area | Choice | Version | Decision record |
|---|---|---|---|
| Backend | {{backend}} | — | — |
| Frontend | {{frontend}} | — | — |
| Design | {{design}} | — | — |
| Infrastructure | {{infra}} | — | — |
| Hosting | to decide | — | — |
| Git mode | `{{gitMode}}` (see `docs/pmaster/configuration.md`) | — | — |
| Document language | `{{docsLanguage}}` | — | — |

## Checks

`scripts/verify` runs the `checks` in `workflow.config.json` instead of the default backend and frontend checks (when a changed path matches `paths`; all of them with `--all`).

{{checks}}

## Local run

How to start the app. The `verify` and `design-sync` skills use this instead of `scripts/dev-up` when this section exists. Keep the heading in English; the skills look for it.

{{localRun}}

## Differences from pmaster

Where this project differs from the pmaster baseline. A person picks what to fix; each fix is its own commit, apart from the connection. Items not picked stay as they are.

{{differences}}

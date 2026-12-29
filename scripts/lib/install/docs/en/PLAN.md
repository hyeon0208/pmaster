# Plan

Technical and platform decisions for {{name}}. Product policy lives in `product/PRODUCT.md`.

## Stack

One row per choice; link the decision record (`docs/adr/NNNN-….md`) that says why. Versions follow the baseline in `docs/reference-code/`. Data ownership, auth and concurrency are not here: they go in the service wiki (`docs/wiki/`, listed in `docs/wiki/index.md`).

| Area | Choice | Version | Decision record |
|---|---|---|---|
| Backend | Kotlin + Spring Boot (`backend/`, `{{kotlinPackage}}`) | — | — | <!-- if:backend -->
| Database | PostgreSQL (`{{db}}`) | — | — | <!-- if:backend -->
| Backend | none | — | — | <!-- if:!backend -->
| Frontend | {{frontendLabel}} (`web/`) | — | — | <!-- if:frontend -->
| Frontend | none | — | — | <!-- if:!frontend -->
| Design | {{designLabel}} | — | — |
| Infrastructure | Terraform (`infra/`); provider, runtime and state backend decided here before any resource | — | — | <!-- if:infra -->
| Infrastructure | none | — | — | <!-- if:!infra -->
| Hosting | to decide | — | — |
| Git mode | `{{gitMode}}` (see `docs/pmaster/configuration.md`) | — | — |
| Document language | `{{docsLanguage}}` | — | — |

Without a backend the frontend has no API contract check. When a backend is added, bring back `check:api` and `api:types` from the pmaster frontend skeleton. <!-- if:frontend-only -->

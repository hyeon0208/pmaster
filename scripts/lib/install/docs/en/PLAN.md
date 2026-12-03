# Plan

Technical and platform decisions for {{name}}. Product policy lives in `product/PRODUCT.md`.

## Stack

- Backend: Kotlin + Spring Boot (`backend/`, package `{{kotlinPackage}}`), database PostgreSQL (`{{db}}`) <!-- if:backend -->
- Backend: none <!-- if:!backend -->
- Frontend: {{frontendLabel}} (`frontend/`) <!-- if:frontend -->
- Frontend: none <!-- if:!frontend -->
- Without a backend the frontend has no API contract check. When a backend is added, bring back `check:api` and `api:types` from the pmaster frontend skeleton. <!-- if:frontend-only -->
- Design: {{designLabel}}
- Infrastructure: Terraform (`infra/`). Provider, runtime and state backend are decided here before any resource is written. <!-- if:infra -->
- Infrastructure: none <!-- if:!infra -->

## Workflow

- Branch strategy: `{{branchStrategy}}` (see `workflow.config.json` and `docs/configuration.md`).
- Document language: `{{docsLanguage}}`.

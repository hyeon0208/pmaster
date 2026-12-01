# progress: example-domain

One line per iteration: what changed → verdict before → after (human interventions: n, cause).

- 2026-12-01 criteria and failing tests committed (b100b2d) → (none) → NOT VERIFIED; red checks pass for all 3 items (backend: 500 instead of 201/400/200/404) (human interventions: 0, none)
- 2026-12-01 backend item API, Flyway migration, openapi.json and generated types → NOT VERIFIED → backend items pass (human interventions: 0, none)
- 2026-12-01 frontend form and page; the test used vitest globals, which this config does not enable, so its red at b100b2d failed for that reason, not the missing component. Fixed by importing vitest APIs and calling cleanup → frontend check passes (human interventions: 0, none)

# progress: example-domain

One line per iteration: what changed → verdict before → after (human interventions: n, cause).

- 2026-12-01 criteria and failing tests committed (b100b2d) → (none) → NOT VERIFIED; red checks pass for all 3 items (backend: 500 instead of 201/400/200/404) (human interventions: 0, none)
- 2026-12-01 backend item API, Flyway migration, openapi.json and generated types → NOT VERIFIED → backend items pass (human interventions: 0, none)
- 2026-12-01 frontend form and page; the test relied on vitest globals, which this config does not enable (its red at b100b2d still failed on the missing ./CreateItemForm module first, per the red log). Fixed by importing vitest APIs and calling cleanup → frontend check passes (human interventions: 0, none)
- 2026-12-01 negative check showed `--tests '*.CreateItemTest'` runs every Kotest spec (breaking get-item also failed create-item); switched verify commands to fully qualified spec names → VERIFIED → (rerun below) (human interventions: 0, none)
- 2026-12-01 verify skill end to end: dev-up, 4 API calls (201/200/404/400), Playwright screenshots, cleanup; evidence kept in .pmaster/evidence/example-domain/*-drive (human interventions: 0, none)

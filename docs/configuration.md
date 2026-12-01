# Configuration (`workflow.config.json`)

Checked by `npm run check:config` against [`workflow.schema.json`](../workflow.schema.json). Unknown keys and wrong types fail.

When a feature adds a key, it updates the schema and this table in the same change.

`$schema` only points editors at the schema for completion and warnings, so it is not listed below.

| Key | Type | Default | Owner feature | Meaning |
|---|---|---|---|---|
| `maxIterations` | integer ≥ 1 | 3 | verify-loop | Times in a row the Stop hook may block a stop on a failed `scripts/verify`; then it allows the stop and records the cause in `progress.md` |

# Configuration (`workflow.config.json`)

Checked by `npm run check:config` against [`workflow.schema.json`](../workflow.schema.json). Unknown keys and wrong types fail.

When a feature adds a key, it updates the schema and this table in the same change.

| Key | Type | Default | Owner feature | Meaning |
|---|---|---|---|---|
| `maxIterations` | integer ≥ 1 | 10 | verify-loop | Maximum verify iterations before the agent stops and reports |

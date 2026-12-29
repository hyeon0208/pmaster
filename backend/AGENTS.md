# Backend Instructions

Before you start, read `docs/experts/backend.md` and, if it is there, `product/experts/backend.md` (paths from the project root), and work from that viewpoint.

## Scope

This package is the API server. Its stack is `stack.backend` in `../workflow.config.json` (`spring-boot` when it is not set). How code is written in that stack (packages, names, transactions, configuration, the rules its checks enforce, commands) is in the reference below, not here.

## Required Reading

Before a change, read `../product/PRODUCT.md`, `../PLAN.md`, the task (`scripts/pmx-task show <task>`) and every `../docs/reference-code/backend/<stack>/**/[CONTEXT]_guidelines.md`. The rules of that reference hold as if they were written here.

## Rules for Every Stack

- Storage follows the data's queries, integrity rules and update boundaries: fields queried, constrained or updated on their own get columns or tables; JSON only for a document read and written whole.
- Every behavior has a test, and every test would catch a real regression.
- Convert every API exception to a response the same way, in one place. Validate only at input and external boundaries. Never return a stored object as the API response.
- Do not hold a transaction open while an outside service is called (a payment, for example): mark the target in progress, call, then check the conditions again and confirm. If they no longer hold, cancel the outside effect; leave an unknown result marked to be checked.
- Write operational logs as structured logs, without sensitive data or PII. Only the test environment logs SQL or its values.
- Only the local environment may have default connection values; every deployed one fails when a value is missing. Record externally injected values in the root `.env.example`, and never add the real root `.env` to Git.
- Do not add authentication, caching or messaging before a real need is approved. API prefix, authentication, per-domain concurrency, data retention and provider-specific runtime values follow `../PLAN.md` and `../product/PRODUCT.md`.

## Verification

Run the full check in the `Commands` section of the stack's first guide (`../docs/reference-code/backend/<stack>/[CONTEXT]_guidelines.md`), or the `checks` of `../workflow.config.json` when they are set.

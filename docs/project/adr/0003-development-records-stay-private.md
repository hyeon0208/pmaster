# 0003. Working records stay private; docs/project is the public summary

- Status: accepted (2026-12-05)

## Context

Planning documents (intent, plan, progress notes) hold personal paths, project names and raw conversation. They are useful while building but not fit to publish.

## Decision

`intent/` is excluded from git (`.git/info/exclude`). What others need from it is summarized in English in `docs/project/` ([../features.md](../features.md) and these ADRs). `scripts/check-private.mjs` fails when a tracked file holds a personal path or a name from the local `.pmaster/private-names.txt`.

## Consequences

- The public history shows what was built and why, not the working notes.
- Early commits keep what they already had; history is not rewritten.

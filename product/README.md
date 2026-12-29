# product

Product documents for the service built from this template.

- `PRODUCT.md`: product policy (source of truth for what the service does).
- `GLOSSARY.md`: the words of the service, one table row each: the term, its code name (English) and a plain meaning. Only terms a person confirmed.
- `features/<feature>/`: one folder per feature.
  - `intent.md`: what and why, success criteria
  - `acceptance.json`: 3 to 10 core behaviors that must pass before the feature counts as done (format below). A bug fix that is not part of an existing feature may use `"kind": "bug"` with 1 to 10 items, the reproduction first
  - `progress.md`: one line per iteration: `- <date> <what changed> → <verdict before> → <verdict after> (human interventions: <n>, <cause>)`. A task starts with `- <date> task: <task id> (feature|bug|refactor|other)`; a finished feature or bug has `- <date> wiki: <page>, <page>` or `- <date> wiki: none, <why>` under it

### `acceptance.json`

```json
{
  "feature": "<folder name>",
  "items": [
    { "id": "create-item", "description": "…", "steps": ["…"], "verify": "cd backend && ./gradlew test --no-daemon --tests 'com.example.app.item.api.CreateItemTest'" }
  ]
}
```

- Criteria only. Result fields such as `passes` fail the check; results are written to `.pmaster/evidence/<feature>/<run>/result.json`.
- `verify` runs from the project root and exits 0 only when the behavior works. Use `npm run …`, `npx --no-install …` or `./gradlew …` so it never downloads tools.
- Kotest specs: pass the fully qualified class name to `--tests`. A wildcard such as `'*CreateItemTest'` is not applied to Kotest specs and runs the whole suite, so one broken item fails the others too.
- Let `verify` print what failed: a command whose output is swallowed (`| grep -q …`, `> /dev/null`) fails with nothing to tell its cause, so verify cannot tell one failure from another (it stops only at twice `maxSameFailure`).
- Do not change or remove an item once it is on the base branch: `scripts/verify` fails and asks for human approval. Add a new id instead.
- Commit new items with their failing tests first, then the implementation. `scripts/verify` reruns each new item at the commit that added it and fails if it already passed there.
- Example: `examples/example-domain/product/features/example-domain/`.

`features/` is empty in the template.

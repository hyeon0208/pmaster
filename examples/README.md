# examples

Demo features that show the pmaster workflow end to end. Not copied into new projects.

- `example-domain/`: a project made from the template (backend and frontend copied from the root) with one feature driven by `scripts/verify --root examples/example-domain`.

## Try it

From the repository root:

```sh
npm ci
(cd examples/example-domain/frontend && npm ci)
scripts/verify --all --root examples/example-domain
```

What to look at:

1. `examples/example-domain/product/features/example-domain/acceptance.json`: the criteria, each with the command that proves it.
2. `git log --oneline -- examples/example-domain`: criteria and failing tests are committed before the implementation, the order verify checks.
3. The last lines of the verify output and the evidence folder it names: which checks ran and why the verdict is VERIFIED.

# example-domain

A small project made from the pmaster template (`backend/`, `frontend/` copied from the root) to demo the verify loop end to end:
one feature, `product/features/example-domain/`, with a create and get API and one screen.

```bash
(cd frontend && npm ci)
scripts/verify --root examples/example-domain   # run from the repository root
```

The history of this folder shows the order verify expects: criteria and failing tests in one commit, the implementation in the next.

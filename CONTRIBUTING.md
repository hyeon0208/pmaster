# Contributing

Thanks for helping. pmaster checks its own changes with the same tools it gives to projects, so the steps below are the ones a pull request must pass.

## Setup

```sh
npm ci
git config core.hooksPath .githooks
scripts/doctor
```

`scripts/doctor` lists the tools you need (git, claude, node, java, docker, gh, gitleaks, and Playwright for screen work).

## Making a change

1. Branch from `main` (`feat/<topic>` or `fix/<topic>`). Do not push to `main`; it is protected.
2. For a behavior change or a bug fix, write the test first and see it fail.
3. Run the checks:

   ```sh
   npm run test:scripts
   npm run check:docs
   node scripts/check-private.mjs
   scripts/verify --all
   scripts/verify --all --root examples/example-domain
   ```

4. Open a pull request to `main`. CI runs the private path check, `scripts/verify` (also for `examples/example-domain` and projects made by `pmx-init`), `scripts/audit-run` and a secret scan; all must pass.

## Protected paths

`.claude/`, `.github/`, `.githooks/`, `scripts/` and `workflow.*.json` hold the checks themselves. Changes there need a review from a code owner (`.github/CODEOWNERS`). Inside pmaster the agent does not edit them; it prepares a patch and asks with a plain summary and [적용] [자세히 보기] [거절] (it applies that exact patch once after [적용]), or a person applies it.

## Documents

- `README.md` and `docs/how-it-works.md` are the English originals; `*.ko.md` and `*.zh.md` are translations.
- Change the English file first, then the translations, and update the `<!-- updated: YYYY-MM-DD -->` line in each. `npm run check:docs` fails when a translation's headings, date, or the number of code blocks, links and tables in a section differ from the English file.
- Do not put personal paths or names in tracked files; `scripts/check-private.mjs` fails on them.

## Commit messages

Use `<feature>: <change>` or `fix: <change>`, in English.

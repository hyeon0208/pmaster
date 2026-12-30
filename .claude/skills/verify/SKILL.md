---
name: verify
description: Prove a feature works and leave evidence. Use when finishing a task, before saying "done", when TASKS.md has an In Progress item, or when asked to verify, check, or collect evidence for a feature. Runs scripts/verify (where CI judges, the acceptance commands and the tests of the change), drives the running app (API calls, Playwright screenshots) and records progress.
disable-model-invocation: true
---

# verify

`scripts/verify` decides; this skill only runs it and collects evidence a human can look at. Never write a verdict yourself, and never edit `acceptance.json` results (there are none: results live only in `.pmaster/evidence/`).

Before you start, read `docs/experts/qa.md` and, if it is there, `product/experts/qa.md` (the same expert for this service), and work from that viewpoint.

Where CI judges (pmx-run 0), do not run the full `scripts/verify` here: run the `verify` commands of the feature's acceptance items and the tests of what you changed. CI runs the full one on the pull request and decides.

## Feature map

- Criteria: `product/features/<feature>/acceptance.json` (3 to 10 items for a feature, 1 to 10 for a bug with the reproduction first: `id`, `description`, `steps`, `verify`).
- Iteration log: `product/features/<feature>/progress.md`.
- Active task: the `In Progress` item in `TASKS.md`; its `-> feature: <slug>` names the feature.
- Apps: `node scripts/lib/apps.mjs` shows the folder of each app and its roles. `<server app>` and `<screen app>` below are the folders of the apps with the roles `server` and `screen`. Where a file is inside an app depends on its stack; the paths below are the ones of pmaster's own stacks.
- API: `<server app>/src/main/kotlin/**/*Controller.kt`, contract `<server app>/openapi.json`.
- Screens: `<screen app>/src/pages/<page>/`; browser checks: `<screen app>/e2e/<feature>.spec.ts`.
- Another project in this repo (for example `examples/example-domain`): add `--root <path>` to every script below and use paths inside it.

## Order of commits (red before green)

1. Commit the new `acceptance.json` items **and** their tests, which must fail now (`test: <feature> acceptance criteria`).
2. Then commit the implementation.

`scripts/verify` reruns each new item's current `verify` command at the commit that added it and fails if it already passed there. With `git.autoCommit` false nothing is committed: run `scripts/verify` after writing the criteria and tests and before the implementation, so it sees the new items fail and records it (`.pmaster/state/red.json`, with the test files' hashes). An item that passes without that record, or after its `verify` command changed, fails. When its tests changed since, verify reruns it with only the criteria and tests; it must fail there. `scripts/land` then prints the two commits in this order for the person. Write `verify` commands with `npm run …`, `npx --no-install …` or `./gradlew …` so they never download tools. For Kotest use the fully qualified spec name with `--tests` (a `*` pattern runs every spec).

## Launch

If `PLAN.md` has a `## Local run` section (a project connected with `pmx-init --adopt`), use its commands instead of the ones below; `scripts/dev-up` does not know that project's database.

```bash
scripts/dev-up            # with compose.yaml: docker compose up (db, server :8080, screen app :3000); else Postgres (Docker) + server on :8080
(cd <screen app> && npm run dev)   # only without compose.yaml, if a screen is involved and you drive it by hand
```

Playwright starts this worktree's own dev server and never reuses one already on its port (it may belong to another worktree). To test a server you started, pass its address: `APP_URL=http://localhost:5173` (by hand) or `http://localhost:3000` (compose). If the port is taken, verify reports INCONCLUSIVE: stop the other server or set `APP_URL`.

Without Docker the app cannot start (`scripts/verify` still decides without it). Skip the launch and drive steps and write `app launch not checked: Docker not available` in the report and progress.md.

## Doctor

`scripts/doctor`. INCONCLUSIVE from verify means the environment is missing something: report the doctor output to the human. Do not install or reconfigure tools yourself unless asked. A `timed out` row is different: verify cut a command that hung, and names the process; find out why that process hung. A verify killed from outside leaves `running.json` in its run folder: what ran, and since when.

## Drive

Make a folder for this run (from the project root) and keep everything there:

```bash
EV="$PWD/.pmaster/evidence/<feature>/$(date +%Y%m%d-%H%M%S)-drive"; mkdir -p "$EV/api" "$EV/screenshots"
```

- API: call each endpoint from the acceptance steps and save the response with status:
  `curl -s -w '\n%{http_code}\n' -X POST localhost:8080/api/v1/... -H 'content-type: application/json' -d '{...}' > "$EV/api/<step>.json"`
- Screen: write `<screen app>/e2e/<feature>.spec.ts` that follows the steps and calls
  `page.screenshot({ path: \`${process.env.PMX_EVIDENCE}/screenshots/<step>.png\`, fullPage: true })`, then
  `(cd <screen app> && PMX_EVIDENCE="$EV" npx --no-install playwright test e2e/<feature>.spec.ts)`.

## Evidence

Run `scripts/verify` (it writes `result.json` and logs to its own run folder). In the report and PR give: verdict line, evidence paths (verify run and drive folder), and a one-line summary per acceptance item.

## Cleanup

`scripts/dev-up --down` (or the stop step in `PLAN.md` `## Local run`), stop any `npm run dev` you started. Keep `.pmaster/evidence/` (gitignored).

## progress.md

After each iteration add one line, newest last:

```
- 2026-12-01 <what changed> → <verdict before> → <verdict after> (human interventions: <n>, <cause or "none">)
```

Count a human intervention whenever a person had to answer, approve, fix the environment, or correct you. The Stop hook adds its own line when it gives up after repeated blocks.

import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, renameSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { stripCiMarkers } from "../lib/install/install.mjs";
import { adoptProject, commitTag, digestOf, initProject, landAdopt, out, read, repo, source, sourceWith, state, update, weakerLines, write, wtOf } from "./pmx-update-helpers.mjs";

// pmx-update-followups (T-035): what the preview counts as weakening a safety check, beyond deleted files.

const preview = (proj, src, to, ...more) => update(proj, ["--source", src, "--to", to, ...more]);

test("weaker-declared: WEAKER lines of every release after the base (and Unreleased) are shown whole and need --accept-weaker", () => {
  const long = `the red check skips documents ${"and more words ".repeat(16)}END`;
  const src = sourceWith("v1.4.0", (d) => write(d, "CHANGELOG.md", read(d, "CHANGELOG.md")
    .replace("## Unreleased\n", "## Unreleased\n\n- WEAKER: left under Unreleased.\n")
    .replace("## v1.2.0\n", `## v1.4.0\n\n- A feature.\n- WEAKER: ${long}\n\n## v1.3.0 - 2026-12-18\n\n- WEAKER: wrapped over\n  two lines.\n\n## v1.2.0\n`)
    .replace("First public release.", "- WEAKER: an old one before the base.\n\nFirst public release.")));
  const proj = initProject();
  const before = state(proj);
  const p = preview(proj, src, "v1.4.0");
  assert.equal(p.status, 0, p.stdout + p.stderr);
  const weaker = weakerLines(p.stdout);
  assert.ok(weaker.some((l) => l.includes(long)), `the long line whole:\n${p.stdout}`);
  assert.ok(weaker.some((l) => l.includes("wrapped over two lines.")), "a skipped release's line, its heading with a date");
  assert.ok(weaker.some((l) => l.includes("left under Unreleased.")));
  assert.doesNotMatch(p.stdout, /an old one before the base/);
  const no = preview(proj, src, "v1.4.0", "--yes", digestOf(p));
  assert.notEqual(no.status, 0);
  assert.match(no.stderr, /--accept-weaker/);
  assert.deepEqual(state(proj), before);
  const ok = preview(proj, src, "v1.4.0", "--yes", digestOf(p), "--accept-weaker");
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);

  const silent = sourceWith("v1.5.0", (d) => write(d, "scripts/doctor", `${read(d, "scripts/doctor")}# v1.5.0\n`));
  const s = preview(initProject(), silent, "v1.5.0");
  assert.match(s.stdout, /CHANGELOG has no section for v1\.5\.0.*does not say whether/);
  assert.deepEqual(weakerLines(s.stdout), [], "a notice, not a WEAKER line");
});

test("weaker-ci: a header, job or step of the CI workflow that is not kept as it was is weaker; names, action versions and new steps are not", async () => {
  const { ciChanges } = await import("../lib/install/ci-changes.mjs");
  // As a connected project gets it: that is what an update compares.
  const cur = stripCiMarkers(readFileSync(path.join(repo, ".github/workflows/ci.yml"), "utf8"), { backend: "spring-boot", frontend: "react-vite" });
  const change = (from, to) => { const next = cur.replace(from, to); assert.notEqual(next, cur, `the fixture changes the workflow: ${from}`); return ciChanges(cur, next); };
  const step = (name) => new RegExp(`      - name: ${name}[^\\n]*\\n(?:(?!      - |  \\w)[^\\n]*\\n|\\n)*`);
  const cases = [
    [/ {2}secrets:\n[\s\S]*$/, "", /job secrets/],
    [step("Audit run"), "", /Audit run/],
    ["      - name: Verify project\n", "      - name: Verify project\n        continue-on-error: true\n", /Verify project/],
    ["run: scripts/verify --all\n", "run: scripts/verify --all || true\n", /Verify project/],
    ["          set -o pipefail\n", "", /Audit run/],
    ["  pull_request:\n", "", /top/],
    ["contents: read", "contents: write", /top/],
    ["permissions:\n  contents: read\n", "permissions:\n  contents: read\n  id-token: write\n", /top/],
    ["uses: actions/setup-node@v4", "uses: evil/setup-node@v4", /Set up Node/],
    ["    runs-on: ubuntu-latest\n", "    runs-on: ubuntu-latest\n    if: false\n", /job verify/],
    ["\n  secrets:\n", "\n  extra:\n    runs-on: ubuntu-latest\n    permissions:\n      contents: write\n    steps:\n      - run: echo hi\n\n  secrets:\n", /job extra/],
    ["jobs:\n", "jobs: {}\nold:\n", /job verify/],
  ];
  for (const [from, to, says] of cases) {
    const r = change(from, to);
    assert.ok(r.weaker.some((w) => says.test(w)), `${from} -> ${JSON.stringify(to)}: ${JSON.stringify(r)}`);
  }
  const verify = step("Verify project").exec(cur)[0], audit = step("Audit run").exec(cur)[0];
  const swapped = ciChanges(cur, cur.replace(audit, "").replace(verify, `${audit}${verify}`));
  assert.ok(swapped.weaker.length, "steps in another order");
  for (const [from, to] of [["- name: Verify project\n", "- name: Check the project\n"], [/actions\/checkout@v4/g, "actions/checkout@v5"], ["jobs:\n", "# a comment\njobs:\n"]]) {
    assert.deepEqual(change(from, to).weaker, [], `${from} is not weaker`);
  }
  const added = change("      - name: Verify project\n", "      - name: Say hello\n        run: echo hi\n\n      - name: Verify project\n");
  assert.deepEqual(added.weaker, []);
  assert.ok(added.notes.some((n) => /Say hello/.test(n)), "a new step is named");

  // Through the update, for both kinds of project.
  const src = sourceWith("v1.3.0", (d) => write(d, ".github/workflows/ci.yml", read(d, ".github/workflows/ci.yml").replace(/ {2}secrets:\n[\s\S]*$/, "")));
  const adopted = adoptProject();
  landAdopt(adopted);
  for (const [proj, file] of [[initProject(), "ci.yml"], [adopted, "pmaster.yml"]]) {
    const p = preview(proj, src, "v1.3.0");
    assert.equal(p.status, 0, p.stdout + p.stderr);
    assert.ok(weakerLines(p.stdout).some((l) => l.includes(file) && /job secrets/.test(l)), p.stdout);
  }
  assert.deepEqual(weakerLines(preview(initProject(), source(), "v1.2.0").stdout), [], "an unchanged workflow");
});

test("hook-moved: a hook whose script only moved to another ⚠ protected place is a notice; any other change of its command is weaker", () => {
  const proj = initProject();
  const OLD = "scripts/lib/stop-hook.mjs";
  // A release whose Stop hook runs `to`; `place`: whether the script is really there.
  const moved = (to, place = true) => sourceWith("v1.3.0", (d) => {
    if (place) { mkdirSync(path.dirname(path.join(d, to)), { recursive: true }); renameSync(path.join(d, OLD), path.join(d, to)); }
    write(d, ".claude/settings.json", read(d, ".claude/settings.json").replaceAll(OLD, to));
  });
  const ok = moved("scripts/lib/verify/stop-hook.mjs");
  const p = preview(proj, ok, "v1.3.0");
  assert.equal(p.status, 0, p.stdout + p.stderr);
  assert.deepEqual(weakerLines(p.stdout), [], p.stdout);
  assert.match(p.stdout, /Moved hooks[^\n]*\n[^\n]*scripts\/lib\/stop-hook\.mjs -> scripts\/lib\/verify\/stop-hook\.mjs/);
  const r = preview(proj, ok, "v1.3.0", "--yes", digestOf(p));
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(existsSync(path.join(wtOf(proj, "v1.3.0"), "scripts/lib/verify/stop-hook.mjs")));

  const proj2 = initProject();
  for (const [to, place] of [["scripts/lib/other/stop-hook.mjs", true], ["scripts/lib/verify/stop-hook.mjs", false], ["scripts/lib/verify/stop.mjs", true]]) {
    const q = preview(proj2, moved(to, place), "v1.3.0");
    assert.ok(weakerLines(q.stdout).some((l) => /drops the hook Stop .*stop-hook\.mjs/.test(l)), `${to}:\n${q.stdout}`);
    assert.doesNotMatch(q.stdout, /Moved hooks/);
  }
});

// weaker-notes (T-159)
test("own-changelog: the fixture releases have a changelog of their own, so what pmaster's says changes no update test", () => {
  const entries = read(repo, "CHANGELOG.md").split("\n").filter((l) => /^\s*- /.test(l));
  assert.ok(entries.length, "the real changelog has entries");
  for (const tag of ["v1.1.0", "v1.2.0"]) {
    const own = out(source(), "show", `${tag}:CHANGELOG.md`).split("\n");
    assert.ok(own.includes("## Unreleased"), tag);
    // Only the number: an entry that quotes a tool's error in the output reads as a tool problem to verify's red check.
    assert.equal(own.filter((l) => entries.includes(l)).length, 0, `${tag} has entries of the real changelog`);
  }
});

test("auto-weaker-shown: an update from v2.1.0 shows what became weaker in autonomous work", () => {
  const src = sourceWith("v2.1.0", (d) => write(d, "CHANGELOG.md", `${read(repo, "CHANGELOG.md")}\n`));
  write(src, "scripts/doctor", `${read(src, "scripts/doctor")}# later\n`);
  commitTag(src, "v99.0.0"); // after every real release: the lines stay shown once Unreleased has its version
  const p = preview(initProject({ src, tag: "v2.1.0" }), src, "v99.0.0");
  assert.equal(p.status, 0, p.stdout + p.stderr);
  const weaker = weakerLines(p.stdout);
  for (const says of [/\/pmx-auto.* starts .*protection rule.*required CI/, /merges a pull request without waiting for its CI/, /goes on when no CI ran on `main`/]) {
    assert.equal(weaker.filter((l) => says.test(l)).length, 1, `${says}:\n${p.stdout}`);
  }
});

// writing-templates (T-072): issue, pull request and release templates in the project's docs language, and pull requests
// opened with the filled template instead of the same sentences every time.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { planFiles } from "../lib/install/install.mjs";
import { bodyProblem, prTemplate } from "../lib/pr-body.mjs";
import { adoptProject, ANSWERS, commitAll, digestOf, git, initProject, read, record, repo, sourceWith, update, write, wtOf } from "./pmx-update-helpers.mjs";
import { fakeBin, sh, tempProject } from "./verify-helpers.mjs";
import { tempDir } from "./temp-dir.mjs";

const PR = ".github/pull_request_template.md", BUG = ".github/ISSUE_TEMPLATE/bug.md", IDEA = ".github/ISSUE_TEMPLATE/feature.md", REL = ".github/release_template.md";
const ALL = [PR, BUG, IDEA, REL];
const SRC = "scripts/lib/install/github";
const from = (lang, f) => read(repo, path.join(SRC, lang, f.slice(".github/".length)));
const tmp = () => tempDir("pmx-templates-");
const names = (dir, d) => (existsSync(path.join(dir, d)) ? readdirSync(path.join(dir, d)) : []);
const has = (dir, f) => names(dir, path.dirname(f)).includes(path.basename(f)); // the exact case, also on macOS

test("tpl-files: a new project gets the four templates in its docs language", () => {
  const shape = (t) => t.split("\n").map((l) => /^(#+) /.exec(l)?.[1] ?? (l.startsWith("|") ? "|" + (l.split("|").length - 2) : /^(> \*\*|---$|name:|about:|labels: .*)/.exec(l)?.[0])).filter(Boolean);
  for (const f of ALL) for (const lang of ["ko", "zh"]) assert.deepEqual(shape(from(lang, f)), shape(from("en", f)), lang + " " + f);
  for (const lang of ["en", "ko", "zh"]) {
    const dir = initProject({ answers: { docsLanguage: lang } });
    for (const f of ALL) assert.equal(read(dir, f), from(lang, f), lang + " " + f);
  }
  for (const f of ALL) assert.equal(read(repo, f), from("ko", f), "pmaster's own " + f);
  // In every language land knows its template: as installed it is refused, filled in it passes.
  const before = process.env.PATH;
  process.env.PATH = fakeBin();
  try {
    for (const lang of ["en", "ko", "zh"]) {
      const dir = tmp();
      write(dir, PR, from(lang, PR));
      const t = prTemplate(dir);
      assert.equal(t.ours, true, lang);
      assert.match(bodyProblem(from(lang, PR), t), /guidance comment/);
      const filled = from(lang, PR).replace(/<!--[\s\S]*?-->/g, "x");
      assert.equal(bodyProblem(filled, t), null, lang);
      assert.match(bodyProblem(filled.replace(/^(> \*\*.*?\*\*).*$/m, "$1"), t), /summary/);
    }
  } finally {
    process.env.PATH = before;
  }
});

const upTo = (proj, src, to) => {
  const p = update(proj, ["--source", src, "--to", to]);
  assert.equal(p.status, 0, p.stdout + p.stderr);
  const r = update(proj, ["--source", src, "--to", to, "--yes", digestOf(p), "--accept-weaker"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return wtOf(proj, to);
};

test("tpl-keep: a project's own template stays, and pmaster's stay managed over updates", () => {
  const clean = adoptProject();
  for (const f of ALL) assert.ok(has(clean, f), f);
  for (const [own, kept] of [["PULL_REQUEST_TEMPLATE.md", [PR]], ["docs/pull_request_template.md", [PR]], [".github/PULL_REQUEST_TEMPLATE.md", [PR]], [".github/pull_request_template.md", [PR]],
    [".github/PULL_REQUEST_TEMPLATE/a.md", [PR]], [".github/ISSUE_TEMPLATE/ours.yml", [BUG, IDEA]], [REL, [REL]]]) {
    const dir = adoptProject({ extra: { [own]: "ours\n" } });
    assert.equal(read(dir, own), "ours\n");
    for (const f of ALL) assert.equal(has(dir, f), f === own || !kept.includes(f), own + " -> " + f);
    assert.ok(kept.every((f) => !record(dir).files[f]), own + " is not recorded as pmaster's");
  }

  // Connected before there were templates: the files and their record are taken away again.
  const before = (dir) => {
    for (const f of ALL) git(dir, "rm", "-q", "-f", "--ignore-unmatch", f);
    const r = record(dir);
    for (const f of ALL) delete r.files[f];
    write(dir, ".pmaster/installed.json", JSON.stringify(r, null, 2) + "\n");
    git(dir, "add", "-f", ".pmaster/installed.json");
  };
  const next = sourceWith("v1.4.0", () => {});
  const plain = initProject();
  before(plain);
  commitAll(plain);
  const own = initProject();
  before(own);
  write(own, "docs/PULL_REQUEST_TEMPLATE.md", "ours\n");
  commitAll(own);
  const got = upTo(plain, next, "v1.4.0");
  for (const f of ALL) assert.ok(has(got, f), "update adds " + f);
  const kept = upTo(own, next, "v1.4.0");
  assert.deepEqual(ALL.map((f) => has(kept, f)), [false, true, true, true]);
  assert.equal(read(kept, "docs/PULL_REQUEST_TEMPLATE.md"), "ours\n");

  // A connected project that gives up its own template gets pmaster's with the next update.
  const gave = adoptProject({ extra: { "PULL_REQUEST_TEMPLATE.md": "ours\n" } });
  git(gave, "rm", "-q", "-f", "PULL_REQUEST_TEMPLATE.md");
  commitAll(gave);
  const b = git(gave, "branch", "--show-current").stdout.trim();
  git(gave, "switch", "-q", "main");
  assert.equal(git(gave, "merge", "-q", "--ff-only", b).status, 0);
  assert.ok(has(upTo(gave, next, "v1.4.0"), PR));

  // A release from before the templates can still be planned with this code (the base of a merge).
  const old = sourceWith("v1.3.9", (d) => git(d, "rm", "-r", "-q", SRC));
  const plan = planFiles({ ...ANSWERS }, old);
  assert.ok(plan.has("scripts/verify") && !plan.has(PR));

  // pmaster's own files do not count as the project's: the next update replaces them.
  const later = sourceWith("v1.5.0", (d) => { for (const f of ALL) write(d, path.join(SRC, "en", f.slice(8)), from("en", f) + "\nnew line\n"); });
  for (const proj of [initProject(), (() => { const d = adoptProject(); commitAll(d); return d; })()]) {
    const g = (...a) => assert.equal(git(proj, ...a).status, 0, a.join(" "));
    if (git(proj, "branch", "--show-current").stdout.trim() !== "main") { const b = git(proj, "branch", "--show-current").stdout.trim(); g("switch", "-q", "main"); g("merge", "-q", "--ff-only", b); }
    const wt = upTo(proj, later, "v1.5.0");
    for (const f of ALL) assert.match(read(wt, f), /new line/, f);
  }
});

const FILLED = "> **Summary:** parents can move a lesson\n\n## Look here\n\nUse `<!-- x -->` in a page.\n\n```html\n<!-- kept -->\n```\n";
const TEXT = ".pmaster/pr/T-1.md";
function landProject(gitCfg, files = { [PR]: from("en", PR) }) {
  const dir = tempProject({ "workflow.config.json": JSON.stringify({ docsLanguage: "en", git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true, ...gitCfg } }), "TASKS.md": "# Tasks\n\n## Planned\n\n## In Progress\n\n## Completed\n", ...files });
  const remote = tmp();
  sh(remote, "git init -q --bare -b main");
  sh(dir, "git remote add origin " + remote + " && git push -q origin main");
  write(dir, "feature.txt", "x\n");
  sh(dir, "git add feature.txt");
  return { dir, remote };
}
// gh stand-in: keeps the text it was given; open: a pull request is already there. leak: gitleaks finds a secret.
function land({ dir, remote }, args, { open = false, leak = false } = {}) {
  const log = tmp();
  const gh = 'for a in "$@"; do [ "$prev" = --body ] && printf "%s" "$a" > ' + log + '/body; prev=$a; done\necho "$1 $2" >> ' + log + '/calls\ncase "$1 $2" in "pr view") ' + (open ? `echo '{"url":"https://example.com/pull/7","state":"OPEN","body":""}'` : "exit 1") + ';; "pr create"|"pr edit") echo https://example.com/pull/7;; esac';
  const stubs = { gh, ...(leak ? { gitleaks: 'case "$1" in stdin) cat > /dev/null; exit 3;; esac; exit 0' } : {}) };
  const r = sh(dir, "scripts/land --message 'feat: x' " + args, { PATH: fakeBin(stubs), CI: "", GITHUB_BASE_REF: "", GITHUB_STEP_SUMMARY: "" });
  const get = (f) => (existsSync(path.join(log, f)) ? readFileSync(path.join(log, f), "utf8") : "");
  return { code: r.status, out: r.stdout + r.stderr, body: get("body"), calls: get("calls"), pushed: sh(remote, "git branch --list feat").stdout.trim() !== "" };
}

test("tpl-land: land opens the pull request with the filled template and stops before the checks without one", () => {
  const p = landProject({});
  const stops = (text, why, args = "--body " + TEXT, opts = {}) => {
    if (text !== null) write(p.dir, TEXT, text);
    const r = land(p, args, opts);
    assert.notEqual(r.code, 0, String(why));
    assert.match(r.out, why);
    assert.match(r.out, /pull_request_template\.md/);
    assert.match(r.out, /--body \.pmaster\/pr\//);
    assert.doesNotMatch(r.out, /^verify: /m, "stops before verify");
    assert.doesNotMatch(r.calls, /pr (create|edit)/);
    assert.equal(r.pushed, false);
  };
  stops(null, /needs its text/, "");
  stops(null, /cannot read/);
  const link = path.join(p.dir, TEXT);
  mkdirSync(link, { recursive: true });
  stops(null, /cannot read/);
  rmSync(link, { recursive: true });
  write(p.dir, "notes.md", FILLED);
  stops(null, /cannot read/, "--body notes.md");
  symlinkSync(path.join(p.dir, "notes.md"), link);
  stops(null, /cannot read/);
  rmSync(link);
  rmSync(path.join(p.dir, "notes.md"));
  stops(" \n", /empty/);
  stops(from("en", PR), /guidance comment/);
  stops("> **Summary:**\n\n## Look here\n\nx\n", /summary/i);
  stops("## Look here\n\nx\n", /summary/i);
  stops(FILLED, /secret/, undefined, { leak: true });

  write(p.dir, TEXT, FILLED);
  const r = land(p, "--body " + TEXT);
  assert.equal(r.code, 0, r.out);
  assert.ok(r.body.startsWith(FILLED.trim()), r.body);
  assert.match(r.body, /<details>[\s\S]*verify: \*\*VERIFIED\*\*[\s\S]*### audit-run[\s\S]*<\/details>/);
  assert.match(r.calls, /pr create/);

  const again = land(p, "--body " + TEXT, { open: true });
  assert.equal(again.code, 0, again.out);
  assert.match(again.calls, /pr edit/);
  assert.ok(again.body.startsWith(FILLED.trim()));

  // A later push without --body keeps the text a person may have changed; so does a project without a template.
  for (const q of [p, landProject({}, {})]) {
    const push = land(q, "", { open: true });
    assert.equal(push.code, 0, push.out);
    assert.doesNotMatch(push.calls, /pr (create|edit)/);
    assert.equal(push.pushed, true);
  }

  // Text that only looks like guidance or like an empty summary.
  for (const t of ["> **Summary:** `scripts/land --body`\n", FILLED + "\n- step\n\n  ```html\n  <!-- mine -->\n  ```\n", "<!-- pmaster:template -->\n" + FILLED]) {
    write(p.dir, TEXT, t);
    const y = land(p, "--body " + TEXT);
    assert.equal(y.code, 0, y.out);
    assert.doesNotMatch(y.body, /pmaster:template/);
  }

  // A person runs the command: the file it names holds the same text.
  const asked = landProject({ autoCommit: false, autoPush: false });
  assert.notEqual(land(asked, "").code, 0);
  write(asked.dir, TEXT, FILLED);
  const s = land(asked, "--body " + TEXT);
  assert.equal(s.code, 0, s.out);
  assert.ok(read(asked.dir, s.out.match(/--body-file (\S+)/)[1]).startsWith(FILLED.trim()));

  // The project's own template: a text is needed, its own comments are not judged.
  const own = landProject({}, { "docs/PULL_REQUEST_TEMPLATE.md": "## What\n<!-- keep me -->\n" });
  assert.notEqual(land(own, "").code, 0);
  write(own.dir, TEXT, "## What\n<!-- keep me -->\nx\n");
  assert.equal(land(own, "--body " + TEXT).code, 0);

  const folder = landProject({}, { ".github/PULL_REQUEST_TEMPLATE/a.md": "## What\n" });
  assert.notEqual(land(folder, "").code, 0, "a folder of templates counts");
  const linked = tmp();
  mkdirSync(path.join(linked, "ours"));
  mkdirSync(path.join(linked, ".github"));
  symlinkSync("../ours", path.join(linked, ".github/PULL_REQUEST_TEMPLATE"));
  assert.equal(prTemplate(linked).ours, false, "also a link to a folder");

  // As before without a template or without pull requests.
  const bare = land(landProject({}, {}), "");
  assert.equal(bare.code, 0, bare.out);
  assert.match(bare.body, /^verify: \*\*VERIFIED\*\*/);
  assert.equal(land(landProject({ needPR: false, autoPush: false }), "").code, 0);
});

test("tpl-land-ci: --ci opens it with the same text and says that CI judges", () => {
  const dir = tmp(), remote = tmp();
  const ok = (r) => { assert.equal(r.status, 0, r.stdout + r.stderr); return r.stdout.trim(); };
  sh(remote, "git init -q --bare -b main");
  write(dir, "workflow.config.json", JSON.stringify({ design: "none", docsLanguage: "en", git: { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true } }));
  write(dir, ".gitignore", ".pmaster/\n");
  write(dir, ".github/workflows/any.yml", "jobs:\n  base-checks:\n    name: Verify (base checks)\n");
  write(dir, PR, from("en", PR));
  const tasks = (done) => "# Tasks\n\n## Planned\n\n## In Progress\n\n## Completed\n\n" + done + "\n";
  write(dir, "TASKS.md", tasks(""));
  ok(sh(dir, "git init -q -b main; git config user.email t@t; git config user.name t; git config commit.gpgsign false; git add -A; git commit -qm init; git remote add origin " + remote + "; git push -q origin main; git switch -qc feat/T-1-cart"));
  write(dir, "product/features/cart/intent.md", "# cart\n<!-- pmx:ai-assumptions -->\n- x\n\n<!-- pmx:hard-decisions -->\n- x\n");
  write(dir, "product/features/cart/acceptance.json", JSON.stringify({ feature: "cart", items: [{ id: "a", description: "a", steps: ["a"], verify: "false" }] }));
  const progress = "- 2026-12-10 task: T-001\n- 2026-12-10 approved: intent and acceptance (1 items) by kim\n- 2026-12-11 review: code 1 reviewers, 0 findings (0 fixed)\n";
  write(dir, "product/features/cart/progress.md", progress);
  write(dir, "TASKS.md", tasks("- [x] T-001 [scripts] cart -> feature: cart -> verify: x -> commit: feat: cart"));
  ok(sh(dir, "git add -A; git commit -qm 'feat: cart'"));
  const key = ok(spawnSync(path.join(repo, "scripts/pmx-status"), ["judge-key", "cart"], { cwd: dir, encoding: "utf8", env: { ...process.env, PMX_AUTO_HOME: path.join(dir, ".pmaster/auto"), PMX_AUTO_RUN: "" } }));
  write(dir, "product/features/cart/progress.md", progress + "- 2026-12-12 re-review: CLEAR (" + key + ")\n");
  ok(sh(dir, "git add -A; git commit -qm 'chore: cart progress'"));
  const run = (args) => {
    const log = tmp();
    const gh = 'for a in "$@"; do [ "$prev" = --body ] && printf "%s" "$a" > ' + log + '/body; prev=$a; done\ncase "$1 $2" in "pr view") exit 1;; "pr create") echo https://example.com/pull/7;; esac';
    const r = spawnSync(path.join(repo, "scripts/land"), ["--root", dir, "--ci", ...args], { cwd: dir, encoding: "utf8", env: { ...process.env, PATH: fakeBin({ gh }) } });
    return { code: r.status, out: r.stdout + r.stderr, body: existsSync(log + "/body") ? readFileSync(log + "/body", "utf8") : "" };
  };
  const no = run([]);
  assert.notEqual(no.code, 0);
  assert.match(no.out, /scripts\/land --ci --body/);
  write(dir, TEXT, FILLED);
  const r = run(["--body", TEXT]);
  assert.equal(r.code, 0, r.out);
  assert.ok(r.body.startsWith(FILLED.trim()));
  assert.match(r.body, /<details>[\s\S]*Verify \(base checks\)[\s\S]*<\/details>/);
});

test("tpl-auto: autonomous work uses the leader's text and falls back to the short one", async () => {
  const { leaderPrompt, Runner, taskPr } = await import("../lib/auto/main.mjs");
  const run = { id: "R-1", lang: "en", words: "w", reviewers: "1", repo: "o/r" };
  assert.match(leaderPrompt({ id: "T-1", title: "t" }, run, "b"), /pull_request_template\.md[^\n]*\.pmaster\/pr\/T-1\.md/);
  const bin = tmp();
  writeFileSync(path.join(bin, "gitleaks"), '#!/bin/sh\ncase "$(cat)" in *LEAK*) exit 3;; esac\nexit 0\n');
  chmodSync(path.join(bin, "gitleaks"), 0o755);
  const before = process.env.PATH;
  process.env.PATH = bin + path.delimiter + before;
  try {
    const wt = tmp();
    write(wt, PR, from("en", PR));
    const task = { id: "T-1", title: "t", why: "because" };
    const at = (text, t = task, isPrivate = false) => { mkdirSync(path.join(wt, ".pmaster/pr"), { recursive: true }); if (text !== null) write(wt, TEXT, text); return taskPr(run, t, wt, () => isPrivate); };
    const short = at(null);
    assert.match(short.body, /^Autonomous work R-1: t/);
    assert.ok(short.why);
    const good = at(FILLED);
    assert.ok(good.body.startsWith(FILLED.trim()));
    assert.match(good.body, /Autonomous work R-1/);
    assert.equal(good.why, null);
    for (const bad of [from("en", PR), " \n", FILLED + "LEAK\n"]) assert.deepEqual([at(bad).body, Boolean(at(bad).why)], [short.body, true]);
    for (const more of [{ detail: "hole" }, { toldSecurity: true }]) {
      assert.equal(at(FILLED, { ...task, ...more }).body, short.body, JSON.stringify(more));
      assert.ok(at(FILLED, { ...task, ...more }, true).body.startsWith(FILLED.trim()), "a private repository may show it");
    }
    mkdirSync(path.join(wt, ".pmaster/pr/T-2.md"), { recursive: true });
    assert.match(taskPr(run, { ...task, id: "T-2" }, wt, () => false).why, /cannot read/, "a text that cannot be read does not stop the run");

    // The runner's own step, with a gh that answers with the visibility: only a repository known to be private shows it.
    const log = tmp();
    writeFileSync(path.join(bin, "gh"), '#!/bin/sh\nfor a in "$@"; do [ "$prev" = --body ] && printf "%s" "$a" > ' + log + '/body; prev=$a; done\necho "$1 $2" >> ' + log + '/calls\ncase "$1 $2" in "repo view") [ "$VIS" = FAIL ] && exit 1; echo "$VIS";; "pr create"|"pr edit") echo https://example.com/o/r/pull/7;; esac\n');
    chmodSync(path.join(bin, "gh"), 0o755);
    write(wt, TEXT, FILLED);
    const events = [];
    const runner = { root: wt, run, log: (e) => events.push(e), pullRequest: Runner.prototype.pullRequest };
    const body = () => readFileSync(path.join(log, "body"), "utf8");
    for (const [vis, shown] of [["PUBLIC", false], ["FAIL", false], ["PRIVATE", true]]) {
      process.env.VIS = vis;
      const t = { ...task, detail: "hole" };
      assert.equal(runner.pullRequest(t, wt, "b"), null);
      assert.equal(body().startsWith(FILLED.trim()), shown, vis);
      assert.equal(t.pr, 7);
      assert.equal(events.some((e) => e.event === "pr-text" && e.short), !shown, "why the short one was used is logged");
      events.length = 0;
    }
    // After a fix the open pull request gets the new text, and only a new one.
    const t = { ...task };
    runner.pullRequest(t, wt, "b");
    writeFileSync(path.join(log, "calls"), "");
    runner.pullRequest(t, wt, "b");
    assert.equal(readFileSync(path.join(log, "calls"), "utf8"), "");
    write(wt, TEXT, FILLED + "\nmore\n");
    runner.pullRequest(t, wt, "b");
    assert.equal(readFileSync(path.join(log, "calls"), "utf8"), "pr edit\n");
    assert.match(body(), /\nmore\n/);
  } finally {
    process.env.PATH = before;
    delete process.env.VIS;
  }
  assert.match(read(repo, "scripts/lib/auto/main.mjs"), /this\.pullRequest\(task, wt, originBranch\(run, task\)\)/);
});

test("tpl-rule: the agent is told to write from the templates", () => {
  const rule = (t) => {
    const l = t.split("\n").find((x) => x.includes("pull_request_template.md"));
    for (const w of [/ISSUE_TEMPLATE/, /release_template\.md/, /leave out/, /not checked/, /docsLanguage/]) assert.match(l ?? "", w);
  };
  rule(read(repo, "AGENTS.md"));
  rule(read(adoptProject(), "AGENTS.md"));
  const proj = initProject({ tag: "v1.1.0" });
  rule(read(proj, "AGENTS.md"));
  const next = sourceWith("v1.6.0", (d) => write(d, "AGENTS.md", read(d, "AGENTS.md").replace("ISSUE_TEMPLATE/", "ISSUE_TEMPLATE/ (new)")));
  assert.match(read(upTo(proj, next, "v1.6.0"), "AGENTS.md"), /ISSUE_TEMPLATE\/ \(new\)/);
  const land = read(repo, ".claude/skills/pmx-run/SKILL.md").split("## 7. Land")[1].split("\n## ")[0];
  assert.match(land, /--body \.pmaster\/pr\/<task>\.md/);
});

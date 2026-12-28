// ci-judges (T-050): in a project with pull requests CI judges the change, also with the base branch's own scripts, and the
// reviewers read the fixes again, instead of a judge agent. Other projects keep the judge agent.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { REQUIRED_CHECKS } from "../lib/install/github.mjs";
import { stripCiMarkers } from "../lib/install/install.mjs";
import { fakeBin, sh, write } from "./verify-helpers.mjs";
import { tempDir } from "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const JOB = "Verify (base checks)";
const CI = readFileSync(path.join(repo, ".github/workflows/ci.yml"), "utf8");
const tmp = (p) => tempDir(p);
const ID = "git config user.email t@t; git config user.name t; git config commit.gpgsign false";
const ok = (r) => { assert.equal(r.status, 0, r.stdout + r.stderr); return r.stdout.trim(); };

// One job of the workflow, and the shell of one of its steps.
const jobOf = (yml, name) => yml.split(/^(?= {2}[\w-]+:$)/m).find((j) => j.includes(`\n    name: ${name}\n`)) ?? "";
function runOf(job, step) {
  const at = job.split(/^(?= {6}- )/m).find((s) => s.startsWith(`      - name: ${step}\n`)) ?? "";
  const block = at.split("        run: |\n")[1] ?? "";
  return block.split("\n").map((l) => l.replace(/^ {10}/, "")).join("\n");
}

test("base-checks: a job of its own, on pull requests only; not a required check, so a real change of the checks can still be merged", () => {
  for (const yml of [CI, stripCiMarkers(CI, { backend: "none", frontend: "none" })]) {
    const job = jobOf(yml, JOB);
    assert.match(job, /^ {4}if: \$\{\{ (?:!cancelled\(\) && )?github\.event_name == 'pull_request' \}\}(?: # pmx-init: elsewhere .*)?$/m);
    assert.match(job, /npm ci/);
    assert.ok(runOf(job, "Judge with the base's scripts").includes("audit-run"));
    assert.ok(jobOf(yml, "Verify (scripts/verify)").includes("run: scripts/verify --all\n"), "the job there was stays");
  }
  assert.ok(!REQUIRED_CHECKS.includes(JOB));
});

// A merge commit as GitHub checks it out. The base's verify passes while <root>/code.txt says good; its audit-run while
// there is no cheat.txt.
function pull({ change, base = "main", tools = true }) {
  const dir = tmp("ci-judges-");
  ok(sh(dir, `git init -q -b ${base}; ${ID}`));
  const files = { "code.txt": "good\n", "TASKS.md": "x\n", "sub/TASKS.md": "x\n", "sub/code.txt": "good\n" };
  if (tools) {
    files["scripts/verify"] = '#!/bin/bash\nroot=.; base=\nwhile [ $# -gt 0 ]; do case "$1" in --root) root=$2; shift;; --base) base=$2; shift;; esac; shift; done\necho "base verify of $root against $base"\ngit -C "$root" cat-file -e "$base^{commit}" || exit 2\ngrep -q good "$root/code.txt"\n';
    files["scripts/audit-run"] = '#!/bin/bash\necho "base audit of $1"\n[ ! -e "$1/cheat.txt" ]\n';
  }
  for (const [f, t] of Object.entries(files)) write(dir, f, t);
  if (tools) ok(sh(dir, "chmod +x scripts/*"));
  ok(sh(dir, "git add -A; git commit -qm base; git switch -qc pr"));
  change(dir);
  ok(sh(dir, `git add -A; git commit -qm change --allow-empty; git switch -q --detach ${base}; git merge -q --no-ff -m merge pr`));
  const r = sh(dir, runOf(jobOf(CI, JOB), "Judge with the base's scripts"), { BASE_REF: base, RUNNER_TEMP: tmp("ci-judges-tools-"), GITHUB_STEP_SUMMARY: "/dev/null" });
  return { code: r.status, out: r.stdout + r.stderr };
}
const loose = (dir) => write(dir, "scripts/verify", "#!/bin/bash\necho always fine\n");

test("base-checks: a pull request that loosens its own checks is still judged by the base's", () => {
  const good = pull({ change: (d) => write(d, "new.txt", "x") });
  assert.equal(good.code, 0, good.out);
  assert.match(good.out, /base verify of/);
  const bad = pull({ change: (d) => { loose(d); write(d, "code.txt", "broken\n"); } });
  assert.notEqual(bad.code, 0, bad.out);
  assert.match(bad.out, /base verify of/);
  assert.doesNotMatch(bad.out, /always fine/);
  assert.equal(pull({ change: loose }).code, 0, "a change of the checks alone passes when the code does");
});

test("base-checks: a failing audit or a changed sub-project fails it too, and every check still runs", () => {
  const audit = pull({ change: (d) => write(d, "cheat.txt", "x") });
  assert.notEqual(audit.code, 0);
  assert.match(audit.out, /base verify of/);
  const sub = pull({ change: (d) => write(d, "sub/code.txt", "broken\n") });
  assert.notEqual(sub.code, 0, sub.out);
  assert.match(sub.out, /base verify of \S*\/sub /);
  assert.doesNotMatch(pull({ change: (d) => write(d, "new.txt", "x") }).out, /\/sub /, "an untouched sub-project is left out");
  const hidden = pull({ change: (d) => { write(d, "sub/code.txt", "broken\n"); ok(sh(d, "rm sub/TASKS.md")); } });
  assert.notEqual(hidden.code, 0, "dropping its TASKS.md does not hide a broken sub-project");
  assert.equal(pull({ change: (d) => ok(sh(d, "rm -r sub")) }).code, 0, "removing it whole is fine");
});

test("base-checks: a base without the checks yet passes with a notice; a base that is neither main nor dev fails", () => {
  const first = pull({ tools: false, change: (d) => write(d, "new.txt", "x") });
  assert.equal(first.code, 0, first.out);
  assert.match(first.out, /::notice/);
  assert.equal(pull({ base: "dev", change: (d) => write(d, "new.txt", "x") }).code, 0);
  assert.notEqual(pull({ base: "loose", change: (d) => write(d, "new.txt", "x") }).code, 0);
});

// --- a project CI judges ---
const GIT = { mode: "custom", mergeInto: "main", needPR: true, autoCommit: true, autoPush: true };
const INTENT = "# cart\n<!-- pmx:ai-assumptions -->\n- x\n\n<!-- pmx:hard-decisions -->\n- x\n";
const RECORD = "- 2026-12-10 task: T-001\n- 2026-12-10 approved: intent and acceptance (1 items) by kim\n";
const REVIEWED = `${RECORD}- 2026-12-11 review: code 1 reviewers, 0 findings (0 fixed)\n`;
const tasks = (progress, done) => `# Tasks\n\n## Planned\n\n## In Progress\n\n${progress}\n\n## Completed\n\n${done}\n`;
const LINE = "T-001 [scripts] 장바구니 -> feature: cart -> verify: x -> commit: feat: cart";
function project({ git = GIT, ci = true, lang = "ko", progress = REVIEWED, completed = true, branch = "feat/T-001-cart" } = {}) {
  const dir = tmp("ci-judges-project-");
  const remote = tmp("ci-judges-remote-");
  ok(sh(remote, "git init -q --bare -b main"));
  write(dir, "workflow.config.json", JSON.stringify({ design: "none", docsLanguage: lang, git }));
  write(dir, ".gitignore", ".pmaster/\n");
  write(dir, "TASKS.md", tasks("", ""));
  if (ci) write(dir, ".github/workflows/any.yml", `jobs:\n  base-checks:\n    name: ${JOB}\n`);
  ok(sh(dir, `git init -q -b main; ${ID}; git add -A; git commit -qm init; git remote add origin ${remote}; git push -q origin main; git switch -qc ${branch}`));
  write(dir, "product/features/cart/intent.md", INTENT);
  write(dir, "product/features/cart/acceptance.json", JSON.stringify({ feature: "cart", items: [{ id: "a", description: "a", steps: ["a"], verify: "false" }] }));
  write(dir, "product/features/cart/progress.md", progress);
  write(dir, "TASKS.md", completed ? tasks("", `- [x] ${LINE}`) : tasks(`- [ ] ${LINE}`, ""));
  ok(sh(dir, "git add -A; git commit -qm 'feat: cart'"));
  return { dir, remote };
}
const status = (dir, ...args) => ok(spawnSync(path.join(repo, "scripts", "pmx-status"), args, { cwd: dir, encoding: "utf8", env: { ...process.env, PMX_AUTO_HOME: path.join(dir, ".pmaster", "auto"), PMX_AUTO_RUN: "" } }));
function record(dir, verdict, slug = "cart") {
  const key = status(dir, "judge-key", slug);
  const file = path.join(dir, "product/features", slug, "progress.md");
  writeFileSync(file, `${readFileSync(file, "utf8")}- 2026-12-12 re-review: ${verdict} (${key})\n`);
  ok(sh(dir, "git add -A; git commit -qm 'chore: cart progress'"));
}
function land({ dir }, ...args) {
  const log = path.join(tmp("ci-judges-gh-"), "calls");
  const PATH = fakeBin({ gh: `echo "$@" >> ${log}\ncase "$1 $2" in "pr view") exit 1;; "pr create") echo https://example.com/pull/7;; esac` });
  const r = spawnSync(path.join(repo, "scripts", "land"), ["--root", dir, ...args], { cwd: dir, encoding: "utf8", env: { ...process.env, PATH } });
  return { code: r.status, out: r.stdout + r.stderr, gh: existsSync(log) ? readFileSync(log, "utf8") : "" };
}
const pushed = ({ remote }) => sh(remote, "git branch --list 'feat/*'").stdout.trim();

test("land-ci: pushes the reviewed branch and opens the pull request; the checks are CI's", () => {
  const p = project();
  record(p.dir, "CLEAR");
  const r = land(p, "--ci");
  assert.equal(r.code, 0, r.out);
  assert.doesNotMatch(r.out, /^verify: |^audit-run: /m, "no local run");
  assert.ok(!existsSync(path.join(p.dir, ".pmaster", "evidence")));
  assert.match(pushed(p), /feat\/T-001-cart/);
  assert.match(r.gh, /pr create --base main --head feat\/T-001-cart --title feat: cart /);
  assert.match(r.gh, /Verify \(base checks\)/, "the body says who judges");
  assert.doesNotMatch(r.gh, /pr merge/);
});

test("land-conflict: a branch that conflicts with the latest main is not pushed, and the files are named", () => {
  const p = project();
  record(p.dir, "CLEAR");
  const other = tmp("ci-judges-other-");
  const onMain = (cmd) => ok(sh(other, `git clone -q ${p.remote} w${Date.now()} && cd w* && ${ID} && ${cmd} && git add -A && git commit -qm other && git push -q origin HEAD:main; cd ..; rm -r w*`));
  onMain("echo x > unrelated.txt");
  write(p.dir, ".git/info/exclude", "");
  const before = sh(p.dir, "git rev-parse HEAD; git status --porcelain").stdout;
  onMain("printf 'changed' > TASKS.md");
  const r = land(p, "--ci");
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /conflicts with the latest main[\s\S]*^ {2}TASKS\.md$/m);
  assert.doesNotMatch(r.out, /unrelated\.txt/);
  assert.equal(pushed(p) + r.gh, "");
  assert.equal(sh(p.dir, "git rev-parse HEAD; git status --porcelain").stdout, before, "nothing here changes");
  // Behind main, but with no conflict: opened as before.
  const q = project();
  record(q.dir, "CLEAR");
  ok(sh(tmp("ci-judges-other-"), `git clone -q ${q.remote} w && cd w && ${ID} && echo x > unrelated.txt && git add -A && git commit -qm other && git push -q origin HEAD:main`));
  assert.equal(land(q, "--ci").code, 0);
});

test("land-ci: refuses without the reviewers' re-review of this content", () => {
  const none = project();
  const changed = project();
  record(changed.dir, "CLEAR");
  write(changed.dir, "later.txt", "x");
  ok(sh(changed.dir, "git add -A; git commit -qm later"));
  const open = project();
  record(open.dir, "OPEN");
  const working = project({ completed: false });
  for (const [p, label] of [[none, "no record"], [changed, "changed since"], [open, "a point is open"], [working, "still In Progress"]]) {
    const r = land(p, "--ci");
    assert.notEqual(r.code, 0, `${label}: ${r.out}`);
    assert.match(r.out, /re-review/, label);
    assert.equal(pushed(p) + r.gh, "", label);
  }
});

test("land-ci: two features landed together keep both records; a task without a feature, or no task, is refused", () => {
  const two = project();
  const second = (dir, line) => {
    write(dir, "TASKS.md", tasks("", `- [x] ${LINE}\n- [x] ${line}`));
    ok(sh(dir, "git add -A; git commit -qm second"));
  };
  write(two.dir, "product/features/bug/progress.md", REVIEWED.replace("T-001", "T-002"));
  second(two.dir, "T-002 [scripts] 버그 -> feature: bug -> verify: x -> commit: fix: bug");
  record(two.dir, "CLEAR");
  assert.match(land(two, "--ci").out, /T-002 bug/);
  record(two.dir, "CLEAR", "bug");
  const r = land(two, "--ci");
  assert.equal(r.code, 0, r.out);
  const chore = project();
  second(chore.dir, "T-002 [scripts] 정리 -> verify: x -> commit: chore: x");
  record(chore.dir, "CLEAR");
  const c = land(chore, "--ci");
  assert.notEqual(c.code, 0);
  assert.match(c.out, /T-002 has no "-> feature/);
  const none = project();
  write(none.dir, "TASKS.md", tasks("", ""));
  ok(sh(none.dir, "git add -A; git commit -qm none"));
  assert.match(land(none, "--ci").out, /no task/);
  assert.equal(pushed(none) + pushed(chore), "");
});

test("twice-land-says-why: a task number that would name two tasks on the latest main is refused by name, and nothing is pushed", () => {
  const line = (id, title, done) => `- [${done ? "x" : " "}] ${id} [scripts] ${title} -> feature: cart -> verify: x`;
  const list = (planned, done) => `# Tasks\n\n## Planned\n\n${planned}\n\n## In Progress\n\n## Completed\n\n${done}\n`;
  const CART = `- [x] ${LINE}`;
  // main: what main has when the branch starts; branch: what the branch makes of it; later: what lands on origin's main meanwhile.
  const make = ({ main, branch, later }) => {
    const p = project();
    ok(sh(p.dir, "git switch -q main"));
    write(p.dir, "TASKS.md", main);
    ok(sh(p.dir, "git commit -qam tasks; git push -q origin main; git switch -q feat/T-001-cart; git reset -q --soft main"));
    write(p.dir, "TASKS.md", branch);
    ok(sh(p.dir, "git add -A; git commit -qm 'feat: cart'"));
    record(p.dir, "CLEAR");
    if (later) {
      const w = path.join(tmp("ci-judges-other-"), "w");
      ok(sh(p.dir, `git clone -q ${p.remote} ${w}`));
      write(w, "TASKS.md", later);
      ok(sh(w, `${ID}; git commit -qam other; git push -q origin HEAD:main`));
    }
    return p;
  };
  // Lines apart from each other, so the two sides merge without a conflict.
  const done = ["T-007", "T-008", "T-009"].map((id) => line(id, "끝남", true)).join("\n");
  const landed = make({ main: list("", done), branch: list(line("T-002", "검색", false), `${CART}\n${done}`), later: list("", `${done}\n${line("T-002", "결제", true)}`) });
  const r = land(landed, "--ci");
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /T-002 .*"검색".*"결제"/);
  assert.match(r.out, /new number/);
  assert.equal(pushed(landed) + r.gh, "");

  // Twice on main already, one of them completed: the branch completes the other.
  const old = line("T-002", "결제", true);
  const both = make({ main: list(line("T-002", "검색", false), old), branch: list("", `${CART}\n${line("T-002", "검색", true)}\n${old}`) });
  const b = land(both, "--ci");
  assert.equal(b.code, 1, b.out);
  assert.match(b.out, /T-002 .*"검색".*"결제"/);
  assert.equal(pushed(both) + b.gh, "");

  // Twice on main, but not this branch's business.
  const main = list(`${line("T-002", "검색", false)}\n${line("T-002", "결제", false)}`, "");
  const apart = make({ main, branch: main.replace(/\n$/, `${CART}\n`) });
  const c = land(apart, "--ci");
  assert.equal(c.code, 0, c.out);
  assert.match(pushed(apart), /feat\/T-001-cart/);
});

// tasks-done: the finished tasks of the latest main are in a file of their own.
test("number-twice: land --ci refuses a number that the latest main has in TASKS-DONE.md, and lands a task that moved there", () => {
  const moved = () => {
    const p = project();
    write(p.dir, "TASKS.md", "# Tasks\n\n## Planned\n\n## In Progress\n");
    write(p.dir, "TASKS-DONE.md", `- [x] ${LINE}\n`);
    ok(sh(p.dir, "git add -A; git commit -qm moved"));
    record(p.dir, "CLEAR");
    return p;
  };
  const fine = moved();
  const f = land(fine, "--ci");
  assert.equal(f.code, 0, f.out);
  assert.match(pushed(fine), /feat\/T-001-cart/);
  const unread = moved();
  write(unread.dir, "later.txt", "x");
  ok(sh(unread.dir, "git add -A; git commit -qm later"));
  assert.match(land(unread, "--ci").out, /re-review: CLEAR.*T-001 cart/, "a task finished there needs its re-review too");

  const clash = project();
  const w = path.join(tmp("ci-judges-other-"), "w");
  ok(sh(clash.dir, `git clone -q ${clash.remote} ${w}`));
  write(w, "TASKS-DONE.md", "- [x] T-002 [scripts] 결제 -> verify: x\n");
  ok(sh(w, `${ID}; git add -A; git commit -qm other; git push -q origin HEAD:main`));
  write(clash.dir, "TASKS.md", tasks("", `- [x] ${LINE}`).replace("## Planned\n", "## Planned\n\n- [ ] T-002 [scripts] 검색 -> verify: x\n"));
  ok(sh(clash.dir, "git add -A; git commit -qm planned"));
  record(clash.dir, "CLEAR");
  const r = land(clash, "--ci");
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /T-002 is on 2 task lines/);
  assert.equal(pushed(clash) + r.gh, "");
});

test("land-ci: refuses where CI does not judge, on main and with loose files", () => {
  for (const o of [{ ci: false }, { git: { ...GIT, autoPush: false } }, { git: { ...GIT, needPR: false } }, { git: null }]) {
    const p = project(o);
    const r = land(p, "--ci");
    assert.notEqual(r.code, 0, r.out);
    assert.match(r.out, /--ci/);
    assert.equal(pushed(p) + r.gh, "");
  }
  const loose = project();
  record(loose.dir, "CLEAR");
  write(loose.dir, "x.txt", "x");
  assert.notEqual(land(loose, "--ci").code, 0);
  ok(sh(loose.dir, "rm x.txt; git switch -q main"));
  assert.notEqual(land(loose, "--ci").code, 0);
  assert.equal(pushed(loose), "");
});

test("status-re-review: a completed task waits for the re-review, then for landing, while the content stays", () => {
  const { dir } = project();
  assert.match(status(dir), /다음: .*고친 코드 다시 보기/);
  assert.doesNotMatch(status(dir), /judge 에이전트/);
  record(dir, "OPEN");
  assert.match(status(dir), /고친 코드 다시 보기/);
  record(dir, "CLEAR");
  assert.match(status(dir), /단계: 반영/);
  assert.match(status(dir), /scripts\/land --ci/);
  write(dir, "later.txt", "x");
  assert.match(status(dir), /고친 코드 다시 보기/);
});

test("status-re-review: a task in progress needs no local verify record once its code was reviewed", () => {
  assert.match(status(project({ completed: false, progress: RECORD }).dir), /단계: 구현/);
  const { dir } = project({ completed: false });
  assert.match(status(dir), /고친 코드 다시 보기/);
  assert.match(status(dir, "resume"), /re-review/);
  record(dir, "CLEAR");
  assert.match(status(dir), /단계: 구현/, "back In Progress after a CI failure: built again, whatever the old review said");
  write(dir, ".pmaster/evidence/cart/20261212-000000-000-abcd/result.json", JSON.stringify({ verdict: "VERIFIED", branch: "feat/T-001-cart", startedAt: "2026-12-12T00:00:00.000Z", signatures: [], acceptance: [] }));
  assert.doesNotMatch(status(dir), /judge 에이전트/, "also with a VERIFIED run of the Stop hook");
});

test("status-re-review: a project CI does not judge keeps the judge agent; every language has the words", () => {
  for (const o of [{ ci: false }, { git: { ...GIT, autoPush: false } }]) assert.match(status(project(o).dir), /판정 \(judge 에이전트\)/);
  const [en, zh] = ["en", "zh"].map((lang) => status(project({ lang }).dir));
  assert.match(en, /read the fixes again/i);
  assert.doesNotMatch(en, /judge agent/);
  assert.match(zh, /再看修改/);
});

test("procedure: pmx-run tells both ways, in the order that keeps the record valid", () => {
  const skill = readFileSync(path.join(repo, ".claude/skills/pmx-run/SKILL.md"), "utf8");
  const s5 = /^## 5\. [\s\S]*?(?=^## 6\. )/m.exec(skill)[0];
  assert.match(skill, /Verify \(base checks\)/);
  assert.match(s5, /same reviewer/);
  assert.match(s5, /re-review: <CLEAR\|OPEN>/);
  assert.match(s5, /critical[^\n]*(do not open|no pull request)/i);
  assert.match(s5, /section 6[^\n]*before/i, "self-correct comes before the re-review");
  assert.match(s5, /subagent_type: judge/, "projects without CI keep the judge");
  assert.match(skill, /scripts\/land --ci/);
  assert.doesNotMatch(skill, /add `--required`/);
  assert.match(skill, /--origin judge[^\n]*CI|CI[^\n]*--origin judge/, "a CI failure is recorded as a mistake");
  assert.ok(existsSync(path.join(repo, ".claude/agents/judge.md")));
  const rules = readFileSync(path.join(repo, "AGENTS.md"), "utf8");
  assert.match(rules, /Verify \(base checks\)/);
});

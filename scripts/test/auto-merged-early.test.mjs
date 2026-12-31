// auto-merged-early (T-216): somebody merges a pull request that autonomous work is still making. What is fixed after that
// goes to main in a new pull request, a task with nothing left ends, and the report says what was merged first. The real
// runner works from its start to its report, with a fake gh that keeps pull requests on a bare origin and a fake reviewer.
import { test } from "./side-by-side.mjs";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tempDir as tmp } from "./temp-dir.mjs";

for (const k of Object.keys(process.env)) if (/^(PMX_AUTO_|GIT_|CLAUDE_PROJECT_DIR$)/.test(k)) delete process.env[k];
Object.assign(process.env, { PMX_AUTO_HOME: tmp("ame-home-"), PMX_AUTO_WORK: tmp("ame-work-"), PMX_AUTO_POLL_MS: "20" });
const { Runner } = await import("../lib/auto/main.mjs");
const { notice } = await import("../lib/auto/notify.mjs");
const { buildReport, summary } = await import("../lib/auto/report.mjs");
const { clearStop, readJson, readLines, setStop, writeJson } = await import("../lib/auto/state.mjs");
const { textOf } = await import("../lib/auto/text.mjs");
const { formatEvent } = await import("../lib/auto/watch.mjs");

const LANGS = ["ko", "en", "zh"];
const put = (dir, file, text, mode) => {
  mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  writeFileSync(path.join(dir, file), text);
  if (mode) chmodSync(path.join(dir, file), mode);
};
const gitIn = (dir) => (...a) => {
  const r = spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};

const commitIn = (dir) => (files) => {
  for (const [f, text] of Object.entries(files)) put(dir, f, text);
  gitIn(dir)("add", "-A");
  gitIn(dir)("commit", "-qm", "work");
};

// ---------- a fake GitHub: pull requests on the bare origin $FAKE/o.git ----------
// pr-<n> names the branch of a pull request, pr-<n>.json is what GitHub says of one that was merged.
const bin = tmp("ame-bin-");
// merge-pr.mjs <n> <squash|merge|rebase|ff> <commit> [base] [delete]: GitHub merges that commit of the pull request (ff: somebody
// pushed it to main).
put(bin, "merge-pr.mjs", `
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
const [n, how, head, base = "main", gone] = process.argv.slice(2);
const F = process.env.FAKE;
const git = (...a) => {
  const r = spawnSync("git", ["--git-dir", F + "/o.git", "-c", "user.name=p", "-c", "user.email=p@p", ...a], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(a.join(" ") + ": " + r.stdout + r.stderr);
  return r.stdout.trim();
};
let tip = git("rev-parse", "refs/heads/" + base);
const commit = (tree, title, ...parents) => git("commit-tree", tree, ...parents.flatMap((p) => ["-p", p]), "-m", title);
if (how === "rebase") {
  for (const c of git("rev-list", "--reverse", tip + ".." + head).split("\\n")) tip = commit(git("merge-tree", "--write-tree", "--merge-base", c + "^", tip, c), "rebased", tip);
} else if (how === "ff") tip = head;
else tip = commit(git("merge-tree", "--write-tree", tip, head), "pull request " + n, tip, ...(how === "merge" ? [head] : []));
git("update-ref", "refs/heads/" + base, tip);
writeFileSync(F + "/pr-" + n + ".json", JSON.stringify({ number: Number(n), state: "MERGED", mergedAt: new Date().toISOString(), mergeCommit: { oid: tip }, headRefOid: head, baseRefName: base }));
if (gone) git("update-ref", "-d", "refs/heads/" + readFileSync(F + "/pr-" + n, "utf8").trim());
`);
const ci = ["Verify (scripts/verify)", "Scan secrets"].map((name) => JSON.stringify({ name, status: "completed", conclusion: "success", completed_at: "2020-01-01T00:00:00Z", details_url: "https://github.com/o/r/actions/runs/1/job/55" })).join("\n");
put(bin, "gh", `#!/bin/bash
for last; do :; done
case "$*" in
  "repo view --json nameWithOwner") echo '{"nameWithOwner":"o/r"}' ;;
  "repo view --json visibility"*) echo PRIVATE ;;
  "issue create"*) echo https://example.com/o/r/issues/1 ;;
  "pr create"*)
    [ -f "$FAKE/no-pr" ] && { echo "no more pull requests" >&2; exit 1; }
    n=$(($(ls "$FAKE" | grep -cE '^pr-[0-9]+$') + 1))
    echo "$6" > "$FAKE/pr-$n"; echo "\${10}" > "$FAKE/body-$n"
    echo "https://example.com/o/r/pull/$n" ;;
  *check-runs*)
    [ -f "$FAKE/no-ci" ] && exit 1
    if [ -f "$FAKE/red" ] && grep -qF -f "$FAKE/red" <<< "$*"; then echo '${ci.replace("success", "failure")}'; elif [ -f "$FAKE/slow-ci" ]; then echo '${ci.replaceAll("2020-", "2999-")}'; else echo '${ci}'; fi ;;
  "pr ready"*) echo "$3 $4" >> "$FAKE/readies"; [ -f "$FAKE/at-ready" ] && . "$FAKE/at-ready" "$@" ;;
  "pr merge"*)
    [ -f "$FAKE/refuse" ] && { echo "review required" >&2; exit 1; }
    [ -f "$FAKE/pr-$3.json" ] && { echo "! Pull request o/r#$3 was already merged" >&2; exit 0; }
    [ "$(git --git-dir="$FAKE/o.git" rev-parse "refs/heads/$(cat "$FAKE/pr-$3")")" = "$last" ] || exit 1
    echo "$3" >> "$FAKE/own"; node "${bin}/merge-pr.mjs" "$3" squash "$last" ;;
  "pr view"*)
    [ -f "$FAKE/mute" ] && exit 1
    [ -f "$FAKE/at-view" ] && . "$FAKE/at-view"
    if [ -f "$FAKE/pr-$3.json" ]; then cat "$FAKE/pr-$3.json"
    elif [ -f "$FAKE/pr-$3" ]; then echo "{\\"number\\":$3,\\"state\\":\\"OPEN\\",\\"baseRefName\\":\\"main\\",\\"headRefOid\\":\\"$(git --git-dir="$FAKE/o.git" rev-parse "refs/heads/$(cat "$FAKE/pr-$3")")\\"}"
    else exit 1; fi ;;
esac
exit 0
`, 0o755);
// The n-th review of the task runs $FAKE/review-<n>, or $FAKE/review-any, which may set found (a perspective: a critical
// finding of it), title and verdict: what it says of every finding with the usual title that it is asked about ("fixed").
put(bin, "claude", `#!/bin/bash
asked=$(cat)
found=""
verdict=fixed
if [[ "$PWD" == */review/* ]]; then
  echo x >> "$FAKE/reviews"
  step="$FAKE/review-$(grep -c x "$FAKE/reviews")"
  [ -f "$step" ] || step="$FAKE/review-any"
  [ -f "$step" ] && . "$step" >&2
fi
[ -n "$found" ] && found='{"severity":"critical","perspective":"'$found'","title":"'\${title:-THE-PROBLEM}'","detail":"the detail"}'
closed=$(sed -n 's/^- \\([^:]*\\): THE-PROBLEM.*/{"id":"\\1","verdict":"'$verdict'","reason":"seen"}/p' <<< "$asked" | sort -u | paste -sd, -)
echo '{"type":"result","subtype":"success","is_error":false,"result":"","structured_output":{"findings":['"$found"'],"resolved":['"$closed"']}}'
`, 0o755);
for (const f of ["caffeinate", "osascript"]) put(bin, f, "#!/bin/sh\nexit 0\n", 0o755);
process.env.PATH = `${bin}${path.delimiter}${process.env.PATH}`;

const quiet = async (step) => {
  const log = console.log;
  console.log = () => {};
  try {
    return await step();
  } finally {
    console.log = log;
  }
};
const lines = (s) => `${s}\n`.repeat(11); // more than a change that gets no reviewer
const CRITERIA = "product/features/f/acceptance.json";
const criteria = (description) => JSON.stringify({ feature: "f", items: [{ id: "a", description, verify: "true" }] });
const STOP = "person typed /pmx-auto stop";
const HUNG_MS = 5 * 60_000;

// A run of one task. leader({ n, commit, stop, block }) is its n-th leader session; reviews: the shell steps of its reviews;
// carries(commit): what a person's branch has that the task goes on from, with a main that moved on since. more: tasks after T-1. verify, ready: those of the frozen checks and of `gh pr ready` ($4 is --undo when the task is held).
function night({ lang = "en", leader, reviews = [], verify, ready, carries, more = [], parallel }) {
  const fake = tmp("ame-");
  gitIn(fake)("init", "-q", "--bare", "-b", "main", "o.git");
  const dir = path.join(fake, "project");
  gitIn(fake)("clone", "-q", "o.git", dir);
  const g = gitIn(dir);
  for (const [k, v] of [["user.email", "t@t"], ["user.name", "t"], ["commit.gpgsign", "false"], ["maintenance.auto", "false"]]) g("config", k, v);
  g("checkout", "-q", "-B", "main");
  put(dir, "workflow.config.json", JSON.stringify({ docsLanguage: lang, git: { mode: "fast", mergeInto: "main", needPR: false, autoCommit: false, autoPush: false, autoMerge: true } }));
  put(dir, ".gitignore", ".pmaster/\n");
  put(dir, ".github/workflows/ci.yml", "jobs:\n  a:\n    name: Verify (scripts/verify)\n  b:\n    name: Scan secrets\n");
  put(dir, "scripts/verify", '#!/bin/bash\n[ -f "$FAKE/at-verify" ] && . "$FAKE/at-verify" >&2\necho "verify: VERIFIED"\n', 0o755);
  for (const f of ["audit-run", "worktree-deps"]) put(dir, `scripts/${f}`, "#!/bin/bash\necho\n", 0o755);
  put(dir, "scripts/check-secrets", '#!/bin/bash\necho "${@: -1}" >> "$FAKE/scans"\n', 0o755);
  g("add", "-A");
  g("commit", "-qm", "init");
  g("push", "-q", "origin", "HEAD:refs/heads/main");
  g("fetch", "-q", "origin");
  let from;
  if (carries) {
    g("checkout", "-q", "-b", "feat/person");
    carries(commitIn(dir));
    from = { branch: "feat/person", sha: g("rev-parse", "HEAD") };
    g("checkout", "-q", "main");
    commitIn(dir)({ "other.js": "moved on\n" });
    g("push", "-q", "origin", "main");
  }
  if (verify) put(fake, "at-verify", verify);
  if (ready) put(fake, "at-ready", ready);
  reviews.forEach((step, i) => step && put(fake, `review-${i + 1}`, step));

  const x = { prompts: [], order: [], o: (...a) => gitIn(fake)("--git-dir=o.git", ...a) };
  x.has = (f) => existsSync(path.join(fake, f));
  x.read = (f) => (x.has(f) ? readFileSync(path.join(fake, f), "utf8").trim() : "");
  x.onMain = (f) => x.o("show", `main:${f}`);
  x.own = () => x.read("own").split("\n").filter(Boolean).map(Number); // the pull requests that the runner merged
  x.changed = (n) => {
    const { oid } = JSON.parse(x.read(`pr-${n}.json`)).mergeCommit;
    return x.o("diff", "--name-only", `${oid}^`, oid).split("\n");
  };
  x.merges = (...args) => {
    const r = spawnSync("node", [path.join(bin, "merge-pr.mjs"), ...args.map(String)], { encoding: "utf8", env: { ...process.env, FAKE: fake } });
    assert.equal(r.status, 0, r.stderr);
  };
  const go = async (mode) => {
    const r = new Runner(dir, mode);
    Object.assign(process.env, { FAKE: fake, STOP_FILE: r.p.stop });
    if (mode === "run") writeJson(r.p.approval, { by: "person", words: "w", reviewers: "1", lang, tasks: [{ id: "T-1", title: "the title", why: "w", ...(from && { from }), ...(parallel && { beside: more.map((t) => t.id) }) }, ...more.map((t) => ({ title: t.id, why: "w", ...t }))], ...(parallel && { parallel }) });
    else {
      clearStop(r.dir);
      writeJson(r.p.approval, { ...readJson(r.p.approval), resumedBy: "person", resumedAt: new Date(Date.now() + 1000).toISOString() });
    }
    r.leader = async (task, wt, prompt) => {
      const n = x.prompts.push(prompt);
      x.order.push(task.id);
      Object.assign(task, { leaderBlocked: null, sessionId: "s" });
      const commit = commitIn(wt);
      if (n > 9) setStop(r.dir, "end of the test"); // no test needs more; never loop
      else await leader({ n, x, task, commit, wt, now: () => readJson(r.p.run), addTask: (id) => put(r.p.runDir(r.run.id), "added.jsonl", `${JSON.stringify({ id, title: id, why: "w", task: task.id })}\n`), stop: () => setStop(r.dir, STOP), block: (why) => { task.leaderBlocked = why; } });
      return { ok: true, text: "SUMMARY: the summary\nDONE" };
    };
    const late = setTimeout(() => setStop(r.dir, "end of the test"), HUNG_MS);
    await quiet(() => r.start()).finally(() => clearTimeout(late));
    x.run = readJson(r.p.run);
    x.task = x.run.tasks.find((t) => t.id === "T-1");
    x.log = readLines(path.join(r.p.runDir(x.run.id), "log.jsonl"));
    x.body = buildReport(x.run, { repo: "o/r", final: x.run.final }).body;
    x.shared = buildReport(x.run, { repo: "o/r", publicRepo: true, final: x.run.final }).body;
    assert.equal(x.run.error, x.fails);
    const verdicts = spawnSync("grep", ["-rhoE", '"verdict": ?"(fixed|not-a-problem)"|"id": ?"[^"]+"', path.join(r.p.runDir(x.run.id), "reviews")], { encoding: "utf8" }).stdout;
    for (const f of x.run.tasks.flatMap((t) => t.findings ?? []).filter((f) => f.closed)) assert.match(verdicts, new RegExp(`"${f.id}"\n"verdict": ?"`), `nobody closed ${f.id}`);
    return x;
  };
  x.resume = () => go("resume");
  x.record = () => new Runner(dir, "resume").p.run;
  x.add = (f, text, mode) => put(fake, f, text, mode);
  x.remove = (f) => rmSync(path.join(fake, f));
  return go("run");
}

// Steps of a review: GitHub merges a pull request at the commit under review, or the first one at the first commit reviewed.
const mergeNow = (n, how = "squash", base = "main") => `node "${bin}/merge-pr.mjs" ${n} ${how} "$(git rev-parse HEAD)" ${base}\n`;
const REMEMBER = 'git rev-parse HEAD > "$FAKE/first"\n';
const MERGE_FIRST = `node "${bin}/merge-pr.mjs" 1 squash "$(cat "$FAKE/first")"\n`;
const FOUND = "found=bugs\n";

// Two commits that touch the same files, as the criteria commit and the implementation do.
const twoCommits = (commit) => {
  commit({ [CRITERIA]: criteria("d"), "a.js": lines("draft"), "progress.md": "one\n" });
  commit({ "a.js": lines("first"), "progress.md": "one\ntwo\n" });
};
const firstThenFix = ({ n, commit }) => {
  if (n === 1) twoCommits(commit);
  if (n === 2) commit({ "a.js": lines("fixed") });
};
const problemOf = (body, lang) => body.split(/\n#+ /).find((s) => s.startsWith(textOf(lang).report.early("T-1 the title")));

for (const how of ["squash", "merge", "rebase"]) test(`early-merge-keeps-fixes: a fix made after the merge (${how}) goes to main in a second pull request`, async () => {
  const x = await night({ leader: firstThenFix, reviews: [mergeNow(1, how) + FOUND] });
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.onMain("a.js"), lines("fixed").trim());
  assert.deepEqual(x.changed(2), ["a.js"], "only the fix");
  assert.deepEqual(x.own(), [2]);
  assert.equal(x.task.pr, 2);
  assert.notEqual(x.read("pr-1"), x.read("pr-2"), "a branch of its own");
  assert.match(x.read("body-2"), /#1\b/, "its text says what was merged first");
  assert.equal(x.prompts.length, 2);
  assert.equal(x.read("reviews").split("\n").length, 2, "the fix was reviewed");
});

test("early-merge-keeps-fixes: also for a task that goes on from a person's branch", async () => {
  const x = await night({
    carries: twoCommits, reviews: [mergeNow(1) + FOUND],
    leader: ({ n, commit }) => commit(n === 1 ? { "b.js": lines("new") } : { "a.js": lines("fixed") }),
  });
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.prompts.length, 2, "nothing conflicts");
  assert.equal(x.onMain("a.js"), lines("fixed").trim());
  assert.equal(x.onMain("b.js"), lines("new").trim());
  assert.deepEqual(x.changed(2), ["a.js"], "only the fix");
  const { mergeCommit } = x.task.mergedEarly[0];
  assert.equal(x.read("scans").split("\n").at(-1), `${mergeCommit}..${x.task.shas.at(-1)}`, "the fix was scanned before it was pushed");
});

test("early-merge-keeps-fixes: the first commit was merged after the runner pushed the fix", async () => {
  const x = await night({ leader: firstThenFix, reviews: [REMEMBER + FOUND, MERGE_FIRST] });
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.onMain("a.js"), lines("fixed").trim());
  assert.deepEqual(x.changed(2), ["a.js"]);
  assert.equal(x.prompts.length, 2);
});

test("early-merge-keeps-fixes: the second pull request is merged early too", async () => {
  const x = await night({
    leader: ({ n, commit }) => {
      if (n === 1) twoCommits(commit);
      commit({ "a.js": lines(`fix ${n}`), [`${n}/progress.md`]: `- 2026-12-28 not checked: OPEN-${n}\n` });
    },
    reviews: [mergeNow(1) + FOUND, mergeNow(2) + FOUND],
  });
  assert.deepEqual(x.task.unverified.map((l) => l.match(/OPEN-\d/)[0]), ["OPEN-1", "OPEN-2", "OPEN-3"], "all three are in the report");
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.onMain("a.js"), lines("fix 3").trim());
  assert.deepEqual(x.own(), [3]);
  assert.equal(new Set([1, 2, 3].map((n) => x.read(`pr-${n}`))).size, 3);
});

test("early-merge-keeps-fixes: merged and its branch deleted while the run was stopped", async () => {
  const x = await night({
    leader: ({ n, commit, stop }) => (n === 1 ? twoCommits(commit) : n === 2 ? stop() : commit({ "a.js": lines("fixed") })),
    reviews: [FOUND],
  });
  assert.equal(x.run.status, "stopped");
  x.merges(1, "squash", x.task.shas.at(-1), "main", "delete");
  await x.resume();
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.onMain("a.js"), lines("fixed").trim());
  assert.deepEqual(x.own(), [2]);
  assert.ok(problemOf(x.body, "en").includes(textOf("en").report.earlyChecks("success", 1)), "the review before the stop is told");
});

test("early-merge-keeps-fixes: merged and its branch deleted while the fix is checked", async () => {
  const x = await night({
    leader: firstThenFix, reviews: [REMEMBER + FOUND],
    verify: `[ -f "$FAKE/first" ] && [ ! -f "$FAKE/pr-1.json" ] && node "${bin}/merge-pr.mjs" 1 squash "$(cat "$FAKE/first")" main delete\n`,
  });
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.onMain("a.js"), lines("fixed").trim());
  assert.deepEqual(x.own(), [2]);
  assert.equal(x.prompts.length, 2, "the leader is not asked again");
});

test("early-merge-keeps-fixes: the approved criteria hold for the second pull request too", async () => {
  const x = await night({
    leader: ({ n, commit, stop }) => {
      if (n === 1) twoCommits(commit);
      if (n === 2) commit({ "a.js": lines("fixed"), [CRITERIA]: criteria("easier") });
      if (n === 3) stop();
    },
    reviews: [mergeNow(1) + FOUND],
  });
  assert.match(x.prompts[2], /acceptance criteria changed after plan approval/);
  assert.equal(x.has("pr-2"), false);
  assert.deepEqual(x.own(), []);
});

test("early-merge-keeps-fixes: merged into another branch than main is not done", async () => {
  const x = await night({ leader: firstThenFix, reviews: [`git --git-dir="$FAKE/o.git" branch dev main\n${mergeNow(1, "squash", "dev")}`] });
  assert.equal(x.task.status, "held");
  assert.match(x.task.heldReason, /\bdev\b/);
  assert.equal(x.o("ls-tree", "--name-only", "main", "a.js"), "");
  assert.equal(x.run.final, undefined, "nothing came to main");
  const w = textOf("en").report;
  const said = problemOf(x.body, "en");
  assert.ok(said.includes("dev") && said.includes(w.earlyNotMain("[#1](https://github.com/o/r/pull/1)")) && !said.includes(w.earlyNext), said);
});

test("early-merge-nothing-left: the task ends as done, and its leader is not asked again", async () => {
  const one = ({ commit }) => commit({ [CRITERIA]: criteria("d"), "a.js": lines("first") });
  const two = ({ commit }) => twoCommits(commit);
  for (const [name, leader, how] of [["one commit", one, "squash"], ["two commits", two, "squash"], ["pushed to main", one, "ff"]]) {
    const x = await night({ leader, reviews: [mergeNow(1, how)] });
    assert.equal(x.task.status, "merged", `${name}: ${x.task.heldReason}`);
    assert.equal(x.prompts.length, 1, name);
    assert.equal(x.has("pr-2"), false, name);
    assert.equal(x.task.pr, 1);
    assert.equal(x.run.status, "done");
    assert.ok(x.run.final && !x.run.final.failed, "the final check looked at it");
  }
});

test("early-merge-nothing-left: also when it was merged while the run was stopped", async () => {
  const x = await night({ leader: ({ commit }) => twoCommits(commit), reviews: [`echo "x ${STOP}" > "$STOP_FILE"\n`] });
  assert.equal(x.run.status, "stopped");
  x.merges(1, "squash", x.task.shas.at(-1), "main", "delete");
  await x.resume();
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.prompts.length, 1);
  assert.equal(x.has("pr-2"), false);
});

for (const lang of LANGS) test(`early-merge-report: what was merged first and where the later fixes are (${lang})`, async () => {
  const w = textOf(lang).report;
  const x = await night({ lang, leader: firstThenFix, reviews: [mergeNow(1) + FOUND] });
  const said = problemOf(x.body, lang);
  assert.ok(said?.includes("#1") && said.includes(x.task.shas[0].slice(0, 7)), x.body);
  assert.ok(said.includes(w.earlyChecks("success", 0)), "the reviewer had not answered yet");
  assert.ok(said.includes(w.earlyFixed("[#2](https://github.com/o/r/pull/2)")), said);
  assert.ok(x.body.includes(w.state(w.complete)), "nothing is open");
  assert.ok(x.body.includes(`[${w.filesChanged("?")}](https://github.com/o/r/pull/2/files)`), "the count is of both pull requests");
  assert.ok(x.body.includes(w.revert("[#2](https://github.com/o/r/pull/2), [#1](https://github.com/o/r/pull/1)")), "both have to be undone, the newest first");
  assert.ok(formatEvent(x.log.find((e) => e.event === "merged-early"), {}, lang)?.includes("#1"), "the progress lines say it");
});

test("early-merge-report: nothing was left to fix, or the fix is only on this computer", async () => {
  const w = textOf("en").report;
  const done = await night({ leader: ({ commit }) => twoCommits(commit), reviews: [mergeNow(1)] });
  assert.ok(problemOf(done.body, "en")?.includes(w.earlyNothing), done.body);

  const held = await night({ leader: (s) => (firstThenFix(s), s.n === 2 && s.block("stuck")), reviews: [mergeNow(1) + FOUND] });
  assert.equal(held.task.status, "held");
  assert.ok(problemOf(held.body, "en")?.includes(w.onBranch(held.task.localBranch)), held.body);
  assert.ok(!held.body.includes(w.heldEffect("")), "part of it is on main");
  assert.ok(held.run.final, "what is on main got the final check");
});

for (const kind of ["bugs", "security"]) test(`early-merge-report: a critical finding (${kind}) that stays open is told, and the run is not complete`, async () => {
  const x = await night({ leader: ({ n, commit }) => n === 1 && twoCommits(commit), reviews: [`${mergeNow(1)}found=${kind}\n`] });
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.prompts.length, 2, "the leader had its chance to fix it");
  const w = textOf("en").report;
  assert.ok(problemOf(x.body, "en")?.includes("THE-PROBLEM"), x.body);
  assert.ok(!x.body.includes(w.state(w.complete)), x.body);
  assert.ok(!summary(x.run).split("\n")[0].endsWith(`: ${w.complete}`), summary(x.run));
  assert.equal(notice(x.run).title, textOf("en").notify.unfinished);
  assert.equal(x.shared.includes("THE-PROBLEM"), kind === "bugs", x.shared);
  assert.equal(x.shared.includes("the summary"), kind === "bugs", x.shared);
});

// ---------- the merge is noticed at other steps ----------
const HELD_TWICE = (step) => `[ "$4" = --undo ] && echo x >> "$FAKE/undone" && [ "$(grep -c x "$FAKE/undone")" = 2 ] && {\n${step}}\n`;
const FIX_FAILS = 'grep -q fix a.js && { echo "verify: NOT VERIFIED"; exit 1; }\n';
const RED_MAIN = 'git --git-dir="$FAKE/o.git" rev-parse main >> "$FAKE/red"\n';
const STOP_NOW = `echo "x ${STOP}" > "$STOP_FILE"\n`;
const fixEachTime = ({ n, commit }) => (n === 1 ? twoCommits(commit) : commit({ "a.js": lines(`fix ${n}`) }));

test("early-merge-keeps-fixes: the first commit is merged between the judgement and the runner's own merge", async () => {
  const x = await night({ leader: firstThenFix, reviews: [REMEMBER + FOUND], ready: `[ -f "$FAKE/pr-1.json" ] || ${MERGE_FIRST}` });
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.onMain("a.js"), lines("fixed").trim());
  assert.deepEqual(x.own(), [2]);
});

test("early-merge-keeps-fixes: also when GitHub did not say what it merged until the run was resumed", async () => {
  const x = await night({ leader: firstThenFix, reviews: [REMEMBER + FOUND], ready: `[ -f "$FAKE/pr-1.json" ] || { ${MERGE_FIRST.trim()}; touch "$FAKE/mute"; }\n` });
  assert.equal(x.run.status, "stopped");
  x.remove("mute");
  await x.resume();
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.onMain("a.js"), lines("fixed").trim());
  assert.deepEqual(x.own(), [2]);
});

for (const how of ["squash", "merge"]) test(`early-merge-keeps-fixes: changed criteria are seen on a resume also when the merged branch is gone (${how})`, async () => {
  const x = await night({ leader: ({ n, commit, stop }) => (n === 1 ? twoCommits(commit) : stop()), reviews: [FOUND] });
  x.merges(1, how, x.task.shas.at(-1), "main", "delete");
  const run = readJson(x.record());
  run.tasks[0].acceptanceApproved[CRITERIA] = JSON.parse(criteria("easier"));
  writeJson(x.record(), run);
  await x.resume();
  assert.equal(x.task.status, "held");
  assert.equal(x.run.status, "stopped", "it differs from what was merged, not only from local commits");
});

test("early-merge-keeps-fixes: the leader hears of the open finding and of failed CI", async () => {
  const stopped = await night({ leader: ({ n, commit }) => (n === 1 ? twoCommits(commit) : commit({ "a.js": lines("fixed") })), reviews: [FOUND + STOP_NOW] });
  assert.equal(stopped.run.status, "stopped");
  stopped.merges(1, "squash", stopped.task.shas.at(-1));
  await stopped.resume();
  assert.match(stopped.prompts[1], /THE-PROBLEM/);
  assert.equal(stopped.onMain("a.js"), lines("fixed").trim());

  const RED_HEAD = 'git rev-parse HEAD >> "$FAKE/red"\n';
  const red = await night({
    leader: ({ n, x, commit }) => (n === 1 ? twoCommits(commit) : x.has("pr-1.json") && commit({ "a.js": lines("fixed") })), reviews: [REMEMBER + RED_HEAD],
    ready: `[ "$4" = --undo ] && [ ! -f "$FAKE/pr-1.json" ] && ${MERGE_FIRST}`,
  });
  assert.match(red.prompts.at(-1), /CI failed on that commit/);
  assert.equal(red.task.status, "merged", red.task.heldReason);
  assert.equal(red.onMain("a.js"), lines("fixed").trim());
});

test("early-merge-nothing-left: a held pull request that a person merges is done", async () => {
  for (const [name, ready, sessions] of [
    ["before its second try", `[ "$4" = --undo ] && rm "$FAKE/refuse" && ${MERGE_FIRST}`, 1],
    ["after it", HELD_TWICE(MERGE_FIRST), 2],
  ]) {
    const x = await night({ leader: ({ n, commit }) => n === 1 && twoCommits(commit), reviews: [`${REMEMBER}touch "$FAKE/refuse"\n`], ready });
    assert.equal(x.task.status, "merged", `${name}: ${x.task.heldReason}`);
    assert.equal(x.prompts.length, sessions, name);
    assert.equal(x.has("pr-2"), false, name);
    assert.ok(problemOf(x.body, "en").includes(textOf("en").report.earlyNothing), x.body);
  }
});

test("early-merge-report: merged after the task was held, the fixes are told to be on this computer", async () => {
  const w = textOf("en").report;
  const check = (x) => {
    assert.equal(x.task.status, "held");
    assert.equal(x.task.localBranch, `auto/${x.run.id}/T-1`);
    const said = problemOf(x.body, "en");
    assert.ok(said.includes(w.onBranch(x.task.localBranch)) && !said.includes(w.earlyNothing), said);
    assert.ok(said.includes("THE-PROBLEM") && said.includes(w.earlyOpen) && !said.includes(w.earlyNext), "what is open on main comes first");
    assert.equal(x.body.split(`${w.code}THE-PROBLEM`).length, 2, "and only once");
    assert.ok(x.run.final, "what is on main got the final check");
  };
  check(await night({ leader: fixEachTime, reviews: [REMEMBER + FOUND], verify: FIX_FAILS, ready: HELD_TWICE(MERGE_FIRST) }));
  const x = await night({ leader: fixEachTime, reviews: [REMEMBER + FOUND], verify: FIX_FAILS, ready: HELD_TWICE(STOP_NOW) });
  assert.equal(x.run.status, "stopped");
  x.merges(1, "squash", x.read("first"));
  await x.resume();
  check(x);
});

test("early-merge-report: a run that is stopped tells what is open on main and where the fix is", async () => {
  const w = textOf("en").report;
  const x = await night({ leader: firstThenFix, reviews: [mergeNow(1) + FOUND], verify: `grep -q fixed a.js && ${STOP_NOW}` });
  assert.equal(x.run.status, "stopped");
  const said = problemOf(x.body, "en");
  assert.ok(said.includes("THE-PROBLEM") && said.includes(w.earlyOpen) && said.includes(w.onBranch(`auto/${x.run.id}/T-1`)), said);
});

test("early-merge-report: also when a resume notices the merge and is stopped before the task goes on", async () => {
  const w = textOf("en").report;
  const x = await night({ leader: firstThenFix, reviews: [REMEMBER + FOUND], verify: `grep -q fixed a.js && ${STOP_NOW}` });
  assert.equal(x.run.status, "stopped");
  x.merges(1, "squash", x.read("first"));
  x.add("at-view", STOP_NOW);
  await x.resume();
  assert.equal(x.prompts.length, 2);
  const said = problemOf(x.body, "en");
  assert.ok(said.includes("THE-PROBLEM") && said.includes(w.earlyOpen) && said.includes(w.onBranch(`auto/${x.run.id}/T-1`)), said);
});

test("early-merge-report: main's CI that fails on the early merge gets its fix, also when the task is held", async () => {
  for (const held of [false, true]) {
    const x = await night({
      leader: ({ n, x, task, commit, block, addTask }) => {
        if (n === 1) twoCommits(commit);
        // The second pull request waits until main is fixed: a person merges it meanwhile.
        if (task.fixesMain && !held) x.merges(2, "squash", x.o("rev-parse", `refs/heads/${x.read("pr-2")}`));
        if (task.fixesMain) commit({ [CRITERIA.replace("/f/", "/g/")]: criteria("g"), "b.js": lines("b") });
        else if (task.id === "T-2") commit({ [CRITERIA.replace("/f/", "/h/")]: criteria("h"), "c.js": lines("c") });
        else if (n > 1 && held) block("stuck", addTask("T-2"));
        else if (n === 2) commit({ "a.js": lines("fixed") });
      },
      reviews: [mergeNow(1) + RED_MAIN + FOUND],
    });
    assert.equal(x.task.status, held ? "held" : "merged", x.task.heldReason);
    assert.equal(x.run.tasks.find((t) => t.fixesMain)?.status, "merged", `held: ${held}`);
    // Main is fixed before another task starts, and no leader is started for what a person merged while it waited.
    assert.deepEqual(x.order, ["T-1", "T-1", "MAIN-FIX-1", ...(held ? ["T-2"] : [])]);
  }
});

for (const how of ["squash", "merge", "rebase"]) test(`early-merge-report: decisions and what was not checked of both pull requests are told (${how})`, async () => {
  const note = (n) => `- 2026-12-28 decision: CHOICE-${n} — why (by autonomous work)\n- 2026-12-28 not checked: OPEN-${n}\n`;
  const first = (commit) => {
    commit({ [CRITERIA]: criteria("d"), "a.js": lines("draft"), "progress.md": note(1) });
    commit({ "a.js": lines("first") });
  };
  const told = (x, ...n) => {
    assert.deepEqual(x.task.decisions.map((d) => d.what), n.map((i) => `CHOICE-${i}`));
    assert.equal(x.task.unverified.length, n.length);
    for (const i of n) assert.ok(x.body.includes(`OPEN-${i}`), x.body);
  };
  const both = await night({ leader: ({ n, commit }) => (n === 1 ? first(commit) : commit({ "a.js": lines("fixed"), "progress.md": note(1) + note(2) })), reviews: [mergeNow(1, how) + FOUND] });
  assert.equal(both.task.status, "merged", both.task.heldReason);
  told(both, 1, 2);
  // Merged while the leader works, which then ends BLOCKED: nobody had brought main yet.
  const blocked = await night({
    leader: ({ n, x, task, commit, block }) => {
      if (n === 1) return first(commit);
      x.merges(1, how, task.shas.at(-1));
      block("stuck");
    },
    reviews: [FOUND],
  });
  assert.equal(blocked.task.status, "held");
  told(blocked, 1);
  const at = (event) => blocked.log.findIndex((e) => e.event === event);
  assert.ok(at("merged-early") > 0 && at("merged-early") < at("held"), "noticed at once, so main's CI is watched from then on");
});

// ---------- what the report says of main, not of the second pull request ----------
const REFUSE = 'touch "$FAKE/refuse"\n';
const EN = textOf("en").report;

for (const end of ["held", "stopped"]) test(`early-merge-report: a security finding fixed only in a second pull request that is not merged (${end}) is open on main`, async () => {
  const x = await night({
    leader: (s) => (s.n < 3 ? firstThenFix(s) : end === "stopped" && s.stop()),
    reviews: [`${mergeNow(1)}found=security\n`, end === "held" ? REFUSE : "found=bugs\ntitle=OTHER\n"],
  });
  assert.equal(x.task.pr, 2);
  assert.equal(x.task.status, end === "held" ? "held" : "working");
  assert.ok(x.task.findings.find((f) => f.title === "THE-PROBLEM").closed, "closed on the commit of the second one");
  assert.ok(!x.shared.includes("THE-PROBLEM"), x.shared);
  assert.ok(problemOf(x.shared, "en").includes(EN.earlyOpen), "that there is one is told");
  const unnoticed = structuredClone(x.run);
  for (const t of unnoticed.tasks) delete t.mergedEarly, delete t.openOnMain;
  assert.ok(!buildReport(unnoticed, { repo: "o/r", publicRepo: true }).body.includes("THE-PROBLEM"), "a report that comes before the runner notices the merge");
  assert.ok(x.body.includes(`THE-PROBLEM${EN.open}`) && !x.body.includes(`THE-PROBLEM${EN.closed}`), x.body);
});

test("early-merge-report: a finding that only the second pull request has is not on main", async () => {
  const x = await night({
    leader: ({ n, x, commit, block }) => {
      if (n === 1) twoCommits(commit);
      else if (!x.has("pr-2")) commit({ "a.js": lines(`fix ${n}`) });
      else block("stuck");
    },
    reviews: [`${mergeNow(1)}git rev-parse HEAD >> "$FAKE/red"\n`, "found=bugs\ntitle=OTHER\n"],
  });
  assert.equal(x.task.status, "held");
  assert.deepEqual(x.task.openOnMain, []);
  assert.ok(!problemOf(x.body, "en").includes("OTHER"), x.body);
  assert.ok(x.body.split(/\n#+ /).find((p) => p.startsWith(EN.notMerged("T-1 the title"))).includes("OTHER"), "it is told with the task that is on hold");
});

test("early-merge-report: a finding that a reviewer of the second pull request says is still there is open on main", async () => {
  // Closed on the commit that a person merged; CI failed on it, so the leader goes on.
  const x = await night({
    leader: (s) => (s.n < 4 ? fixEachTime(s) : s.block("stuck")),
    reviews: ["found=security\n", `${mergeNow(1)}git rev-parse HEAD >> "$FAKE/red"\n`, "verdict=still-open\n"],
  });
  assert.equal(x.task.status, "held");
  assert.equal(x.task.mergedEarly[0].sha, x.task.shas[1]);
  assert.ok(problemOf(x.body, "en").includes("THE-PROBLEM") && problemOf(x.body, "en").includes(EN.earlyOpen), x.body);
  assert.equal(x.task.toldSecurity, true);
});

test("early-merge-report: checks and reviewers are counted up to the merge", async () => {
  const x = await night({ leader: firstThenFix, reviews: [`touch "$FAKE/slow-ci"\n${mergeNow(1)}rm "$FAKE/slow-ci"\n${FOUND}touch "$FAKE/slow-ci"\n`] });
  assert.ok(problemOf(x.body, "en").includes(EN.earlyChecks("pending", 0)), x.body);
});

test("early-merge-report: merged and stopped while somebody was at work on the task", async () => {
  const leaders = await night({
    leader: (s) => {
      firstThenFix(s);
      if (s.n === 2) s.x.merges(1, "squash", s.task.shas.at(-1)), s.stop();
    },
    reviews: ["found=security\n"],
  });
  assert.equal(leaders.run.status, "stopped");
  const said = problemOf(leaders.body, "en");
  assert.ok(said?.includes("THE-PROBLEM") && said.includes(EN.onBranch(`auto/${leaders.run.id}/T-1`)), leaders.body);
  assert.ok(said.includes(EN.earlyChecks("success", 1)), "that review was over");

  const reviewers = await night({ leader: firstThenFix, reviews: [`${mergeNow(1)}${STOP_NOW}found=security\n`] });
  assert.ok(problemOf(reviewers.body, "en")?.includes(EN.earlyOpen), reviewers.body);
  assert.equal(reviewers.task.toldSecurity, true, "its leader's words stay out of a public report");

  const nothing = await night({ leader: firstThenFix, reviews: [mergeNow(1) + STOP_NOW] });
  assert.equal(nothing.task.status, "merged", "all of it is on main and nothing is known to be wrong");
  assert.ok(problemOf(nothing.body, "en").includes(EN.earlyNothing), nothing.body);
});

test("early-merge-report: a resume that notices the merge tells it before other tasks go on, also when the run fails", async () => {
  for (const fails of [undefined, "the runner failed"]) {
    let during;
    const x = await night({
      more: [{ id: "T-2" }], verify: FIX_FAILS, reviews: [REMEMBER + FOUND],
      leader: (s) => {
        if (s.task.id === "T-1") return fixEachTime(s);
        if (!s.x.has("pr-1.json")) return s.stop();
        during = buildReport(s.now(), { repo: "o/r" }).body;
        if (fails) throw new Error(fails);
        s.commit({ [CRITERIA.replace("/f/", "/h/")]: criteria("h"), "c.js": lines("c") });
      },
    });
    assert.equal(x.run.status, "stopped");
    assert.equal(x.task.status, "held");
    x.merges(1, "squash", x.read("first"));
    x.fails = fails;
    await x.resume();
    for (const body of [during, x.body]) {
      const said = problemOf(body, "en");
      assert.ok(said?.includes(EN.onBranch(`auto/${x.run.id}/T-1`)) && said.includes("THE-PROBLEM") && !said.includes(EN.earlyNothing), body);
    }
  }
});

test("early-merge-report: a held pull request is merged and then the run fails", async () => {
  const x = await night({
    more: [{ id: "T-2" }], reviews: [FOUND],
    leader: (s) => {
      if (s.task.id === "T-1") return firstThenFix(s), s.n === 2 && s.block("stuck");
      s.x.merges(1, "squash", s.now().tasks[0].shas[0]);
      s.x.fails = "the runner failed";
      throw new Error(s.x.fails);
    },
  });
  const said = problemOf(x.body, "en");
  assert.ok(said?.includes(EN.onBranch(`auto/${x.run.id}/T-1`)) && said.includes("THE-PROBLEM"), x.body);
});

test("early-merge-report: the runner's own merge whose answer came late is not told as an early one", async () => {
  // GitHub merges it and does not answer any more until the run has stopped for that.
  const x = await night({ leader: firstThenFix, reviews: [`echo '[ ! -s "$FAKE/own" ] || [ -f "$STOP_FILE" ] || exit 1' > "$FAKE/at-view"\n`] });
  assert.equal(x.run.status, "stopped");
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.task.mergedEarly, undefined);
  assert.deepEqual(x.run.merged.map((m) => m.pr), [1]);
});

test("early-merge-report: the fix was pushed and its pull request could not be opened", async () => {
  const x = await night({ leader: firstThenFix, reviews: [`${mergeNow(1)}${FOUND}touch "$FAKE/no-pr"\n`] });
  assert.equal(x.task.status, "held");
  const said = problemOf(x.body, "en");
  assert.ok(said.includes(EN.onBranch(`auto/${x.run.id}/T-1`)) && !said.includes(EN.earlyNothing), said);
});

test("early-merge-report: a second pull request whose fix was taken back becomes a draft and is named", async () => {
  const x = await night({
    leader: (s) => (s.n < 3 ? firstThenFix(s) : gitIn(s.wt)("reset", "-q", "--hard", s.x.o("rev-parse", "main"))),
    reviews: [mergeNow(1) + FOUND, "found=bugs\ntitle=OTHER\n"],
  });
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.task.pr, 1);
  assert.match(x.read("readies"), /^2 --undo$/m);
  assert.ok(problemOf(x.body, "en").includes(EN.earlyLeft("[#2](https://github.com/o/r/pull/2)")), x.body);
  assert.ok(problemOf(x.body, "en").includes("OTHER"), "nobody closed it, and it may be about what is on main");
});

test("early-merge-keeps-fixes: a fix that the leader did not commit is not thrown away unsaid", async () => {
  const asked = await night({
    leader: ({ n, commit, wt }) => (n === 1 ? twoCommits(commit) : n === 2 ? put(wt, "b.js", lines("fixed")) : commit({})), reviews: [mergeNow(1) + FOUND],
  });
  assert.equal(asked.prompts.length, 3);
  assert.equal(asked.onMain("b.js"), lines("fixed").trim());

  const never = await night({ leader: ({ n, commit, wt }) => (n === 1 ? twoCommits(commit) : put(wt, "b.js", lines("fixed"))), reviews: [mergeNow(1) + FOUND] });
  assert.equal(never.prompts.length, 3, "asked once");
  assert.ok(problemOf(never.body, "en").includes(EN.uncommitted(1)), never.body);
});

test("early-merge-keeps-fixes: a half-made fix is still there after a stop", async () => {
  const x = await night({
    leader: ({ n, x, task, commit, wt, stop }) => {
      if (n === 1) return twoCommits(commit);
      if (n === 3) return commit({});
      put(wt, "b.js", lines("half"));
      x.merges(1, "squash", task.shas.at(-1));
      stop();
    },
    reviews: [REFUSE],
  });
  assert.equal(x.run.status, "stopped");
  assert.notEqual(x.task.status, "merged");
  x.remove("refuse");
  await x.resume();
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.onMain("b.js"), lines("half").trim());
});

// A commit on the branch of pull request n that is not the runner's.
const theirs = (parent, { n = 1, file = "p.js", text = "theirs", how = "squash" } = {}) => `F="$FAKE/o.git"
mkdir -p "$FAKE/w/${path.dirname(file)}" && git --git-dir="$F" --work-tree="$FAKE/w" read-tree ${parent} && echo '${text}' > "$FAKE/w/${file}" && git --git-dir="$F" --work-tree="$FAKE/w" add ${file}
C=$(git --git-dir="$F" -c user.name=p -c user.email=p@p commit-tree "$(git --git-dir="$F" write-tree)" -p ${parent} -m theirs)
git --git-dir="$F" update-ref "refs/heads/$(cat "$FAKE/pr-${n}")" "$C" && node "${bin}/merge-pr.mjs" ${n} ${how} "$C"
echo "$C" > "$FAKE/theirs"
`;

test("early-merge-keeps-fixes: a person added a commit to the pull request and merged it", async () => {
  const x = await night({ leader: firstThenFix, reviews: [theirs('"$(git rev-parse HEAD)"') + FOUND] });
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.task.mergedEarly[0].sha, x.task.shas[0]);
  assert.equal(x.prompts.length, 2, "nothing conflicts");
  assert.deepEqual(x.changed(2), ["a.js"], "only the fix");
  assert.equal(x.onMain("p.js"), "theirs");
});

test("early-merge-keeps-fixes: another commit was put in the place of the branch and merged", async () => {
  const x = await night({ leader: firstThenFix, reviews: [theirs("main")] });
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.onMain("a.js"), lines("first").trim(), "all of the task went out in the second one");
  assert.deepEqual(x.own(), [2]);
  const said = problemOf(x.body, "en");
  assert.ok(said.includes(x.read("theirs").slice(0, 7)) && said.includes(EN.earlyForeign), said);
});

test("early-merge-nothing-left: a task that was skipped goes on once a person merged the one it needs", async () => {
  const x = await night({
    more: [{ id: "T-2", depends: ["T-1"], dependsWhy: "w" }],
    leader: ({ n, task, commit }) => (n === 1 ? twoCommits(commit) : task.id === "T-2" && commit({ [CRITERIA.replace("/f/", "/h/")]: criteria("h"), "c.js": lines("c") })),
    reviews: [REMEMBER + REFUSE], ready: HELD_TWICE(`rm "$FAKE/refuse"\n${MERGE_FIRST}`),
  });
  assert.equal(x.task.status, "merged", x.task.heldReason);
  const next = x.run.tasks.find((t) => t.id === "T-2");
  assert.equal(next.status, "merged", next.heldReason);
});

test("early-merge-keeps-fixes: main's fix is merged while the second pull request goes round again", async () => {
  // Main fails after the early merge, and T-2 ends then: the fix of main starts beside T-1, and needs the turn that T-1 has.
  // The reviews of T-1 end once it is merged.
  const wait = `if [ -f "$FAKE/pr-1.json" ] && [ ! -f b.js ]; then for i in $(seq 300); do [ -s "$FAKE/own" ] && { touch "$FAKE/gave-way"; break; }; sleep 0.1; done; fi\n`;
  let mine = 0;
  const x = await night({
    parallel: 2, more: [{ id: "T-2", beside: ["T-1"] }], reviews: [REMEMBER + FOUND],
    leader: async ({ task, commit, block, x }) => {
      if (task.fixesMain) return commit({ [CRITERIA.replace("/f/", "/g/")]: criteria("g"), "b.js": lines("b") });
      if (task.id === "T-1") return firstThenFix({ n: ++mine, commit });
      x.add("review-any", wait);
      for (let i = 0; i < 300 && !x.has("pr-2"); i++) await new Promise((go) => setTimeout(go, 100));
      block("stuck");
    },
    ready: `[ -f "$FAKE/pr-1.json" ] || { ${MERGE_FIRST.trim()}; ${RED_MAIN.trim()}; }\n`,
  });
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.ok(x.has("gave-way"), "the fix of main had to wait for it");
});

// ---------- closed is only what a reviewer closed on a commit that main has ----------
// A person makes the commits of pull request n again as one, which is not the runner's, and merges it.
const squashedByHand = (n) => `H=$(git rev-parse HEAD)
C=$(git --git-dir="$FAKE/o.git" -c user.name=p -c user.email=p@p commit-tree "$H^{tree}" -p "$(git --git-dir="$FAKE/o.git" merge-base main "$H")" -m again)
git --git-dir="$FAKE/o.git" update-ref "refs/heads/$(cat "$FAKE/pr-${n}")" "$C" && node "${bin}/merge-pr.mjs" ${n} squash "$C"
`;
const mainMoves = (file) => `G="git --git-dir=$FAKE/o.git -c user.name=p -c user.email=p@p"
$G update-ref refs/heads/main "$($G commit-tree "$( ($G ls-tree main | grep -v '\t${file}$'; printf '100644 blob %s\\t${file}\\n' "$(echo moved | $G hash-object -w --stdin)") | $G mktree)" -p main -m moved)"
`;
const tellsOpen = (x) => {
  assert.equal(x.task.status, "merged", x.task.heldReason);
  const said = problemOf(x.body, "en");
  assert.ok(said.includes("THE-PROBLEM") && said.includes(EN.earlyOpen), said);
  assert.ok(x.body.includes(EN.state(EN.unfinishedOpen)) && !x.body.includes(`THE-PROBLEM${EN.closed}`), x.body);
  assert.ok(!x.shared.includes("THE-PROBLEM") && !x.shared.includes("the summary"), x.shared);
  assert.ok(x.prompts.some((p) => p.includes("THE-PROBLEM")), "its leader had a chance to fix it");
};

test("early-merge-report: a finding stays open on main when a person made the branch's commits again before the merge", async () => {
  const x = await night({ leader: ({ n, commit }) => n === 1 && twoCommits(commit), reviews: [`${squashedByHand(1)}found=security\n`] });
  tellsOpen(x);
  assert.equal(x.task.mergedEarly[0].sha, x.task.shas[0], "the same change as this commit of the runner");
  assert.ok(!problemOf(x.body, "en").includes(EN.earlyForeign), "so the task is merged with it");
  assert.ok(problemOf(x.body, "en").includes(EN.earlySame(x.o("rev-parse", x.read("pr-1")).slice(0, 7))), "and the report names the merged one");

  const second = await night({ leader: ({ n, commit }) => n < 3 && fixEachTime({ n, commit }), reviews: [`${mergeNow(1)}found=security\n`, `${squashedByHand(2)}verdict=still-open\n`] });
  tellsOpen(second);
});

test("early-merge-keeps-fixes: only the fix goes out after a person made the branch's commits again and merged them", async () => {
  const x = await night({ leader: firstThenFix, reviews: [squashedByHand(1) + FOUND] });
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.onMain("a.js"), lines("fixed").trim());
  assert.deepEqual(x.changed(2), ["a.js"]);
  assert.equal(x.prompts.length, 2, "nothing conflicts");
});

test("early-merge-report: a finding stays open on main when other commits were merged, whichever pull request had them", async () => {
  const first = await night({ leader: ({ n, commit }) => n === 1 && twoCommits(commit), reviews: [`${theirs("main")}found=security\n`, REFUSE] });
  const second = await night({
    leader: (s) => (s.n < 3 ? fixEachTime(s) : s.block("stuck")), reviews: [`${mergeNow(1)}found=security\n`, `${theirs("main", { n: 2 })}verdict=still-open\n`],
  });
  for (const x of [first, second]) {
    assert.equal(x.task.status, "held");
    assert.equal(x.task.mergedEarly.at(-1).foreign, true);
    assert.ok(problemOf(x.body, "en").includes("THE-PROBLEM") && problemOf(x.body, "en").includes(EN.earlyOpen), x.body);
    assert.ok(!x.shared.includes("THE-PROBLEM"), x.shared);
  }
});

const mergedAfterRebase = (more) => night({ ...more, verify: `[ -f "$FAKE/first" ] && [ ! -f "$FAKE/pr-1.json" ] && ${MERGE_FIRST}` });

test("early-merge-report: a finding on the rebased commits stays open on main when the earlier ones were merged", async () => {
  const one = ({ n, commit }) => n === 1 && commit({ [CRITERIA]: criteria("d"), "a.js": lines("first"), "payment/a.js": lines("risky, so it is reviewed again") });
  const x = await mergedAfterRebase({ leader: one, reviews: [REMEMBER + mainMoves("moved.js"), "found=security\n"] });
  tellsOpen(x);
  assert.notEqual(x.task.mergedEarly[0].sha, x.task.shas.at(-1), "it was found on a later commit");
});

test("early-merge-report: what was closed before a rebase that changed nothing is closed on main too when a person merges the rebased commit first", async () => {
  // Just before the runner merges it, a person adds a commit to the branch and merges that.
  const personFirst = `G="git --git-dir=$FAKE/o.git -c user.name=p -c user.email=p@p"; b="refs/heads/$(cat "$FAKE/pr-1")"
[ "$4" = --undo ] || [ -f "$FAKE/pr-1.json" ] || { $G update-ref "$b" "$($G commit-tree "$b^{tree}" -p "$b" -m more)"; node "${bin}/merge-pr.mjs" 1 squash "$($G rev-parse "$b")"; }\n`;
  const x = await night({ leader: firstThenFix, reviews: [FOUND, REMEMBER + mainMoves("moved.js")], ready: personFirst });
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.deepEqual(x.log.filter((e) => e.event === "review-kept").map((e) => [e.head, e.reviewed]), [[x.task.shas.at(-1), x.read("first")]], "control: not reviewed again");
  const [early] = x.task.mergedEarly;
  assert.equal(early.sha, x.task.shas.at(-1), "control: the runner's commit in what the person merged is the rebased one");
  assert.equal(early.byThen.reviewers, 1);
  assert.ok(!x.body.includes(EN.earlyOpen) && x.body.includes(`THE-PROBLEM${EN.closed}`), x.body);
  assert.equal(x.prompts.length, 2, "nothing is left to fix");
});

test("early-merge-keeps-fixes: only the fix goes out also when the branch was rebased before the merge was noticed", async () => {
  const later = await mergedAfterRebase({ leader: ({ n, commit }) => {
    firstThenFix({ n, commit });
    if (n === 1) commit({ "payment/a.js": lines("risky, so it is reviewed again") });
  }, reviews: [REMEMBER + mainMoves("moved.js"), FOUND] });
  assert.equal(later.task.status, "merged", later.task.heldReason);
  assert.equal(later.onMain("a.js"), lines("fixed").trim());
  assert.deepEqual(later.changed(2), ["a.js"]);
  assert.equal(later.prompts.length, 2, "nothing conflicts");

  const nothing = await mergedAfterRebase({ leader: ({ n, commit }) => n === 1 && twoCommits(commit), reviews: [REMEMBER + mainMoves("moved.js")] });
  assert.equal(nothing.task.status, "merged", nothing.task.heldReason);
  assert.equal(nothing.prompts.length, 1);
});

test("early-merge-keeps-fixes: a fix that only takes something out again is not taken for merged", async () => {
  // The person merges the first commit, made again: main has the bad file, and the pushed fix has nothing that main lacks.
  const x = await night({
    leader: ({ n, commit, wt }) => {
      if (n === 1) commit({ [CRITERIA]: criteria("d"), "a.js": lines("first"), "bad.js": lines("bad") });
      if (n === 2) rmSync(path.join(wt, "bad.js")), commit({});
    },
    reviews: [`git rev-parse HEAD > "$FAKE/first"\n${FOUND}`, `git() { if [ "$*" = "rev-parse HEAD" ]; then cat "$FAKE/first"; else command git "$@"; fi; }\n${squashedByHand(1)}unset -f git\n`],
  });
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.task.mergedEarly[0].sha, x.task.shas[0]);
  assert.deepEqual(x.changed(2), ["bad.js"]);
});

test("early-merge-keeps-fixes: a leader that resolves a conflict hears what was merged already", async () => {
  const x = await night({ leader: (s) => (s.n < 3 ? firstThenFix(s) : s.block("stuck")), reviews: [mergeNow(1) + mainMoves("a.js") + FOUND] });
  assert.match(x.prompts[2], /git rebase --onto/);
  assert.match(x.prompts[2], /#1 of this task was already merged/);
});

test("early-merge-report: a finding of a second pull request whose fix was taken back stays open", async () => {
  const x = await night({
    leader: (s) => (s.n < 3 ? firstThenFix(s) : gitIn(s.wt)("reset", "-q", "--hard", s.x.o("rev-parse", "main"))),
    reviews: [`${mergeNow(1)}git rev-parse HEAD >> "$FAKE/red"\n`, "found=security\n"],
  });
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.task.leftPr, 2);
  tellsOpen(x);
});

test("early-merge-report: a public report leaves out what the leader wrote down while a security finding is open", async () => {
  const x = await night({
    leader: ({ n, commit, block }) => {
      if (n === 1) commit({ [CRITERIA]: criteria("d"), "a.js": lines("first"), "progress.md": "- 2026-12-28 decision: CHOICE — why (by autonomous work)\n- 2026-12-28 not checked: UNSEEN\n" });
      else block("stuck");
    },
    reviews: [`${mergeNow(1)}found=security\n`],
  });
  for (const word of ["CHOICE", "UNSEEN"]) {
    assert.ok(x.body.includes(word), x.body);
    assert.ok(!x.shared.includes(word), x.shared);
  }
  assert.ok(x.shared.split("<details>").find((p) => p.includes(EN.notChecked(1))).includes(EN.securityLocal), "that there is something is told");
});

test("early-merge-keeps-fixes: a fix made after a merge that never happened is not lost when a person merges the old commit", async () => {
  const x = await night({
    leader: ({ n, x, task, commit, stop }) => {
      if (n !== 2) return n === 1 && twoCommits(commit);
      commit({ "a.js": lines("fixed") });
      x.merges(1, "squash", task.shas.at(-1));
      stop();
    },
    reviews: [REFUSE], ready: 'touch "$FAKE/mute"\n',
  });
  assert.equal(x.run.status, "stopped");
  assert.equal(x.has("pr-1.json"), false, "GitHub did not merge it, and did not say so");
  x.remove("mute");
  x.remove("refuse");
  x.remove("at-ready");
  await x.resume();
  assert.equal(x.run.status, "stopped");
  assert.notEqual(x.task.status, "merged");
  assert.ok(problemOf(x.body, "en")?.includes(EN.onBranch(`auto/${x.run.id}/T-1`)), x.body);
  await x.resume();
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.onMain("a.js"), lines("fixed").trim());
  assert.deepEqual(x.own(), [2]);
});

test("early-merge-report: a pull request that is merged during the final check was not seen by it", async () => {
  const x = await night({
    more: [{ id: "T-2" }], reviews: [REMEMBER], ready: '[ "$4" = --undo ] && echo x >> "$FAKE/undone"\n',
    leader: ({ task, x, commit }) => {
      if (task.id === "T-2") return x.remove("refuse"), commit({ [CRITERIA.replace("/f/", "/h/")]: criteria("h"), "c.js": lines("c") });
      x.add("refuse", "");
      if (!x.has("first")) twoCommits(commit);
    },
    verify: `[ -f "$FAKE/undone" ] && [ "$(grep -c x "$FAKE/undone")" = 2 ] && [ ! -f "$FAKE/pr-1.json" ] && ${MERGE_FIRST}`,
  });
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.ok(x.run.final && x.run.final.head !== x.o("rev-parse", "main"));
  assert.ok(x.body.includes(EN.state(EN.unfinishedAfterFinal)), x.body);
  assert.ok(problemOf(x.body, "en").includes(EN.earlyAfterFinal), x.body);
  assert.ok(!summary(x.run).split("\n")[0].endsWith(`: ${EN.complete}`), summary(x.run));
  assert.equal(notice(x.run).title, textOf("en").notify.unfinished);
});

test("early-merge-nothing-left: a task whose leader was stuck stays on hold also when a person merges its pull request", async () => {
  const x = await night({ leader: ({ n, commit, block }) => (n === 1 ? twoCommits(commit) : block("stuck")), reviews: [REMEMBER + REFUSE], ready: HELD_TWICE(MERGE_FIRST) });
  assert.equal(x.task.mergedEarly.length, 1);
  assert.equal(x.task.status, "held", "what its leader could not do is for a person");
  assert.ok(x.body.includes(EN.state(EN.unfinishedHeld(1))), x.body);
});

// ---------- the runner's own try to merge was cut off, and a person merged then ----------
// GitHub refuses the first try and does not say so: the run stops, and the task still has the mark of a merge that began.
const CUT_OFF = 'if [ "$4" != --undo ] && [ ! -f "$FAKE/cut" ]; then touch "$FAKE/cut" "$FAKE/refuse" "$FAKE/mute"; fi\n';
const toldEarly = (x, n) => {
  assert.equal(x.task.mergedEarly?.[0].pr, n);
  assert.ok(!x.run.merged.some((m) => m.pr === n), "the runner did not merge it");
  assert.ok(problemOf(x.body, "en")?.includes(`#${n}`), x.body);
};

// Without an answer on the resume the run cannot know that its try failed; the merge then comes while the leader works.
for (const answers of [true, false]) test(`early-merge-keeps-fixes: a finding of the review after a cut-off merge is fixed (GitHub ${answers ? "answers" : "does not answer"} on the resume)`, async () => {
  const x = await night({
    ready: CUT_OFF, reviews: [null, `rm -f "$FAKE/mute"\n${FOUND}`],
    leader: ({ n, x, task, commit, wt, stop }) => {
      if (n === 1) twoCommits(commit);
      if (n === 3) put(wt, "b.js", lines("half"));
      if (n === 3 && !answers) x.merges(1, "squash", task.shas.at(-1), "main", "delete");
      if (n === 3) stop();
      if (n === 4) commit({ "a.js": lines("fixed") });
    },
  });
  assert.equal(x.run.status, "stopped");
  x.remove("refuse");
  if (answers) x.remove("mute");
  await x.resume();
  assert.equal(x.prompts.length, 3);
  assert.match(x.prompts[2], /THE-PROBLEM/);
  if (answers) x.merges(1, "squash", x.task.shas.at(-1), "main", "delete");
  await x.resume();
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.onMain("a.js"), lines("fixed").trim());
  assert.equal(x.onMain("b.js"), lines("half").trim(), "what was not committed yet is still there");
  assert.deepEqual(x.own(), [2]);
  toldEarly(x, 1);
});

test("early-merge-report: merged by a person after the runner's own try was cut off and the run did not go on", async () => {
  const x = await night({ leader: firstThenFix, ready: CUT_OFF });
  assert.equal(x.run.status, "stopped");
  for (const f of ["refuse", "mute"]) x.remove(f);
  x.add("at-view", STOP_NOW);
  await x.resume(); // hears that it is not merged, and is stopped
  x.remove("at-view");
  x.merges(1, "squash", x.task.shas.at(-1));
  await x.resume();
  assert.equal(x.task.status, "merged", x.task.heldReason);
  toldEarly(x, 1);
});

test("early-merge-report: merged by a person after a stop that came before the runner asked GitHub to merge", async () => {
  // The stop comes while origin takes the record that the merge begins.
  const x = await night({
    leader: ({ n, x, commit }) => {
      if (n > 1) return;
      twoCommits(commit);
      x.add("o.git/hooks/pre-receive", `#!/bin/bash\ngrep -qE '"mergeStarted": *"' "${x.record()}" && [ ! -f "${process.env.FAKE}/at-merge" ] && touch "${process.env.FAKE}/at-merge" && echo "x ${STOP}" > "${process.env.STOP_FILE}"\nexit 0\n`, 0o755);
    },
  });
  assert.ok(x.has("at-merge"));
  assert.equal(x.run.status, "stopped");
  assert.deepEqual(x.own(), []);
  x.merges(1, "squash", x.task.shas.at(-1));
  await x.resume();
  assert.equal(x.task.status, "merged", x.task.heldReason);
  toldEarly(x, 1);
});

test("early-merge-report: the runner's own merge is its own also when GitHub's first answer after it is old", async () => {
  const x = await night({ leader: firstThenFix, reviews: [`echo '[ -s "$FAKE/own" ] && [ ! -f "$FAKE/old" ] && touch "$FAKE/old" && echo "{\\"state\\":\\"OPEN\\"}" && exit 0' > "$FAKE/at-view"\n`] });
  assert.ok(x.has("old"));
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.task.mergedEarly, undefined);
  assert.deepEqual(x.run.merged.map((m) => m.pr), [1]);
});

// ---------- CI failed on the commit that was merged ----------
const RED_HERE = 'git rev-parse HEAD >> "$FAKE/red"\n';
const RED_FIRST = 'cat "$FAKE/first" >> "$FAKE/red"\n';
const redThenMerged = {
  "the run was stopped before it read CI": async (leader) => {
    const x = await night({ leader, reviews: [RED_HERE + STOP_NOW] });
    assert.equal(x.run.status, "stopped");
    x.merges(1, "squash", x.task.shas.at(-1));
    return x.resume();
  },
  "CI failed after the last time the runner read it": (leader) => night({
    leader, reviews: [`${REMEMBER}touch "$FAKE/refuse"\n`], ready: `[ "$4" = --undo ] && [ ! -f "$FAKE/pr-1.json" ] && rm "$FAKE/refuse" && ${RED_FIRST.trim()} && ${MERGE_FIRST}`,
  }),
  "GitHub does not say so any more, but the runner had read it": (leader) => night({
    leader: (s) => (s.x.has("no-ci") && s.x.remove("no-ci"), leader(s)), reviews: [REMEMBER + RED_HERE],
    ready: `[ "$4" = --undo ] && [ ! -f "$FAKE/pr-1.json" ] && touch "$FAKE/no-ci" && ${MERGE_FIRST}`,
  }),
};
for (const [when, merged] of Object.entries(redThenMerged)) test(`early-merge-keeps-fixes: the leader fixes a failed CI also when ${when}`, async () => {
  const x = await merged(({ n, x, commit }) => (n === 1 ? twoCommits(commit) : x.has("pr-1.json") && commit({ "a.js": lines("fixed") })));
  assert.match(x.prompts.at(-1), /CI failed on that commit/);
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.onMain("a.js"), lines("fixed").trim());
  assert.ok(x.body.includes(EN.state(EN.complete)), "the fix passed");
});

test("early-merge-report: a failed CI that nobody fixed is told, and the run is not complete", async () => {
  const x = await redThenMerged["the run was stopped before it read CI"](({ n, commit }) => n === 1 && twoCommits(commit));
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.prompts.length, 2, "the leader had its chance to fix it");
  assert.ok(x.body.includes(EN.state(EN.unfinishedCi)), x.body);
  assert.ok(problemOf(x.body, "en").includes(EN.earlyCiFailed) && !problemOf(x.body, "en").includes(EN.earlyNext), x.body);
  assert.equal(notice(x.run).title, textOf("en").notify.unfinished);
});

// ---------- the merged commits are not the runner's ----------
test("early-merge-nothing-left: a task whose leader gives up its commits for others is not done", async () => {
  const x = await night({
    more: [{ id: "T-2", depends: ["T-1"], dependsWhy: "w" }], reviews: [theirs("main", { file: "a.js" })],
    leader: (s) => (s.n === 1 ? twoCommits(s.commit) : gitIn(s.wt)("reset", "-q", "--hard", s.x.o("rev-parse", "main"))),
  });
  assert.equal(x.task.mergedEarly[0].foreign, true);
  assert.equal(x.task.status, "held", "nothing of the task is on main");
  assert.equal(x.run.tasks[1].status, "skipped");
  assert.ok(x.prompts.at(-1).includes("other commits than this branch"), "it hears why its work is not on main");
  const said = problemOf(x.body, "en");
  assert.ok(said.includes(EN.earlyForeign) && said.includes(EN.earlyIsItThere) && !said.includes(EN.earlyNext), said);
});

test("early-merge-report: what the commits of others say and change is not the task's", async () => {
  const said = await night({ leader: firstThenFix, reviews: [theirs("main", { how: "merge", file: "their/progress.md", text: "- 2026-12-28 decision: THEIR-CHOICE — why (by autonomous work)" })] });
  assert.equal(said.task.status, "merged", said.task.heldReason);
  assert.match(said.onMain("their/progress.md"), /THEIR-CHOICE/);
  assert.deepEqual(said.task.decisions, []);

  // Their criteria are not those that the runner pushed: a resume does not take them for a changed record.
  const x = await night({ leader: ({ n, commit, block }) => (n === 1 ? twoCommits(commit) : block("stuck")), reviews: [theirs("main", { file: CRITERIA, text: criteria("theirs") }) + STOP_NOW] });
  assert.equal(x.run.status, "stopped");
  await x.resume();
  assert.equal(x.run.status, "done", x.run.stopReason);
  assert.equal(x.task.leaderBlocked, "stuck", "its leader was asked");
});

test("early-merge-report: the first pull request went to main and the second to another branch", async () => {
  const x = await night({ leader: firstThenFix, reviews: [mergeNow(1) + FOUND, `git --git-dir="$FAKE/o.git" branch dev main\n${mergeNow(2, "squash", "dev")}`] });
  assert.equal(x.task.status, "held");
  const said = problemOf(x.body, "en");
  assert.ok(said.includes(EN.earlyNotMain("[#2](https://github.com/o/r/pull/2)")), said);
  assert.ok(!said.includes("this task are not in main"), "the first one is");
});

// auto-merged-early (T-216): somebody merges a pull request that autonomous work is still making. What is fixed after that
// goes to main in a new pull request, a task with nothing left ends, and the report says what was merged first. The real
// runner works from its start to its report, with a fake gh that keeps pull requests on a bare origin and a fake reviewer.
import { test } from "./side-by-side.mjs";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tempDir as tmp } from "./temp-dir.mjs";

for (const k of Object.keys(process.env)) if (/^(PMX_AUTO_|GIT_|CLAUDE_PROJECT_DIR$)/.test(k)) delete process.env[k];
Object.assign(process.env, { PMX_AUTO_HOME: tmp("ame-home-"), PMX_AUTO_WORK: tmp("ame-work-"), PMX_AUTO_POLL_MS: "20" });
const { Runner } = await import("../lib/auto/main.mjs");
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

// ---------- a fake GitHub: pull requests on the bare origin $FAKE/o.git ----------
// pr-<n> names the branch of a pull request, pr-<n>.json is what GitHub says of one that was merged.
const bin = tmp("ame-bin-");
// merge-pr.mjs <n> <squash|merge|rebase> <commit> [base] [delete]: GitHub merges that commit of the pull request.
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
} else tip = commit(git("merge-tree", "--write-tree", tip, head), "pull request " + n, tip, ...(how === "merge" ? [head] : []));
git("update-ref", "refs/heads/" + base, tip);
writeFileSync(F + "/pr-" + n + ".json", JSON.stringify({ number: Number(n), state: "MERGED", mergeCommit: { oid: tip }, headRefOid: head, baseRefName: base }));
if (gone) git("update-ref", "-d", "refs/heads/" + readFileSync(F + "/pr-" + n, "utf8").trim());
`);
const ci = ["Verify (scripts/verify)", "Scan secrets"].map((name) => JSON.stringify({ name, status: "completed", conclusion: "success", details_url: "https://github.com/o/r/actions/runs/1/job/55" })).join("\n");
put(bin, "gh", `#!/bin/bash
for last; do :; done
case "$*" in
  "repo view --json nameWithOwner") echo '{"nameWithOwner":"o/r"}' ;;
  "repo view --json visibility"*) echo PRIVATE ;;
  "issue create"*) echo https://example.com/o/r/issues/1 ;;
  "pr create"*)
    n=$(($(ls "$FAKE" | grep -cE '^pr-[0-9]+$') + 1))
    echo "$6" > "$FAKE/pr-$n"; echo "\${10}" > "$FAKE/body-$n"
    echo "https://example.com/o/r/pull/$n" ;;
  *check-runs*) echo '${ci}' ;;
  "pr merge"*)
    [ -f "$FAKE/pr-$3.json" ] && { echo "! Pull request o/r#$3 was already merged" >&2; exit 0; }
    [ "$(git --git-dir="$FAKE/o.git" rev-parse "refs/heads/$(cat "$FAKE/pr-$3")")" = "$last" ] || exit 1
    echo "$3" >> "$FAKE/own"; node "${bin}/merge-pr.mjs" "$3" squash "$last" ;;
  "pr view"*)
    if [ -f "$FAKE/pr-$3.json" ]; then cat "$FAKE/pr-$3.json"
    elif [ -f "$FAKE/pr-$3" ]; then echo "{\\"number\\":$3,\\"state\\":\\"OPEN\\",\\"baseRefName\\":\\"main\\",\\"headRefOid\\":\\"$(git --git-dir="$FAKE/o.git" rev-parse "refs/heads/$(cat "$FAKE/pr-$3")")\\"}"
    else exit 1; fi ;;
esac
exit 0
`, 0o755);
// The n-th review of the task runs $FAKE/review-<n>, which may set found (a perspective: a critical finding of it). It says
// that every finding it is asked about is fixed.
put(bin, "claude", `#!/bin/bash
asked=$(cat)
found=""
if [[ "$PWD" == */review/* ]]; then
  echo x >> "$FAKE/reviews"
  step="$FAKE/review-$(grep -c x "$FAKE/reviews")"
  [ -f "$step" ] && . "$step" >&2
fi
[ -n "$found" ] && found='{"severity":"critical","perspective":"'$found'","title":"THE-PROBLEM","detail":"the detail"}'
closed=$(sed -n 's/^- \\([^:]*\\): THE-PROBLEM.*/{"id":"\\1","verdict":"fixed","reason":"seen"}/p' <<< "$asked" | sort -u | paste -sd, -)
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

// A run of one task. leader({ n, commit, stop, block }) is its n-th leader session; reviews: the shell steps of its reviews.
function night({ lang = "en", leader, reviews = [], verify }) {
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
  g("add", "-A");
  g("commit", "-qm", "init");
  g("push", "-q", "origin", "HEAD:refs/heads/main");
  g("fetch", "-q", "origin");
  if (verify) put(fake, "at-verify", verify);
  reviews.forEach((step, i) => step && put(fake, `review-${i + 1}`, step));

  const x = { prompts: [], o: (...a) => gitIn(fake)("--git-dir=o.git", ...a) };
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
    if (mode === "run") writeJson(r.p.approval, { by: "person", words: "w", reviewers: "1", lang, tasks: [{ id: "T-1", title: "the title", why: "w" }] });
    else {
      clearStop(r.dir);
      writeJson(r.p.approval, { ...readJson(r.p.approval), resumedBy: "person", resumedAt: new Date(Date.now() + 1000).toISOString() });
    }
    r.leader = async (task, wt, prompt) => {
      const n = x.prompts.push(prompt);
      Object.assign(task, { leaderBlocked: null, sessionId: "s" });
      const commit = (files) => {
        for (const [f, text] of Object.entries(files)) put(wt, f, text);
        gitIn(wt)("add", "-A");
        gitIn(wt)("commit", "-qm", "work");
      };
      if (n > 6) setStop(r.dir, "end of the test"); // no test needs more; never loop
      else leader({ n, commit, stop: () => setStop(r.dir, STOP), block: (why) => { task.leaderBlocked = why; } });
      return { ok: true, text: "SUMMARY: the summary\nDONE" };
    };
    const late = setTimeout(() => setStop(r.dir, "end of the test"), HUNG_MS);
    await quiet(() => r.start()).finally(() => clearTimeout(late));
    x.run = readJson(r.p.run);
    x.task = x.run.tasks[0];
    x.log = readLines(path.join(r.p.runDir(x.run.id), "log.jsonl"));
    x.body = buildReport(x.run, { repo: "o/r", final: x.run.final }).body;
    assert.equal(x.run.error, undefined);
    return x;
  };
  x.resume = () => go("resume");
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

test("early-merge-keeps-fixes: the first commit was merged after the runner pushed the fix", async () => {
  const x = await night({ leader: firstThenFix, reviews: [REMEMBER + FOUND, MERGE_FIRST] });
  assert.equal(x.task.status, "merged", x.task.heldReason);
  assert.equal(x.onMain("a.js"), lines("fixed").trim());
  assert.deepEqual(x.changed(2), ["a.js"]);
  assert.equal(x.prompts.length, 2);
});

test("early-merge-keeps-fixes: the second pull request is merged early too", async () => {
  const x = await night({
    leader: ({ n, commit }) => (n === 1 ? twoCommits(commit) : commit({ "a.js": lines(`fix ${n}`) })),
    reviews: [mergeNow(1) + FOUND, mergeNow(2) + FOUND],
  });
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
});

test("early-merge-nothing-left: the task ends as done, and its leader is not asked again", async () => {
  const one = ({ commit }) => commit({ [CRITERIA]: criteria("d"), "a.js": lines("first") });
  for (const [name, leader] of Object.entries({ "one commit": one, "two commits": ({ commit }) => twoCommits(commit) })) {
    const x = await night({ leader, reviews: [mergeNow(1)] });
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
  assert.ok(said.includes(w.earlyChecks("success", 1)), said);
  assert.ok(said.includes(w.earlyFixed("[#2](https://github.com/o/r/pull/2)")), said);
  assert.ok(x.body.includes(w.state(w.complete)), "nothing is open");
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
  const open = buildReport(x.run, { repo: "o/r", publicRepo: true, final: x.run.final }).body;
  assert.equal(open.includes("THE-PROBLEM"), kind === "bugs", open);
  assert.equal(open.includes("the summary"), kind === "bugs", open);
});

// after-compaction (T-265): a compacted conversation keeps its procedure. Claude Code attaches a skill called with the
// Skill tool again, but only names a file that was read, so the session start after a compaction says in one line where
// the task stands and what to load again, and a leader of autonomous work is told to call pmx-run with the Skill tool.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { compactedLeaderRules, leaderPrompt } from "../lib/auto/prompts.mjs";
import { tempDir } from "./temp-dir.mjs";
import { write } from "./verify-helpers.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const SESSION = path.join(repo, "scripts/lib/skills-hook.mjs");
const RUN = ".claude/skills/pmx-run/SKILL.md";
const LINE = "pmaster after a compaction:";
const LEADER = { PMX_AUTO_RUN: "r1", PMX_AUTO_ROLE: "leader", PMX_AUTO_CI: "1" };

// What the session start hook gives after a compaction: the model's text, its line, and what the person sees.
// This test may run inside an autonomous session: what its runner set must not reach the hook.
function session(root, { source = "compact", extra = {} } = {}) {
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (/^(PMX_AUTO_|CLAUDE)/.test(k)) delete env[k];
  const r = spawnSync(process.execPath, [SESSION], {
    input: JSON.stringify({ cwd: root, hook_event_name: "SessionStart", source }),
    encoding: "utf8",
    env: { ...env, CLAUDE_PROJECT_DIR: root, PMX_AUTO_HOME: path.join(root, ".auto-home"), HOME: path.join(root, ".auto-home"), ...extra },
  });
  assert.equal(r.status, 0, r.stderr);
  const out = r.stdout.trim() ? JSON.parse(r.stdout) : {};
  const context = out.hookSpecificOutput?.additionalContext ?? "";
  return { context, line: context.split("\n").find((l) => l.includes(LINE)) ?? null, person: out.systemMessage, out, errors: r.stderr };
}

const APPROVED = "- 2026-12-10 task: T-001 (feature)\n- 2026-12-10 approved: intent and acceptance (1 items) by kim\n";
const INTENT = "# cart\n<!-- pmx:ai-assumptions -->\n- none\n<!-- pmx:hard-decisions -->\n- none\n";
const task = (id, slug, title = slug) => `${id} [scripts] ${title} -> feature: ${slug} -> verify: x -> commit: feat: ${slug}`;
const tasks = (now, past) => `# Tasks\n\n## Planned\n\n## In Progress\n\n${now.map((t) => `- [ ] ${t}`).join("\n")}\n\n## Completed\n\n${past.map((t) => `- [x] ${t}`).join("\n")}\n`;
const git = (root, ...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: root, encoding: "utf8" }).trim();
// A project whose main has T-000 completed, on the branch of T-001. record: progress.md. red: the criteria are committed.
// open: what main has In Progress.
function project({ branch = "feat/T-001-cart", now = [task("T-001", "cart")], done = [], record = APPROVED, red = true, open = [], design = "none" } = {}) {
  const root = tempDir("after-compaction-");
  const landed = task("T-000", "login");
  git(root, "init", "-q", "-b", "main");
  write(root, "workflow.config.json", JSON.stringify({ design, docsLanguage: "ko", git: {} }));
  write(root, ".gitignore", ".auto-home/\n.pmaster/\n");
  for (const s of ["pmx-plan", "design-sync", "pmx-tdd", "pmx-review"]) write(root, `.claude/skills/${s}/SKILL.md`, `# ${s}\n`);
  write(root, "TASKS.md", tasks(open, [landed]));
  write(root, "product/features/login/progress.md", "# login\n");
  git(root, "add", "-A");
  git(root, "commit", "-qm", "init");
  git(root, "switch", "-qc", branch);
  write(root, "TASKS.md", tasks([...open, ...now], [...done, landed]));
  write(root, "product/features/cart/intent.md", INTENT);
  write(root, "product/features/cart/progress.md", record);
  write(root, "product/features/cart/acceptance.json", JSON.stringify({ feature: "cart", items: [{ id: "a", description: "a", steps: ["a"], verify: "false" }] }));
  if (red) {
    git(root, "add", "-A");
    git(root, "commit", "-qm", "test: cart acceptance criteria");
  }
  return root;
}
// main goes on after the branch was cut: what it has In Progress and Completed now.
function mainMoves(root, now, past) {
  const branch = git(root, "branch", "--show-current");
  git(root, "switch", "-q", "main");
  write(root, "TASKS.md", tasks(now, past));
  git(root, "commit", "-qam", "chore: main goes on");
  git(root, "switch", "-q", branch);
}
// verify's record of a run on this branch.
const ran = (root, run) => write(root, ".pmaster/evidence/cart/20261211-090000-000-abcd/result.json", JSON.stringify({ branch: git(root, "branch", "--show-current"), startedAt: "2026-12-11T09:00:00.000Z", ...run }));
const FILES = ["intent.md", "acceptance.json", "progress.md"].map((f) => `product/features/cart/${f}`);
const hasAll = (line, parts) => {
  assert.ok(line, "there is a line");
  for (const p of parts) assert.ok(line.includes(p), `${p} in: ${line}`);
};
// Every skill file the line names is one of this repository.
const skillsExist = (line) => {
  for (const f of line.match(/\.claude\/skills\/[\w-]+\/SKILL\.md/g)) assert.ok(existsSync(path.join(repo, f)), f);
};

test("compact-line: the stage, pmx-run and the files to read again are on one line, first", () => {
  const stages = [
    [project({ record: "- 2026-12-10 task: T-001 (feature)\n" }), "기획 (plan)", "pmx-plan"],
    [project({ red: false }), "테스트 먼저 (red)", "pmx-tdd"],
    [project(), "구현 (build)", "pmx-tdd"],
    [project({ design: "claude-design", now: [task("T-001", "cart").replace("[scripts]", "[frontend]")] }), "디자인 (design)", "design-sync"],
    [project(), "검토·판정 (review)", "pmx-review"],
  ];
  ran(stages.at(-1)[0], { verdict: "VERIFIED" });
  for (const [root, stage, skill] of stages) {
    const { context, line } = session(root);
    hasAll(line, ["T-001", "cart", stage, "Skill tool", RUN, `.claude/skills/${skill}/SKILL.md`, ...FILES, "If you were working on it", "Go on at: "]);
    assert.ok(context.startsWith(LINE), context.slice(0, 80));
    skillsExist(line);
  }
});

test("compact-line: a task that waits to land has it too", () => {
  const { line } = session(project({ now: [], done: [task("T-001", "cart")] }));
  hasAll(line, ["T-001", "(judge)", RUN, ...FILES]);
});

test("compact-line: only files that are there, one short line, and nothing for the person", () => {
  const root = project({ now: [task("T-001", "none", `a\u001b[31m\u0007\u0085\u202eb "c" ${"긴 제목 ".repeat(800)}`)] });
  const { line, person } = session(root);
  hasAll(line, ["T-001", RUN]);
  assert.doesNotMatch(line, /product\/features\/none\//);
  assert.ok(line.length < 2000, `${line.length}`);
  assert.doesNotMatch(line, /[\p{Cc}\p{Cf}\u2028\u2029]/u);
  assert.match(line, /"a [^"]*…"/, "the title is quoted text, and a quote in it does not end it");
  assert.ok(person.includes("T-001"), "the summary of the session start stays");
  assert.ok(!person.includes(LINE));
});

test("compact-leader: the runner's rules come with the stage and the files", () => {
  const { line, out } = session(project({ branch: "auto/r1/t6" }), { extra: LEADER });
  hasAll(line, ["T-001", "구현 (build)", "Skill tool", RUN, ".claude/skills/pmx-tdd/SKILL.md", ...FILES, "come before pmx-run"]);
  for (const rule of [
    /ask the person nothing/, /do not push, open a pull request or merge/, /no code stage of pmx-review, no judge and no scripts\/land/,
    /never change an acceptance\.json/, /never in a person's name/, /leave the person's branches and approval lines as they are/, /never quote the person's words/, /no security details/, /never commit a secret value, and add no exception/, /never use git stash/, /SUMMARY/, /DONE or BLOCKED/,
  ]) assert.match(line, rule);
  assert.ok(!("systemMessage" in out), "nobody watches a leader's window");
  assert.ok(line.length < 2000, `${line.length}`);
});

// What a person's session is told to go on with: a leader never gets it, at any stage.
const NOT_FOR_A_LEADER = /Go on at:|If you were|judge agent|then scripts\/land|scripts\/land --ci|ask a person|one-page approval|same reviewers|검토·|반영/;
test("compact-leader: no stage tells it to ask a person, judge or land", () => {
  const branch = "auto/r1/t6";
  const stopped = `${APPROVED}- 2026-12-11 10:00 stop-hook: allowed stop after 5 blocks\n`;
  const at = (o, run) => {
    const root = project({ branch, ...o });
    if (run) ran(root, run);
    return root;
  };
  const roots = {
    plan: at({ record: "- 2026-12-10 task: T-001 (feature)\n" }),
    stopped: at({ record: stopped }, { verdict: "NOT VERIFIED", sameFailure: [{ signature: "x" }] }),
    review: at({}, { verdict: "VERIFIED" }),
    completed: at({ now: [], done: [task("T-001", "cart")] }),
  };
  // Each project is at the stage it is named after: a person's session says so.
  const keys = { plan: "(plan)", stopped: "(stopped)", review: "(review)", completed: "(judge)" };
  for (const [stage, root] of Object.entries(roots)) {
    if (stage === "completed") git(root, "branch", "-m", "feat/T-001-cart"); // a person's branch has the number
    hasAll(session(root).line, [keys[stage]]);
    if (stage === "completed") git(root, "branch", "-m", branch);
  }
  for (const [stage, root] of Object.entries(roots)) for (const PMX_AUTO_CI of ["1", ""]) {
    const { line } = session(root, { extra: { ...LEADER, PMX_AUTO_CI } });
    hasAll(line, ["T-001", ...FILES]);
    assert.doesNotMatch(line, NOT_FOR_A_LEADER, `${stage}, CI ${PMX_AUTO_CI}`);
    assert.ok(line.length < 2000, `${line.length}`);
  }
});

test("compact-leader: scripts/verify is for CI or for the leader, as the runner decided", () => {
  const root = project({ branch: "auto/r1/t6" });
  const ci = session(root, { extra: LEADER }).line;
  assert.match(ci, /do not run scripts\/verify/);
  const own = session(root, { extra: { ...LEADER, PMX_AUTO_CI: "" } }).line;
  assert.match(own, /scripts\/verify has to say VERIFIED/);
  assert.doesNotMatch(own, /do not run scripts\/verify/);
});

test("compact-leader: a completed task that is not on main yet is found without its number in the branch name", () => {
  const { line } = session(project({ branch: "auto/r1/t6", now: [], done: [task("T-001", "cart")] }), { extra: LEADER });
  hasAll(line, ["T-001", ...FILES, "come before pmx-run"]);
  assert.doesNotMatch(line, /T-000|features\/login/);
});

test("compact-leader: a task that main has In Progress is not taken for its own, and two of its own name no files", () => {
  const branch = "auto/r1/t6";
  const other = task("T-008", "login");
  const { line } = session(project({ branch, open: [other] }), { extra: LEADER });
  hasAll(line, ["T-001", ...FILES]);
  assert.doesNotMatch(line, /T-008/);
  const two = [task("T-001", "cart"), task("T-002", "cart")];
  const both = session(project({ branch, now: [], done: two }), { extra: LEADER }).line;
  hasAll(both, [RUN, "come before pmx-run"]);
  assert.doesNotMatch(both, /T-00\d|product\/features\//);
  assert.match(session(project({ branch: "auto/r1/T-002", now: [], done: two }), { extra: LEADER }).line, /T-002/);
});

test("compact-leader: a task that main completed, or dropped, after the branch was cut is not its own", () => {
  const other = task("T-008", "login");
  const landed = task("T-000", "login");
  for (const branch of ["auto/r1/t6", "auto/r1/T-001"]) for (const past of [[other, landed], [landed]]) {
    const root = project({ branch, open: [other], now: [], done: [task("T-001", "cart")] });
    mainMoves(root, [], past);
    const { line } = session(root, { extra: LEADER });
    hasAll(line, ["T-001", ...FILES, "come before pmx-run"]);
    assert.doesNotMatch(line, /T-008|features\/login/, `${branch}, main has ${past.length} completed`);
    const none = project({ branch, open: [other], now: [] }); // its own task has no line yet
    mainMoves(none, [], past);
    assert.doesNotMatch(session(none, { extra: LEADER }).line, /T-00\d|product\/features\//, `${branch}, no line of its own`);
  }
});

test("compact-leader: what only origin's main has completed is not its own either", () => {
  const other = task("T-008", "login");
  const root = project({ branch: "auto/r1/t6", now: [], done: [task("T-001", "cart"), other] });
  mainMoves(root, [], [other, task("T-000", "login")]);
  git(root, "update-ref", "refs/remotes/origin/main", "main");
  git(root, "branch", "-qf", "main", "main~1");
  mainMoves(root, [], [task("T-007", "login"), task("T-000", "login")]); // a commit that was not pushed: the two diverged
  const { line } = session(root, { extra: LEADER });
  hasAll(line, ["T-001", ...FILES]);
  assert.doesNotMatch(line, /T-008/);
});

test("compact-leader: the number in the branch name comes first, and more than one task in progress names no files", () => {
  const [one, two, three] = ["T-001", "T-002", "T-003"].map((id) => task(id, "cart"));
  const at = (o) => session(project(o), { extra: LEADER }).line;
  const own = at({ branch: "auto/r1/T-001", now: [two], done: [one] });
  hasAll(own, ["T-001", ...FILES]);
  assert.doesNotMatch(own, /T-002/);
  // main has the task of that number: another one is no better guess.
  assert.doesNotMatch(at({ branch: "auto/r1/T-001", open: [one], now: [two] }), /T-00\d|product\/features\//);
  assert.doesNotMatch(at({ branch: "auto/r1/t6", now: [one, two], done: [three] }), /T-00\d|product\/features\//);
});

test("compact-leader: in a later round it is sent to what the runner asked last, not to the end", () => {
  const { line } = session(project({ branch: "auto/r1/t6", now: [], done: [task("T-001", "cart")] }), { extra: LEADER });
  hasAll(line, ["do what the runner's latest message asks"]);
  assert.doesNotMatch(line, /finish as the runner said/);
});

// Every rule of the first message is either repeated after a compaction or left out on purpose: a new one has to be put here.
test("compact-leader: each rule of the first message is repeated, or known to be left out", () => {
  const run = { id: "r1", words: "go", lang: "ko", reviewers: "default", tasks: [{}, {}], parallel: 2 };
  const text = leaderPrompt({ id: "t6", title: "cart", from: { branch: "feat/x" }, carried: { conflict: true, files: ["a"], command: "git rebase", lost: ["a"], before: "abc" } }, run, "auto/r1/t6", { ci: true });
  const rules = [ // the start of the rule, and what the repeated line says of it (null: breaking it can be put right)
    ["- This work has begun", /approval lines as they are/], ["- Never change the branch", /leave the person's branches/], ["- First of all: bringing", null], ["- Merge commits of this branch", null],
    ["- Size first", null], ["- Decide yourself", /ask the person nothing/], ["- Record every decision", /decisions as the runner's/], ["- Every approval line", /never in a person's name/],
    ["- If TASKS.md already has", null], ["- When the change is done", null], ["- Order of reasons", null], ["- Commit on this branch", /do not push, open a pull request or merge/],
    ["- Before a push the runner scans", /never commit a secret value, and add no exception/], ["- Git reaches only", null], ["- Write the text of the pull request", /no security details/],
    ["- Do not run pmx-fit", null], ["- Do not change an acceptance.json", /never change an acceptance\.json/], ["- Reviewers:", null], ["- Risky work", null],
    ["- Run the plan stage", /no code stage of pmx-review, no judge and no scripts\/land/], ["- In this worktree you may", null], ["- Deploy, production", null],
    ["- Something needed for the goal", null], ["- What you leave unfixed", null], ["- Another leader may be", /never use git stash/],
  ];
  const lines = text.split("\n").filter((l) => l.startsWith("- "));
  for (const l of lines) assert.ok(rules.some(([start]) => l.startsWith(start)), `repeat it in compactedLeaderRules or say here that it is left out: ${l.slice(0, 80)}`);
  for (const [start, again] of rules) {
    assert.ok(lines.some((l) => l.startsWith(start)), `the first message no longer has: ${start}`);
    if (again) assert.match(compactedLeaderRules(true), again);
  }
});

test("compact-leader: a stage that cannot be computed leaves pmx-run and the rules, and says why on stderr for a person's session", () => {
  const root = project({ branch: "auto/r1/t6" });
  rmSync(path.join(root, FILES[0]));
  mkdirSync(path.join(root, FILES[0]));
  hasAll(session(root, { extra: LEADER }).line, ["Skill tool", RUN, "come before pmx-run"]);
  git(root, "branch", "-m", "feat/T-001-cart");
  const own = session(root);
  assert.equal(own.line, null);
  assert.match(own.errors, /after a compaction/);
});

test("compact-leader: a TASKS.md that cannot be read still leaves pmx-run and the rules", () => {
  const root = project({ branch: "auto/r1/t6" });
  rmSync(path.join(root, "TASKS.md"));
  mkdirSync(path.join(root, "TASKS.md"));
  hasAll(session(root, { extra: LEADER }).line, ["Skill tool", RUN, "come before pmx-run"]);
});

test("compact-leader: without a task of its own it still loads pmx-run again, and never takes a person's task", () => {
  const root = project({ branch: "auto/r1/t6", now: [] });
  const alone = session(root, { extra: LEADER }).line;
  hasAll(alone, ["Skill tool", RUN, "come before pmx-run"]);
  assert.doesNotMatch(alone, /T-000|product\/features\//);
  elsewhere(root);
  assert.ok(session(root).context.includes("T-009"), "a person's session start does name the task of the other branch");
  assert.doesNotMatch(session(root, { extra: LEADER }).line, /T-009/);
});

// T-009 in progress on another branch, with the record the hooks keep of it.
function elsewhere(root) {
  const now = git(root, "branch", "--show-current");
  git(root, "switch", "-qc", "feat/T-009-pay");
  write(root, "TASKS.md", tasks([task("T-009", "cart", "pay")], []));
  git(root, "commit", "-qam", "chore: start pay");
  write(root, ".git/pmaster/active/T-009.json", JSON.stringify({ id: "T-009", branch: "feat/T-009-pay", feature: "cart", prefix: "", at: "2026-12-10T00:00:00.000Z" }));
  git(root, "switch", "-q", now);
}

test("compact-quiet: only after a compaction", () => {
  const root = project();
  assert.ok(session(root).line);
  for (const source of ["startup", "resume", "clear"]) {
    assert.equal(session(root, { source }).line, null, source);
    assert.equal(session(root, { source, extra: LEADER }).line, null, `${source}, leader`);
  }
});

test("compact-quiet: not for the runner's other sessions, nor for a conversation without a task here", () => {
  const root = project();
  assert.ok(session(root, { extra: LEADER }).line);
  for (const role of ["reviewer", "decide", ""]) assert.equal(session(root, { extra: { ...LEADER, PMX_AUTO_ROLE: role } }).line, null, role);
  const idle = project({ branch: "chat", now: [] });
  assert.equal(session(idle).line, null);
  elsewhere(idle);
  const { line, context } = session(idle);
  assert.ok(context.includes("T-009"));
  assert.equal(line, null);
});

test("leader-calls-skill: the first message starts with the Skill tool and names the file for when it cannot", () => {
  const text = leaderPrompt({ id: "t6", title: "cart" }, { id: "r1", words: "go", lang: "ko", reviewers: "default", tasks: [], parallel: 1 }, "auto/r1/t6", { ci: true });
  const line = text.split("\n").find((l) => l.includes("Skill tool"));
  hasAll(line, ["pmx-run", RUN, "replacing every step that asks or waits for a person"]);
  assert.match(line, /call[^.]*Skill tool/i);
  assert.match(readFileSync(path.join(repo, RUN), "utf8").split("\n---\n")[0], /^name: pmx-run$/m);
  assert.doesNotMatch(readFileSync(path.join(repo, RUN), "utf8").split("\n---\n")[0], /disable-model-invocation/);
});

// short-root-rules (T-066): the two texts sessions read most stay short, keep what the AI has to know, and name only what
// is there. Whole sentences are not pinned, so rewording stays free; whether a meaning got weaker is for reviewers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { adoptProject, blockOf, initProject, read, repo } from "./pmx-update-helpers.mjs";
import "./temp-dir.mjs";

const RUN = ".claude/skills/pmx-run/SKILL.md";
// Bytes. Over it: shorten another line, or move how a check works inside to the wiki. Do not raise it for one more line.
const LIMIT = { "AGENTS.md": 21_500, [RUN]: 27_500 };
const short = (text, file) => { const size = Buffer.byteLength(text); assert.ok(size <= LIMIT[file], `${file}: ${size} bytes, the limit is ${LIMIT[file]}`); };
const missing = (text, words) => words.filter((w) => !text.includes(w));
const rowsOf = (text) => text.split(/^#+ Enforced Rules$/m)[1].split(/^#+ /m)[0].split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| Rule |"));

const RULE_WORDS = [
  // only a person
  "scripts/pmx-config ai", "`auto`", "`github`", "scripts/pmx-config reviewer", "`--github`", "scripts/pmx-init", "another window", "create_repository", "gh repo", "gh api", "--accept-weaker", "answers file", "~/.config/pmaster/config.json",
  // never
  "--no-verify", "core.hooksPath", "force push", "deploy commands", "refs/pmx-auto/", "remote-tracking", "CLAUDECODE", "CODEX_THREAD_ID", "*.example",
  // protected
  "`.claude/`", "`.github/`", "`.githooks/`", "`.codex/`", "`scripts/lib/`", "`.agents/skills/`", "workflow.*.json", ".gitleaks.toml", ".gitleaksignore", ".pmaster/state/", ".pmaster/evidence/", "*-drive", '"adopted": true', "permission prompt", "! git apply", "workflow.config.json", ".claude/settings*.json",
  // settings and records
  "git.autoCommit", "git.autoPush", "git.needPR", "maxIterations", "maxSameFailure", "committedEnvFiles", "re-review: CLEAR", "- <date> wiki: <page>, <page>", "- <date> wiki: none, <reason>", "design: <why>", "design: none", "VERIFIED", "BLOCKED", "STOP", "Verify (base checks)",
  // commands
  "npm run check:docs", "npm run check:config", "scripts/doctor", "scripts/land", "scripts/audit-run", "scripts/prove-check", "scripts/mistakes due", "wiki-record.mjs", "design-canvas.mjs apply <task>", "design-canvas.mjs key <task>",
];
const RUN_SECTIONS = ["0. Read the setup", "1. Branch and task", "Split work and open sessions", "Resume", "2. Procedure by type", "3. Loop until VERIFIED", "4. Finish the change", "5. Independent verdict", "6. Self-correct", "7. Land", "When a person corrects you", "8. Report"];
const RUN_WORDS = [
  // lines of progress.md and TASKS.md, read by scripts
  "- <date> task: <task id> (feature|bug|refactor|other)", "- <date> reviewers: <range> (by <person>)", "- <date> reviewers: default (by <person>)", "- <date> risky: <why>", "- <date> approved: acceptance (bug, <n> items) by <person>",
  "- <date> wiki: <page>, <page>", "- <date> wiki: none, <", "- <date> re-review: <CLEAR|OPEN> (<key>)", "- <date> judge: <VERIFIED|NOT VERIFIED|INCONCLUSIVE> (<that key>)", "- <date> approval: <what was approved>", "- <date> self-correct: skipped", "-> feature: <slug>", "-> depends:", "-> files:",
  // commands
  "git switch -c feat/<task-number>-<name>", "scripts/review subscription", "scripts/pmx-session plan <task...>", "scripts/pmx-session open <task> --model <your model id>", "scripts/pmx-session results", "scripts/pmx-session prs", "scripts/pmx-status resume", "scripts/pmx-status judge-key <feature>",
  "scripts/mistakes note <id>", "scripts/mistakes add --origin judge", "scripts/mistakes add --source user", "design-canvas.mjs apply <task>", "node scripts/lib/verify/wiki-record.mjs", "npm run docs:index", "scripts/land [--ci] --body .pmaster/pr/<task>.md", "gh pr checks <url> --watch", "gh run view <run-id> --log-failed", "subagent_type: judge",
  // stops and bans
  "STOP same-failure limit", "INCONCLUSIVE", "git stash", "`git merge`", "`gh pr merge`", "--no-verify", "After three rounds", "never add permission flags", "no secrets, no personal data",
];

test("short-and-complete: both texts are within their size and keep the commands, settings and record lines the AI needs", () => {
  const rules = read(repo, "AGENTS.md"), run = read(repo, RUN);
  short(rules, "AGENTS.md");
  short(run, RUN);
  assert.deepEqual(missing(rowsOf(rules).join("\n"), RULE_WORDS), [], "Enforced Rules");
  assert.deepEqual([...run.matchAll(/^## (.*)$/gm)].map((m) => m[1]), RUN_SECTIONS, "status.mjs, land.mjs and other skills name these");
  assert.deepEqual(missing(run, RUN_WORDS), [], RUN);
});

// Paths in backticks that come later or are no place in a project, each with why.
const LATER = {
  "product/experts/": "after pmx-fit", "docs/topics/": "only in projects that had topic docs", ".pmaster/handoff.md": "scripts/pmx-session open",
  ".pmaster/state/": "the checks write it", ".pmaster/state/red.json": "the checks write it", ".pmaster/evidence/": "scripts/verify", "projects/": "in Claude Code's own folder", "memory/": "in Claude Code's own folder",
  ".git/": "git", "refs/pmx-auto/": "a ref", "ISSUE_TEMPLATE/": "in .github/, named beside it", "backend/spring-boot": "in docs/reference-code/", "frontend/react-vite": "in docs/reference-code/", "infra/": "with infra", "docs/reference-code/": "with a stack", "docs/reference-code": "with a stack",
};
const pathsIn = (text) => [...new Set([...text.matchAll(/`([^`\n]+)`/g)].map((m) => m[1].replace(/^node /, "").split(" ")[0]))].filter((w) => /^[.\w][\w./-]*$/.test(w) && w.includes("/"));
const lost = (dir, text) => pathsIn(text).filter((p) => !(p in LATER) && !existsSync(path.join(dir, p)));
const pmasterPart = (dir) => { const t = read(dir, "AGENTS.md"); return t.includes("<!-- pmaster:begin -->") ? blockOf(t, "<!-- pmaster:begin -->", "<!-- pmaster:end -->") : t; };
const OWN = "connected, with its own docs";
let PROJECTS;
const projects = () => (PROJECTS ??= {
  "new, with screens and a server": initProject({ answers: { backend: "spring-boot", kotlinPackage: "com.example.shop", frontend: "react-vite", design: "ai" } }),
  "new, no design": initProject(),
  connected: adoptProject(),
  [OWN]: adoptProject({ extra: { "docs/adr/0001-own.md": "# 0001 ours\n", "docs/index.md": "# our docs\n" } }),
});

test("names-exist: every path the two texts name is in the project that reads them", () => {
  for (const [kind, dir] of Object.entries(projects())) {
    assert.deepEqual(lost(dir, pmasterPart(dir)), [], `${kind}: AGENTS.md`);
    // pmx-run says itself what a project without docs/wiki/README.md does.
    if (kind !== OWN) assert.deepEqual(lost(dir, read(dir, RUN)), [], `${kind}: pmx-run`);
  }
  for (const f of ["AGENTS.md", RUN]) assert.doesNotMatch(read(repo, f), /adr\/\d{4}/, `${f}: a decision record of pmaster is in no other project`);
});

test("projects-get-the-rules: a project's table lacks only the rows about what it does not have", () => {
  const all = rowsOf(read(repo, "AGENTS.md"));
  const without = { [OWN]: [/^\| Read a doc's whole file/, /^\| `docs\/wiki\/index\.md` matches/] };
  const first = (rows) => rows.map((l) => l.split(" | ")[0]);
  for (const [kind, dir] of Object.entries(projects())) {
    const text = pmasterPart(dir);
    const gone = [/^\| CODEOWNERS matches/, ...(without[kind] ?? [])];
    for (const re of gone) assert.equal(all.filter((l) => re.test(l)).length, 1, `one row for ${re}`);
    assert.deepEqual(first(rowsOf(text)), first(all.filter((l) => !gone.some((re) => re.test(l)))), kind);
    short(text, "AGENTS.md");
  }
});

// skill-chain criteria 3 and 4: code changes of a feature whose plan is not approved are blocked with the reason;
// the plan counts as done only when intent.md has the AI-assumptions and hard-decisions sections and progress.md
// has the approval line. The stage line tells the model where the task stands on every prompt.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const lib = path.join(import.meta.dirname, "..", "lib");
const GATE = path.join(lib, "plan-gate.mjs");
const STAGE = path.join(lib, "stage-line.mjs");

const INTENT_OK = "# cart\n\n## AI가 혼자 정한 것\n<!-- pmx:ai-assumptions -->\n- 없음\n\n## ⚠ 되돌리기 어려운 결정\n<!-- pmx:hard-decisions -->\n- 없음\n";
const APPROVED = "- 2026-12-10 approved: intent and acceptance (3 items) by kim\n";
const task = (line) => `# Tasks\n\n## Planned\n\n## In Progress\n\n${line}\n\n## Completed\n`;
const FEATURE_TASK = task("- [ ] T-001 [frontend] cart -> verify: `scripts/verify` -> feature: cart -> commit: feat(fe): cart");

function project({ tasks = FEATURE_TASK, intent, progress, acceptance, implementation } = {}) {
  const root = mkdtempSync(path.join(tmpdir(), "plan-gate-"));
  const f = path.join(root, "product", "features", "cart");
  mkdirSync(f, { recursive: true });
  if (tasks !== null) writeFileSync(path.join(root, "TASKS.md"), tasks);
  if (intent !== undefined) writeFileSync(path.join(f, "intent.md"), intent);
  if (progress !== undefined) writeFileSync(path.join(f, "progress.md"), progress);
  if (acceptance !== undefined) writeFileSync(path.join(f, "acceptance.json"), JSON.stringify(acceptance));
  if (implementation !== undefined) writeFileSync(path.join(f, "implementation.md"), implementation);
  return root;
}

function hook(script, root, input) {
  return spawnSync(process.execPath, [script], { input: JSON.stringify({ cwd: root, ...input }), encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: root } });
}
const write = (root, file) => hook(GATE, root, { tool_name: "Write", tool_input: { file_path: path.join(root, file), content: "x" } });
const bash = (root, command) => hook(GATE, root, { tool_name: "Bash", tool_input: { command } });

test("criterion 3: code of an unapproved feature is blocked, with the feature, what is missing and what to do", () => {
  const root = project({ intent: INTENT_OK });
  const r = write(root, "frontend/src/cart.ts");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /cart/);
  assert.match(r.stderr, /approved: intent and acceptance/);
  assert.match(r.stderr, /pmx-plan/);
});

test("criterion 3: a shell redirect into code is blocked the same way", () => {
  const root = project({ intent: INTENT_OK });
  const r = bash(root, "echo x > backend/src/main/kotlin/Cart.kt");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /cart/);
});

test("criterion 4: an approved plan without the two decision sections still counts as unfinished", () => {
  const root = project({ intent: "# cart\n\n## 결정\n", progress: APPROVED });
  const r = write(root, "frontend/src/cart.ts");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /pmx:ai-assumptions/);
  assert.match(r.stderr, /pmx:hard-decisions/);
});

test("approved feature: code may change", () => {
  assert.equal(write(project({ intent: INTENT_OK, progress: APPROVED }), "frontend/src/cart.ts").status, 0);
});

test("only a dated record line approves: a decision quoting the format or an undated line does not open the gate", () => {
  const quoted = "- 2026-12-10 decision: write `approved: intent and acceptance` after the person answers\n";
  assert.equal(write(project({ intent: INTENT_OK, progress: quoted }), "frontend/src/cart.ts").status, 2);
  assert.equal(write(project({ intent: INTENT_OK, progress: "approved: intent and acceptance (3 items) by kim\n" }), "frontend/src/cart.ts").status, 2);
  assert.equal(write(project({ intent: INTENT_OK, progress: quoted + APPROVED }), "frontend/src/cart.ts").status, 0);
});

test("a large change also needs its implementation plan approved", () => {
  const root = project({ intent: INTENT_OK, progress: APPROVED, implementation: "# plan\n" });
  const r = write(root, "backend/src/A.kt");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /approved: implementation plan/);
  const ok = project({ intent: INTENT_OK, progress: `${APPROVED}- 2026-12-10 approved: implementation plan by kim\n`, implementation: "# plan\n" });
  assert.equal(write(ok, "backend/src/A.kt").status, 0);
});

test("a bug needs its approved reproduction criteria, not the intent sections", () => {
  const acceptance = { feature: "cart", kind: "bug", items: [] };
  assert.equal(write(project({ acceptance }), "backend/src/A.kt").status, 2);
  assert.equal(write(project({ acceptance, progress: "- 2026-12-10 approved: acceptance (bug, 1 item) by kim\n" }), "backend/src/A.kt").status, 0);
});

test("planning files are never blocked: product/, TASKS.md, .pmaster/", () => {
  const root = project();
  for (const f of ["product/features/cart/intent.md", "TASKS.md", ".pmaster/evidence/x.txt"]) assert.equal(write(root, f).status, 0, f);
  assert.equal(bash(root, "echo '- note' >> product/features/cart/progress.md").status, 0);
});

test("no gate without a feature task in progress: no TASKS.md, empty In Progress, a task without feature (refactor)", () => {
  assert.equal(write(project({ tasks: null }), "frontend/src/a.ts").status, 0);
  assert.equal(write(project({ tasks: task("") }), "frontend/src/a.ts").status, 0);
  assert.equal(write(project({ tasks: task("- [ ] T-002 refactor order service -> verify: `scripts/verify` -> commit: refactor: order") }), "frontend/src/a.ts").status, 0);
});

test("reads and other tools pass; paths outside the project pass", () => {
  const root = project();
  assert.equal(hook(GATE, root, { tool_name: "Read", tool_input: { file_path: path.join(root, "frontend/src/a.ts") } }).status, 0);
  assert.equal(hook(GATE, root, { tool_name: "Write", tool_input: { file_path: path.join(tmpdir(), "scratch.txt") } }).status, 0);
});

test("stage line: one line on every prompt, by state", () => {
  const line = (root) => hook(STAGE, root, { hook_event_name: "UserPromptSubmit", prompt: "hi" });
  const none = line(project({ tasks: task("") }));
  assert.equal(none.status, 0);
  assert.equal(none.stdout.trim().split("\n").length, 1);
  assert.match(none.stdout, /no task in progress/);
  assert.match(line(project({ intent: INTENT_OK })).stdout, /T-001.*cart.*planning/);
  assert.match(line(project({ intent: INTENT_OK, progress: APPROVED })).stdout, /T-001.*cart.*approved/);
  assert.match(line(project({ tasks: task("- [ ] T-002 refactor -> verify: x") })).stdout, /T-002/);
});

// Review fixes (2026-12-10): cd and shell variables in a command, symlinked roots, bug fixes on older features.
test("a cd earlier in the command decides where a redirect writes; ~ and $HOME are outside the project", () => {
  const root = project({ intent: INTENT_OK });
  assert.equal(bash(root, "cd product/features/cart && cat > intent.md <<'E'\nx\nE").status, 0);
  assert.equal(bash(root, `cd ${tmpdir()} && echo x > a.log`).status, 0);
  assert.equal(bash(root, "echo x > ~/note").status, 0);
  assert.equal(bash(root, 'echo x > "$HOME/note"').status, 0);
  assert.equal(bash(root, 'echo x > "$TMPDIR/a"').status, 0, "an unknown variable is not guessed");
  assert.equal(bash(root, "cd frontend && echo x > src/a.ts").status, 2);
  assert.equal(bash(root, 'echo x > "$CLAUDE_PROJECT_DIR/frontend/src/a.ts"').status, 2);
});


test("a shell comment that mentions an arrow is not a write", () => {
  const root = project({ intent: INTENT_OK });
  assert.equal(bash(root, "ls # a -> b").status, 0);
  assert.equal(bash(root, "git log # see a>b").status, 0);
  assert.equal(bash(root, "# a -> b\necho x > src/a.ts").status, 2, "a write on the next line is still checked");
});

test("a # in syntax the parser does not model is not a comment: the write after it is still gated", () => {
  const root = project({ intent: INTENT_OK });
  assert.equal(bash(root, '[[ "$l" =~ ^($|#) ]] && echo x > src/a.ts').status, 2);
  assert.equal(bash(root, "echo x >&2\\\n#; echo y > src/a.ts").status, 2);
});

test("a # after quotes, heredocs or patterns is a word: the write after it is still gated", () => {
  const root = project({ intent: INTENT_OK });
  assert.equal(bash(root, "git commit -m \"$(cat <<'EOF'\n1) handle \"see #12\" case\nEOF\n)\" && echo x > src/a.ts").status, 2);
  assert.equal(bash(root, "cat <<'EOF'\n  EOF\n# don't\nit isn't\nEOF\necho x > src/a.ts").status, 2);
  assert.equal(bash(root, "ls (a| #b); echo x > src/a.ts").status, 2);
  assert.equal(bash(root, "ls # don't\necho x > src/a.ts").status, 2);
  assert.equal(bash(root, "ls # <<E\necho x > src/a.ts\nE").status, 2);
});
test("a symlinked project root is still gated", () => {
  const root = project({ intent: INTENT_OK });
  const link = path.join(mkdtempSync(path.join(tmpdir(), "plan-gate-link-")), "p");
  symlinkSync(root, link);
  const r = spawnSync(process.execPath, [GATE], { input: JSON.stringify({ cwd: link, tool_name: "Write", tool_input: { file_path: path.join(root, "frontend/src/a.ts") } }), encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: link } });
  assert.equal(r.status, 2);
});

test("a bug fix on a feature planned before the decision sections: the approved reproduction line is enough", () => {
  const old = "- 2026-11-01 approved: intent and acceptance (3 items) by kim\n";
  const root = project({ intent: "# cart\n", progress: old });
  assert.equal(write(root, "backend/src/A.kt").status, 2, "a new feature plan still needs the sections");
  const fixed = project({ intent: "# cart\n", progress: `${old}- 2026-12-10 approved: acceptance (bug, 1 item) by kim\n` });
  assert.equal(write(fixed, "backend/src/A.kt").status, 0);
});

test("a feature needs the intent-and-acceptance approval line, not only an acceptance line", () => {
  const root = project({ intent: INTENT_OK, progress: "- 2026-12-10 approved: acceptance (3 items) by kim\n" });
  assert.equal(write(root, "frontend/src/a.ts").status, 2);
});

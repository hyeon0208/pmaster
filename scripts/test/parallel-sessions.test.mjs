// parallel-sessions criteria 1-5: scripts/pmx-session plan (which tasks may run together), open (worktree, handoff
// file, a new terminal session or the command to run) and results (commit commands gathered at the end).
// Terminals are fake executables on PATH that log their argv; HOME points at the fixture so a real Herdr in
// ~/.local/bin is never used.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const repo = path.join(import.meta.dirname, "..", "..");
const CLI = path.join(repo, "scripts", "pmx-session");

const TASKS = `# Tasks

## Planned

- [ ] T-010 [backend] Orders API -> files: backend/orders/ -> verify: x -> feature: orders -> commit: feat(be): orders API
- [ ] T-011 [frontend] Orders screen -> depends: T-010 -> files: frontend/src/orders/ -> verify: x -> feature: orders-ui -> commit: feat(fe): orders screen
- [ ] T-012 [frontend] Profile screen -> files: \`frontend/src/profile/\`, TASKS.md, CHANGELOG.md -> verify: x -> feature: profile -> commit: feat(fe): profile
- [ ] T-013 [frontend] Shared button -> files: frontend/src/ -> verify: x -> feature: button -> commit: feat(fe): button
- [ ] T-014 [docs] Notes -> verify: x -> feature: notes -> commit: feat: notes
- [ ] T-015 [backend] Orders cache -> files: backend/cache/ -> verify: x -> feature: orders -> commit: feat(be): cache
- [ ] T-016 [infra] Orders infra -> depends: T-011 -> files: infra/ -> verify: x -> feature: orders-infra -> commit: feat: infra
- [ ] T-020 [frontend] Glob -> files: frontend/src/* -> verify: x -> feature: f20 -> commit: c
- [ ] T-021 [docs] Space list -> files: docs notes -> verify: x -> feature: f21 -> commit: c
- [ ] T-022 [docs] Whole repo -> files: . -> verify: x -> feature: f22 -> commit: c
- [ ] T-023 [backend] Absolute -> files: /backend/x -> verify: x -> feature: f23 -> commit: c
- [ ] T-024 [backend] Case -> files: Backend/Orders/ -> verify: x -> feature: f24 -> commit: c

## In Progress

## Completed
`;

const TERMINAL_ENV = /^(TMUX|TMUX_PANE|HC_.*|CMUX_.*|HERDR_.*)$/;

function fixture(config, { tasks = TASKS, files = {} } = {}) {
  const base = realpathSync(mkdtempSync(path.join(tmpdir(), "pmx sessions ")));
  const root = path.join(base, "my app");
  const home = path.join(base, "home");
  const bin = path.join(base, "bin");
  mkdirSync(root, { recursive: true });
  mkdirSync(home);
  mkdirSync(bin);
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !TERMINAL_ENV.test(k)));
  Object.assign(env, {
    HOME: home, PATH: `${bin}:${path.dirname(process.execPath)}:/usr/bin:/bin`, SHELL: "/usr/bin/true",
    PMX_LOG: path.join(base, "calls.log"), GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1",
    GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.com", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.com",
  });
  // Every fake logs [its name, ...argv]; herdr-core answers like the real one with --json.
  for (const name of ["claude", "tmux", "herdr-core", "herdr-app", "cmux"]) {
    const f = path.join(bin, name);
    writeFileSync(f, `#!${process.execPath}
const fs = require("fs");
fs.appendFileSync(process.env.PMX_LOG, JSON.stringify([${JSON.stringify(name)}, ...process.argv.slice(2)]) + "\\n");
if (${JSON.stringify(name)} === "herdr-core") console.log(JSON.stringify({ address: "t9", name: "x", state: "live" }));
`);
    chmodSync(f, 0o755);
  }
  writeFileSync(path.join(root, "TASKS.md"), tasks);
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    writeFileSync(path.join(root, rel), text);
  }
  writeFileSync(path.join(root, "AGENTS.md"), "# rules\n");
  writeFileSync(path.join(root, ".gitignore"), ".pmaster/\n");
  if (config) writeFileSync(path.join(root, "workflow.config.json"), JSON.stringify(config));
  const git = (...a) => {
    const r = spawnSync("git", a, { cwd: root, env, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout;
  };
  git("init", "-q", "-b", "main");
  git("add", "-A");
  git("commit", "-q", "-m", "init");
  // The approved plan of T-010's feature, not committed yet (git.autoCommit false): open moves it to the worktree.
  const feat = path.join(root, "product", "features", "orders");
  mkdirSync(feat, { recursive: true });
  writeFileSync(path.join(feat, "intent.md"), "# orders\n");
  writeFileSync(path.join(feat, "acceptance.json"), "{}\n");
  writeFileSync(path.join(feat, "progress.md"), "- 2026-12-10 approved: intent and acceptance (3 items) by p\n");
  const run = (args, extra = {}) => spawnSync(CLI, args, { cwd: root, env: { ...env, ...extra }, encoding: "utf8" });
  const calls = () => existsSync(env.PMX_LOG)
    ? readFileSync(env.PMX_LOG, "utf8").trim().split("\n").map((l) => JSON.parse(l)) : [];
  return { base, root, env, run, git, calls };
}

// The argv the shell string would hand claude (the fake claude logs it), proving the quoting survives.
function claudeArgvFromShell(f, script) {
  const before = f.calls().length;
  const r = spawnSync("/bin/sh", ["-c", script], { env: f.env, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const c = f.calls().slice(before).filter((x) => x[0] === "claude");
  assert.equal(c.length, 1, `claude should run once from: ${script}`);
  return c[0].slice(1);
}

function planOf(f, ids) {
  const r = f.run(["plan", "--json", ...ids]);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  return JSON.parse(r.stdout);
}
const together = (plan, a, b) => plan.rounds.some((round) => round.includes(a) && round.includes(b));

test("criterion 1: dependent, overlapping, same-feature or unknown-file tasks are never recommended in parallel", () => {
  const f = fixture();
  assert.ok(together(planOf(f, ["T-010", "T-012"]), "T-010", "T-012"), "separate files, features and no depends run together");
  for (const [a, b, why] of [
    ["T-010", "T-011", "depends"],
    ["T-010", "T-016", "depends"], // through T-011, which is not in the list
    ["T-012", "T-013", "files"], // frontend/src/ holds frontend/src/profile/
    ["T-010", "T-015", "feature"],
    ["T-010", "T-014", "files"], // T-014 names no files
    ["T-010", "T-024", "files"], // Backend/Orders/ is backend/orders/ on a case-insensitive disk
    ...["T-020", "T-021", "T-022", "T-023"].map((t) => ["T-012", t, "files"]), // not plain paths: overlap everything
  ]) {
    const plan = planOf(f, [a, b]);
    assert.ok(!together(plan, a, b), `${a} and ${b} must not share a round (${why})`);
    assert.equal([...plan.rounds.flat(), ...plan.blocked.map((x) => x.id)].sort().join(), [a, b].sort().join(), "every task is planned or waiting");
    const apart = plan.apart.find((p) => [p.a, p.b].sort().join() === [a, b].sort().join());
    assert.ok(apart && apart.why.includes(why), `the reason names ${why}: ${JSON.stringify(plan.apart)}`);
  }
  // A dependency is always in a later round.
  const plan = planOf(f, ["T-016", "T-011", "T-010"]);
  assert.deepEqual(plan.rounds, [["T-010"], ["T-011"], ["T-016"]]);
  // A task whose dependency is neither in the list nor done waits, and says for what.
  const waiting = planOf(f, ["T-011", "T-012"]);
  assert.deepEqual(waiting.rounds, [["T-012"]]);
  assert.deepEqual(waiting.blocked, [{ id: "T-011", waits: ["T-010"] }]);
  const f3 = fixture(undefined, { tasks: TASKS.replace("- [ ] T-010", "- [x] T-010") });
  assert.deepEqual(planOf(f3, ["T-011", "T-012"]).blocked, [], "a finished dependency does not hold it back");
  // Shared bookkeeping files (TASKS.md, CHANGELOG.md) do not count as overlap.
  const f2 = fixture();
  writeFileSync(path.join(f2.root, "TASKS.md"), TASKS.replace("files: backend/orders/", "files: backend/orders/, TASKS.md, CHANGELOG.md"));
  assert.ok(together(planOf(f2, ["T-010", "T-012"]), "T-010", "T-012"));
  // The text output says which run together and why the others wait.
  const text = f.run(["plan", "T-010", "T-011", "T-012"]);
  assert.equal(text.status, 0, text.stderr);
  assert.match(text.stdout, /T-010.*T-012|T-012.*T-010/);
  assert.match(text.stdout, /T-011/);
  assert.equal(f.run(["plan", "T-099"]).status, 1, "an unknown task fails");
});

const TERMINALS = {
  tmux: { env: { TMUX: "/tmp/tmux-501/default,1,0" } },
  herdr: { env: { HC_TERMINAL_ID: "t1", HC_TERMINAL_SOCKET: "/tmp/hc.sock" } },
  cmux: { env: { CMUX_WORKSPACE_ID: "ws-1", CMUX_SURFACE_ID: "sf-1", CMUX_SOCKET_PATH: "/tmp/cmux.sock" } },
};

// What the terminal was asked to run, as the argv claude gets; and whether the window stays after claude ends.
function launched(f, name, wt) {
  const calls = f.calls().filter((c) => c[0] !== "claude");
  if (name === "tmux") {
    const c = calls.find((x) => x[0] === "tmux");
    assert.deepEqual(c.slice(0, 5), ["tmux", "new-window", "-c", wt, "-n"]);
    const script = c.at(-1);
    return { argv: claudeArgvFromShell(f, script), keeps: /exec "\$\{SHELL:-\/bin\/sh\}"\s*$/.test(script), script, calls };
  }
  if (name === "herdr") {
    const run = calls.find((x) => x[0] === "herdr-core");
    assert.equal(run[1], "run");
    for (const flag of ["--bg", "--json", "--no-parent", "--outlive-parent", "--no-notify"]) assert.ok(run.includes(flag), flag);
    assert.equal(run[run.indexOf("--cwd") + 1], wt);
    const dash = run.indexOf("--");
    assert.deepEqual(calls.filter((x) => x[0] === "herdr-app").map((x) => x.slice(1)), [
      ["do", "pane.focus", "--terminal", "t1"],
      ["do", "terminal.keep", "--terminal", "t9", "--place", "right"],
    ]);
    const rm = run.slice(0, dash).includes("--rm");
    // The app drops a pane when its program ends: kept windows run claude in a shell that stays.
    if (run[dash + 1] === "/bin/sh") {
      assert.equal(run[dash + 2], "-c");
      const script = run[dash + 3];
      return { argv: claudeArgvFromShell(f, script), keeps: !rm && /exec "\$\{SHELL:-\/bin\/sh\}"\s*$/.test(script), script, calls };
    }
    assert.equal(path.basename(run[dash + 1]), "claude");
    return { argv: run.slice(dash + 2), keeps: !rm, calls };
  }
  const c = calls.find((x) => x[0] === "cmux");
  assert.equal(c[1], "new-workspace");
  assert.equal(c[c.indexOf("--cwd") + 1], wt);
  const script = c[c.indexOf("--command") + 1];
  assert.ok(Buffer.byteLength(script) < 1024, "text typed into a shell stays under 1,024 bytes");
  return { argv: claudeArgvFromShell(f, script), keeps: !/;\s*exit\s*$/.test(script), script, calls };
}

for (const [name, t] of Object.entries(TERMINALS)) {
  test(`criterion 2, 4, 5 (${name}): open makes the worktree and handoff, starts claude there, keeps the window`, () => {
    const f = fixture();
    const r = f.run(["open", "T-010"], t.env);
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const wt = path.join(f.base, "my app-T-010");
    assert.ok(existsSync(path.join(wt, "TASKS.md")), "worktree beside the project");
    assert.equal(spawnSync("git", ["branch", "--show-current"], { cwd: wt, env: f.env, encoding: "utf8" }).stdout.trim(), "feat/T-010-orders");
    // The approved plan moved with the task.
    assert.ok(existsSync(path.join(wt, "product/features/orders/progress.md")));
    assert.ok(!existsSync(path.join(f.root, "product/features/orders")), "the plan is moved, not copied");
    // Handoff: the task, the folder, the documents to read first.
    const handoff = readFileSync(path.join(wt, ".pmaster/handoff.md"), "utf8");
    assert.match(handoff, /T-010 \[backend\] Orders API/);
    assert.ok(handoff.includes(wt), "names the folder");
    for (const doc of ["AGENTS.md", "product/features/orders/intent.md", "product/features/orders/acceptance.json"]) assert.ok(handoff.includes(doc), doc);
    assert.match(handoff, /pmx-run/);
    assert.match(handoff, /\.pmaster\/session-result\.md/);
    const l = launched(f, name, wt);
    // Criterion 5: claude gets exactly one argument, the short prompt pointing at the handoff; no permission flags.
    assert.equal(l.argv.length, 1, `claude argv: ${JSON.stringify(l.argv)}`);
    assert.match(l.argv[0], /\.pmaster\/handoff\.md/);
    assert.ok(Buffer.byteLength(l.argv[0]) < 1024);
    assert.ok(!JSON.stringify(f.calls()).match(/dangerously|permission-mode|allowedTools|bypass/i));
    assert.equal(spawnSync("git", ["status", "--porcelain", "-uall"], { cwd: wt, env: f.env, encoding: "utf8" }).stdout
      .split("\n").filter((x) => x && !x.includes("product/features/orders")).join("\n"), "", "nothing else written in the worktree");
    assert.ok(!existsSync(path.join(wt, ".claude")), "no permission settings written");
    // Criterion 4: the default keeps the window after claude ends.
    assert.equal(l.keeps, true, `window must stay: ${l.script ?? JSON.stringify(l.calls)}`);
  });

  test(`criterion 4 (${name}): sessions.closeWhenDone true closes the window when claude ends`, () => {
    const f = fixture({ sessions: { closeWhenDone: true } });
    const r = f.run(["open", "T-010"], t.env);
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const l = launched(f, name, path.join(f.base, "my app-T-010"));
    assert.equal(l.keeps, false);
    assert.equal(l.argv.length, 1);
  });
}

test("criterion 3: with no known terminal, or sessions.newTerminal false, open prints the command to run", () => {
  for (const [config, env] of [[undefined, {}], [{ sessions: { newTerminal: false } }, TERMINALS.tmux.env]]) {
    const f = fixture(config);
    const r = f.run(["open", "T-012"], env);
    assert.equal(r.status, 0, r.stderr + r.stdout);
    assert.deepEqual(f.calls(), [], "no terminal is started");
    const wt = path.join(f.base, "my app-T-012");
    const line = r.stdout.split("\n").find((x) => x.includes("claude"));
    assert.ok(line, r.stdout);
    // The printed line runs as is: it goes to the worktree and hands claude the one prompt.
    const argv = claudeArgvFromShell(f, line.trim());
    assert.equal(argv.length, 1);
    assert.match(argv[0], /\.pmaster\/handoff\.md/);
    assert.ok(line.includes(wt.replace(/'/g, "")) || line.includes(`'${wt}'`));
  }
});

test("criterion 2: inside Herdr or cmux, a tmux session is the one that opens (innermost first)", () => {
  const f = fixture();
  assert.equal(f.run(["open", "T-010"], { ...TERMINALS.herdr.env, ...TERMINALS.cmux.env, ...TERMINALS.tmux.env }).status, 0);
  assert.deepEqual([...new Set(f.calls().map((c) => c[0]).filter((n) => n !== "claude"))], ["tmux"]);
  const g = fixture();
  assert.equal(g.run(["open", "T-010"], { ...TERMINALS.herdr.env, ...TERMINALS.cmux.env }).status, 0);
  assert.ok(g.calls().every((c) => c[0] !== "cmux"), "Herdr before cmux");
});

test("criterion 2: the handoff names the reference guides of the project's stack", () => {
  const f = fixture({ stack: { backend: "spring-boot" } }, { files: { "docs/reference-code/backend/spring-boot/guide.md": "# guide\n" } });
  assert.equal(f.run(["open", "T-010"]).status, 0);
  assert.match(readFileSync(path.join(f.base, "my app-T-010", ".pmaster/handoff.md"), "utf8"), /docs\/reference-code\/backend\/spring-boot\//);
});

test("results: commit commands from every opened session, gathered in one place", () => {
  const f = fixture();
  assert.equal(f.run(["open", "T-010"]).status, 0);
  assert.equal(f.run(["open", "T-012"]).status, 0);
  writeFileSync(path.join(f.base, "my app-T-010", ".pmaster", "session-result.md"), "git commit -m 'feat(be): orders API'\n");
  const r = f.run(["results"]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /T-010[\s\S]*feat\(be\): orders API/);
  assert.match(r.stdout, /T-012[\s\S]*(in progress|not finished)/i);
  // Only the tasks asked for; a removed worktree (merged and cleaned up) is left out.
  assert.doesNotMatch(f.run(["results", "T-010"]).stdout, /T-012/);
  f.git("worktree", "remove", "--force", path.join(f.base, "my app-T-012"));
  assert.doesNotMatch(f.run(["results"]).stdout, /T-012/);
});

test("criterion 4: the schema accepts the sessions block and rejects unknown keys in it", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "pmx-sessions-config-"));
  const check = (cfg) => {
    const p = path.join(dir, `${Math.random()}.json`);
    writeFileSync(p, JSON.stringify(cfg));
    return spawnSync(process.execPath, [path.join(repo, "scripts", "check-config.mjs"), p], { encoding: "utf8" }).status;
  };
  assert.equal(check({ sessions: { newTerminal: false, closeWhenDone: true } }), 0);
  assert.equal(check({ sessions: { closeOnExit: true } }), 1);
  assert.equal(check({ sessions: { newTerminal: "yes" } }), 1);
});

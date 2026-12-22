// Makes the comparison project for one guide and runs the request in it. Manual: it spends subscription usage.
// node run.mjs make <now|short|docs> <guide commit> <folder>     a new project with those guides and the start code, committed
// node run.mjs ask <folder> <id> [--model <name>]                 claude -p with the request; writes runs/<id>.diff and runs/<id>.json
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const here = import.meta.dirname;
const repo = path.resolve(here, "../../../..");
const [cmd, ...a] = process.argv.slice(2);
const sha = (t) => createHash("sha256").update(t).digest("hex");
const must = (r, what) => { if (r.status !== 0) { console.error(what, r.stdout, r.stderr); process.exit(1); } return r.stdout; };
const git = (cwd, ...args) => spawnSync("git", args, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const START = readFileSync(path.join(here, "start.json"), "utf8");
const REQUEST = readFileSync(path.join(here, "request.md"), "utf8");
const MINUTES = 60;

if (cmd === "make") {
  const [arm, commit, out] = a;
  const src = path.join(mkdtempSync(path.join(os.tmpdir(), "cmp-")), "pmaster");
  must(git(repo, "worktree", "add", "-q", "--detach", src, commit), "worktree");
  try {
    const answers = path.join(path.dirname(src), "answers.json");
    writeFileSync(answers, JSON.stringify({ name: "shop", githubOwner: "o", docsLanguage: "ko", gitMode: "fast", backend: "spring-boot", kotlinPackage: "com.example.shop", frontend: "none", design: "none", infra: "none" }));
    must(spawnSync(path.join(src, "scripts/pmx-init"), ["--answers", answers, "--out", out], { encoding: "utf8" }), "pmx-init");
  } finally { git(repo, "worktree", "remove", "--force", src); }
  for (const [f, t] of Object.entries(JSON.parse(START))) { mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); writeFileSync(path.join(out, f), t); }
  if (arm === "short") {
    const f = path.join(out, ".claude/skills/be-feat/SKILL.md"), t = readFileSync(f, "utf8"), mark = "\n4. **API contract.**";
    if (t.split(mark).length !== 2) throw new Error("be-feat has no step 4 to put the questions before");
    writeFileSync(f, t.replace(mark, () => "\n" + readFileSync(path.join(here, "short.md"), "utf8").trimEnd() + mark));
  }
  git(out, "config", "core.hooksPath", "/dev/null");
  git(out, "add", "-A");
  must(git(out, "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", "start"), "commit");
  console.log(out);
}

if (cmd === "ask") {
  const dir = realpathSync(a[0]), id = a[1], model = a.includes("--model") ? a[a.indexOf("--model") + 1] : "claude-opus-5-6";
  const options = ["--model", model, "--setting-sources", "project", "--strict-mcp-config", "--permission-mode", "acceptEdits", "--allowedTools",
    "Bash(./gradlew:*)", "Bash(cd backend && ./gradlew:*)", "Bash(ls:*)", "Bash(git status:*)", "Bash(git diff:*)", "--output-format", "stream-json", "--verbose"];
  // Only what a build and the sign-in need: no keys of the person's shell reach the run.
  const keep = ["PATH", "HOME", "USER", "LOGNAME", "SHELL", "LANG", "LC_ALL", "TMPDIR", "JAVA_HOME"];
  const env = { ...Object.fromEntries(keep.filter((k) => process.env[k]).map((k) => [k, process.env[k]])), CLAUDE_CODE_DISABLE_AUTO_MEMORY: "1" };
  const started = Date.now();
  const child = spawn("claude", ["-p", REQUEST, ...options], { cwd: dir, env, stdio: ["ignore", "pipe", "pipe"] });
  const timer = setTimeout(() => child.kill("SIGTERM"), MINUTES * 60_000);
  let text = "", err = "";
  child.stdout.on("data", (d) => { text += d; });
  child.stderr.on("data", (d) => { err += d; });
  const code = await new Promise((r) => child.on("close", r));
  clearTimeout(timer);
  const logs = path.join(path.dirname(dir), id + ".jsonl");
  writeFileSync(logs, text);
  const events = text.split("\n").flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const init = events.find((e) => e.type === "system" && e.subtype === "init") ?? {};
  const end = events.findLast((e) => e.type === "result") ?? {};
  const uses = events.flatMap((e) => (e.type === "assistant" ? e.message?.content ?? [] : [])).filter((c) => c.type === "tool_use");
  const rel = (f) => { const p = path.resolve(dir, f); return p.startsWith(dir + path.sep) ? path.relative(dir, p) : "OUTSIDE " + path.basename(p); };
  const files = [...new Set(uses.filter((u) => u.name === "Read").map((u) => rel(u.input.file_path)))];
  const read = files.filter((f) => /\.md$/.test(f) && !f.startsWith("OUTSIDE") && existsSync(path.join(dir, f))).map((f) => ({ file: f, bytes: statSync(path.join(dir, f)).size }));
  git(dir, "add", "-A", "-N", ".");
  mkdirSync(path.join(here, "runs"), { recursive: true });
  writeFileSync(path.join(here, "runs", id + ".diff"), git(dir, "diff", "HEAD", "--", ".", ":!.pmaster").stdout);
  const out = { id, model: init.model ?? model, cli: init.claude_code_version ?? "unknown", options: options.join(" "), requestSha: sha(REQUEST), startSha: sha(START), minutes: Math.round((Date.now() - started) / 6000) / 10,
    exit: code, end: end.subtype ?? "none", turns: end.num_turns ?? null, cost: end.total_cost_usd ?? null, usage: end.usage ?? null, denied: (end.permission_denials ?? []).map((d) => d.tool_name + " " + JSON.stringify(d.tool_input).slice(0, 160)),
    outside: files.filter((f) => f.startsWith("OUTSIDE")), read, code: "runs/" + id + ".diff" };
  writeFileSync(path.join(here, "runs", id + ".json"), JSON.stringify(out, null, 2) + "\n");
  console.log(JSON.stringify({ ...out, usage: undefined, options: undefined, read: read.map((r) => r.file), stderr: err.slice(0, 500), log: logs }, null, 1));
}

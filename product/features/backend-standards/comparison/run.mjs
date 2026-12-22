// Makes the comparison project for one guide and runs the request in it. Manual: it spends subscription usage.
// node run.mjs make <now|short|docs> <guide commit> <folder>     a new project with those guides and the start code, committed
// node run.mjs ask <folder> <id> [--model <name>]                 claude -p with the request; writes runs/<id>.diff and runs/<id>.json
// node run.mjs reads <folder> <id>                                counts the guides read again, from what the tools really showed
// node run.mjs blind <id> <out file>                              what the grader gets: backend/src only, guide names masked
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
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
const EXCEPTION = "Exception: a flow that calls another service over the network (a payment, a message) has no class-level `@Transactional`. Give each database step its own short transaction and make the call between them, never inside one.";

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
    // The exception for outside calls ships whichever guide wins, so the ten questions get it too (without the link).
    const ref = "docs/reference-code/backend/spring-boot/application/[CONTEXT]_guidelines";
    const rule = "with a class-level `@Transactional`.", refRule = "`XxxWriteService` and put a class-level `@Transactional` on it.";
    for (const [g, r] of [["backend/AGENTS.md", rule], [ref + ".md", refRule]]) {
      const was = readFileSync(path.join(out, g), "utf8");
      if (was.split(r).length !== 2) throw new Error(g + ": the rule for write services is not there once");
      writeFileSync(path.join(out, g), was.replace(r, () => r + " " + EXCEPTION));
    }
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
  // One copy of the CLI for every run: an update between two runs would change the conditions.
  // The macOS app is copied whole: its signature does not hold for the binary alone.
  const app = path.join(path.dirname(path.dirname(dir)), "claude.app"), bin = path.join(app, "Contents/MacOS/claude");
  if (!existsSync(bin)) cpSync(path.resolve(realpathSync(process.env.PATH.split(":").map((p) => path.join(p, "claude")).find((p) => existsSync(p))), "../../.."), app, { recursive: true, verbatimSymlinks: true });
  env.DISABLE_AUTOUPDATER = "1";
  const started = Date.now();
  const child = spawn(bin, ["-p", REQUEST, ...options], { cwd: dir, env, stdio: ["ignore", "pipe", "pipe"] });
  const timer = setTimeout(() => child.kill("SIGTERM"), MINUTES * 60_000);
  let text = "", err = "";
  child.stdout.on("data", (d) => { text += d; });
  child.stderr.on("data", (d) => { err += d; });
  const code = await new Promise((r) => child.on("close", r));
  clearTimeout(timer);
  // Tests run again here, so the grade does not rest on what the run says about itself.
  const t = spawnSync("./gradlew", ["test", "--no-daemon", "--rerun-tasks", "-q"], { cwd: path.join(dir, "backend"), env, encoding: "utf8", timeout: 15 * 60_000, maxBuffer: 64 * 1024 * 1024 });
  const tests = t.status === 0 ? "pass" : /Compilation error|^e: /m.test(t.stdout + t.stderr) ? "does not compile" : "fail";
  const logs = path.join(path.dirname(dir), id + ".jsonl");
  writeFileSync(logs, text);
  const events = text.split("\n").flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const init = events.find((e) => e.type === "system" && e.subtype === "init") ?? {};
  const end = events.findLast((e) => e.type === "result") ?? {};
  const uses = events.flatMap((e) => (e.type === "assistant" ? e.message?.content ?? [] : [])).filter((c) => c.type === "tool_use");
  const rel = (f) => { const p = path.resolve(dir, f); return p.startsWith(dir + path.sep) ? path.relative(dir, p) : "OUTSIDE " + path.basename(p); };
  // Guides read with cat, sed, head or tail count too; a refused command read nothing.
  const refused = new Set((end.permission_denials ?? []).map((d) => d.tool_use_id));
  const shown = uses.filter((u) => u.name === "Bash" && !refused.has(u.id) && /\b(cat|sed|head|tail)\b/.test(u.input.command))
    .flatMap((u) => u.input.command.match(/[^\s"';|&()]+\.md\b/g) ?? []);
  const files = [...new Set([...uses.filter((u) => u.name === "Read").map((u) => u.input.file_path), ...shown].map(rel))];
  const read = files.filter((f) => /\.md$/.test(f) && !f.startsWith("OUTSIDE") && existsSync(path.join(dir, f))).map((f) => ({ file: f, bytes: statSync(path.join(dir, f)).size }));
  git(dir, "add", "-A", "-N", ".");
  mkdirSync(path.join(here, "runs"), { recursive: true });
  writeFileSync(path.join(here, "runs", id + ".diff"), git(dir, "diff", "HEAD", "--", ".", ":!.pmaster").stdout);
  const out = { id, model: init.model ?? model, cli: init.claude_code_version ?? "unknown", options: options.join(" "), requestSha: sha(REQUEST), startSha: sha(START), minutes: Math.round((Date.now() - started) / 6000) / 10,
    exit: code, end: end.subtype ?? "none", tests, turns: end.num_turns ?? null, cost: end.total_cost_usd ?? null, usage: end.usage ?? null, denied: (end.permission_denials ?? []).map((d) => d.tool_name + " " + JSON.stringify(d.tool_input).slice(0, 160)),
    outside: files.filter((f) => f.startsWith("OUTSIDE")), read, code: "runs/" + id + ".diff" };
  writeFileSync(path.join(here, "runs", id + ".json"), JSON.stringify(out, null, 2) + "\n");
  console.log(JSON.stringify({ ...out, usage: undefined, options: undefined, read: read.map((r) => r.file), stderr: err.slice(0, 500), log: logs }, null, 1));
}

if (cmd === "blind") {
  const [id, out] = a;
  const parts = readFileSync(path.join(here, "runs", id + ".diff"), "utf8").split(/^(?=diff --git )/m).filter((p) => /^diff --git a\/backend\/src\//.test(p));
  writeFileSync(out, parts.join("").replace(/docs\/standards\S*|standards?\/backend\S*|\bbe-feat\b|(concurrency|external-calls|access-and-errors)(\.ko)?\.md/g, "[masked]"));
}

// A guide counts as read when most of its long lines were in a tool result, whatever command showed it (Read, cat, find | xargs tail).
if (cmd === "reads") {
  const dir = realpathSync(a[0]), id = a[1], f = path.join(here, "runs", id + ".json");
  const events = readFileSync(path.join(path.dirname(dir), id + ".jsonl"), "utf8").split("\n").flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  const texts = events.flatMap((e) => (e.type === "user" && Array.isArray(e.message?.content) ? e.message.content : [])).filter((c) => c.type === "tool_result")
    .flatMap((c) => (typeof c.content === "string" ? [c.content] : (c.content ?? []).map((x) => x.text ?? ""))).join("\n");
  const guides = git(dir, "ls-tree", "-r", "--name-only", "-z", "HEAD").stdout.split("\0").filter((g) => /\.md$/.test(g));
  const read = guides.map((g) => {
    const text = git(dir, "show", "HEAD:" + g).stdout, long = text.split("\n").filter((l) => l.trim().length >= 40);
    return { file: g, bytes: Buffer.byteLength(text), seen: long.length ? long.filter((l) => texts.includes(l.trim())).length / long.length : 0 };
  }).filter((g) => g.seen > 0.5).map(({ file, bytes }) => ({ file, bytes }));
  const out = JSON.parse(readFileSync(f, "utf8"));
  writeFileSync(f, JSON.stringify({ ...out, read }, null, 2) + "\n");
  console.log(id, read.reduce((s, r) => s + r.bytes, 0), read.map((r) => r.file).join(" "));
}

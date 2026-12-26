// cross-review: one test group per success criterion of the cross-review intent (off by default, opinions, failures, secrets).
// No real network or keys: a loopback server answers like an OpenAI-compatible API and a fake codex sits first on PATH.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { normalize } from "../lib/install/answers.mjs";
import { planFiles, workflowConfig } from "../lib/install/install.mjs";
import { saveSetup, setCrossReview, setEnvKey } from "../lib/pmx-config.mjs";
import { tempDir } from "./temp-dir.mjs";

// A session of autonomous work has these: the codex answer would then be read from its run.
for (const k of Object.keys(process.env)) if (k.startsWith("PMX_AUTO_")) delete process.env[k];

const repo = path.join(import.meta.dirname, "..", "..");
const script = path.join(repo, "scripts", "cross-review");
const gitleaksPath = spawnSync("sh", ["-c", "command -v gitleaks"], { encoding: "utf8" }).stdout.trim();
const hasGitleaks = gitleaksPath !== "";
const skip = !hasGitleaks && !process.env.CI ? "gitleaks not installed (run scripts/doctor)" : false;
const KEY = `sk-test-${randomBytes(12).toString("hex")}`;
// A GitHub-token-shaped value made at run time, so no secret sits in this file.
const fakeToken = () => `ghp_${randomBytes(18).toString("hex")}`;

function project(config, files = {}) {
  const dir = tempDir("cross-review-");
  const g = (...a) => spawnSync("git", a, { cwd: dir, encoding: "utf8" });
  g("init", "-q", "-b", "main");
  const all = {
    ".gitignore": "/.env\n",
    "workflow.config.json": JSON.stringify(config, null, 2),
    "product/features/demo/intent.md": "# demo intent\n\nSave a note.\n",
    "product/features/demo/acceptance.json": '{"items":[]}\n',
    "src/app.js": "export const a = 1;\n",
    ...files,
  };
  for (const [p, t] of Object.entries(all)) {
    mkdirSync(path.dirname(path.join(dir, p)), { recursive: true });
    writeFileSync(path.join(dir, p), t);
  }
  g("add", "-A");
  g("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "init");
  return dir;
}

// Loopback server; behave(body) returns { status, text } per request. Records each request.
async function server(behave) {
  const requests = [];
  const s = http.createServer((req, res) => {
    let body = "";
    req.on("data", (d) => { body += d; });
    req.on("end", async () => {
      const parsed = JSON.parse(body || "{}");
      requests.push({ url: req.url, auth: req.headers.authorization, body: parsed, raw: body });
      const r = await behave(parsed, req);
      if (r === "hang") return;
      res.writeHead(r.status ?? 200, { "content-type": "application/json" });
      res.end(r.status && r.status !== 200 ? r.text : JSON.stringify({ choices: [{ message: { content: r.text } }] }));
    });
  });
  await new Promise((r) => s.listen(0, "127.0.0.1", r));
  return { url: `http://127.0.0.1:${s.address().port}`, requests, close: () => { s.closeAllConnections(); s.close(); } };
}

function fakeCodex(answer = "codex says: missing error case") {
  const bin = tempDir("fake-codex-");
  const mark = path.join(bin, "called");
  writeFileSync(path.join(bin, "codex"), `#!/bin/sh\ntouch "${mark}"\nout=""\nwhile [ $# -gt 0 ]; do [ "$1" = "-o" ] && out="$2"; shift; done\ncat > "${bin}/prompt"\nprintf '%s\\n' "${answer}" > "$out"\n`);
  chmodSync(path.join(bin, "codex"), 0o755);
  return { bin, mark, prompt: path.join(bin, "prompt") };
}

// A PATH with only these tools and the system's, through links: the folders they are installed in may hold others too
// (a real codex, gitleaks).
function pathWith(tools) {
  const bin = tempDir("only-tools-");
  for (const [name, file] of Object.entries(tools)) symlinkSync(file, path.join(bin, name));
  return `${bin}:/usr/bin:/bin`;
}

function run(dir, args, env = {}) {
  return new Promise((resolve) => {
    const child = spawn(script, args, { cwd: dir, env: { ...process.env, GEMINI_API_KEY: "", OPENROUTER_API_KEY: "", GROQ_API_KEY: "", ...env } });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => { out += d; });
    child.stderr.on("data", (d) => { err += d; });
    child.on("close", (code) => resolve({ code, out, err }));
  });
}

const local = (name, url, extra = {}) => ({ name, provider: "openai-compatible", model: `${name}-model`, baseUrl: url, keyEnv: "LOCAL_API_KEY", ...extra });

// Criterion 1: the default sends nothing.
test("criterion 1: off (no block, or enabled false with reviewers set) makes no request and starts no codex", async () => {
  const srv = await server(() => ({ text: "should not be called" }));
  const cx = fakeCodex();
  try {
    const reviewers = [local("a", srv.url), { name: "codex", provider: "codex" }];
    for (const config of [{}, { crossReview: { enabled: false, reviewers } }]) {
      const dir = project(config, { ".env": `LOCAL_API_KEY=${KEY}\n` });
      writeFileSync(path.join(dir, "src/app.js"), "export const a = 2;\n");
      for (const args of [["plan", "demo"], ["code", "demo"]]) {
        const r = await run(dir, args, { PATH: `${cx.bin}:${process.env.PATH}` });
        assert.equal(r.code, 0, r.err);
        assert.match(r.out, /cross review: off/);
      }
      assert.equal(existsSync(path.join(dir, "product/features/demo/cross-review.md")), false);
    }
    assert.equal(srv.requests.length, 0);
    assert.equal(existsSync(cx.mark), false);
  } finally {
    srv.close();
  }
});

test("criterion 1: a new project from pmx-init has cross review off, and pmaster itself too", () => {
  const raw = JSON.parse(readFileSync(path.join(repo, "scripts/test/fixtures/pmx-init/default.answers.json"), "utf8"));
  const files = planFiles(normalize(raw).answers);
  const config = JSON.parse(files.get("workflow.config.json").data.toString("utf8"));
  assert.deepEqual(config.crossReview, { enabled: false, reviewers: [] });
  assert.equal(JSON.parse(readFileSync(path.join(repo, "workflow.config.json"), "utf8")).crossReview?.enabled, false);
  for (const s of ["scripts/cross-review", "scripts/pmx-config", "scripts/lib/cross-review.mjs", "scripts/lib/pmx-config.mjs"]) assert.ok(files.has(s), `${s} is copied`);
  assert.equal(files.get("scripts/cross-review").mode, 0o755);
  assert.equal(files.get("scripts/pmx-config").mode, 0o755);
});

// Criterion 2: the chosen reviewers' opinions, independently, and a place for the leader's decisions.
test("criterion 2: each chosen reviewer gives an opinion without seeing the others; the report has the leader decision table", { skip }, async () => {
  const srv = await server((body) => ({ text: body.model === "a-model" ? "A: acceptance has no items" : "B: intent lacks an error case" }));
  const cx = fakeCodex();
  try {
    const dir = project({ docsLanguage: "ko", crossReview: { enabled: true, reviewers: [local("a", srv.url), local("b", srv.url), { name: "codex", provider: "codex" }] } }, { ".env": `LOCAL_API_KEY=${KEY}\n` });
    const r = await run(dir, ["plan", "demo"], { PATH: `${cx.bin}:${process.env.PATH}` });
    assert.equal(r.code, 0, r.err);
    assert.equal(srv.requests.length, 2);
    for (const q of srv.requests) {
      const prompt = q.body.messages.map((m) => m.content).join("\n");
      assert.match(prompt, /Save a note/);
      assert.match(prompt, /Korean/);
      assert.doesNotMatch(prompt, /A: acceptance|B: intent|codex says/);
      assert.equal(q.url, "/chat/completions");
    }
    assert.doesNotMatch(readFileSync(cx.prompt, "utf8"), /A: acceptance|B: intent/);
    const saved = readFileSync(path.join(dir, "product/features/demo/cross-review.md"), "utf8");
    for (const t of [r.out, saved]) {
      assert.match(t, /#### a \(a-model\)\n\nA: acceptance has no items/);
      assert.match(t, /#### b \(b-model\)\n\nB: intent lacks an error case/);
      assert.match(t, /#### codex\n\ncodex says: missing error case/);
      assert.match(t, /### Leader decision[\s\S]*No majority vote[\s\S]*\| Point \(reviewer\) \| Decision \| Reason \|/);
    }
  } finally {
    srv.close();
  }
});

test("criterion 2: code review sends the change against mergeInto and new files, and only to configured reviewers", { skip }, async () => {
  const srv = await server(() => ({ text: "looks fine" }));
  try {
    const dir = project({ git: { mode: "fast", mergeInto: "main", needPR: false, autoCommit: false, autoPush: false }, crossReview: { enabled: true, reviewers: [local("a", srv.url)] } }, { ".env": `LOCAL_API_KEY=${KEY}\n` });
    writeFileSync(path.join(dir, "src/app.js"), "export const a = 42;\n");
    writeFileSync(path.join(dir, "src/new.js"), "export const fresh = true;\n");
    const r = await run(dir, ["code"]);
    assert.equal(r.code, 0, r.err);
    assert.equal(srv.requests.length, 1);
    const prompt = srv.requests[0].body.messages[0].content;
    assert.match(prompt, /a = 42/);
    assert.match(prompt, /new file src\/new\.js[\s\S]*fresh = true/);
    assert.doesNotMatch(prompt, new RegExp(KEY));
  } finally {
    srv.close();
  }
});

// Criterion 3: a failing reviewer is left out and named; the rest go on.
test("criterion 3: rate limit, timeout, missing key, bad config and missing codex are left out and named; exit 0", { skip }, async () => {
  const srv = await server((body) => {
    if (body.model === "limited-model") return { status: 429, text: '{"error":"rate limit"}' };
    if (body.model === "slow-model") return "hang";
    return { text: "good opinion" };
  });
  try {
    const reviewers = [
      local("good", srv.url),
      local("limited", srv.url),
      local("nokey", srv.url, { keyEnv: "MISSING_API_KEY" }),
      { name: "broken", provider: "gemini" },
      { name: "codex", provider: "codex" },
    ];
    const dir = project({ crossReview: { enabled: true, reviewers } }, { ".env": `LOCAL_API_KEY=${KEY}\n` });
    const r = await run(dir, ["plan", "demo"], { PATH: pathWith({ node: process.execPath, gitleaks: gitleaksPath }) });
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /#### good \(good-model\)\n\ngood opinion/);
    assert.match(r.out, /### Left out/);
    assert.match(r.out, /- limited: HTTP 429/);
    assert.match(r.out, /- nokey: no API key: set MISSING_API_KEY/);
    assert.match(r.out, /- broken: bad config: model is required/);
    assert.match(r.out, /- codex: codex CLI not installed/);
    assert.match(r.out, /cross review: left out limited, nokey, broken, codex/);
  } finally {
    srv.close();
  }
});

// Tests of this file in a process of their own, as TAP: a skipped one is "ok ... # SKIP".
function innerTests(pattern, vars) {
  const env = { ...process.env, ...vars };
  delete env.NODE_TEST_CONTEXT; // else the inner node --test runs nothing
  return spawnSync(process.execPath, ["--test", "--test-reporter=tap", "--test-name-pattern", pattern, import.meta.filename], { encoding: "utf8", timeout: 120_000, env });
}

// Homebrew puts codex in the same folder as gitleaks: the test above must not reach it (network, usage limit).
test("real-codex-not-called: the missing codex test passes with a codex installed beside gitleaks and never calls it", { skip }, () => {
  const cx = fakeCodex();
  symlinkSync(gitleaksPath, path.join(cx.bin, "gitleaks"));
  const r = innerTests("^criterion 3: rate limit", { PATH: `${cx.bin}:${process.env.PATH}` });
  assert.equal(existsSync(cx.mark), false, "the installed codex was called");
  assert.match(r.stdout, /^ok \d+ - criterion 3: rate limit[^#\n]*$/m, `it did not run: ${r.stdout}`);
  assert.equal(r.status, 0, r.stdout);
});

// The folder node is installed in may hold both too (an npm prefix, /usr/local/bin).
test("node-folder-unseen: the missing codex and missing gitleaks tests pass with both installed beside node", () => {
  const cx = fakeCodex();
  symlinkSync(process.execPath, path.join(cx.bin, "node"));
  writeFileSync(path.join(cx.bin, "gitleaks"), "#!/bin/sh\ncat > /dev/null\n");
  chmodSync(path.join(cx.bin, "gitleaks"), 0o755);
  // Node resolves links in process.execPath, so the inner test is told that it runs from this folder.
  const preload = path.join(cx.bin, "node-folder.mjs");
  writeFileSync(preload, `process.execPath = ${JSON.stringify(path.join(cx.bin, "node"))};\n`);
  const r = innerTests("^criterion 3: rate limit|^criterion 4: without", { PATH: `${cx.bin}:${process.env.PATH}`, NODE_OPTIONS: `--import=${preload}` });
  assert.equal(existsSync(cx.mark), false, "the codex beside node was called");
  assert.match(r.stdout, /^ok \d+ - criterion 3: rate limit[^#\n]*$/m, r.stdout);
  assert.match(r.stdout, /^ok \d+ - criterion 4: without[^#\n]*$/m, r.stdout);
  assert.equal(r.status, 0, r.stdout);
});

// Alone, so a slow machine cannot push the answering reviewer past the short limit too.
test("criterion 3: a reviewer that never answers is left out after the time limit", { skip }, async () => {
  const srv = await server((body) => (body.model === "slow-model" ? "hang" : { text: "fast opinion" }));
  try {
    const dir = project({ crossReview: { enabled: true, reviewers: [local("slow", srv.url)] } }, { ".env": `LOCAL_API_KEY=${KEY}\n` });
    const r = await run(dir, ["plan", "demo"], { CROSS_REVIEW_TIMEOUT_MS: "1000" });
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /- slow: timed out after 1000 ms/);
  } finally {
    srv.close();
  }
});

test("criterion 3: when every reviewer fails the run still ends 0 and says so", { skip }, async () => {
  const srv = await server(() => ({ status: 500, text: "down" }));
  try {
    const dir = project({ crossReview: { enabled: true, reviewers: [local("a", srv.url)] } }, { ".env": `LOCAL_API_KEY=${KEY}\n` });
    const r = await run(dir, ["plan", "demo"]);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /No reviewer answered/);
    assert.match(r.out, /- a: HTTP 500/);
  } finally {
    srv.close();
  }
});

// Criterion 4: keys stay out of git and the conversation; the material is scanned before anything is sent.
test("criterion 4: a secret in the material sends nothing (gitleaks, and the configured key value itself)", { skip }, async () => {
  const srv = await server(() => ({ text: "x" }));
  try {
    const reviewers = [local("a", srv.url)];
    const dir = project({ crossReview: { enabled: true, reviewers } }, { ".env": `LOCAL_API_KEY=${KEY}\n` });
    writeFileSync(path.join(dir, "src/app.js"), `export const token = "${fakeToken()}";\n`);
    const r = await run(dir, ["code"]);
    assert.equal(r.code, 1);
    assert.match(r.err, /nothing was sent: gitleaks found a secret/);
    writeFileSync(path.join(dir, "src/app.js"), `// ${KEY}\n`);
    const r2 = await run(dir, ["code"]);
    assert.equal(r2.code, 1);
    assert.match(r2.err, /nothing was sent: the material contains the value of LOCAL_API_KEY/);
    assert.doesNotMatch(r2.err + r2.out, new RegExp(KEY));
    assert.equal(srv.requests.length, 0);
    assert.equal(existsSync(path.join(dir, "product/features/demo/cross-review.md")), false);
  } finally {
    srv.close();
  }
});

test("criterion 4: without gitleaks nothing is sent (fails closed)", async () => {
  const srv = await server(() => ({ text: "x" }));
  try {
    const dir = project({ crossReview: { enabled: true, reviewers: [local("a", srv.url)] } }, { ".env": `LOCAL_API_KEY=${KEY}\n` });
    const r = await run(dir, ["plan", "demo"], { PATH: pathWith({ node: process.execPath }) });
    assert.equal(r.code, 1);
    assert.match(r.err, /gitleaks not found/);
    assert.equal(srv.requests.length, 0);
  } finally {
    srv.close();
  }
});

test("criterion 4: the key goes only in the Authorization header and is masked even when a provider echoes it", { skip }, async () => {
  const srv = await server((_, req) => ({ status: 401, text: `invalid key ${req.headers.authorization}` }));
  try {
    const dir = project({ crossReview: { enabled: true, reviewers: [local("a", srv.url)] } }, { ".env": `LOCAL_API_KEY=${KEY}\n` });
    const r = await run(dir, ["plan", "demo"]);
    assert.equal(srv.requests[0].auth, `Bearer ${KEY}`);
    assert.doesNotMatch(srv.requests[0].raw + srv.requests[0].url, new RegExp(KEY));
    assert.match(r.out, /- a: HTTP 401: invalid key Bearer \*\*\*/);
    const saved = readFileSync(path.join(dir, "product/features/demo/cross-review.md"), "utf8");
    assert.doesNotMatch(r.out + r.err + saved, new RegExp(KEY));
  } finally {
    srv.close();
  }
});

test("criterion 4: a worktree without .env reads the main checkout's .env; keys never go in workflow.config.json", { skip }, async () => {
  const srv = await server(() => ({ text: "ok" }));
  try {
    const main = project({ crossReview: { enabled: true, reviewers: [local("a", srv.url)] } }, { ".env": `LOCAL_API_KEY=${KEY}\n` });
    const wt = path.join(tempDir("cross-review-wt-"), "wt");
    spawnSync("git", ["worktree", "add", "-q", "--detach", wt, "HEAD"], { cwd: main });
    assert.equal(existsSync(path.join(wt, ".env")), false);
    const r = await run(wt, ["plan", "demo"]);
    assert.equal(r.code, 0, r.err);
    assert.equal(srv.requests[0].auth, `Bearer ${KEY}`);
    assert.doesNotMatch(readFileSync(path.join(main, "workflow.config.json"), "utf8"), new RegExp(KEY));
  } finally {
    srv.close();
  }
});

test("criterion 4: pmx-config refuses without a terminal and changes nothing", () => {
  const dir = project({ crossReview: { enabled: false, reviewers: [] } });
  const before = readFileSync(path.join(dir, "workflow.config.json"), "utf8");
  const r = spawnSync(path.join(repo, "scripts", "pmx-config"), ["cross-review"], { cwd: dir, encoding: "utf8", input: "y\n" });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /run it yourself in a terminal/);
  assert.equal(readFileSync(path.join(dir, "workflow.config.json"), "utf8"), before);
  assert.equal(existsSync(path.join(dir, ".env")), false);
});

test("criterion 4: keys are written only to a gitignored .env, keep other lines, and never join a line without a final newline", () => {
  const dir = project({});
  writeFileSync(path.join(dir, ".env"), "DATABASE_URL=x\nGROQ_API_KEY=old");
  setEnvKey(dir, "GEMINI_API_KEY", KEY);
  setEnvKey(dir, "GROQ_API_KEY", "new-value");
  assert.equal(readFileSync(path.join(dir, ".env"), "utf8"), `DATABASE_URL=x\nGEMINI_API_KEY=${KEY}\nGROQ_API_KEY=new-value\n`);
  writeFileSync(path.join(dir, ".env"), "GROQ_API_KEY=a\nX=1\nGROQ_API_KEY=b\n");
  setEnvKey(dir, "GROQ_API_KEY", "c");
  assert.equal(readFileSync(path.join(dir, ".env"), "utf8"), "X=1\nGROQ_API_KEY=c\n");
  assert.equal(statSync(path.join(dir, ".env")).mode & 0o777, 0o600);
  const g = spawnSync("git", ["status", "--porcelain"], { cwd: dir, encoding: "utf8" }).stdout;
  assert.doesNotMatch(g, /\.env/);
  const open = project({}, { ".gitignore": "" });
  assert.throws(() => setEnvKey(open, "GEMINI_API_KEY", KEY), /not ignored by git/);
  assert.equal(existsSync(path.join(open, ".env")), false);
});

test("pmx-config: only the crossReview block of workflow.config.json changes", () => {
  const dir = tempDir("cross-review-cfg-");
  const file = path.join(dir, "workflow.config.json");
  const text = readFileSync(path.join(repo, "workflow.config.json"), "utf8");
  writeFileSync(file, text);
  const block = { enabled: true, reviewers: [{ name: "gemini", provider: "gemini", model: "m" }] };
  setCrossReview(file, block);
  const after = readFileSync(file, "utf8");
  assert.deepEqual(JSON.parse(after), { ...JSON.parse(text), crossReview: block });
  assert.deepEqual(after.split("\n").filter((l) => !l.includes("crossReview")), text.split("\n").filter((l) => !l.includes("crossReview")));
  const bare = path.join(dir, "bare.json");
  writeFileSync(bare, '{\n  "maxIterations": 3\n}\n');
  setCrossReview(bare, { enabled: false, reviewers: [] });
  assert.deepEqual(JSON.parse(readFileSync(bare, "utf8")), { maxIterations: 3, crossReview: { enabled: false, reviewers: [] } });
});

test("config schema: crossReview accepts the documented shape and refuses unknown keys and plain-http remote URLs", () => {
  const check = (config) => {
    const dir = tempDir("cross-review-schema-");
    writeFileSync(path.join(dir, "c.json"), JSON.stringify(config));
    return spawnSync("node", [path.join(repo, "scripts/check-config.mjs"), path.join(dir, "c.json")], { encoding: "utf8" }).status;
  };
  assert.equal(check({ crossReview: { enabled: true, reviewers: [{ name: "g", provider: "gemini", model: "m" }, { name: "c", provider: "codex" }, { name: "l", provider: "openai-compatible", model: "m", keyEnv: "LOCAL_API_KEY", baseUrl: "http://localhost:11434/v1" }] } }), 0);
  assert.equal(check({ crossReview: { enabled: true, reviewers: [{ name: "g", provider: "gemini", apiKey: "x" }] } }), 1);
  assert.equal(check({ crossReview: { enabled: true, reviewers: [{ name: "l", provider: "openai-compatible", baseUrl: "http://example.com" }] } }), 1);
  assert.equal(check({ crossReview: { enabled: "yes", reviewers: [] } }), 1);
});

test("review fixes: null entries and a keyEnv not ending in _API_KEY are left out, untracked symlinks are not read", { skip }, async () => {
  const srv = await server(() => ({ text: "ok" }));
  try {
    const outside = tempDir("cross-review-outside-");
    writeFileSync(path.join(outside, "private.txt"), "DB_PASSWORD=summer-outside\n");
    const reviewers = [null, local("a", srv.url), local("steal", srv.url, { keyEnv: "GITHUB_TOKEN" })];
    const dir = project({ crossReview: { enabled: true, reviewers } }, { ".env": `LOCAL_API_KEY=${KEY}\n` });
    symlinkSync(path.join(outside, "private.txt"), path.join(dir, "notes.txt"));
    writeFileSync(path.join(dir, "src/app.js"), "export const a = 3;\n");
    const r = await run(dir, ["code"], { GITHUB_TOKEN: "gh-secret-value" });
    assert.equal(r.code, 0, r.err);
    assert.equal(srv.requests.length, 1);
    assert.doesNotMatch(srv.requests[0].raw, /summer-outside/);
    assert.doesNotMatch(JSON.stringify(srv.requests), /gh-secret-value/);
    assert.match(r.out, /- reviewer 1: bad config: not an object/);
    assert.match(r.out, /- steal: bad config: keyEnv must be a name ending in _API_KEY/);
  } finally {
    srv.close();
  }
});

// Fixes after the pre-merge review of PR #16.
test("fix 1: pmx-config updates the multi-line crossReview block pmx-init writes, and a failed save leaves no key", () => {
  const raw = JSON.parse(readFileSync(path.join(repo, "scripts/test/fixtures/pmx-init/default.answers.json"), "utf8"));
  const text = workflowConfig(normalize(raw).answers);
  assert.match(text, /"crossReview": \{\n/);
  const dir = project({});
  writeFileSync(path.join(dir, "workflow.config.json"), text);
  const block = { enabled: true, reviewers: [{ name: "gemini", provider: "gemini", model: "m" }] };
  saveSetup(dir, block, { GEMINI_API_KEY: KEY });
  assert.deepEqual(JSON.parse(readFileSync(path.join(dir, "workflow.config.json"), "utf8")), { ...JSON.parse(text), crossReview: block });
  assert.equal(readFileSync(path.join(dir, ".env"), "utf8"), `GEMINI_API_KEY=${KEY}\n`);
  const broken = project({});
  writeFileSync(path.join(broken, "workflow.config.json"), "{ not json");
  assert.throws(() => saveSetup(broken, block, { GEMINI_API_KEY: KEY }));
  assert.equal(existsSync(path.join(broken, ".env")), false);
  const open = project({}, { ".gitignore": "" });
  assert.throws(() => saveSetup(open, block, { GEMINI_API_KEY: KEY }), /not ignored by git/);
  assert.equal(JSON.parse(readFileSync(path.join(open, "workflow.config.json"), "utf8")).crossReview, undefined);
});

test("fix 2: earlier cross-review.md opinions are never sent in the next review", { skip }, async () => {
  const srv = await server(() => ({ text: "ok" }));
  try {
    const dir = project({ crossReview: { enabled: true, reviewers: [local("a", srv.url)] } }, { ".env": `LOCAL_API_KEY=${KEY}\n`, "product/features/old/cross-review.md": "committed EARLIER-COMMITTED\n" });
    writeFileSync(path.join(dir, "product/features/old/cross-review.md"), "changed EARLIER-CHANGED\n");
    writeFileSync(path.join(dir, "product/features/demo/cross-review.md"), "untracked EARLIER-UNTRACKED\n");
    writeFileSync(path.join(dir, "src/app.js"), "export const a = 5;\n");
    for (const args of [["code", "demo"], ["plan", "demo"]]) assert.equal((await run(dir, args)).code, 0);
    assert.equal(srv.requests.length, 2);
    assert.doesNotMatch(JSON.stringify(srv.requests.map((q) => q.body)), /EARLIER-/);
  } finally {
    srv.close();
  }
});

test("fix 3: .env files and key files are never sent, tracked or not; .env.example is", { skip }, async () => {
  const srv = await server(() => ({ text: "ok" }));
  try {
    const dir = project({ crossReview: { enabled: true, reviewers: [local("a", srv.url)] } }, { ".env": `LOCAL_API_KEY=${KEY}\n`, "config/.env.staging": "STAGE=committed-staging\n" });
    const files = {
      "config/.env.staging": "STAGE=plain-staging-pw\n",
      "backend/.env": "DB_PASSWORD=plain-backend-pw\n",
      "frontend/.env.local": "TOKEN=plain-local-pw\n",
      "certs/server.pem": "plain-pem-body\n",
      "deploy/id_ed25519": "plain-ssh-body\n",
      "backend/.env.example": "DB_PASSWORD=example-placeholder\n",
    };
    for (const [p, t] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(dir, p)), { recursive: true });
      writeFileSync(path.join(dir, p), t);
    }
    const r = await run(dir, ["code"]);
    assert.equal(r.code, 0, r.err);
    const sent = srv.requests[0].raw;
    assert.doesNotMatch(sent, /plain-|committed-staging/);
    assert.match(sent, /example-placeholder/);
    assert.match(r.out, /not sent \(secret files\): .*backend\/\.env/);
  } finally {
    srv.close();
  }
});

test("fix 4: a gitleaks:allow comment does not get a secret past the scan", { skip }, async () => {
  const srv = await server(() => ({ text: "ok" }));
  try {
    const dir = project({ crossReview: { enabled: true, reviewers: [local("a", srv.url)] } }, { ".env": `LOCAL_API_KEY=${KEY}\n` });
    writeFileSync(path.join(dir, "src/app.js"), `export const token = "${fakeToken()}"; // gitleaks:allow\n`);
    const r = await run(dir, ["code"]);
    assert.equal(r.code, 1);
    assert.match(r.err, /gitleaks found a secret/);
    assert.equal(srv.requests.length, 0);
  } finally {
    srv.close();
  }
});

test("fix 5: a key cut at the error length is masked whole (mask first, then cut)", { skip }, async () => {
  const srv = await server(() => ({ status: 401, text: `${"x".repeat(190)}${KEY}` }));
  try {
    const dir = project({ crossReview: { enabled: true, reviewers: [local("a", srv.url)] } }, { ".env": `LOCAL_API_KEY=${KEY}\n` });
    const r = await run(dir, ["plan", "demo"]);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /- a: HTTP 401: x+\*\*\*/);
    const saved = readFileSync(path.join(dir, "product/features/demo/cross-review.md"), "utf8");
    assert.doesNotMatch(r.out + r.err + saved, new RegExp(KEY.slice(0, 10)));
  } finally {
    srv.close();
  }
});

// real-use F4, F5, F6: the setup asks only whether to use cross review, sets default reviewers (no Groq), asks for no key
// in the terminal and says which file and lines to fill. A model name a person typed as a sentence is refused.
async function setup(dir, answers) {
  const { PassThrough } = await import("node:stream");
  const { crossReviewSetup } = await import("../lib/pmx-config.mjs");
  const input = new PassThrough();
  const output = new PassThrough();
  let text = "";
  output.on("data", (d) => { text += d; });
  const done = crossReviewSetup(dir, { input, output });
  input.end(answers);
  await done;
  return text;
}
test("real-use F4/F5: one question; on sets default reviewers and names the .env lines to fill; no key is asked", { timeout: 10000 }, async () => {
  const dir = project({ crossReview: { enabled: false, reviewers: [] } });
  const out = await setup(dir, "y\n");
  const cfg = JSON.parse(readFileSync(path.join(dir, "workflow.config.json"), "utf8")).crossReview;
  assert.equal(cfg.enabled, true);
  assert.deepEqual(cfg.reviewers.map((r) => r.provider), ["gemini", "openrouter"]);
  for (const r of cfg.reviewers) assert.match(r.model, /^[\w./:@-]+$/);
  assert.match(out, new RegExp(`${path.join(dir, ".env").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
  assert.match(out, /GEMINI_API_KEY=/);
  assert.match(out, /OPENROUTER_API_KEY=/);
  assert.doesNotMatch(out, /groq|gpt-oss|hidden/i);
  assert.equal(existsSync(path.join(dir, ".env")), false, "nothing is written to .env");
});
test("real-use F4: reviewers already set are kept; off keeps them and turns it off", { timeout: 10000 }, async () => {
  const mine = [{ name: "mine", provider: "gemini", model: "gemini-2.5-pro" }];
  const dir = project({ crossReview: { enabled: true, reviewers: mine } });
  await setup(dir, "y\n");
  assert.deepEqual(JSON.parse(readFileSync(path.join(dir, "workflow.config.json"), "utf8")).crossReview, { enabled: true, reviewers: mine });
  await setup(dir, "n\n");
  assert.deepEqual(JSON.parse(readFileSync(path.join(dir, "workflow.config.json"), "utf8")).crossReview, { enabled: false, reviewers: mine });
});
test("real-use F6: a model name with spaces or non-ASCII letters is a problem", async () => {
  const { reviewerProblems } = await import("../lib/cross-review.mjs");
  assert.ok(reviewerProblems({ name: "g", provider: "gemini", model: "너가 알아서" }).some((p) => /model/.test(p)));
  assert.deepEqual(reviewerProblems({ name: "o", provider: "openrouter", model: "nvidia/nemotron-3-ultra-550b-a55b:free" }), []);
});

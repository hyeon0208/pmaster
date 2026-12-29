// local-review-real (T-117): the secret scan and the reviews a person runs on their own computer see what is really there,
// whatever this computer's git keeps to itself, and a review names what it could not show. Real scripts and gitleaks run
// in temp repositories, with a loopback server in place of an outside model.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { appendFileSync, chmodSync, cpSync, mkdirSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { tempDir as tmp } from "./temp-dir.mjs";

// What an autonomous session or a scripts/verify around this test sets would hide what is tested.
for (const k of Object.keys(process.env)) if (/^(PMX_AUTO_|GIT_|GITHUB_BASE_REF$|GITLEAKS_)/.test(k)) delete process.env[k];
const plain = { ...process.env, XDG_CONFIG_HOME: tmp("lrr-no-config-"), GEMINI_API_KEY: "", OPENROUTER_API_KEY: "", GROQ_API_KEY: "" };

const repo = path.join(import.meta.dirname, "..", "..");
const { buildMaterial, secretProblem } = await import("../lib/cross-review.mjs");
const { outsideChange } = await import("../lib/auto/review.mjs");
const { changeOf } = await import("../lib/review/change.mjs");

const hasGitleaks = spawnSync("sh", ["-c", "command -v gitleaks"]).status === 0;
// Locally skipped without gitleaks; in CI it must run (as in check-secrets.test.mjs).
const skip = !hasGitleaks && !process.env.CI ? "gitleaks not installed (run scripts/doctor)" : false;
const SECRET = `GITHUB_TOKEN=${"ghp" + "_" + "x7Kq9Lm2Np4Rs6Tv" + "8Wy0Zb1Cd3Ef5Gh7Jk9M"}\n`; // built here so no real-looking key is committed

const put = (dir, files) => {
  for (const [f, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    writeFileSync(path.join(dir, f), text);
  }
};
const gitIn = (dir) => (...a) => {
  const r = spawnSync("git", a, { cwd: dir, encoding: "utf8", env: plain });
  assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};
function handle(dir) {
  const g = gitIn(dir);
  const commit = (files) => {
    put(dir, files);
    g("add", "-A");
    g("commit", "-q", "--no-verify", "--allow-empty", "-m", "x");
    return g("rev-parse", "HEAD");
  };
  const person = () => { g("config", "user.name", "t"); g("config", "user.email", "t@t"); };
  return { dir, g, commit, person };
}
function empty() {
  const dir = path.join(tmp("lrr-"), "p");
  mkdirSync(dir);
  const p = handle(dir);
  p.g("init", "-q", "-b", "main");
  p.person();
  return p;
}
function project(files = {}) {
  const p = empty();
  p.main = p.commit({ "a.txt": "a\n", ...files });
  return p;
}
// A feature branch off that main.
function feature(files) {
  const p = project(files);
  p.g("switch", "-qc", "feat/x");
  return p;
}

// What a computer may keep to itself: each changes what git shows there, and none is in a commit. Returns the environment.
const HIDE = "* -diff\n";
const inGitFolder = { ".git/info/attributes": HIDE };
function home(files) {
  const dir = tmp("lrr-home-");
  put(dir, files);
  return { ...plain, HOME: dir, XDG_CONFIG_HOME: path.join(dir, ".config") };
}
const STATES = {
  "the attributes of the git folder": (p) => { put(p.dir, inGitFolder); return plain; },
  "a converter": (p) => { put(p.dir, { ".git/info/attributes": "* diff=quiet\n" }); p.g("config", "diff.quiet.textconv", "true"); return plain; },
  "the person's own attributes": () => home({ ".config/git/attributes": HIDE }),
  "attributes named in the settings": (p) => { put(p.dir, { ".git/mine": HIDE }); p.g("config", "core.attributesFile", path.join(p.dir, ".git", "mine")); return plain; },
  "a diff program of their own": (p) => { p.g("config", "diff.external", "true"); return plain; },
  "colors and prefixes": (p) => { p.g("config", "color.ui", "always"); p.g("config", "diff.noprefix", "true"); return plain; },
  "names relative to the folder": (p) => { p.g("config", "diff.relative", "true"); return plain; },
  "settings from the environment": (p) => { put(p.dir, { ".git/mine": HIDE }); return { ...plain, GIT_CONFIG_COUNT: "1", GIT_CONFIG_KEY_0: "core.attributesFile", GIT_CONFIG_VALUE_0: path.join(p.dir, ".git", "mine") }; },
};

// ---------- the secret scan ----------

// The scan reads the repository it is in, so each project has its own copy of it.
const SCAN = ["scripts/check-secrets", "scripts/lib/env-files.mjs"];
function withScan(p) {
  for (const f of SCAN) cpSync(path.join(repo, f), path.join(p.dir, f));
  return p;
}
const scanIn = (dir, env = plain) => (...args) => spawnSync(path.join(dir, "scripts", "check-secrets"), args, { encoding: "utf8", env });
const found = (r, how) => {
  assert.equal(r.status, 1, `${how}: ${r.stdout}${r.stderr}`);
  assert.match(r.stderr, /Secret found/, how);
};
const clean = (r, how) => assert.equal(r.status, 0, `${how}: ${r.stdout}${r.stderr}`);
const refused = (r, how) => {
  assert.notEqual(r.status, 0, `${how}: ${r.stdout}${r.stderr}`);
  assert.doesNotMatch(r.stderr, /Secret found/, how);
};

test("secret-scan-real: a secret is found in commits and in what is staged, and clean work passes, whatever this computer keeps", { skip }, () => {
  for (const [how, set] of Object.entries(STATES)) {
    const p = withScan(project());
    const start = p.commit({});
    const env = set(p);
    const scan = scanIn(p.dir, env);
    const next = p.commit({ "ok.txt": "nothing here\n" });
    clean(scan("range", `${start}..${next}`), `${how}, clean range`);
    put(p.dir, { "config.txt": SECRET });
    p.g("add", "config.txt");
    found(scan("staged"), `${how}, staged`);
    p.commit({});
    found(scan("range", `${start}..HEAD`), `${how}, range`);
    found(scan("range", "HEAD --not --remotes"), `${how}, a new branch`);
    found(scan("history"), `${how}, history`);
  }
});

test("secret-scan-real: also before the first commit, in a worktree and in the hook of git commit -a", { skip }, () => {
  const first = withScan(empty());
  put(first.dir, { ...inGitFolder, "config.txt": SECRET });
  first.g("add", "config.txt");
  found(scanIn(first.dir)("staged"), "before the first commit");

  const p = withScan(project({ "b.txt": "b\n" }));
  cpSync(path.join(repo, ".githooks"), path.join(p.dir, ".githooks"), { recursive: true });
  p.commit({});
  p.g("config", "core.hooksPath", ".githooks");
  put(p.dir, { ".git/mine": HIDE });
  const wt = path.join(tmp("lrr-wt-"), "wt");
  p.g("worktree", "add", "-q", "-b", "side", wt);
  const attributes = path.join(p.dir, ".git", "mine");
  for (const [dir, where] of [[p.dir, "the checkout"], [wt, "a worktree"]]) {
    const commit = (...args) => spawnSync("git", ["-c", `core.attributesFile=${attributes}`, "commit", "-qm", "x", ...args], { cwd: dir, encoding: "utf8", env: plain });
    put(dir, { "a.txt": SECRET });
    for (const args of [["-a"], ["a.txt"]]) {
      const r = commit(...args);
      assert.notEqual(r.status, 0, `commit ${args} in ${where}`);
      assert.match(r.stderr, /Secret found/, `commit ${args} in ${where}`);
    }
    put(dir, { "a.txt": "a\n", "b.txt": "changed\n" });
    clean(commit("-a"), `a clean commit in ${where}`);
    assert.equal(gitIn(dir)("status", "--porcelain"), "", `${where} is as git left it`);
  }
});

test("secret-scan-real: a repository with cut history or left-out files is scanned, and what cannot be read does not pass", { skip }, () => {
  const full = withScan(project({ "old.txt": "old\n" }));
  full.g("config", "uploadpack.allowFilter", "true");
  full.commit({ "old.txt": "newer\n" });
  full.commit({ "old.txt": "newest\n" });
  const cloned = (...how) => {
    const c = handle(path.join(tmp("lrr-clone-"), "c"));
    full.g("clone", "-q", ...how, `file://${full.dir}`, c.dir);
    c.person();
    return c;
  };
  for (const how of [["--depth", "1"], ["--filter=blob:none"]]) {
    const c = cloned(...how);
    put(c.dir, inGitFolder);
    const start = c.g("rev-parse", "HEAD");
    clean(scanIn(c.dir)("range", start), `${how}, all the history there is`);
    c.commit({ "old.txt": "mine\n" });
    clean(scanIn(c.dir)("range", `${start}..HEAD`), `${how}, clean`);
    c.commit({ "config.txt": SECRET });
    found(scanIn(c.dir)("range", "HEAD --not --remotes"), `${how}, range`);
  }
  const c = cloned("--filter=blob:none");
  c.g("remote", "set-url", "origin", `file://${c.dir}-gone`);
  const r = scanIn(c.dir)("range", "HEAD");
  refused(r, "files that cannot be fetched any more");
  assert.match(r.stderr, /nothing was scanned/);
  refused(scanIn(c.dir)("range", "no-such-branch"), "a name that does not exist");
});

test("secret-scan-real: when git fails in the middle of a scan, it does not pass", { skip }, () => {
  const p = withScan(project());
  const start = p.commit({ "lost.txt": "lost\n" });
  p.commit({ "b.txt": "b\n" });
  const lose = (name) => {
    const id = p.g("rev-parse", name);
    rmSync(path.join(p.dir, ".git", "objects", id.slice(0, 2), id.slice(2)));
  };
  lose(`${start}:lost.txt`);
  for (const args of [["range", `${p.main}..HEAD`], ["history"]]) {
    const r = scanIn(p.dir)(...args);
    refused(r, args.join(" "));
    assert.match(r.stderr, /not all was scanned/);
  }
  put(p.dir, { "c.txt": "c\n" });
  p.g("add", "c.txt");
  lose(":c.txt");
  refused(scanIn(p.dir)("staged"), "staged");
});

test("secret-scan-real: the project's own rules count, a rule file that differs is named, and variables of gitleaks do not count", { skip }, () => {
  const p = withScan(project({ ".gitleaks.toml": "[extend]\nuseDefault = true\n\n[[rules]]\nid = \"house-token\"\nregex = '''HOUSE-[0-9]{8}'''\n" }));
  const start = p.commit({});
  const own = p.commit({ "house.txt": `HOUSE-${"40961234"}\n` });
  const range = `${start}..${own}`;
  const scan = scanIn(p.dir);
  let r = scan("range", range);
  found(r, "a rule of the project");
  assert.doesNotMatch(r.stderr, /differ/, "nothing differs");
  const none = path.join(tmp("lrr-rules-"), "none.toml");
  writeFileSync(none, "title = \"no rules\"\n");
  found(scanIn(p.dir, { ...plain, GITLEAKS_CONFIG: none })("range", range), "rules from the environment");

  put(p.dir, { ".gitleaksignore": `${own}:house.txt:house-token:1\n` });
  r = scan("range", range);
  clean(r, "the project's ignore file");
  assert.match(r.stderr, /\.gitleaksignore[^\n]*differ/, "named although it passes");
  p.g("add", ".gitleaksignore");
  assert.doesNotMatch(scan("staged").stderr, /differ/, "what is staged is what a commit gets");
  const tip = p.commit({});
  assert.doesNotMatch(scan("range", `${start}..${tip}`).stderr, /differ/, "committed");
  put(p.dir, { "workflow.config.json": JSON.stringify({ committedEnvFiles: [".env.prod"] }) });
  assert.match(scan("range", `${start}..${tip}`).stderr, /committedEnvFiles[^\n]*differ/);
  put(p.dir, { "workflow.config.json": JSON.stringify({ maxIterations: 3 }) });
  assert.doesNotMatch(scan("range", `${start}..${tip}`).stderr, /differ/, "other settings are no rule");
});

test("secret-scan-real: it does not pass without its own git folder, and leaves nothing in the temporary folder", { skip }, () => {
  const p = withScan(project());
  const start = p.commit({});
  p.commit({ "config.txt": SECRET });
  const temp = tmp("lrr-tmp-");
  const scan = scanIn(p.dir, { ...plain, TMPDIR: temp });
  clean(scan("range", `${start}..${start}`), "clean");
  found(scan("range", `${start}..HEAD`), "found");
  refused(scan("range", "no-such-branch"), "failed");
  assert.deepEqual(readdirSync(temp), []);
  // A git that cannot make a repository.
  const bin = tmp("lrr-bin-");
  const real = spawnSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).stdout.trim();
  writeFileSync(path.join(bin, "git"), `#!/bin/sh\nfor a in "$@"; do [ "$a" = init ] && exit 1; done\nexec "${real}" "$@"\n`);
  chmodSync(path.join(bin, "git"), 0o755);
  const r = scanIn(p.dir, { ...plain, PATH: `${bin}:${process.env.PATH}` })("range", `${start}..${start}`);
  refused(r, "no folder");
  assert.match(r.stderr, /nothing was scanned/);
});

test("secret-scan-real: a copy of the scripts outside the project scans the project it is given, by its rules", { skip }, () => {
  const p = withScan(project({ ".gitleaks.toml": "[extend]\nuseDefault = true\n\n[[rules]]\nid = \"house-token\"\nregex = '''HOUSE-[0-9]{8}'''\n" }));
  const start = p.commit({});
  p.commit({ "ok.txt": "fine\n" });
  const copy = tmp("lrr-copy-"); // as autonomous work freezes them: in no repository
  for (const f of SCAN) cpSync(path.join(repo, f), path.join(copy, f));
  const scan = (...args) => spawnSync(path.join(copy, "scripts", "check-secrets"), ["--root", ".", ...args], { cwd: p.dir, encoding: "utf8", env: plain });
  clean(scan("range", `${start}..HEAD`), "clean");
  p.commit({ "config.txt": SECRET });
  found(scan("range", `${start}..HEAD`), "a secret");
  p.commit({ "config.txt": "gone\n" });
  const own = p.g("rev-parse", "HEAD");
  p.commit({ "house.txt": `HOUSE-${"40961234"}\n` });
  found(scan("range", `${own}..HEAD`), "a rule of the project");
  refused(scanIn(copy)("range", "HEAD"), "without a project");

  // The scripts of the base branch, in a worktree of their own: HEAD is that of the project, and so is an ignored finding.
  const base = path.join(tmp("lrr-base-"), "base");
  p.g("worktree", "add", "-q", "--detach", base, start);
  const judged = () => spawnSync(path.join(base, "scripts", "check-secrets"), ["--root", ".", "range", `${own}..HEAD`], { cwd: p.dir, encoding: "utf8", env: plain });
  found(judged(), "the head of the project");
  p.commit({ ".gitleaksignore": `${p.g("rev-parse", "HEAD")}:house.txt:house-token:1\n` });
  clean(judged(), "a false positive that the branch names");
});

test("secret-scan-real: every way to name a commit works, and the commits of other worktrees count", { skip }, () => {
  const far = withScan(project());
  far.commit({});
  const p = handle(path.join(tmp("lrr-names-"), "c"));
  far.g("clone", "-q", far.dir, p.dir);
  p.person();
  p.g("fetch", "-q", "origin", "main");
  p.commit({ "ok.txt": "fine\n" });
  const ranges = ["@{u}..HEAD", "HEAD@{1}..HEAD", "FETCH_HEAD..HEAD", "HEAD --not @{u}", "-n 1 HEAD", "origin/main...HEAD", "HEAD -- ok.txt config.txt", " @{u}..HEAD   --no-merges "];
  for (const range of ranges) clean(scanIn(p.dir)("range", range), range);
  p.commit({ "config.txt": SECRET });
  for (const range of ranges) found(scanIn(p.dir)("range", range), range);

  const q = withScan(project());
  q.commit({});
  clean(scanIn(q.dir)("history"), "history");
  const wt = path.join(tmp("lrr-other-"), "wt");
  q.g("worktree", "add", "-q", "--detach", wt);
  handle(wt).commit({ "config.txt": SECRET });
  found(scanIn(q.dir)("history"), "a commit that only another worktree has");
});

test("secret-scan-real: a rule file that is a link differs only when the link or what it leads to does", { skip }, () => {
  const p = withScan(project({ "rules/real.toml": "[extend]\nuseDefault = true\n" }));
  symlinkSync("rules/real.toml", path.join(p.dir, ".gitleaks.toml"));
  p.commit({});
  assert.doesNotMatch(scanIn(p.dir)("range", "HEAD~1..HEAD").stderr, /differ/);
  appendFileSync(path.join(p.dir, "rules/real.toml"), "# more\n");
  assert.match(scanIn(p.dir)("range", "HEAD~1..HEAD").stderr, /rules\/real\.toml[^\n]*differ/);
});

// ---------- the reviews ----------

const CONFIG = { git: { mergeInto: "main" } };
// The code under test as its own process, so that the environment is that of a person's shell.
function reviewed(p, env = plain, root = p.dir) {
  const code = `const { buildMaterial } = await import(${JSON.stringify(path.join(repo, "scripts/lib/cross-review.mjs"))});
const { changeOf } = await import(${JSON.stringify(path.join(repo, "scripts/lib/review/change.mjs"))});
console.log(JSON.stringify({ m: buildMaterial(${JSON.stringify(root)}, "code", undefined, ${JSON.stringify(CONFIG)}), lines: changeOf(${JSON.stringify(root)}, ${JSON.stringify(p.main)}).lines }));`;
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf8", env });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}
const reviewRun = (p, env = plain) => spawnSync(path.join(repo, "scripts", "review"), ["code", "--root", p.dir], { encoding: "utf8", env });
const CHANGED = "CHANGED LINE\n".repeat(30);

test("review-sees-change: the changed lines are in the text and in the size, whatever this computer keeps", () => {
  for (const [how, set] of Object.entries(STATES)) {
    const p = feature({ "src/a.mjs": "old();\n" });
    p.commit({ "src/a.mjs": CHANGED });
    put(p.dir, { "a.txt": "not committed\n" });
    const { m, lines } = reviewed(p, set(p));
    assert.match(m.material, /^\+CHANGED LINE$/m, how);
    assert.match(m.material, /^\+not committed$/m, how);
    assert.equal(lines, 33, how);
  }
});

test("review-sees-change: also for a project in a folder of its repository", () => {
  for (const [how, set] of Object.entries({ "nothing set": () => plain, ...STATES })) {
    const p = feature({ "src/a.mjs": "old();\n" });
    p.commit({ "src/a.mjs": CHANGED });
    const { m, lines } = reviewed(p, set(p), path.join(p.dir, "src"));
    assert.match(m.material ?? m.error, /^\+CHANGED LINE$/m, how);
    assert.deepEqual([m.missing, lines], [[], 31], how);
  }
});

// Marks in the index: git does not look at such a file in the working folder.
const MARKS = ["--assume-unchanged", "--skip-worktree"];
test("review-sees-change: what is edited in a file that git was told not to look at is in the text, and Claude and the leader hear of it", () => {
  for (const mark of MARKS) {
    const p = feature({ "src/a.mjs": "old();\n", "b.txt": "b\n", "gone.txt": "gone\n" });
    p.commit({ "b.txt": "committed\n" });
    p.g("update-index", mark, "src/a.mjs", "b.txt", "gone.txt");
    put(p.dir, { "src/a.mjs": CHANGED, "b.txt": "edited later\n" });
    rmSync(path.join(p.dir, "gone.txt"));
    const before = p.g("ls-files", "-v");
    const { m, lines } = reviewed(p);
    for (const line of [/^\+CHANGED LINE$/m, /^\+edited later$/m, /^-gone$/m]) assert.match(m.material ?? m.error, line, mark);
    assert.deepEqual([m.ahead, lines], [["b.txt"], 34], mark);
    const r = reviewRun(p);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /a push sends the last commit.*b\.txt/, mark);
    const said = r.stdout.match(/^.*told not to look.*$/m)?.[0] ?? "";
    for (const f of ["src/a.mjs", "b.txt", "gone.txt"]) assert.ok(said.includes(`"${f}"`), `${mark}, ${f}: ${said}`);
    const see = said.match(/`(git [^`]+)`/)[1].replaceAll("<file>", "src/a.mjs");
    assert.match(spawnSync("bash", ["-c", see], { cwd: p.dir, encoding: "utf8", env: plain }).stdout, /^\+CHANGED LINE$/m, `${mark}: the way to see it works`);
    assert.equal(p.g("ls-files", "-v"), before, `${mark}: the person's own marks stay`);
  }
});

test("review-sees-change: files that a sparse checkout leaves out are not taken for deleted", () => {
  const p = feature({ "in/a.txt": "a\n", "out/b.txt": "b\n" });
  p.commit({ "out/b.txt": "committed\n" });
  p.g("sparse-checkout", "set", "in");
  put(p.dir, { "in/a.txt": "changed\n" });
  const { m, lines } = reviewed(p);
  assert.match(m.material, /^\+changed$/m);
  assert.match(m.material, /^\+committed$/m);
  assert.deepEqual([m.ahead, lines], [[], 4]);
});

test("review-sees-change: the base says which files stay out of a review, never the branch", () => {
  const p = feature({ ".gitattributes": "lock.txt -diff\n", "lock.txt": "old\n", "src/a.mjs": "old();\n" });
  p.commit({ ".gitattributes": "src/a.mjs -diff\n", "src/a.mjs": CHANGED, "lock.txt": "LOCKED\n".repeat(50) });
  const m = buildMaterial(p.dir, "code", undefined, CONFIG);
  assert.match(m.material, /^\+CHANGED LINE$/m);
  assert.doesNotMatch(m.material, /LOCKED/);
  assert.deepEqual(m.missing, ["lock.txt"]);
  assert.equal(changeOf(p.dir, p.main).lines, 33, "31 of a.mjs, 2 of .gitattributes, none of lock.txt");
});

test("review-sees-change: a Claude reviewer who does what the brief says sees the change", () => {
  for (const [how, set] of Object.entries(STATES)) {
    const p = feature({ "src/a.mjs": "old();\n" });
    p.commit({ "src/a.mjs": CHANGED });
    const env = set(p);
    const r = reviewRun(p, env);
    assert.equal(r.status, 0, `${how}: ${r.stderr}`);
    const setup = r.stdout.match(/`(export [^`]+)`/)[1];
    const run = (command) => spawnSync("bash", ["-c", `${setup}; ${command}`], { cwd: p.dir, encoding: "utf8", env }).stdout;
    if (/^\+CHANGED LINE$/m.test(run(r.stdout.match(/`(git [^`]*diff --merge-base [^`]+)`/)[1]))) continue;
    const said = r.stdout.match(/^.*does not show.*$/m)?.[0] ?? "";
    assert.ok(said.includes('"src/a.mjs"'), `${how}: the file is named`);
    assert.match(run(said.match(/`(git [^`]+)`/)[1].replace("<file>", "src/a.mjs")), /^\+CHANGED LINE$/m, `${how}: the way to see it works`);
  }
});

// A loopback server that answers like an outside model and keeps what it was asked.
async function model() {
  const asked = [];
  const s = http.createServer((req, res) => {
    let body = "";
    req.on("data", (d) => { body += d; });
    req.on("end", () => {
      asked.push(JSON.parse(body).messages[0].content);
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ choices: [{ message: { content: "fine" } }] }));
    });
  });
  await new Promise((r) => s.listen(0, "127.0.0.1", r));
  const reviewer = { name: "far", provider: "openai-compatible", model: "m", baseUrl: `http://127.0.0.1:${s.address().port}`, keyEnv: "LOCAL_API_KEY" };
  return { asked, config: JSON.stringify({ crossReview: { enabled: true, reviewers: [reviewer] } }), close: () => { s.closeAllConnections(); s.close(); } };
}
const started = (script, args) => new Promise((resolve) => {
  const child = spawn(path.join(repo, "scripts", script), args, { env: { ...plain, LOCAL_API_KEY: "sk-local-0", PMX_AUTO_DIFF_CHARS: "20000" } });
  let [out, err] = ["", ""];
  child.stdout.on("data", (d) => { out += d; });
  child.stderr.on("data", (d) => { err += d; });
  child.on("close", (code) => resolve({ code, out, err }));
});
const WAYS = (p) => [["review", ["code", "--reviewers", "2", "--root", p.dir]], ["cross-review", ["code", "--root", p.dir]]];

test("review-names-missing: files that are cut, binary or too large are named to the outside model, to Claude and to the leader", { skip }, async () => {
  const far = await model();
  try {
    const p = feature({ "workflow.config.json": far.config, "logo.png": "\0old", "long.txt": "old\n" });
    p.commit({ "logo.png": "\0\x01new", "long.txt": "LONG LINE\n".repeat(4000), "short.mjs": "short();\n" });
    put(p.dir, { "new-long.txt": "NEW LINE\n".repeat(4000), "huge.txt": "HUGE\n".repeat(50_000), "new.png": "\0\x01", "brief.mjs": "fresh();\n" });
    for (const [script, args] of WAYS(p)) {
      far.asked.length = 0;
      const r = await started(script, args);
      assert.equal(r.code, 0, r.err);
      const [asked] = far.asked;
      for (const line of [/^\+short\(\);$/m, /fresh\(\);$/m, /LONG LINE$/m, /NEW LINE$/m]) assert.match(asked, line, script);
      assert.ok(asked.length < 30_000, `${script}: ${asked.length}`);
      const told = asked.match(/^These changed files are not in the diff below.*$/m)?.[0] ?? "";
      const leader = r.out.match(/^.*not shown whole.*$/m)?.[0] ?? "";
      for (const f of ["logo.png", "long.txt", "new-long.txt", "huge.txt", "new.png"]) {
        assert.ok(told.includes(`"${f}"`), `${script}, the model, ${f}: ${told}`);
        assert.ok(leader.includes(f), `${script}, the leader, ${f}: ${leader}`);
      }
      assert.doesNotMatch(told + leader, /short|brief/);
      if (script === "review") assert.match(r.out, /^.*does not show.*"logo\.png".*$/m, "Claude's brief");
    }
  } finally {
    far.close();
  }
});

test("review-names-missing: a secret in the part that is cut sends nothing", { skip }, async () => {
  const far = await model();
  try {
    const p = feature({ "workflow.config.json": far.config });
    p.commit({ "long.txt": `${"LONG LINE\n".repeat(4000)}${SECRET}` });
    for (const [script, args] of WAYS(p)) {
      const r = await started(script, args);
      assert.match(r.out + r.err, /gitleaks found a secret/, script);
    }
    assert.equal(far.asked.length, 0);
  } finally {
    far.close();
  }
});

// Secrets that a scan finds only in the text of the file itself, not behind the + of a patch.
const SPLIT = `api_key =\n  "${"q8Zr5Tn1Vw" + "7Yx3Kd9Lp2Mb6Hs"}"\n`;
const CODED = `${Buffer.from(SECRET.trim()).toString("base64")}\n`;
test("review-names-missing: a secret in a new or a changed file sends nothing, however it is written", { skip }, async () => {
  const far = await model();
  try {
    for (const [how, text] of Object.entries({ plain: SECRET, "over two lines": SPLIT, "in base64": CODED })) {
      const added = feature({ "workflow.config.json": far.config });
      put(added.dir, { "settings.txt": text });
      const changed = feature({ "workflow.config.json": far.config, "settings.txt": "none\n" });
      changed.commit({ "settings.txt": text });
      const replaced = feature({ "workflow.config.json": far.config, "settings.txt": text.replace(/\S+\n$/, "\"none\"\n") });
      replaced.commit({ "settings.txt": text });
      for (const p of [added, changed, replaced]) {
        for (const [script, args] of WAYS(p)) {
          const r = await started(script, args);
          assert.match(r.out + r.err, /gitleaks found a secret/, `${script}, ${how}, ${p === added ? "new" : "changed"}`);
        }
      }
    }
    assert.equal(far.asked.length, 0);
  } finally {
    far.close();
  }
});

test("review-names-missing: the text of autonomous work for an outside model is scanned the same way", { skip }, () => {
  const p = feature({ "a.txt": "a\n" });
  const patchOf = (text) => () => { p.commit({ "long.txt": text }); return p.g("diff", "HEAD~1", "HEAD"); };
  const of = (text) => outsideChange({ patchOf: patchOf(text), changed: ["long.txt"] }).outside.whole;
  assert.equal(secretProblem(of("nothing\n"), {}), null);
  for (const text of [SPLIT, CODED, `${"LONG LINE\n".repeat(50_000)}${SECRET}`]) assert.match(secretProblem(of(text), {}) ?? "", /found a secret/);
});

test("review-names-missing: when git cannot show the change, the review ends with an error and not with an empty text", () => {
  const p = feature({ "src/a.mjs": "old();\n" });
  const blob = p.g("rev-parse", "HEAD:src/a.mjs");
  p.commit({ "src/a.mjs": CHANGED });
  rmSync(path.join(p.dir, ".git", "objects", blob.slice(0, 2), blob.slice(2)), { force: true });
  assert.match(buildMaterial(p.dir, "code", undefined, CONFIG).error ?? "", /git/);
  assert.equal(reviewRun(p).status, 2);
});

// ---------- the last commit and the working folder ----------

const TOLD = /^.*a push sends the last commit.*$/m;

test("commit-differs-told: files whose last commit has other content than the working folder are named", () => {
  const files = { "edited.txt": "1\n", "staged.txt": "1\n", "back.txt": "1\n", "gone.txt": "1\n", "same.txt": "1\n" };
  const p = feature(files);
  p.commit(Object.fromEntries(Object.keys(files).map((f) => [f, "2\n"])));
  assert.doesNotMatch(reviewRun(p).stdout, TOLD, "all committed");
  put(p.dir, { "edited.txt": "3\n", "staged.txt": "3\n", "back.txt": "1\n", "new.txt": "new\n", "a.txt": "only here\n" });
  p.g("add", "staged.txt");
  rmSync(path.join(p.dir, "gone.txt"));
  const r = reviewRun(p);
  assert.equal(r.status, 0, r.stderr);
  const told = r.stdout.match(TOLD)?.[0] ?? "";
  for (const f of ["edited.txt", "staged.txt", "back.txt", "gone.txt"]) assert.ok(told.includes(f), `${f}: ${told}`);
  assert.doesNotMatch(told, /same\.txt|new\.txt|a\.txt/);
});

test("commit-differs-told: a working folder that takes back all that was committed is not called nothing to review", () => {
  const p = feature();
  p.commit({ "a.txt": "committed\n" });
  put(p.dir, { "a.txt": "a\n" });
  const r = reviewRun(p);
  assert.equal(r.status, 2, r.stdout);
  assert.match(r.stderr, TOLD);
  assert.match(r.stderr, /a\.txt/);
});

test("commit-differs-told: a branch without a commit of its own says nothing of it", () => {
  const p = feature();
  appendFileSync(path.join(p.dir, "a.txt"), "more\n");
  const r = reviewRun(p);
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stdout + r.stderr, TOLD);
});

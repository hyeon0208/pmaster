import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { adoptProject, commitAll, digestOf, env, git, initProject, landAdopt, read, record, sha, source, sourceWith, tmp, update, write, wtOf } from "./pmx-update-helpers.mjs";

// The record pmaster writes in a project (.pmaster/installed.json) against that project's own secret check (T-138).
// One of the files it lists is scripts/check-secrets: a bare hash after that name looks like a secret to gitleaks.

const RECORD = ".pmaster/installed.json";
const hasGitleaks = spawnSync("sh", ["-c", "command -v gitleaks"]).status === 0;
// Locally the scan tests are skipped without gitleaks; in CI they must run, so they fail instead.
const skip = !hasGitleaks && !process.env.CI ? "gitleaks not installed (run scripts/doctor)" : false;

const checkSecrets = (dir, ...args) => {
  const r = spawnSync(path.join(dir, "scripts", "check-secrets"), args, { cwd: dir, encoding: "utf8", env });
  return { status: r.status, text: r.stdout + r.stderr };
};
const assertClean = (dir, args, message) => {
  const r = checkSecrets(dir, ...args);
  assert.equal(r.status, 0, `${message}\n${r.text}`);
  assert.match(r.text, /no leaks found/, message);
};

// The two forms of a record: bare hashes (v2.0.0) and hashes that name their algorithm.
const withHashes = (rec, form) => {
  const each = (hashes) => Object.fromEntries(Object.entries(hashes).map(([name, hash]) => [name, form(hash.replace(/^sha256:/, ""))]));
  return { ...rec, files: each(rec.files), blocks: each(rec.blocks) };
};
const FORMS = { bare: (rec) => withHashes(rec, (hash) => hash), named: (rec) => withHashes(rec, (hash) => `sha256:${hash}`) };
const writeRecord = (dir, rec) => write(dir, RECORD, `${JSON.stringify(rec, null, 2)}\n`);
// .pmaster/ is ignored, but the record is tracked, so `git add -A` takes its changes.
const commitRecord = (dir, form) => { writeRecord(dir, FORMS[form](record(dir))); commitAll(dir, `record with ${form} hashes`); };

test("record-not-flagged: the record of a new, a connected and an updated project passes the project's secret check", { skip }, () => {
  // Given a new project, when CI scans its whole history after the first push
  assertClean(initProject(), ["history"], "a new project");

  // Given an existing project that was just connected, when its hook and its pull request's CI scan the new files
  const connected = adoptProject();
  assertClean(connected, ["staged"], "a connection, before its commit");
  commitAll(connected, "chore: pmx-adopt");
  assertClean(connected, ["range", "main..HEAD"], "a connection's branch");

  // Given a project with a rule of its own on top of the default ones
  const house = `HOUSE-${"4096"}${"1234"}`;
  const ownRule = "[extend]\nuseDefault = true\n\n[[rules]]\nid = \"house-token\"\nregex = '''HOUSE-[0-9]{8}'''\n";
  const strict = adoptProject({ extra: { ".gitleaks.toml": ownRule } });
  assertClean(strict, ["staged"], "a connection beside the project's own rule");
  write(strict, "src/app.js", `export const a = "${house}";\n`);
  git(strict, "add", "src/app.js");
  assert.equal(checkSecrets(strict, "staged").status, 1, "the project's own rule still works");

  // Given a project whose record has bare hashes, when it takes a release that changed scripts/check-secrets
  const release = sourceWith("v1.3.0", (dir) => write(dir, "scripts/check-secrets", `${read(dir, "scripts/check-secrets")}# fixture v1.3.0\n`, 0o755));
  const old = initProject();
  commitRecord(old, "bare");
  const args = ["--source", release, "--to", "v1.3.0"];
  const applied = update(old, [...args, "--yes", digestOf(update(old, args))]);
  assert.equal(applied.status, 0, applied.stdout + applied.stderr);
  const updated = wtOf(old, "v1.3.0");
  assert.match(git(updated, "diff", "--cached", "--", RECORD).stdout, /^\+ +"scripts\/check-secrets": /m, "the update writes a new hash for the script");
  assertClean(updated, ["staged"], "an update, before its commit");
});

test("real-secret-in-record-found: a secret put in the record is found, and nothing else in it is", { skip }, () => {
  // Fixed values put together at run time, so none is committed here and none passes by chance.
  const planted = {
    "an AWS key": { deploy: `AKIA${"Q3ZT5WXN"}${"7KBM2RLD"}` },
    "a GitHub token": { deploy: `ghp_${"x7Kq9Lm2Np4Rs6Tv"}${"8Wy0Zb1Cd3Ef5Gh7Jk9M"}` },
    "a client secret of 40 letters and digits": { client_secret: `${"q7Xv2Rk9Tz4Wn8Ld5Ps1"}${"Hg6Jm3Bc0Fy7Vt2Qx9Kr"}` },
    "a client secret of 64 hex digits": { client_secret: sha("a made-up client secret") },
    "64 bare hex digits under a file name with secret in it": { "scripts/check-secrets2": sha("a made-up secret beside the files") },
  };
  const proj = adoptProject();
  commitAll(proj, "chore: pmx-adopt");
  const clean = record(proj);
  const report = path.join(tmp(), "report.json");
  for (const [what, entry] of Object.entries(planted)) {
    // Given a record with one secret in it, in the only commit of the branch
    const [[name, value]] = Object.entries(entry);
    writeRecord(proj, name.includes("/") ? { ...clean, files: { ...clean.files, [name]: value } } : { ...clean, [name]: value });
    git(proj, "add", RECORD);
    git(proj, "commit", "-q", "--amend", "--no-edit");
    // When the project's check scans the branch, then it fails, and the only finding is the secret's own line
    assert.equal(checkSecrets(proj, "range", "main..HEAD").status, 1, what);
    spawnSync("gitleaks", ["git", "--log-opts=main..HEAD", "--redact", "--no-banner", "--exit-code", "0", "-f", "json", "-r", report, proj], { env });
    const lines = read(proj, RECORD).split("\n");
    const expected = [{ file: RECORD, line: lines.findIndex((line) => line.includes(value)) + 1 }];
    assert.deepEqual(JSON.parse(readFileSync(report, "utf8")).map((f) => ({ file: f.File, line: f.StartLine })), expected, what);
  }
});

test("both-record-forms-update: a record with bare or with named hashes gives the same update, which writes named ones", () => {
  const args = ["--source", source(), "--to", "v1.2.0"];
  const preview = (proj, form, ...more) => {
    commitRecord(proj, form);
    const r = update(proj, [...args, ...more]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    return r;
  };
  const assertNamed = (proj) => {
    const { files, blocks } = record(wtOf(proj));
    const hashes = Object.entries({ ...files, ...blocks });
    assert.ok(hashes.length > 50, "the record lists pmaster's files");
    assert.deepEqual(hashes.filter(([, hash]) => !/^sha256:[0-9a-f]{64}$/.test(hash)), []);
  };

  // Given a new project that changed scripts/doctor, which the release changes too
  const made = initProject();
  write(made, "scripts/doctor", read(made, "scripts/doctor").replace("\n", "\n# the project's own line\n"));
  commitAll(made, "own doctor");
  // When it is previewed with each form of the record, then the plan is the same to the digest
  const plan = preview(made, "bare").stdout;
  assert.match(plan, /^\s*replace AGENTS\.md$/m);
  assert.match(plan, /^\s*add scripts\/new-tool$/m);
  assert.match(plan, /^\s*delete \.editorconfig$/m);
  assert.match(plan, /^\s*choose scripts\/doctor \(changed here and in pmaster\): keep/m);
  assert.equal(preview(made, "named").stdout, plan);
  // And a merge finds the file as pmaster last wrote it with both
  const merge = ["--choose", "scripts/doctor=merge"];
  const merged = preview(made, "named", ...merge).stdout;
  assert.match(merged, /^\s*choose scripts\/doctor \(changed here and in pmaster\): merge \[/m);
  const bare = preview(made, "bare", ...merge);
  assert.equal(bare.stdout, merged);
  const applied = update(made, [...args, ...merge, "--yes", digestOf(bare)]);
  assert.equal(applied.status, 0, applied.stdout + applied.stderr);
  const doctor = read(wtOf(made), "scripts/doctor");
  assert.ok(doctor.includes("# the project's own line\n") && doctor.includes("# fixture v1.2.0\n"), "both sides are in the merged file");
  assertNamed(made);

  // Given a connected project, whose rules hold a pmaster block
  const connected = adoptProject();
  landAdopt(connected);
  const blocks = preview(connected, "bare").stdout;
  assert.match(blocks, /^\s*replace AGENTS\.md \(pmaster block\)$/m);
  const named = preview(connected, "named");
  assert.equal(named.stdout, blocks);
  const taken = update(connected, [...args, "--yes", digestOf(named)]);
  assert.equal(taken.status, 0, taken.stdout + taken.stderr);
  assertNamed(connected);
});

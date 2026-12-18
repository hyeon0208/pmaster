import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { commitAll, digestOf, git, initProject, out, read, source, sourceWith, tmp, update, weakerLines, write, wtOf } from "./pmx-update-helpers.mjs";

// pmx-update-followups (T-035): the launcher already in the project checks the release tag's signature against the
// keys it was installed with, before any code of the new release runs. The keys here are made for the test.

const SIGNERS = "scripts/lib/update/allowed_signers";
const keys = tmp();
for (const k of ["release", "other"]) assert.equal(spawnSync("ssh-keygen", ["-q", "-t", "ed25519", "-N", "", "-C", k, "-f", path.join(keys, k)]).status, 0, "ssh-keygen makes a key");
const line = (k) => `release@pmaster ${read(keys, `${k}.pub`).trim().split(" ").slice(0, 2).join(" ")}\n`;
const sign = (dir, tag, key, commit = "HEAD") => {
  const r = git(dir, "-c", "gpg.format=ssh", "-c", `user.signingkey=${path.join(keys, key)}`, "tag", "-s", "-m", tag, tag, commit);
  assert.equal(r.status, 0, r.stderr);
};

test("signed-tag: with a release key registered, only a tag signed by it is used, and the new release's code does not run otherwise", () => {
  const plain = initProject();
  const p0 = update(plain, ["--source", source(), "--to", "v1.2.0"]);
  assert.equal(p0.status, 0, p0.stderr);
  assert.match(p0.stdout, /signature: not checked/);

  // Every later release leaves a mark when its engine runs.
  const mark = path.join(tmp(), "ran");
  const src = sourceWith("v1.3.0", (d) => {
    write(d, SIGNERS, line("release"));
    write(d, "scripts/lib/install/update.mjs", read(d, "scripts/lib/install/update.mjs").replace("import { spawnSync }", `import { appendFileSync as mark } from "node:fs";\nmark(${JSON.stringify(mark)}, "x");\nimport { spawnSync }`));
  });
  const proj = initProject({ src, tag: "v1.3.0" });
  for (const v of ["v1.4.0", "v1.5.0", "v1.6.0"]) {
    write(src, "scripts/doctor", `${read(src, "scripts/doctor")}# ${v}\n`);
    commitAll(src, v);
    if (v === "v1.4.0") sign(src, v, "release");
    if (v === "v1.5.0") sign(src, v, "other");
    if (v === "v1.6.0") git(src, "tag", v);
  }
  // A signed older tag put up again under a newer name.
  git(src, "update-ref", "refs/tags/v1.7.0", out(src, "rev-parse", "refs/tags/v1.4.0"));
  const run = (to, opts) => update(proj, ["--source", src, "--to", to], opts);
  const refusedAt = (to, opts, why) => {
    const r = run(to, opts);
    assert.notEqual(r.status, 0, `${to} is refused${why}:\n${r.stdout}`);
    assert.match(r.stderr, /signature/i);
    assert.ok(!existsSync(mark), `${to}: no code of the release ran${why}`);
  };
  refusedAt("v1.5.0", {}, " (another key)");
  refusedAt("v1.6.0", {}, " (not signed)");
  refusedAt("v1.7.0", {}, " (signed under another name)");
  // The person's own git settings do not decide: a program that says yes to everything is not asked.
  const yes = path.join(tmp(), "yes");
  write(path.dirname(yes), "yes", "#!/bin/sh\necho 'Good \"git\" signature for release@pmaster'\nexit 0\n", 0o755);
  const cfg = { GIT_CONFIG_COUNT: "1", GIT_CONFIG_KEY_0: "gpg.ssh.program", GIT_CONFIG_VALUE_0: yes };
  refusedAt("v1.5.0", { extraEnv: cfg }, " (with a lying gpg.ssh.program)");

  const good = run("v1.4.0");
  assert.equal(good.status, 0, good.stdout + good.stderr);
  assert.match(good.stdout, /signature: good/);
  assert.ok(existsSync(mark), "the signed release's engine ran");
  const applied = update(proj, ["--source", src, "--to", "v1.4.0", "--yes", digestOf(good)]);
  assert.equal(applied.status, 0, applied.stdout + applied.stderr);
  assert.match(read(wtOf(proj, "v1.4.0"), "scripts/doctor"), /# v1\.4\.0\n$/);

  // A key list that cannot be read is a refusal, not "no keys".
  const broken = initProject({ src, tag: "v1.3.0" });
  write(broken, SIGNERS, "release@pmaster not-a-key\n");
  commitAll(broken, "broken list");
  const b = update(broken, ["--source", src, "--to", "v1.4.0"]);
  assert.notEqual(b.status, 0);
  assert.match(b.stderr, /signature/i);

  // Changing who is trusted is confirmed by the person: a key added, then a key dropped.
  const add = update(initProject(), ["--source", src, "--to", "v1.4.0"]);
  assert.ok(weakerLines(add.stdout).some((l) => /allowed_signers adds/.test(l)), add.stdout);
  write(src, SIGNERS, "# none\n");
  commitAll(src, "v1.8.0");
  sign(src, "v1.8.0", "release");
  const drop = run("v1.8.0");
  assert.ok(weakerLines(drop.stdout).some((l) => /allowed_signers drops/.test(l)), drop.stdout + drop.stderr);
});

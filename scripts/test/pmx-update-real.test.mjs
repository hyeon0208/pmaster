import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { commitTag, digestOf, initProject, oldIgnore, read, repo, sourceWith, update, write, wtOf } from "./pmx-update-helpers.mjs";

// pmx-update-followups (T-035): the one slow test with the real scripts/verify on both sides (the others use a stub).
test("real-verify: a pmx-init project made before the .gitignore block is VERIFIED by the real scripts/verify after the update", () => {
  const src = sourceWith("v1.3.0", (d) => write(d, "scripts/verify", read(repo, "scripts/verify"), 0o755));
  write(src, "scripts/doctor", `${read(src, "scripts/doctor")}# fixture v1.4.0\n`);
  commitTag(src, "v1.4.0");
  const proj = initProject({ src, tag: "v1.3.0" });
  oldIgnore(proj);
  const p = update(proj, ["--source", src, "--to", "v1.4.0"]);
  assert.equal(p.status, 0, p.stdout + p.stderr);
  const r = update(proj, ["--source", src, "--to", "v1.4.0", "--yes", digestOf(p)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^verify: VERIFIED \(root/m, "the real verify's verdict line");
  const wt = wtOf(proj, "v1.4.0");
  assert.ok(existsSync(path.join(wt, ".pmaster/evidence")) && readdirSync(path.join(wt, ".pmaster/evidence")).length, "the real verify left its evidence");
  assert.match(read(wt, "scripts/doctor"), /# fixture v1\.4\.0\n$/);
  assert.match(read(wt, ".gitignore"), /^# pmaster:begin$/m);
});

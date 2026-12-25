import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { at, blockOf, commitAll, commitTag, digestOf, env, git, initProject, oldIgnore, out, outside, read, record, repo, sha, sourceWith, tmp, update, write, wtOf } from "./pmx-update-helpers.mjs";

// pmx-update-followups (T-035): the .gitignore block of pmx-init projects, and a base planned by the old release itself.

const MARKS = ["# pmaster:begin", "# pmaster:end"];
const ignored = (dir, f) => git(dir, "check-ignore", "-q", "--no-index", f).status === 0;

test("gitignore-block: the skill lines of .gitignore are a pmaster block that follows the release; the project's lines stay", () => {
  const fresh = initProject();
  const text = read(fresh, ".gitignore");
  assert.ok(text.includes(MARKS[0]) && text.includes(MARKS[1]), text);
  const block = blockOf(text, ...MARKS);
  assert.match(block, /^\.claude\/skills\/\*$/m);
  assert.match(block, /^!\.claude\/skills\/pmx-update\/$/m);
  assert.equal(record(fresh).blocks[".gitignore"], `sha256:${sha(block)}`);
  assert.ok(!outside(text, ...MARKS).includes(".claude/skills/"), "the skill lines are only in the block");

  const src = sourceWith("v1.3.0", (d) => {
    write(d, ".claude/skills/pmx-extra/SKILL.md", "---\nname: pmx-extra\ndescription: fixture\n---\n");
    write(d, ".gitignore", `${read(d, ".gitignore")}!.claude/skills/pmx-extra/\n`);
    write(d, "scripts/lib/install/install.mjs", read(d, "scripts/lib/install/install.mjs").replace('"pmx-update"];', '"pmx-update", "pmx-extra"];'));
  });
  const own = (t) => `.env.prod\n${t}\n# ours\n!.claude/skills/mine/\nsecret.txt\n`;
  const paths = [".claude/skills/mine/SKILL.md", ".claude/skills/other/SKILL.md", ".env.prod", "secret.txt", "node_modules/x", ".pmaster/state/x", ".claude/settings.local.json", "src/a.js"];
  // A project with the block, and one made before the block (its record has none).
  for (const old of [false, true]) {
    const proj = initProject();
    if (old) oldIgnore(proj);
    write(proj, ".gitignore", own(read(proj, ".gitignore")));
    commitAll(proj);
    const before = read(proj, ".gitignore");
    assert.equal(before.includes(MARKS[0]), !old);
    const was = paths.map((f) => ignored(proj, f));
    const p = update(proj, ["--source", src, "--to", "v1.3.0"]);
    assert.match(p.stdout, /^\s*replace \.gitignore \(pmaster block\)/m, p.stdout + p.stderr);
    const r = update(proj, ["--source", src, "--to", "v1.3.0", "--yes", digestOf(p)]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const wt = wtOf(proj, "v1.3.0");
    const now = read(wt, ".gitignore");
    assert.match(blockOf(now, ...MARKS), /^!\.claude\/skills\/pmx-extra\/$/m);
    assert.ok(!ignored(wt, ".claude/skills/pmx-extra/SKILL.md"), "the new skill folder is not ignored");
    assert.deepEqual(paths.map((f) => ignored(wt, f)), was, "nothing else changes between ignored and not");
    assert.equal(record(wt).blocks[".gitignore"], `sha256:${sha(blockOf(now, ...MARKS))}`);
    if (!old) assert.equal(outside(now, ...MARKS), outside(before, ...MARKS));
    else {
      const pm = (l) => /^!?\.claude\/skills\/(\*|pmx-[\w-]+\/|verify\/)$/.test(l) || l === ".claude/settings.local.json" || l === "/docs/raw/" || l.startsWith("# Claude Code: only the required skills");
      assert.equal(now.replace(`${blockOf(now, ...MARKS)}\n`, ""), before.split("\n").filter((l) => !pm(l)).join("\n"), "every other line, in order");
    }
  }

  // The project took the skills rule out: pmaster does not put it back unasked.
  const proj = initProject();
  oldIgnore(proj);
  write(proj, ".gitignore", read(proj, ".gitignore").replace(".claude/skills/*\n", ""));
  commitAll(proj);
  const p = update(proj, ["--source", src, "--to", "v1.3.0"]);
  assert.match(p.stdout, /^\s*choose \.gitignore .*: keep \[keep\|new\]/m);
  const r = update(proj, ["--source", src, "--to", "v1.3.0", "--yes", digestOf(p)]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(read(wtOf(proj, "v1.3.0"), ".gitignore"), read(proj, ".gitignore"));
});

// v1.3.0's own planner adds a line to SKILLS.md; v1.4.0 plans without it and changes SKILLS.md's first line.
const PLANNER = "scripts/lib/install/install.mjs";
function planners(extra = () => {}) {
  const src = sourceWith("v1.3.0", (d) => {
    write(d, PLANNER, read(d, PLANNER).replace('if (to === "SKILLS.md") text = skillsTable(text, skills);', 'if (to === "SKILLS.md") text = `${skillsTable(text, skills)}<!-- written by the v1.3.0 planner -->\\n`;'));
    extra(d);
  });
  assert.match(read(src, PLANNER), /written by the v1\.3\.0 planner/);
  const before = at(src, "v1.2.0"); // the planner and the engine before v1.3.0 changed them
  for (const f of [PLANNER, "scripts/lib/install/update.mjs"]) write(src, f, read(before, f));
  write(src, "SKILLS.md", read(src, "SKILLS.md").replace(/^# .*$/m, "# Skills of v1.4.0"));
  commitTag(src, "v1.4.0");
  return src;
}

test("old-planner: the base is what the old release's own planner writes; only a release tag before the target is run", () => {
  const src = planners();
  const script = path.join(src, "scripts", "pmx-update");
  const proj = initProject({ src, tag: "v1.3.0" });
  assert.match(read(proj, "SKILLS.md"), /written by the v1\.3\.0 planner/);

  // With a record: the project's change and the release's change both stay.
  const mine = initProject({ src, tag: "v1.3.0" });
  const body = read(mine, "SKILLS.md").split("\n");
  body.splice(Math.floor(body.length / 2), 0, "| a project row |");
  write(mine, "SKILLS.md", body.join("\n"));
  commitAll(mine);
  const pm = update(mine, ["--source", src, "--to", "v1.4.0", "--choose", "SKILLS.md=merge"]);
  assert.equal(pm.status, 0, pm.stdout + pm.stderr);
  const rm = update(mine, ["--source", src, "--to", "v1.4.0", "--choose", "SKILLS.md=merge", "--yes", digestOf(pm)]);
  assert.equal(rm.status, 0, rm.stdout + rm.stderr);
  const m = read(wtOf(mine, "v1.4.0"), "SKILLS.md");
  assert.match(m, /# Skills of v1\.4\.0/);
  assert.match(m, /a project row/);
  assert.doesNotMatch(m, /written by the v1\.3\.0 planner/);

  // Without a record: an untouched file is replaced, not put to choose.
  const bare = (p) => { rmSync(path.join(p, ".pmaster/installed.json")); commitAll(p, "no record"); return p; };
  bare(proj);
  const p = update(proj, ["--project", proj, "--source", src, "--to", "v1.4.0", "--base", "v1.3.0"], { script });
  assert.equal(p.status, 0, p.stdout + p.stderr);
  assert.match(p.stdout, /^\s*replace SKILLS\.md$/m, p.stdout);
  assert.match(p.stdout, /Base files: planned by v1\.3\.0 itself/);

  // A record naming a commit that is not a release before the target: that commit's code is never run.
  const mark = path.join(tmp(), "ran");
  git(src, "switch", "-q", "-c", "side", "v1.3.0");
  write(src, PLANNER, `import { writeFileSync as mark } from "node:fs";\nmark(${JSON.stringify(mark)}, "x");\n${read(src, PLANNER)}`);
  write(src, "scripts/lib/install/update.mjs", `import ${JSON.stringify("./install.mjs")};\n${read(src, "scripts/lib/install/update.mjs").replace(/^#!.*\n/, "")}`);
  commitAll(src, "a branch commit");
  const side = out(src, "rev-parse", "HEAD");
  git(src, "switch", "-q", "main");
  write(mine, ".pmaster/installed.json", JSON.stringify({ ...record(mine), commit: side }));
  const s = update(mine, ["--source", src, "--to", "v1.4.0", "--choose", "SKILLS.md=merge"]);
  assert.ok(!existsSync(mark), "the branch commit's planner did not run");
  assert.match(s.stdout + s.stderr, /SKILLS\.md/);

  // An old planner that fails, or prints a plan version this release does not know, leaves today's way.
  for (const [what, code] of [["fails", 'throw new Error("broken planner");'], ["speaks another version", 'if (process.argv.includes("--dump-plan")) { console.log(JSON.stringify({ version: 99 })); process.exit(0); }']]) {
    const bad = planners((d) => write(d, "scripts/lib/install/update.mjs", read(d, "scripts/lib/install/update.mjs").replace("const CHOICES", `${code}\nconst CHOICES`)));
    const b = bare(initProject({ src: bad, tag: "v1.3.0" }));
    const q = update(b, ["--project", b, "--source", bad, "--to", "v1.4.0", "--base", "v1.3.0"], { script: path.join(bad, "scripts", "pmx-update") });
    assert.equal(q.status, 0, `${what}: ${q.stdout}${q.stderr}`);
    assert.match(q.stdout, /Base files: planned by v1\.4\.0/, what);
  }
});

// The first release has no --dump-plan: its planFiles is called. Extra to the item (no v1.0.0 tag in a shallow checkout).
const hasV1 = spawnSync("git", ["rev-parse", "--verify", "--quiet", "v1.0.0^{commit}"], { cwd: repo }).status === 0;
test("base of the real v1.0.0: pmx-init files come from its own planner", { skip: !hasV1 && "no v1.0.0 tag here" }, async () => {
  const { ownPlan } = await import("../lib/install/old-plan.mjs");
  const dir = path.join(tmp(), "v1");
  git(path.dirname(dir), "clone", "-q", repo, dir);
  git(dir, "checkout", "-q", "v1.0.0");
  const proj = path.join(tmp(), "p");
  const answers = path.join(dir, "scripts/test/fixtures/pmx-init/default.answers.json");
  assert.equal(spawnSync(path.join(dir, "scripts", "pmx-init"), ["--answers", answers, "--out", proj], { encoding: "utf8", env }).status, 0);
  const plan = ownPlan(dir, proj);
  assert.ok(plan, "v1.0.0 planned itself");
  for (const f of ["AGENTS.md", "SKILLS.md", ".github/workflows/ci.yml", "scripts/verify"]) assert.equal(plan.files.get(f).data.toString("utf8"), read(proj, f), f);
});

// expert-guides (T-062): the short expert guides in docs/experts (role and viewpoint only), which stage skill reads which,
// what the folder AGENTS.md files say, and how projects get them.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { ANSWERS, at, commitAll, digestOf, env, initProject, read, repo, source, sourceWith, tmp, update, write, wtOf } from "./pmx-update-helpers.mjs";

const DIR = "docs/experts";
const EXPERTS = ["backend", "designer", "frontend", "infra", "planner", "qa", "security"];
const ALWAYS = ["planner", "qa", "security"];
const fileOf = (e) => `${DIR}/${e}.md`;
const BANNED = ["Spring", "Kotlin", "Java", "JPA", "Hibernate", "Kotest", "Gradle", "React", "Next.js", "Vite", "Vue", "TypeScript", "Node.js", "npm", "NestJS",
  "Prisma", "Django", "Rails", "Laravel", "FastAPI", "Terraform", "Kubernetes", "Docker", "AWS", "Vercel", "Playwright", "Tailwind", "Figma"];

function bannedIn(name, text) {
  const out = [];
  text.split("\n").forEach((line, i) => {
    for (const w of BANNED) {
      const re = new RegExp("(?<![A-Za-z0-9_])" + w.replace(/[.*+?^$()|[\]\\{}]/g, "\\$&") + "(?![A-Za-z0-9_])", "i");
      if (re.test(line)) out.push(name + ":" + (i + 1) + ": " + w);
    }
  });
  return out;
}

// Role and viewpoint only: a title, one paragraph and one list. Steps, tables and more headings would tell the model how
// to work, which the person decided against.
const FORM = /^# [^\n]+\n\nYou are [^\n]+\n\nWhat you look at:\n(- [^\n]+\n)+$/;

test("guides-written: seven short guides in English with a role and a viewpoint, and no framework", () => {
  assert.deepEqual(readdirSync(path.join(repo, DIR)).sort(), EXPERTS.map((e) => e + ".md"));
  for (const e of EXPERTS) {
    const text = read(repo, fileOf(e));
    assert.match(text, FORM, e);
    assert.ok(Buffer.byteLength(text) <= 1024, e + ": " + Buffer.byteLength(text) + " bytes, at most 1024");
    assert.doesNotMatch(text, /[가-힣一-龥]/, e);
  }
  const ok = "# A\n\nYou are a.\n\nWhat you look at:\n- b\n";
  assert.match(ok, FORM);
  for (const more of ["1. first\n", "\n## Steps\n", "| a | b |\n"]) assert.doesNotMatch(ok + more, FORM);
  assert.deepEqual(EXPERTS.flatMap((e) => bannedIn(fileOf(e), read(repo, fileOf(e)))), []);
  assert.deepEqual(bannedIn("x.md", "fine\nuse spring here\nthe Next.js app\njavascript, reaction"), ["x.md:2: Spring", "x.md:3: Next.js"], "the check does find them");
  assert.match(read(repo, "THIRD_PARTY_NOTICES.md").split("## garrytan/gstack")[1].split(/^## /m)[0], /docs\/experts\//);
  assert.match(read(repo, "SKILLS.md").split("\n").find((l) => l.includes("garrytan/gstack")), /docs\/experts\//);
});

const guidesIn = (text) => [...new Set([...text.matchAll(/docs\/experts\/([a-z-]+)\.md/g)].map((m) => m[1]))].sort();
const STAGES = {
  "pmx-plan": ["planner"], "design-sync": ["designer"], "be-feat": ["backend", "frontend", "security"], "fe-feat": ["backend", "frontend", "security"],
  "infra-check": ["infra", "security"], "pmx-tdd": ["qa"], verify: ["qa"],
};

test("guides-read: each stage skill sends the model to its guides before its first step", () => {
  for (const [skill, want] of Object.entries(STAGES)) {
    const text = read(repo, `.claude/skills/${skill}/SKILL.md`);
    assert.deepEqual(guidesIn(text), want, skill);
    const body = text.slice(text.indexOf("\n# "));
    const intro = body.slice(0, body.search(/^(## |\d+[a-z]?\. )/m));
    assert.deepEqual(guidesIn(intro), want, skill + ": before the first heading or step");
    for (const e of want) assert.ok(existsSync(path.join(repo, fileOf(e))), e);
  }
  const line = read(repo, ".claude/skills/fe-feat/SKILL.md").split("\n").find((l) => l.includes(fileOf("security")));
  for (const w of [/sign-in/, /payment/, /personal data/, /HTML/]) assert.match(line, w);
});

const FOLDERS = {
  product: "planner", "frontend/design": "designer", backend: "backend", frontend: "frontend", "templates/frontend/nextjs": "frontend", infra: "infra",
};

test("folders-point: the folder rules name their guide, the old Expert View is gone and its rules are kept", () => {
  for (const [dir, e] of Object.entries(FOLDERS)) assert.deepEqual(guidesIn(read(repo, dir + "/AGENTS.md")), [e], dir);
  const listed = spawnSync("git", ["ls-files", "--", "*AGENTS.md"], { cwd: repo, encoding: "utf8" }).stdout.trim().split("\n");
  assert.ok(listed.length >= 6);
  assert.deepEqual(listed.filter((f) => /^#+ Expert View/m.test(read(repo, f))), []);
  assert.match(read(repo, "backend/AGENTS.md"), /JSON only for a document read and written whole/);
  assert.match(read(repo, "backend/AGENTS.md"), /Every behavior has a test/);
  assert.match(read(repo, "frontend/design/AGENTS.md"), /none of the root hooks/);
  for (const d of ["frontend", "templates/frontend/nextjs"]) assert.match(read(repo, d + "/AGENTS.md"), /Spell out loading, error, disabled and empty states/, d);
  const design = read(repo, ".claude/skills/design-sync/SKILL.md");
  assert.doesNotMatch(design, /there is no design system to follow/);
  assert.match(design, /Follow the look the project already has/);
});

test("spring-exception: the rule for write services is followed by its exception for outside calls", () => {
  const app = "docs/reference-code/backend/spring-boot/application/[CONTEXT]_guidelines.md";
  const words = [/outside any transaction/, /in progress/, /checks the conditions again/, /cancel/, /result is unknown/, /another bean/];
  // The rule lives in the application guide (T-064); any other backend document that states it needs the exception too.
  const docs = readdirSync(path.join(repo, "docs/reference-code/backend/spring-boot"), { recursive: true })
    .filter((f) => f.endsWith(".md")).map((f) => `docs/reference-code/backend/spring-boot/${f}`);
  const stated = [];
  for (const f of ["backend/AGENTS.md", ...docs]) {
    const blocks = read(repo, f).split(/\n\s*\n/);
    const i = blocks.findIndex((b) => b.includes("XxxWriteService") && b.includes("@Transactional"));
    if (i < 0) continue;
    stated.push(f);
    const near = [blocks[i], blocks[i + 1] ?? ""].filter((b) => !b.startsWith("```"));
    assert.ok(near.some((b) => words.every((w) => w.test(b))), f + ": the whole exception right after the rule");
  }
  assert.ok(stated.includes(app), app + ": the rule");
});

const has = (dir) => EXPERTS.filter((e) => existsSync(path.join(dir, fileOf(e))));
// Every guide a file of the project names is there, except in a paragraph that says to skip the ones that are not (T-065).
const withoutSkipped = (text) => text.split("\n\n").filter((p) => !p.includes("Skip a guide that is not installed.")).join("\n\n");
function namedAreThere(dir) {
  const files = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith(".md") && !f.includes("node_modules") && (f.startsWith(".claude/skills/") || f.endsWith("AGENTS.md")));
  const named = [...new Set(files.flatMap((f) => guidesIn(withoutSkipped(read(dir, f)))))].sort();
  assert.ok(named.length > 0);
  assert.deepEqual(named.filter((e) => !has(dir).includes(e)), []);
}
const ALL = { backend: "spring-boot", kotlinPackage: "com.example.shop", frontend: "react-vite", design: "ai", infra: "terraform" };
const NONE = { backend: "none", frontend: "none", design: "none", infra: "none" };

test("guides-installed: a project gets the guides of the areas it has", () => {
  const all = initProject({ answers: ALL });
  assert.deepEqual(has(all), EXPERTS);
  namedAreThere(all);
  const none = initProject({ answers: NONE });
  assert.deepEqual(has(none), ALWAYS);
  namedAreThere(none);
  const next = initProject({ answers: { ...ALL, frontend: "nextjs" } });
  assert.deepEqual(guidesIn(read(next, "frontend/AGENTS.md")), ["frontend"]);
  namedAreThere(next);

  // Connected, with a stack pmaster does not know: its name is written in the answers.
  const proj = path.join(tmp(), "shop");
  for (const [f, t] of Object.entries({ "README.md": "# shop\n", "backend/main.go": "package main\n" })) write(proj, f, t);
  for (const a of [["init", "-q", "-b", "main"], ["add", "-A"], ["commit", "-q", "-m", "base"]]) spawnSync("git", a, { cwd: proj, env });
  const answers = path.join(tmp(), "answers.json");
  writeFileSync(answers, JSON.stringify({ ...ANSWERS, ...NONE, adopt: true, backend: "go-chi", checks: [{ name: "t", cwd: "backend", command: "go test ./...", paths: ["backend/"] }] }));
  const r = spawnSync(path.join(at(source(), "v1.1.0"), "scripts", "pmx-init"), ["--adopt", proj, "--answers", answers, "--yes"], { encoding: "utf8", env });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(has(proj), ["backend", ...ALWAYS]);
  namedAreThere(proj);
});

test("guides-updated: an older project gets them, and one that both sides changed is kept and shown", () => {
  const drop = (d) => rmSync(path.join(d, DIR), { recursive: true, force: true });
  const old = sourceWith("v1.3.0", drop);
  const next = sourceWith("v1.3.0", drop);
  for (const [tag, extra] of [["v1.4.0", ""], ["v1.5.0", "- new line\n"]]) {
    for (const e of EXPERTS) write(next, fileOf(e), read(repo, fileOf(e)) + extra);
    for (const a of [["add", "-A"], ["commit", "-q", "-m", tag], ["tag", tag]]) spawnSync("git", a, { cwd: next, env });
  }
  const proj = initProject({ tag: "v1.3.0", src: old, answers: ALL });
  assert.deepEqual(has(proj), []);
  const apply = (to) => {
    const p = update(proj, ["--source", next, "--to", to]);
    assert.equal(p.status, 0, p.stdout + p.stderr);
    const r = update(proj, ["--source", next, "--to", to, "--yes", digestOf(p)]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    return p.stdout;
  };
  apply("v1.4.0");
  assert.deepEqual(has(wtOf(proj, "v1.4.0")), EXPERTS);
  commitAll(wtOf(proj, "v1.4.0"));
  spawnSync("git", ["merge", "-q", "--ff-only", "chore/pmx-update-v1.4.0"], { cwd: proj, env });

  write(proj, fileOf("qa"), read(proj, fileOf("qa")) + "- our own line\n");
  commitAll(proj);
  assert.match(apply("v1.5.0"), /^\s*choose docs\/experts\/qa\.md\b.*keep/m);
  const after = wtOf(proj, "v1.5.0");
  assert.match(read(after, fileOf("qa")), /our own line/);
  assert.doesNotMatch(read(after, fileOf("qa")), /new line/);
  assert.match(read(after, fileOf("security")), /new line/);
});

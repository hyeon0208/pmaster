// backend-standards (T-062): expert backend standards in docs/standards/backend, how be-feat picks them, how projects get
// them, and the record of the comparison that shows they help.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { ANSWERS, adoptProject, at, commitAll, digestOf, env, initProject, read, repo, source, sourceWith, tmp, update, write, wtOf } from "./pmx-update-helpers.mjs";

const DIR = "docs/standards/backend";
const TOPICS = ["access-and-errors", "concurrency", "external-calls"];
const FILES = TOPICS.flatMap((t) => [`${DIR}/${t}.ko.md`, `${DIR}/${t}.md`]);
const SECTIONS = {
  en: ["When to read", "Questions to answer first", "Choices", "Bad and good", "How to check"],
  ko: ["언제 읽나", "먼저 답할 질문", "상황별 선택", "나쁜 예와 좋은 예", "확인 방법"],
};
const BANNED = ["Spring", "Kotlin", "Java", "JPA", "Hibernate", "Kotest", "MockK", "Gradle", "gradlew", "@Transactional", "NestJS", "Next.js", "Node.js", "npm",
  "Prisma", "TypeORM", "Django", "Rails", "Laravel", "FastAPI", "Express", "seat", "seats", "좌석", "예매"];

// Whole words for English (a Korean particle may follow: "Spring은"), any place for Korean.
function bannedIn(name, text) {
  const out = [];
  const esc = (w) => w.replace(/[.*+?^$()|[\]\\{}]/g, "\\$&");
  text.split("\n").forEach((line, i) => {
    for (const w of BANNED) {
      const re = /[가-힣]/.test(w) ? new RegExp(esc(w)) : new RegExp("(?<![A-Za-z0-9_])" + esc(w) + "(?![A-Za-z0-9_])", "i");
      if (re.test(line)) out.push(name + ":" + (i + 1) + ": " + w);
    }
  });
  return out;
}
const shape = (text) => ({
  headings: (text.match(/^#{1,6} /gm) ?? []).length,
  rows: (text.match(/^\|/gm) ?? []).length,
  fences: (text.match(/^```/gm) ?? []).length,
  links: (text.match(/\]\(/g) ?? []).length,
  updated: /<!-- updated: (\d{4}-\d{2}-\d{2}) -->/.exec(text)?.[1] ?? "no updated line",
});

test("standards-docs: three topics in one form, in two languages, with no framework and no example of the comparison task", () => {
  assert.deepEqual(readdirSync(path.join(repo, DIR)).sort(), FILES);
  for (const t of TOPICS) {
    const [en, ko] = [read(repo, DIR + "/" + t + ".md"), read(repo, DIR + "/" + t + ".ko.md")];
    for (const [lang, text, max] of [["en", en, 5 * 1024], ["ko", ko, 8 * 1024]]) {
      const parts = text.split(/^## /m).slice(1).map((p) => ({ title: p.split("\n")[0].trim(), body: p.split("\n").slice(1).join("\n").trim() }));
      assert.deepEqual(parts.map((p) => p.title), SECTIONS[lang], t + " " + lang);
      for (const p of parts) assert.ok(p.body.length > 0, t + " " + lang + ": " + p.title + " is empty");
      assert.ok(Buffer.byteLength(text) <= max, t + " " + lang + ": " + Buffer.byteLength(text) + " bytes, at most " + max);
    }
    assert.deepEqual(shape(ko), shape(en), t + ": the translation has the same shape");
    assert.match(shape(en).updated, /^\d{4}/, t);
  }
  assert.deepEqual(FILES.flatMap((f) => bannedIn(f, read(repo, f))), []);
  assert.deepEqual(bannedIn("x.md", "fine\nuse spring here\nSpring은\nsetup.gradlew\n좌석을 잠근다\njavascript, expression"),
    ["x.md:2: Spring", "x.md:3: Spring", "x.md:4: gradlew", "x.md:5: 좌석"], "the check does find them");
});

const standardsIn = (text) => [...new Set([...text.matchAll(/docs\/standards\/backend\/([a-z-]+)\.md/g)].map((m) => m[1]))].sort();
const tableRows = (text) => text.split("\n").filter((l) => /^\s*\|/.test(l)).join("\n");

test("standards-picked: be-feat's table sends each kind of change to its topics and shows the choice", () => {
  const skill = read(repo, ".claude/skills/be-feat/SKILL.md");
  assert.deepEqual(standardsIn(tableRows(skill)), TOPICS);
  for (const t of standardsIn(skill)) assert.ok(existsSync(path.join(repo, DIR, t + ".md")), t);
  assert.match(skill, /show the person one line/i);
  assert.ok(read(repo, "backend/AGENTS.md").includes(DIR));
});

test("spring-exception: the rule for write services names its exception for outside calls", () => {
  const app = "docs/reference-code/backend/spring-boot/application/[CONTEXT]_guidelines";
  for (const f of ["backend/AGENTS.md", app + ".md", app + ".ko.md"]) {
    const blocks = read(repo, f).split(/\n\s*\n/);
    const i = blocks.findIndex((b) => b.includes("XxxWriteService") && b.includes("@Transactional"));
    assert.ok(i >= 0, f + ": the rule");
    assert.ok([blocks[i], blocks[i + 1] ?? ""].some((b) => b.includes("external-calls.md")), f + ": the exception right after the rule");
  }
});

const hasAll = (dir) => FILES.filter((f) => !existsSync(path.join(dir, f)));
const SPRING = { backend: "spring-boot", kotlinPackage: "com.example.shop" };

test("standards-installed: a project with a backend gets them, whatever its stack; one without does not", () => {
  const made = initProject({ answers: SPRING });
  assert.deepEqual(hasAll(made), []);
  for (const t of standardsIn(read(made, ".claude/skills/be-feat/SKILL.md"))) assert.ok(existsSync(path.join(made, DIR, t + ".md")), t);
  assert.ok(!existsSync(path.join(initProject(), "docs/standards/backend")), "backend none");

  const spring = adoptProject({ extra: { "backend/build.gradle.kts": 'plugins { id("org.springframework.boot") version "4.1.0" }\n' } });
  assert.deepEqual(hasAll(spring), []);
  assert.ok(!existsSync(path.join(adoptProject(), "docs/standards/backend")), "adopt, backend none");

  // Another stack: its name is written in the answers.
  const proj = path.join(tmp(), "shop");
  for (const [f, t] of Object.entries({ "README.md": "# shop\n", "backend/main.go": "package main\n" })) write(proj, f, t);
  for (const a of [["init", "-q", "-b", "main"], ["add", "-A"], ["commit", "-q", "-m", "base"]]) spawnSync("git", a, { cwd: proj, env });
  const answers = path.join(tmp(), "answers.json");
  writeFileSync(answers, JSON.stringify({ ...ANSWERS, adopt: true, backend: "go-chi", checks: [{ name: "t", cwd: "backend", command: "go test ./...", paths: ["backend/"] }] }));
  const r = spawnSync(path.join(at(source(), "v1.1.0"), "scripts", "pmx-init"), ["--adopt", proj, "--answers", answers, "--yes"], { encoding: "utf8", env });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(hasAll(proj), []);
});

test("standards-updated: an older project gets them, and one it changed is kept and shown", () => {
  const old = sourceWith("v1.3.0", (d) => rmSync(path.join(d, "docs/standards"), { recursive: true }));
  const put = (d, extra) => { for (const f of FILES) write(d, f, read(repo, f) + extra); };
  const next = sourceWith("v1.3.0", (d) => rmSync(path.join(d, "docs/standards"), { recursive: true }));
  for (const [tag, extra] of [["v1.4.0", ""], ["v1.5.0", "\nnew line\n"]]) {
    put(next, extra);
    for (const a of [["add", "-A"], ["commit", "-q", "-m", tag], ["tag", tag]]) spawnSync("git", a, { cwd: next, env });
  }
  const proj = initProject({ tag: "v1.3.0", src: old, answers: SPRING });
  assert.equal(hasAll(proj).length, FILES.length);
  const apply = (to) => {
    const p = update(proj, ["--source", next, "--to", to]);
    assert.equal(p.status, 0, p.stdout + p.stderr);
    const r = update(proj, ["--source", next, "--to", to, "--yes", digestOf(p)]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    return p.stdout;
  };
  apply("v1.4.0");
  assert.deepEqual(hasAll(wtOf(proj, "v1.4.0")), []);
  commitAll(wtOf(proj, "v1.4.0"));
  spawnSync("git", ["merge", "-q", "--ff-only", "chore/pmx-update-v1.4.0"], { cwd: proj, env });

  const [mine, other] = [DIR + "/concurrency.md", DIR + "/external-calls.md"];
  write(proj, mine, read(proj, mine) + "\nour own rule\n");
  commitAll(proj);
  const preview = apply("v1.5.0");
  assert.match(preview, /^\s*choose docs\/standards\/backend\/concurrency\.md\b.*keep/m);
  assert.match(read(wtOf(proj, "v1.5.0"), mine), /our own rule/);
  assert.doesNotMatch(read(wtOf(proj, "v1.5.0"), mine), /new line/);
  assert.match(read(wtOf(proj, "v1.5.0"), other), /new line/);
});

// The verdict table of intent.md. runs: [{ arm, missing }]
const ARMS = ["now", "short", "docs"];
function verdict(runs) {
  const of = (arm, n = Infinity) => runs.filter((r) => r.arm === arm).slice(0, n);
  const sum = (arm, n) => of(arm, n).reduce((s, r) => s + r.missing, 0);
  const text = (n) => ARMS.map((a) => a + " " + sum(a, n)).join(", ");
  if (ARMS.some((a) => of(a).length !== of("now").length) || ![2, 4].includes(of("now").length)) return "each guide needs 2 runs, or 4";
  const n = of("now").length;
  if (sum("now", 2) === 0) return "nothing missing with the guides of now: this task cannot tell (" + text(2) + ")";
  const gap = sum("now", 2) - sum("docs", 2);
  if (gap <= 0) return "the documents do not help (" + text(2) + ")";
  if (gap <= 2 && n === 2) return "a gap of " + gap + " may be chance: 2 more runs of each (" + text(2) + ")";
  if (gap > 2 && n === 4) return "4 runs, but the first 2 had already decided (" + text(2) + ")";
  if (sum("docs", n) >= sum("now", n)) return "the documents do not help (" + text(n) + ")";
  if (sum("short", n) <= sum("docs", n)) return "ten questions do as well as the documents (" + text(n) + ")";
  return "ok";
}

test("standards-compared: the record is whole and its counts say the documents help", () => {
  const runsOf = (now, short, docs) => Object.entries({ now, short, docs }).flatMap(([arm, l]) => l.map((missing) => ({ arm, missing })));
  assert.equal(verdict(runsOf([4, 4], [3, 2], [1, 1])), "ok");
  assert.match(verdict(runsOf([0, 0], [0, 0], [0, 0])), /cannot tell/);
  assert.match(verdict(runsOf([2, 2], [2, 2], [2, 2])), /do not help/);
  assert.match(verdict(runsOf([2, 2], [2, 2], [2, 1])), /may be chance/);
  assert.match(verdict(runsOf([4, 4], [1, 1], [1, 1])), /ten questions/);
  assert.equal(verdict(runsOf([2, 2, 3, 3], [2, 2, 2, 2], [2, 1, 1, 1])), "ok");

  const dir = path.join(repo, "product/features/backend-standards/comparison");
  const rec = JSON.parse(readFileSync(path.join(dir, "result.json"), "utf8"));
  for (const a of ARMS) assert.match(rec.guides[a], /^[0-9a-f]{7,40}/, a + ": the commit of its guides");
  for (const k of ["model", "cli", "options", "requestSha", "startSha"]) {
    assert.equal(new Set(rec.runs.map((r) => r[k])).size, 1, k + " is the same in every run");
    assert.ok(rec.runs[0][k], k);
  }
  for (const r of rec.runs) {
    assert.deepEqual(Object.keys(r.items), ["1", "2", "3", "4", "5", "6", "7", "8", "9"], r.id);
    for (const [n, i] of Object.entries(r.items)) assert.ok(typeof i.ok === "boolean" && i.evidence?.length > 0, r.id + " item " + n);
    assert.ok(r.read.length > 0 && r.read.every((x) => x.file && x.bytes > 0), r.id + ": the guides it read");
    for (const f of [r.code, r.grading]) assert.ok(existsSync(path.join(dir, f)), r.id + ": " + f);
    if (r.arm === "docs") for (const f of [".claude/skills/be-feat/SKILL.md", DIR + "/concurrency.md", DIR + "/external-calls.md"]) assert.ok(r.read.some((x) => x.file === f), r.id + " did not read " + f);
  }
  assert.equal(verdict(rec.runs.map((r) => ({ arm: r.arm, missing: Object.values(r.items).filter((i) => !i.ok).length }))), "ok");
});

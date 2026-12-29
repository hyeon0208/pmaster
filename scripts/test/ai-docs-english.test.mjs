// ai-docs-english (T-071): documents only the AI reads are in English with no translation. check-docs refuses a
// translation in pmaster's docs/reference-code; a connected project's older ones (pmx-update leaves its reference alone)
// must not break its verify.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { planFiles } from "../lib/install/install.mjs";
import { adoptProject, ANSWERS, read, repo, tmp, write } from "./pmx-update-helpers.mjs";

const REF = "docs/reference-code";
const TRANSLATION = /\.[^./]+\.md$/;
const GUIDE = `${REF}/backend/spring-boot/[CONTEXT]_guidelines.md`, KO = GUIDE.replace(/\.md$/, ".ko.md");
const EN = "# B\n<!-- updated: 2026-12-08 -->\n\nText.\n", TRANSLATED = "# B\n<!-- updated: 2026-12-08 -->\n\n본문.\n";
const project = (a) => planFiles({ ...ANSWERS, backend: "spring-boot", kotlinPackage: "com.example.shop", frontend: "react-vite", ...a });

// check-docs on a small root; pmaster is told apart by its installer, which no project gets.
const INSTALLER = "scripts/lib/install/install.mjs";
function check(files, { pmaster }) {
  const dir = tmp();
  for (const [f, text] of Object.entries(files)) write(dir, f, text);
  if (pmaster) write(dir, INSTALLER, "");
  return spawnSync(process.execPath, [path.join(repo, "scripts/check-docs.mjs"), dir], { encoding: "utf8" });
}

test("aden-gone: the reference is English only, in pmaster and in a new project", () => {
  const files = readdirSync(path.join(repo, REF), { recursive: true }).filter((f) => f.endsWith(".md"));
  assert.ok(files.length >= 37);
  assert.deepEqual(files.filter((f) => TRANSLATION.test(f)), []);
  assert.deepEqual(files.filter((f) => /^Languages:|\.(ko|zh)\.md/m.test(read(repo, path.join(REF, f)))), []);
  for (const a of [{}, { frontend: "nextjs", docsLanguage: "ko" }]) {
    const got = [...project(a).keys()].filter((f) => f.startsWith(`${REF}/`));
    assert.ok(got.length > 0);
    assert.deepEqual(got.filter((f) => TRANSLATION.test(f)), []);
  }
  for (const f of ["README", "docs/pmaster/how-it-works", "docs/pmaster/documents"]) for (const lang of ["ko", "zh"]) assert.ok(existsSync(path.join(repo, `${f}.${lang}.md`)), `${f}.${lang}.md`);
});

test("aden-blocked: check-docs refuses a reference translation in pmaster, also one in step or without its English file", () => {
  assert.ok(existsSync(path.join(repo, INSTALLER)) && !project({}).has(INSTALLER), "the installer tells pmaster apart");
  for (const lang of ["ko", "ko-KR", "zh-Hans", "korean"]) {
    const name = GUIDE.replace(/\.md$/, `.${lang}.md`);
    for (const files of [{ [GUIDE]: EN, [name]: TRANSLATED }, { [name]: TRANSLATED }]) {
      const r = check(files, { pmaster: true });
      assert.equal(r.status, 1, lang);
      assert.ok(r.stderr.split("\n").some((l) => l.startsWith(`${name}: `) && /English only.*Delete/.test(l)), r.stderr);
    }
  }
  const r = check({ [GUIDE]: EN, "README.md": EN, "README.ko.md": TRANSLATED }, { pmaster: true });
  assert.equal(r.status, 0, r.stderr);
});

test("aden-connected: a connected project's translation in step passes, one out of step may be deleted", () => {
  const ok = check({ [GUIDE]: EN, [KO]: TRANSLATED }, { pmaster: false });
  assert.equal(ok.status, 0, ok.stderr);
  for (const old of [`${TRANSLATED}\n## 추가\n`, TRANSLATED.replace("12-08", "12-07"), `${TRANSLATED}\n| a |\n|---|\n`, TRANSLATED.replace(/<!--.*-->/, "")]) {
    const r = check({ [GUIDE]: EN, [KO]: old }, { pmaster: false });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /\[CONTEXT\]_guidelines\.ko\.md: /);
    assert.equal(r.stderr.match(/you may delete them, with the "Languages:" line/g)?.length, 1, r.stderr);
  }
});

test("aden-rule: AGENTS.md says it in pmaster, a new project and an adopted one", () => {
  const texts = { pmaster: read(repo, "AGENTS.md"), init: project({}).get("AGENTS.md").data.toString("utf8"), adopt: read(adoptProject(), "AGENTS.md") };
  for (const [where, text] of Object.entries(texts)) {
    const rule = text.split("\n").find((l) => l.includes("only the AI reads"));
    assert.ok(rule, where);
    for (const part of ["`AGENTS.md`", "skills", "`docs/experts/`", "`docs/reference-code/`", "in English", "no translation", "for a person", "`docsLanguage`"]) assert.ok(rule.includes(part), `${where}: ${part}`);
    assert.doesNotMatch(text, /`\.ko\.md` translation/, where);
  }
  for (const f of ["README.md", "README.ko.md", "README.zh.md"]) assert.doesNotMatch(read(repo, f).split("\n").find((l) => l.includes("`docs/reference-code/<area>/<stack>/`")), /\.ko\.md/, f);
});

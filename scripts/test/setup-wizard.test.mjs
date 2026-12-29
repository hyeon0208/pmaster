// setup-wizard (T-101): the pmx-init wizard shows where you are and what each choice means, and asks the setup first.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { QUESTIONS, normalize } from "../lib/install/answers.mjs";
import { planFiles } from "../lib/install/install.mjs";
import { terminal, widthOf } from "./terminal-screen.mjs";
import { tempDir } from "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const wizard = () => import("../lib/install/wizard.mjs");
const texts = async () => (await import("../lib/install/screen/text.mjs")).TEXT;

// A wizard running in a pretend terminal with a home folder of its own.
async function start({ lang = "ko", size, env = {}, githubLogin = "octo" } = {}) {
  const { runWizard } = await wizard();
  const home = tempDir("pmx-setup-");
  const t = terminal(size);
  const done = runWizard({ input: t.input, output: t.output, githubLogin, env: { HOME: home, LANG: lang, ...env } });
  done.catch(() => {});
  await t.press();
  return { ...t, home, done };
}
const asked = async (t, lang = "ko") => {
  const seen = t.text();
  return Object.entries((await texts())[lang].q).find(([, q]) => seen.includes(q.ask))?.[0] ?? (seen.includes((await texts())[lang].ui.confirm) ? "confirm" : null);
};
// Answers with the default (or keys for a question) until the question named "until" or the last screen.
async function goTo(t, until, keys = {}, lang = "ko") {
  const order = [];
  for (let i = 0; i < 40; i++) {
    const key = await asked(t, lang);
    assert.ok(key, "a known question is shown:\n" + t.text());
    if (key === until || key === "confirm") return order;
    order.push(key);
    await t.press(...(keys[key] ?? (key === "name" ? ["shop"] : [])), "enter");
  }
  throw new Error("the wizard does not end: " + order.join(", "));
}

test("each-screen-shows-where-and-why: progress, the answers so far, the choices and what the choice means", async () => {
  const t = await start();
  await goTo(t, "size");
  const seen = t.text();
  assert.match(seen, /3 \/ \d+/);
  assert.match(seen, /━+─+/);
  assert.match(seen, /✔ 문서 언어 +한국어\n ✔ 서비스 이름 +shop/);
  assert.match(seen, /○ 작음[^\n]*\n ● 중간[^\n]*\n ○ 큼/);
  assert.match(seen, /쇼핑몰, 예약 서비스/);
  await t.press("down");
  assert.match(t.text(), /○ 중간[^\n]*\n ● 큼/);
  assert.match(t.text(), /여러 팀이 나눠 맡고/);
  assert.doesNotMatch(t.text(), /쇼핑몰, 예약 서비스/);
});

test("shape-before-stack: only the stacks of the picked setup are asked, and full stack cannot be picked yet", async () => {
  for (const [keys, stacks, backend, frontend, design] of [
    [[], ["backend", "frontend"], "spring-boot", "react-vite", "ai"],
    [["down"], ["backend"], "spring-boot", "none", "none"],
    [["down", "down"], ["frontend"], "none", "react-vite", "ai"],
  ]) {
    const t = await start();
    const order = await goTo(t, "confirm", { shape: keys });
    const at = order.indexOf("shape");
    assert.deepEqual(order.filter((k) => k === "backend" || k === "frontend"), stacks);
    assert.ok(order.indexOf(stacks[0]) > at && at > 0, order.join(", "));
    assert.equal(order.includes("structure"), stacks.includes("backend"));
    assert.equal(order.includes("kotlinPackage"), stacks.includes("backend"));
    await t.press("enter");
    const { answers } = await t.done;
    assert.deepEqual([answers.backend, answers.frontend, answers.design], [backend, frontend, design]);
    assert.deepEqual(normalize(answers).errors, []);
  }
  const t = await start();
  await goTo(t, "shape", { size: ["up"] }); // small: full stack would fit best, so what can be picked is suggested
  assert.match(t.text(), /○ 풀스택 \(하나로\) 준비 중\S* *[^\n]*\n ● 화면과 서버 분리 추천/);
  await t.press("up", "enter");
  assert.equal(await asked(t), "shape", "Enter does not leave the question");
  assert.match(t.text(), /● 풀스택/);
  assert.match(t.text(), /아직 준비 중이라 고를 수 없습니다/);
});

test("structure-preview: moving over the folder structures shows their folders, good and bad", async () => {
  const t = await start({ size: { columns: 80, rows: 24 } });
  await goTo(t, "structure");
  const q = (await texts()).ko.q.structure.options;
  const seen = {};
  for (const key of ["feature-layered", "hexagonal", "layered"]) {
    seen[key] = t.text();
    assert.ok(seen[key].includes("● " + q[key].label), seen[key]);
    for (const line of q[key].tree) assert.ok(seen[key].includes(line.trimEnd()), key + ": " + line);
    assert.ok(seen[key].includes("장점 " + q[key].good) && seen[key].includes("단점 " + q[key].bad), seen[key]);
    const picked = await start();
    await goTo(picked, "structure");
    await picked.press(...Object.keys(seen).slice(1).map(() => "down"), "enter");
    assert.notEqual(await asked(picked), "structure", key + " can be picked");
    assert.doesNotMatch(picked.text(), /아직 준비 중이라 고를 수 없습니다/);
    if (key !== "layered") await t.press("down");
  }
  assert.equal(new Set(Object.values(seen)).size, 3);
  await t.press("enter");
  assert.notEqual(await asked(t), "structure", "one that is there can be picked");
});

test("fix-one-answer: a line of the last screen can be changed, and only open questions are asked again", async () => {
  const t = await start({ size: { columns: 100, rows: 50 } });
  await goTo(t, "confirm");
  const line = async (title) => {
    for (let i = 0; i < 20 && !t.text().includes("● " + title); i++) await t.press("down");
    await t.press("enter");
  };
  await line("구성");
  await t.press("down", "down", "enter"); // screens only
  assert.equal(await asked(t), "confirm");
  assert.doesNotMatch(t.text(), /○ 서버 +Kotlin|패키지 이름|폴더 구조/);
  await line("구성");
  await t.press("up", "up", "enter"); // apart again
  assert.deepEqual(await goTo(t, "confirm"), ["backend", "structure", "kotlinPackage"]);
  await line("서비스 이름");
  await t.press("s", "enter");
  assert.equal(await asked(t), "confirm");
  assert.match(t.text(), /com\.example\.shops/);
  assert.match(t.text(), /만들 폴더 +\S*shops\n/);
  const work = path.join(t.home, "work");
  mkdirSync(work);
  await line("기본 폴더");
  await t.press("/work", "enter");
  assert.equal(await asked(t), "confirm");
  assert.ok(t.text().includes(path.join(work, "shops").slice(-30)), "the suggested folder moves with the main folder");
  await line("만들 폴더");
  writeFileSync(path.join(work, "shops.txt"), "");
  await t.press(".txt", "enter");
  assert.equal(await asked(t), "out", "a file is not a folder: asked again, the answers stay");
  assert.match(t.text(), /! 쓸 수 없는 곳입니다/);
  await t.press("backspace", "backspace", "backspace", "backspace", "enter");
  assert.equal(await asked(t), "confirm");
  writeFileSync(path.join(work, "shopsx"), "");
  await line("서비스 이름");
  await t.press("x", "enter");
  assert.equal(await asked(t), "out", "the folder for the new name is a file: only the folder is asked again");
  await t.press("2", "enter");
  assert.equal(await asked(t), "confirm");
  await line("규모");
  await t.press("left");
  assert.equal(await asked(t), "confirm", "back from a fix goes to the last screen");
  for (let i = 0; i < 20 && !t.text().includes("● 이대로 만들기"); i++) await t.press("up");
  await t.press("enter");
  const { answers, out } = await t.done;
  assert.equal(answers.name, "shopsx");
  assert.equal(out, path.join(work, "shopsx2"));
});

test("three-languages: the picked language is used on every screen and no text is missing", async () => {
  const TEXT = await texts();
  const shapeOf = (v) => (v && typeof v === "object" ? (Array.isArray(v) ? "list" : Object.fromEntries(Object.entries(v).sort().map(([k, x]) => [k, shapeOf(x)]))) : typeof v);
  assert.deepEqual(shapeOf(TEXT.en), shapeOf(TEXT.ko));
  assert.deepEqual(shapeOf(TEXT.zh), shapeOf(TEXT.ko));
  for (const [lang, moves] of [["en", []], ["ko", ["down"]], ["zh", ["down", "down"]]]) {
    const t = await start({ lang: "en", size: { columns: 100, rows: 50 } });
    await t.press(...moves);
    assert.equal(await asked(t, lang), "docsLanguage", "the first question follows the cursor");
    await goTo(t, "confirm", { docsLanguage: [], aiLevel: ["up"], gitMode: ["down", "down"] }, lang);
    const seen = t.text();
    if (lang === "ko") assert.doesNotMatch(seen, /Create|创建/);
    if (lang === "en") assert.doesNotMatch(seen, /[가-힣\u4e00-\u9fff]/);
    if (lang === "zh") assert.doesNotMatch(seen, /[가-힣]/);
    assert.doesNotMatch(seen, /undefined/);
    await t.press("enter");
    assert.equal((await t.done).answers.docsLanguage, lang);
  }
});

test("fits-80x24: no screen is cut in a small window, and the longest last screen scrolls", async () => {
  for (const lang of ["en", "ko", "zh"]) {
    const t = await start({ lang, size: { columns: 80, rows: 24 } });
    const { ui, q } = (await texts())[lang];
    const fits = (what) => {
      const rows = t.text().split("\n");
      assert.equal(t.scrolled(), 0, lang + " " + what + " scrolls the window");
      assert.ok(rows[0].includes("◆ pmaster"), lang + " " + what + "\n" + t.text());
      assert.ok(rows.at(-1).includes("Esc"), lang + " " + what + " shows the keys\n" + t.text());
      assert.ok(rows.every((r) => widthOf(r) <= 80), what);
      assert.doesNotMatch(t.text(), /│ … +│/, lang + " " + what + " is cut\n" + t.text());
    };
    for (let key; (key = await asked(t, lang)) !== "confirm";) {
      const options = key === "docsLanguage" ? [] : Object.values(q[key].options ?? {});
      const shown = options.length && ["backend", "frontend"].includes(key) ? 2 : options.length;
      for (let i = 0; i < shown; i++) { fits(key + " " + i); await t.press("down"); }
      if (key === "name") {
        await t.press("A", "enter");
        fits("name error");
        await t.press("backspace", "shop");
      }
      if (key === "aiLevel") await t.press("up"); // choose yourself, so the git questions are looked at too
      if (key === "gitMode") await t.press("down", "down");
      await t.press("enter");
      fits("after " + key);
    }
    assert.ok(t.text().includes(ui.create));
    await t.press("up");
    fits("the end of the last screen");
    assert.ok(t.text().includes("● " + q.out.title), t.text());
    assert.ok(t.text().includes("↑ "), "says there is more above");
  }
});

test("nothing-lost: everything the wizard asked before is still asked, and the project is the one of the same answers file", async () => {
  const t = await start({ githubLogin: null });
  const order = await goTo(t, "confirm", { aiLevel: ["up"], gitMode: ["down", "down"], mergeInto: ["down"], needPR: ["up"], autoCommit: ["up"], githubOwner: ["octo"], infra: ["down"], frontend: ["down"], autoApply: ["down"] });
  for (const { key } of QUESTIONS) if (key !== "design") assert.ok(order.includes(key), key);
  assert.ok(order.includes("projectsDir") && order.includes("out"));
  await t.press("enter");
  const { answers, out } = await t.done;
  const file = { name: "shop", docsLanguage: "ko", gitMode: "custom", mergeInto: "dev", needPR: true, autoCommit: true, autoPush: false, backend: "spring-boot", kotlinPackage: "com.example.shop", structure: "feature-layered", frontend: "nextjs", design: "ai", infra: "none", autoApply: false, githubOwner: "octo" };
  assert.deepEqual(answers, file);
  assert.equal(out, path.join(t.home, "shop"));
  const a = planFiles(normalize(answers).answers), b = planFiles(normalize(file).answers);
  assert.deepEqual([...a.keys()], [...b.keys()]);
  for (const [rel, f] of a) assert.ok(f.data.equals(b.get(rel).data), rel);
  assert.equal(JSON.parse(readFileSync(path.join(t.home, ".config", "pmaster", "config.json"), "utf8")).projectsDir, t.home, "the main folder is remembered");
});

test("starts-without-install: the wizard opens in a copy with no node_modules, and projects do not get the screen tool", async () => {
  const dir = tempDir("pmx-clean-");
  mkdirSync(path.join(dir, "scripts"), { recursive: true });
  cpSync(path.join(repo, "scripts", "lib"), path.join(dir, "scripts", "lib"), { recursive: true });
  const code = "import(process.argv[1]).then(async (m) => { const { PassThrough } = await import('node:stream'); const o = new PassThrough(); o.on('data', (d) => process.stdout.write(d)); const i = new PassThrough(); m.runWizard({ input: i, output: o, env: { HOME: process.argv[2], LANG: 'en' } }).catch(() => {}); setTimeout(() => process.exit(0), 200); })";
  const r = spawnSync(process.execPath, ["-e", code, path.join(dir, "scripts", "lib", "install", "wizard.mjs"), dir], { cwd: dir, encoding: "utf8" });
  assert.match(r.stdout, /Which language should we use\?/, r.stderr);
  const vendor = path.join(repo, "scripts", "lib", "install", "screen", "vendor");
  for (const f of readdirSync(vendor)) {
    for (const [, from] of readFileSync(path.join(vendor, f), "utf8").matchAll(/^import .* from ['"]([^'"]+)['"]/gm)) assert.match(from, /^(\.\/|node:)/, f);
  }
  const { answers } = normalize({ name: "shop", githubOwner: "octo" });
  assert.ok(![...planFiles(answers).keys()].some((f) => f.includes("vendor/") || f.startsWith("scripts/lib/install/")));
  const notices = readFileSync(path.join(repo, "THIRD_PARTY_NOTICES.md"), "utf8");
  for (const name of ["bombshell-dev/clack", "fabiospampinato/fast-string-width", "43081j/fast-wrap-ansi", "terkelg/sisteransi"]) assert.ok(notices.includes("## " + name), name);
});

test("leave-creates-nothing: Esc and Ctrl+C make nothing and give the terminal back", async () => {
  for (const [until, key] of [["size", "esc"], ["name", "ctrlC"], ["confirm", "esc"], ["confirm", "ctrlC"], ["name", "\x04"], ["size", "\x04"], ["name", "end"], ["size", "end"]]) {
    const t = await start();
    await goTo(t, until);
    if (key === "end") t.input.end(); // the terminal is gone
    else await t.press(key);
    await assert.rejects(t.done, (e) => e.message === "cancelled" && e.lang === "ko");
    assert.deepEqual(readdirSync(t.home), [], until + " " + key);
    assert.equal(t.raw.at(-1), false, "keys work as before");
    assert.ok(t.all().endsWith("\x1b[?25h\x1b[?1049l"), "the cursor and the earlier screen are back");
  }
  assert.ok(!existsSync(path.join(repo, "shop")));
});

test("pmx-start-same-order: the conversation asks the setup before the stacks", () => {
  const skill = readFileSync(path.join(repo, ".claude", "skills", "pmx-start", "SKILL.md"), "utf8");
  const at = (s) => { const i = skill.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at("| setup |") < at("| `backend` |") && at("| setup |") < at("| `frontend` |"));
  const row = skill.slice(at("| setup |")).split("\n")[0];
  assert.match(row, /full stack[^|]*not available yet/);
  assert.match(row, /`none`/);
});

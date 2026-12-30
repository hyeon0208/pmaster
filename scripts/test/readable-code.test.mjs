// readable-code (T-102): the glossary every project gets, the naming rules in the AI's instructions, and the reviewer who
// looks at names. What the planning skill and AGENTS.md say is checked as text: whether an AI follows it is not.
// T-103: the folder structure picked for the server code, and a project that has none. T-104: core and links apart.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { reviewPrompt, lineup } from "../lib/auto/review.mjs";
import { normalize } from "../lib/install/answers.mjs";
import { planFiles, writeFiles } from "../lib/install/install.mjs";
import { runWizard } from "../lib/install/wizard.mjs";
import { adoptProject, commitAll, digestOf, env, git, initProject, out, read, repo, source, tmp, update, write, wtOf } from "./pmx-update-helpers.mjs";
import { terminal } from "./terminal-screen.mjs";

const GLOSSARY = "product/GLOSSARY.md";
const HEAD = { en: ["Term", "Code name", "Plain meaning"], ko: ["용어", "코드 이름", "쉬운 설명"], zh: ["术语", "代码名称", "通俗说明"] };
const base = { name: "shop", githubOwner: "me", gitMode: "fast", backend: "none", frontend: "none", design: "none", infra: "none" };
const answers = (more) => {
  const r = normalize({ ...base, ...more });
  assert.deepEqual(r.errors, []);
  return r.answers;
};
const rows = (text) => text.split("\n").filter((l) => l.startsWith("|"));
const cells = (row) => row.split("|").slice(1, -1).map((c) => c.trim());
// The empty table in the project's language: its head and the line under it, no example rows a reader could take for terms.
function assertEmptyGlossary(text, lang) {
  assert.deepEqual(rows(text).map(cells), [HEAD[lang], ["---", "---", "---"]], lang);
}
// A section of a document, from its heading to the next one of the same level.
function section(text, heading) {
  const level = heading.match(/^#+/)[0];
  const at = `\n${text}`.indexOf(`\n${heading}\n`);
  assert.ok(at >= 0, `no "${heading}" section`);
  return text.slice(at + heading.length).split(new RegExp(`\\n${level} `))[0];
}

test("glossary-in-new-project: every documents language gets its own empty table", () => {
  for (const lang of Object.keys(HEAD)) {
    const file = planFiles(answers({ docsLanguage: lang })).get(GLOSSARY);
    assert.ok(file, `${lang}: ${GLOSSARY} is written`);
    assertEmptyGlossary(file.data.toString("utf8"), lang);
  }
});

const MINE = "# Our words\n\n| Term | Code name | Plain meaning |\n|---|---|---|\n| Order | `order` | a confirmed purchase |\n";
// An existing project, not connected yet, and pmx-init --adopt run on it.
function existing(files) {
  const dir = path.join(tmp(), "shop");
  for (const [f, t] of Object.entries({ "README.md": "# shop\n", "src/app.js": "export const a = 1;\n", ...files })) write(dir, f, t);
  git(dir, "init", "-q", "-b", "main");
  git(dir, "remote", "add", "origin", "https://github.com/someone/shop.git");
  commitAll(dir, "base");
  return dir;
}
function adopt(dir, lang, ...args) {
  const cli = path.join(repo, "scripts", "pmx-init");
  const draft = JSON.parse(spawnSync(cli, ["--adopt", dir, "--print-answers"], { encoding: "utf8", env }).stdout);
  const file = path.join(tmp(), "answers.json");
  writeFileSync(file, JSON.stringify({ ...draft, docsLanguage: lang }));
  const r = spawnSync(cli, ["--adopt", dir, "--answers", file, ...args], { encoding: "utf8", env });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return r.stdout;
}

test("glossary-in-connected-project: made when missing, and never changed by connecting or updating", () => {
  for (const lang of Object.keys(HEAD)) {
    const dir = existing({});
    adopt(dir, lang, "--yes");
    assertEmptyGlossary(read(dir, GLOSSARY), lang);
  }

  const own = existing({ [GLOSSARY]: MINE });
  assert.match(adopt(own, "en", "--yes"), /^ {2}= product\/GLOSSARY\.md$/m, "the preview says it is kept");
  assert.equal(read(own, GLOSSARY), MINE);

  // A glossary in another place: the person hears about it before anything is written, and it stays as it is.
  const elsewhere = existing({ "docs/Glossary.md": MINE });
  write(elsewhere, "용어집.md", MINE); // not in git yet
  const preview = adopt(elsewhere, "en");
  assert.match(preview, /^ {2}! .*docs\/Glossary\.md.*용어집\.md.*product\/GLOSSARY\.md/m);
  assert.ok(!existsSync(path.join(elsewhere, GLOSSARY)), "the preview writes nothing");
  adopt(elsewhere, "en", "--yes");
  assertEmptyGlossary(read(elsewhere, GLOSSARY), "en");
  assert.equal(read(elsewhere, "docs/Glossary.md"), MINE);
  assert.doesNotMatch(adopt(existing({}), "en"), /^ {2}! .*glossary/im, "no such note without one");

  // An update: terms stay, and a project from before the glossary does not get one (planning makes it).
  const filled = initProject();
  write(filled, GLOSSARY, MINE);
  commitAll(filled);
  const older = initProject();
  rmSync(path.join(older, GLOSSARY));
  commitAll(older);
  const connected = adoptProject();
  write(connected, GLOSSARY, MINE);
  commitAll(connected);
  git(connected, "switch", "-q", "main");
  git(connected, "merge", "-q", "--ff-only", "chore/pmx-adopt");
  for (const [dir, want] of [[filled, MINE], [older, null], [connected, MINE]]) {
    const p = update(dir, ["--source", source(), "--to", "v1.2.0"]);
    assert.equal(p.status, 0, p.stdout + p.stderr);
    assert.doesNotMatch(p.stdout, /GLOSSARY/);
    const r = update(dir, ["--source", source(), "--to", "v1.2.0", "--yes", digestOf(p)]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const wt = wtOf(dir);
    assert.match(out(wt, "status", "--porcelain"), /scripts\/new-tool/, "the update was applied");
    assert.equal(existsSync(path.join(wt, GLOSSARY)) ? read(wt, GLOSSARY) : null, want);
  }
});

test("terms-kept-after-approval: planning asks about a clash before the approval and moves confirmed terms after it", () => {
  const plan = read(repo, ".claude/skills/pmx-plan/SKILL.md");
  const step = (n) => plan.split("\n").find((l) => l.startsWith(`${n}. `)) ?? "";
  assert.match(step(0), /Read .*`product\/GLOSSARY\.md`/, "read before the draft");

  const terms = section(plan, "## Terms");
  assert.match(terms, /Only terms the person confirms/);
  for (const part of ["the term", "code name (English)", "plain meaning"]) assert.ok(terms.includes(part), part);
  const clash = terms.split(/(?<=\.) /).find((s) => s.includes("another code name")) ?? "";
  assert.match(clash, /ask the person.*before the approval/, "a clash is asked about, in the same sentence");
  assert.match(plan, /^\| 용어 \| 코드 이름 \| 쉬운 설명 \|$/m, "the intent template has the table");

  assert.match(step(7), /the confirmed terms/, "the approval page shows them");
  assert.match(step(8), /approved: intent and acceptance/);
  assert.match(step(8), /Leave `product\/GLOSSARY\.md` as it is/, "planning does not write it: the file would stay behind in this folder");
  const feature = section(read(repo, ".claude/skills/pmx-run/SKILL.md"), "## 2. Procedure by type").split("**Feature**")[1].split("**Bug**")[0].split("\n");
  const at = (start) => feature.findIndex((l) => l.startsWith(start));
  assert.ok(at("1. ") >= 0 && at("1. ") < at("2a. ") && at("2a. ") < at("3. "), "after the approval of step 1, before the first commit of step 3");
  assert.match(feature[at("1. ")], /not approved, run `pmx-plan`/);
  const move = feature[at("2a. ")];
  assert.match(move, /copy the confirmed terms of the approved intent.*`product\/GLOSSARY\.md`/);
  assert.match(move, /on this task's branch/);
  assert.match(move, /missing, make it/);
  assert.match(move, /Skip this.*autonomous work/);
  assert.match(plan, /every piece but the first of the merge order, the line `Glossary: /, "a split copies them once");
  assert.match(read(repo, "scripts/lib/auto/prompts.mjs"), /do not (create or )?change .*product\/GLOSSARY\.md/i, "the leader of autonomous work is told so too");
});

test("naming-rules: the same rules reach every stack and connected projects", () => {
  const check = (text, heading, label) => {
    const s = section(text, heading);
    assert.match(s, /`product\/GLOSSARY\.md`.*when (it|the file) (is there|exists)/i, label);
    assert.match(s, /one name for one meaning/i, label);
    for (const what of ["folder", "class", "file", "method"]) assert.match(s, new RegExp(what, "i"), `${label}: ${what}`);
    for (const example of ["placeOrder", "cancelPayment", "Manager", "Util", "Helper", "Common", "process", "handle"]) assert.ok(s.includes(`\`${example}\``), `${label}: ${example}`);
    assert.match(s, /framework requires are fine/i, label);
    assert.match(s, /`handlePaymentError` is fine/, label);
    assert.match(s, /a folder name says .* class or file name .* method name what it does/i, label);
    assert.match(s, /only to (the )?names you add/i, label);
    assert.match(s, /do not rename/i, label);
  };
  for (const more of [{}, { backend: "spring-boot" }, { frontend: "react-vite" }, { backend: "spring-boot", frontend: "nextjs", design: "ai" }]) {
    for (const docsLanguage of ["ko", "en"]) {
      const a = answers({ ...more, docsLanguage });
      check(planFiles(a).get("AGENTS.md").data.toString("utf8"), "## Naming", JSON.stringify(more));
    }
  }
  const dir = existing({});
  adopt(dir, "ko", "--yes");
  check(read(dir, "AGENTS.md"), "### Naming", "connected");
});

const NAMES = /names the change adds.*product\/GLOSSARY\.md/i;
test("review-checks-names: a code reviewer who opens the repository looks at the new names", () => {
  const dir = tmp();
  const files = {
    ".gitignore": "/.env\n", "workflow.config.json": JSON.stringify({ docsLanguage: "en" }), "TASKS.md": "# Tasks\n\n## In Progress\n\n- [ ] T-001 note -> feature: demo -> verify: `x`\n\n## Completed\n",
    "product/features/demo/intent.md": "# demo intent\n\n<!-- pmx:ai-assumptions -->\n\n<!-- pmx:hard-decisions -->\n", "product/features/demo/acceptance.json": '{"items":[]}\n', "src/app.js": "export const a = 1;\n",
  };
  for (const [f, t] of Object.entries(files)) write(dir, f, t);
  git(dir, "init", "-q", "-b", "main");
  commitAll(dir, "init");
  git(dir, "switch", "-q", "-c", "feat/x");
  write(dir, "src/app.js", "export const processData = 2;\n");
  commitAll(dir);
  const review = (...args) => {
    const r = spawnSync(path.join(repo, "scripts", "review"), [...args], { cwd: dir, encoding: "utf8", env });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    return r.stdout;
  };
  for (const n of ["1", "3"]) assert.match(review("code", "demo", "--reviewers", n), NAMES, `${n} reviewers`);
  assert.doesNotMatch(review("plan", "demo", "--reviewers", "1"), NAMES);

  // Autonomous work: with outside models in the other seats too, the seat that asks for names is one that opens the code.
  for (const [count, external] of [[1, []], [2, [{ name: "a" }]], [3, [{ name: "a" }, { name: "b" }]]]) {
    const asked = lineup({ count, changed: ["src/app.js"], external }).filter((seat) =>
      NAMES.test(reviewPrompt({ seat, words: "", acceptance: null, diff: "", open: [], decisions: "", canRun: seat.kind === "claude" })));
    assert.deepEqual(asked.map((s) => s.kind), ["claude"], `${count} reviewers`);
  }
});

// ---------- T-103: the folder structure ----------

const SERVER = { backend: "spring-boot", kotlinPackage: "com.acme.shop" };
const PICKED = Object.fromEntries(["feature-layered", "hexagonal", "layered"].map((structure) => [structure, { ...SERVER, structure }]));
const REFERENCE = "docs/reference-code/backend/spring-boot/";
const textOf = (files, f) => files.get(f)?.data.toString("utf8");
const configOf = (files) => JSON.parse(textOf(files, "workflow.config.json"));
const serverOf = (config) => config.apps?.find((a) => a.stack === "spring-boot");
const node = (script, ...args) => spawnSync(process.execPath, [path.join(repo, script), ...args], { encoding: "utf8", env });
// The server code and its guides: what another structure's folders must not be in.
const serverFiles = (files) => [...files].filter(([f, { data }]) => (f.startsWith("backend/") || f.startsWith(REFERENCE)) && !data.includes(0));

// The wizard's answers when the keys are pressed at the question about the folders (more: at others); the default everywhere else.
async function wizardAnswers(size, structure = [], more = []) {
  const t = terminal();
  const done = runWizard({ input: t.input, output: t.output, githubLogin: "octo", env: { HOME: tmp(), LANG: "en" } });
  done.catch(() => {});
  await t.press();
  const keys = [["What is the service called?", ["shop"]], ["How big is the service?", size], ["How should the server code be split", structure], ...more];
  for (let i = 0; i < 30 && !t.text().includes("Create it"); i++) {
    const seen = t.text();
    await t.press(...(keys.find(([ask]) => seen.includes(ask))?.[1] ?? []), "enter");
  }
  await t.press("enter");
  return (await done).answers;
}

test("structure-chosen: the wizard, an answers file and the conversation can pick layered, and others are refused with what can be picked", async () => {
  assert.equal((await wizardAnswers([])).structure, "feature-layered", "the default of a medium service");
  assert.equal((await wizardAnswers(["up"])).structure, "layered", "suggested for a small one");
  assert.equal((await wizardAnswers([], ["down", "down"])).structure, "layered", "picked by hand");

  assert.equal(answers(PICKED.layered).structure, "layered");
  assert.equal(answers(SERVER).structure, "feature-layered", "an answers file without it");
  for (const structure of ["modules", "onion"]) {
    const { errors } = normalize({ ...base, ...SERVER, structure });
    assert.equal(errors.length, 1, structure);
    assert.match(errors[0], /^structure: .*feature-layered, hexagonal, layered/, structure);
  }
  assert.match(normalize({ ...base, structure: "layered" }).errors.join(), /structure: does not apply/, "no server, no structure");

  const row = read(repo, ".claude/skills/pmx-start/SKILL.md").split("\n").find((l) => l.startsWith("| `structure` |")) ?? "";
  for (const value of ["feature-layered", "layered", "hexagonal"]) assert.ok(row.includes(`\`${value}\``), `pmx-start: ${value}`);
  assert.match(row, /only with a backend/);
  assert.doesNotMatch(row, /not written in the answers/);
});

test("structure-chosen: the config, the list of apps and a new session's handoff say it, and a wrong value is refused", () => {
  for (const [structure, more] of Object.entries(PICKED)) {
    const files = planFiles(answers({ ...more, frontend: "react-vite" }));
    const config = configOf(files);
    assert.equal(serverOf(config).structure, structure);
    assert.deepEqual(config.apps.filter((a) => "structure" in a).length, 1, "only on the server");
    assert.equal(JSON.parse(textOf(files, "pmx-init.answers.json")).structure, structure);

    const dir = path.join(tmp(), "shop");
    writeFiles(dir, files);
    git(dir, "init", "-q", "-b", "main");
    const checked = node("scripts/check-config.mjs", path.join(dir, "workflow.config.json"));
    assert.equal(checked.status, 0, checked.stdout + checked.stderr);
    const list = node("scripts/lib/apps.mjs", dir).stdout.split("\n");
    assert.match(list.find((l) => l.includes("spring-boot")), new RegExp(` \\| structure: ${structure}$`));
    assert.doesNotMatch(list.find((l) => l.includes("react-vite")), /structure/);

    write(dir, "TASKS.md", "# Tasks\n\n## Planned\n\n- [ ] T-010 [backend] Cart -> files: backend/src/ -> verify: x\n");
    write(dir, "workflow.config.json", JSON.stringify({ ...config, sessions: { newTerminal: false } }));
    commitAll(dir);
    write(dir, "scripts/worktree-deps", "#!/bin/sh\nexit 0\n", 0o755); // installs nothing here
    commitAll(dir);
    const opened = spawnSync(path.join(dir, "scripts/pmx-session"), ["open", "T-010"], { cwd: dir, encoding: "utf8", env });
    assert.equal(opened.status, 0, opened.stdout + opened.stderr);
    assert.match(read(`${dir}-T-010`, ".pmaster/handoff.md"), new RegExp(`^- Apps: .*backend/ \\(spring-boot; .*structure ${structure}`, "m"));
  }
  assert.ok(!textOf(planFiles(answers({ frontend: "react-vite" })), "workflow.config.json").includes("structure"), "a project without a server");

  const problemsOf = (app) => {
    const file = path.join(tmp(), "workflow.config.json");
    writeFileSync(file, JSON.stringify({ apps: [app] }));
    const r = node("scripts/check-config.mjs", file);
    return [r.status, r.stdout + r.stderr];
  };
  const spring = { path: "backend", stack: "spring-boot", roles: ["server"] };
  for (const value of ["modules", "onion", 3, null]) {
    const [status, said] = problemsOf({ ...spring, structure: value });
    assert.notEqual(status, 0, String(value));
    assert.match(said, /structure.*feature-layered.*hexagonal.*layered/s, String(value));
  }
  const [status, said] = problemsOf({ path: "web", stack: "react-vite", roles: ["screen"], structure: "layered" });
  assert.notEqual(status, 0);
  assert.match(said, /structure.*spring-boot/s);
});

test("structure-chosen: a project has the code, the guides and the check of its own structure only", () => {
  const layered = planFiles(answers(PICKED.layered));
  const byFeature = planFiles(answers(PICKED["feature-layered"]));
  const code = "backend/src/main/kotlin/com/acme/shop/";
  for (const f of ["controller/HealthApi.kt", "controller/HealthController.kt", "dto/HealthResponse.kt"]) {
    const text = textOf(layered, code + f);
    assert.ok(text, f);
    assert.match(text, new RegExp(`^package com\\.acme\\.shop\\.${path.dirname(f)}$`, "m"));
  }
  assert.ok(layered.has("backend/src/test/kotlin/com/acme/shop/controller/HealthControllerTest.kt"));
  for (const guide of ["controller", "service", "repository", "domain", "dto", "support", "testing", "example-domain"]) assert.ok(layered.has(`${REFERENCE}${guide}/[CONTEXT]_guidelines.md`), guide);
  assert.ok(byFeature.has(`${code}health/api/HealthController.kt`));

  // The other structure's folders are nowhere: not as a folder, a package, a folder name in a guide, or its check.
  for (const [f, { data }] of serverFiles(layered)) {
    const text = data.toString("utf8");
    assert.doesNotMatch(f, /\/(health|api|application|infrastructure)\/|FeatureLayered|feature-layered|[Hh]exagonal/, f);
    assert.doesNotMatch(text, /`(api|application|infrastructure)`|application\.dto|^ *(api|application|infrastructure)\/$|com\.acme\.shop\.(health|profile)\b|(Api|Application|Infrastructure) (Context|Ignore)|FeatureLayered|feature-layered|[Hh]exagonal/m, f);
  }
  for (const [f, { data }] of serverFiles(byFeature)) {
    assert.doesNotMatch(f, /spring-boot-layered|\/(Layered|layered)|[Hh]exagonal/, f);
    if (!f.includes("/fixtures/")) assert.doesNotMatch(f, /\/(controller|repository|service)\//, f); // its fixtures have misplaced files
    assert.doesNotMatch(data.toString("utf8"), /(?<!Feature)Layered\b|"src\/test\/fixtures\/architecture\/layered|[Hh]exagonal|adapter\.(in|out|`in`)\b/, f);
  }
  const shape = textOf(layered, `${REFERENCE}example-domain/[CONTEXT]_guidelines.md`);
  for (const folder of ["controller", "service", "repository", "domain", "dto"]) assert.match(shape, new RegExp(`^${folder}/$`, "m"));
  assert.match(textOf(layered, `${REFERENCE}[CONTEXT]_guidelines.md`), /`controller`, `service`, `repository`, `domain` and `dto`/);
  // The rules both structures share are the same text: only where things go differs.
  const shared = (files, f) => textOf(files, `${REFERENCE}${f}/[CONTEXT]_guidelines.md`).split("\n").filter((l) => /Transactional/.test(l));
  assert.deepEqual(shared(layered, "service"), shared(byFeature, "application"));
});

test("structure-chosen: the server tests of a layered project pass, and a controller in a feature's folder fails them", () => {
  const dir = path.join(tmp(), "shop");
  writeFiles(dir, planFiles(answers(PICKED.layered)));
  const gradle = (...args) => {
    const r = spawnSync("./gradlew", ["test", "--no-daemon", ...args], { cwd: path.join(dir, "backend"), encoding: "utf8", env, maxBuffer: 64 * 1024 * 1024 });
    return [r.status, r.stdout + r.stderr];
  };
  const [status, said] = gradle();
  assert.equal(status, 0, said);
  write(dir, "backend/src/main/kotlin/com/acme/shop/order/controller/OrderController.kt",
    "package com.acme.shop.order.controller\n\nimport org.springframework.web.bind.annotation.RestController\n\n@RestController\nclass OrderController\n");
  const [failed, why] = gradle("--tests", "com.acme.shop.architecture.StructureTest");
  assert.notEqual(failed, 0);
  assert.match(why, /order\/controller\/OrderController\.kt: .*Move it to controller\//);
});

// A command that runs beside another one: its exit code and what it said.
const run = (cwd, command, ...args) => new Promise((resolve) => {
  const own = Object.fromEntries(Object.entries(env).filter(([k]) => !["CI", "GITHUB_BASE_REF", "GITHUB_STEP_SUMMARY"].includes(k)));
  const child = spawn(command, args, { cwd, env: own, stdio: ["ignore", "pipe", "pipe"] });
  let said = "";
  for (const s of [child.stdout, child.stderr]) s.setEncoding("utf8").on("data", (d) => { said += d; });
  child.on("close", (code) => resolve([code, said]));
});
const oneTest = (dir, ...names) => run(path.join(dir, "backend"), "./gradlew", "test", "--no-daemon", ...names.flatMap((n) => ["--tests", n]));

test("hexagonal-project: the wizard suggests it for a large service, and an answers file and the conversation can pick it", async () => {
  assert.equal((await wizardAnswers(["down"])).structure, "hexagonal", "suggested for a large one");
  assert.equal((await wizardAnswers([], ["down"])).structure, "hexagonal", "picked by hand");
  const files = planFiles(answers(PICKED.hexagonal));
  assert.equal(serverOf(configOf(files)).structure, "hexagonal");
  assert.equal(JSON.parse(textOf(files, "pmx-init.answers.json")).structure, "hexagonal");
  const dir = path.join(tmp(), "shop");
  writeFiles(dir, files);
  assert.match(node("scripts/lib/apps.mjs", dir).stdout, / \| structure: hexagonal$/m);
  const row = read(repo, ".claude/skills/pmx-start/SKILL.md").split("\n").find((l) => l.startsWith("| `structure` |")) ?? "";
  assert.match(row, /`hexagonal` \([^)]+\) a large one/);
  assert.doesNotMatch(row, /not available/);
});

test("hexagonal-project: it has the code, the guides and the check of its own structure only", () => {
  const files = planFiles(answers(PICKED.hexagonal));
  const code = "backend/src/main/kotlin/com/acme/shop/health/adapter/in/web/";
  assert.match(textOf(files, `${code}HealthController.kt`), /^package com\.acme\.shop\.health\.adapter\.`in`\.web$/m);
  assert.match(textOf(files, `${code}dto/HealthResponse.kt`), /^package com\.acme\.shop\.health\.adapter\.`in`\.web\.dto$/m);
  for (const guide of ["domain", "application", "application/port", "adapter/in/web", "adapter/in/web/dto", "adapter/out/db", "support", "testing", "example-domain"]) assert.ok(files.has(`${REFERENCE}${guide}/[CONTEXT]_guidelines.md`), guide);
  for (const [f, { data }] of serverFiles(files)) {
    if (f.includes("/fixtures/")) continue; // they have misplaced files
    const text = data.toString("utf8");
    assert.doesNotMatch(f, /\/(api|infrastructure|controller|service|repository)\/|application\/dto|Layered|layered/, f);
    assert.doesNotMatch(text, /`(api|infrastructure|application\.dto)`|^ *(api|infrastructure)\/$|(Api|API|Infrastructure) (Context|Ignore)|Layered|layered/m, f);
    // What the shared guides say of the other structures would be wrong here.
    if (f.startsWith(REFERENCE)) assert.doesNotMatch(text, /entity is also the domain class|service returns the response DTO|Do not split entity and domain|with no wrapper or adapter|passes the request DTO/, f);
  }
  assert.ok(![...files.keys()].some((f) => /architecture\/(layered|feature-layered)\//.test(f)));
  assert.doesNotMatch(textOf(files, ".claude/skills/verify/SKILL.md"), /<domain>\/api/);
  assert.match(textOf(files, `${REFERENCE}domain/[IGNORE]_deprecated.md`), /Do not return a domain object as an API response/);
  const shared = (structure, folder) => textOf(planFiles(answers(PICKED[structure])), `${REFERENCE}${folder}/[CONTEXT]_guidelines.md`).split("\n").filter((l) => /Transactional/.test(l));
  assert.ok(shared("hexagonal", "application").length > 3);
  assert.deepEqual(shared("hexagonal", "application"), shared("feature-layered", "application"));
});

test("hexagonal-project: scripts/verify --all passes in a project made from the wizard's answers, and a service that uses JPA fails it", async () => {
  const picked = await wizardAnswers(["down"], [], [["How should the screens and the server be set up", ["down"]], ["Keep the server environment as code", ["down"]]]);
  assert.deepEqual([picked.structure, picked.frontend, picked.infra], ["hexagonal", "none", "none"]);
  const dir = path.join(tmp(), "shop");
  writeFiles(dir, planFiles(answers(picked)));
  git(dir, "init", "-q", "-b", "main");
  commitAll(dir, "first");
  const [status, said] = await run(dir, "scripts/verify", "--all");
  assert.equal(status, 0, said);
  assert.match(said, /^verify: VERIFIED/);
  const evidence = /^Evidence: (\S+)$/m.exec(said)[1];
  assert.match(read(dir, `${evidence}/logs/backend-test.log`), /BUILD SUCCESSFUL/);

  const root = "backend/src/main/kotlin/com/example/shop/order/";
  write(dir, `${root}adapter/out/db/OrderEntity.kt`, "package com.example.shop.order.adapter.out.db\n\nimport jakarta.persistence.Entity\nimport jakarta.persistence.Id\n\n@Entity\nclass OrderEntity(\n    @Id val id: Long,\n)\n");
  write(dir, `${root}adapter/out/db/JpaOrderRepository.kt`, "package com.example.shop.order.adapter.out.db\n\nimport org.springframework.data.jpa.repository.JpaRepository\n\ninterface JpaOrderRepository : JpaRepository<OrderEntity, Long>\n");
  write(dir, `${root}application/OrderReadService.kt`, "package com.example.shop.order.application\n\nimport com.example.shop.order.adapter.out.db.JpaOrderRepository\nimport org.springframework.stereotype.Service\n\n@Service\nclass OrderReadService(\n    private val orderRepository: JpaOrderRepository,\n)\n");
  const [failed, why] = await oneTest(dir, "com.example.shop.architecture.StructureTest");
  assert.notEqual(failed, 0);
  assert.match(why, /order\/application\/OrderReadService\.kt: application code uses `com\.example\.shop\.order\.adapter\.out\.db\.JpaOrderRepository`\. Put it behind an interface/);
});

// Where the names in the guides' examples come from.
const IMPORTS = {
  Tag: "io.swagger.v3.oas.annotations.tags.Tag", Operation: "io.swagger.v3.oas.annotations.Operation", ApiResponse: "io.swagger.v3.oas.annotations.responses.ApiResponse",
  ...Object.fromEntries(["RestController", "RequestMapping", "GetMapping", "PathVariable"].map((n) => [n, `org.springframework.web.bind.annotation.${n}`])),
  Service: "org.springframework.stereotype.Service", Component: "org.springframework.stereotype.Component", Transactional: "org.springframework.transaction.annotation.Transactional",
  ...Object.fromEntries(["Entity", "Column", "Id", "GeneratedValue", "GenerationType"].map((n) => [n, `jakarta.persistence.${n}`])),
  JpaRepository: "org.springframework.data.jpa.repository.JpaRepository", findByIdOrNull: "org.springframework.data.repository.findByIdOrNull", BaseEntity: "com.acme.shop.support.domain.BaseEntity",
};
// The examples of the guides as the files of a feature: each type in the folder its guide is about.
function exampleFiles(dir) {
  const folders = ["domain", "application", "application/port", "adapter/in/web", "adapter/in/web/dto", "adapter/out/db"];
  const types = folders.flatMap((folder) => [...read(dir, `${REFERENCE}${folder}/[CONTEXT]_guidelines.md`).matchAll(/```kotlin\n([\s\S]*?)```/g)]
    .flatMap(([, block]) => block.trim().split(/\n\n(?=\S)/))
    .map((text) => ({ folder, text, name: /^(?:data )?(?:class|interface) (\w+)/m.exec(text)[1], package: ["com.acme.shop.profile", ...folder.split("/").map((p) => (p === "in" ? "`in`" : p))].join(".") })));
  const known = { ...IMPORTS, ...Object.fromEntries(types.map((t) => [t.name, `${t.package}.${t.name}`])) };
  return types.map((t) => {
    const imports = Object.entries(known).filter(([name, full]) => full !== `${t.package}.${name}` && new RegExp(`\\b${name}\\b`).test(t.text)).map(([, full]) => `import ${full}\n`).sort();
    return [`${t.folder}/${t.name}.kt`, `package ${t.package}\n\n${imports.join("")}\n${t.text}\n`];
  });
}
const KINDS = { INVALID: 400, UNAUTHENTICATED: 401, FORBIDDEN: 403, NOT_FOUND: 404, CONFLICT: 409 };
const EXAMPLE_TEST = `package com.acme.shop.profile

import com.acme.shop.profile.adapter.\`in\`.web.ProfileController
import com.acme.shop.profile.application.ProfileReadService
import com.acme.shop.profile.application.ProfileWriteService
import com.acme.shop.profile.application.port.ProfileStore
import com.acme.shop.profile.domain.Profile
import com.acme.shop.support.error.BusinessException
import com.acme.shop.support.error.ErrorCode
import com.acme.shop.support.error.ErrorResponse
import com.acme.shop.support.error.GlobalExceptionHandler
import com.acme.shop.support.test.BaseServiceTest
import io.kotest.assertions.throwables.shouldThrow
import io.kotest.matchers.shouldBe
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.jdbc.core.JdbcTemplate

class ProfileExampleTest : BaseServiceTest() {
    @Autowired
    private lateinit var profileReadService: ProfileReadService

    @Autowired
    private lateinit var profileWriteService: ProfileWriteService

    @Autowired
    private lateinit var profileStore: ProfileStore

    @Autowired
    private lateinit var profileController: ProfileController

    @Autowired
    private lateinit var jdbcTemplate: JdbcTemplate

    init {
        given("지침의 예시로 만든 기능") {
            then("저장, 조회, 수정이 되고 만든 시각이 그대로다") {
                val id = profileWriteService.createProfile("Kim").id
                jdbcTemplate.update("update profile_entity set created_at = '2020-01-01 00:00:00'")
                profileWriteService.renameProfile(id, "Lee")
                profileReadService.findProfile(id)?.name shouldBe "Lee"
                profileController.getProfile(id).name shouldBe "Lee"
                jdbcTemplate.queryForObject("select count(*) from profile_entity where created_at = '2020-01-01 00:00:00'", Int::class.java) shouldBe 1
                jdbcTemplate.queryForObject("select count(*) from profile_entity", Int::class.java) shouldBe 1
            }
            then("없는 것을 수정하면 새로 만들지 않고 실패한다") {
                shouldThrow<IllegalStateException> { profileStore.save(Profile(id = 999, name = "Kim")) }
                jdbcTemplate.queryForObject("select count(*) from profile_entity where name = 'Kim' and id = 999", Int::class.java) shouldBe 0
                profileReadService.findProfile(999) shouldBe null
            }
        }
        given("핵심이 던진 업무 예외") {
            then("종류마다 알맞은 상태 코드와 같은 모양의 응답이 된다") {
                val answers = ErrorCode.entries.map { GlobalExceptionHandler().handleBusiness(BusinessException(it)) }
                answers.map { it.statusCode.value() } shouldBe listOf(${Object.values(KINDS).join(", ")})
                answers.first().body shouldBe ErrorResponse(code = "ORDER_INVALID", message = "INVALID", traceId = "")
            }
        }
    }
}
`;
test("hexagonal-project: a feature made of the guides' examples compiles, passes the checks and works, and errors keep their shape", async () => {
  const dir = path.join(tmp(), "shop");
  writeFiles(dir, planFiles(answers(PICKED.hexagonal)));
  const made = exampleFiles(dir);
  assert.deepEqual(made.map(([f]) => f).sort(), ["adapter/in/web/ProfileApi.kt", "adapter/in/web/ProfileController.kt", "adapter/in/web/dto/ProfileResponse.kt", "adapter/out/db/DbProfileStore.kt", "adapter/out/db/JpaProfileRepository.kt",
    "adapter/out/db/ProfileEntity.kt", "application/ProfileReadService.kt", "application/ProfileWriteService.kt", "application/port/ProfileStore.kt", "domain/Profile.kt"]);
  for (const [f, text] of made) write(dir, `backend/src/main/kotlin/com/acme/shop/profile/${f}`, text);
  const codes = "backend/src/main/kotlin/com/acme/shop/support/error/ErrorCode.kt";
  const entries = Object.keys(KINDS).map((kind) => `    ORDER_${kind}(Kind.${kind}, "${kind}"),\n`).join("");
  const before = read(dir, codes);
  assert.equal(before.split("    ;\n").length, 2);
  write(dir, codes, before.replace("    ;\n", `${entries}    ;\n`));
  write(dir, "backend/src/test/kotlin/com/acme/shop/profile/ProfileExampleTest.kt", EXAMPLE_TEST);
  const [status, said] = await oneTest(dir, "com.acme.shop.profile.ProfileExampleTest", "com.acme.shop.architecture.StructureTest", "com.acme.shop.architecture.ArchitectureTest");
  assert.equal(status, 0, said);
});

test("tests-at-once: two test runs at once in one server folder wait for each other and both pass", async () => {
  const dir = path.join(tmp(), "shop");
  writeFiles(dir, planFiles(answers(PICKED.hexagonal)));
  const both = await Promise.all(["HexagonalFixtureTest", "StructureTest"].map((name) => oneTest(dir, `com.acme.shop.architecture.${name}`)));
  for (const [status, said] of both) assert.equal(status, 0, said);
});

test("structure-absent-unchanged: an update adds no structure, keeps a chosen one, and leaves the server code and guides", () => {
  // Shape of a project from before the structure could be picked.
  const older = initProject({ answers: SERVER });
  for (const f of ["workflow.config.json", "pmx-init.answers.json"]) {
    const value = JSON.parse(read(older, f));
    delete value.structure;
    for (const app of value.apps ?? []) delete app.structure;
    write(older, f, `${JSON.stringify(value, null, 2)}\n`);
  }
  commitAll(older, "before the structure");
  const layered = initProject({ answers: PICKED.layered });
  for (const dir of [older, layered]) {
    const p = update(dir, ["--source", source(), "--to", "v1.2.0"]);
    assert.equal(p.status, 0, p.stdout + p.stderr);
    const r = update(dir, ["--source", source(), "--to", "v1.2.0", "--yes", digestOf(p)]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const wt = wtOf(dir);
    assert.ok(existsSync(path.join(wt, "scripts/new-tool")), "the update was applied");
    assert.equal(out(wt, "status", "--porcelain", "--", "backend", "docs/reference-code", "pmx-init.answers.json"), "", "nothing of the project's own changed");
    assert.equal(serverOf(JSON.parse(read(wt, "workflow.config.json"))).structure, dir === layered ? "layered" : undefined);
  }
});

test("structure-absent-unchanged: connecting a project neither asks nor writes it, and an answers file with it is refused", () => {
  const spring = { "backend/build.gradle.kts": 'plugins { id("org.springframework.boot") version "4.1.0" }\n', "backend/gradlew": "#!/bin/sh\nexit 0\n",
    "backend/src/main/kotlin/shop/App.kt": "package shop\n\n@org.springframework.boot.autoconfigure.SpringBootApplication\nclass App\n" };
  const dir = existing(spring);
  const cli = path.join(repo, "scripts", "pmx-init");
  const draft = JSON.parse(spawnSync(cli, ["--adopt", dir, "--print-answers"], { encoding: "utf8", env }).stdout);
  assert.ok(draft.apps.some((a) => a.stack === "spring-boot"));
  assert.ok(!JSON.stringify(draft).includes("structure"));
  adopt(dir, "en", "--yes");
  for (const f of ["workflow.config.json", "pmx-init.answers.json"]) assert.ok(!read(dir, f).includes("structure"), f);
  for (const more of [{ structure: "layered" }, { apps: draft.apps.map((a) => ({ ...a, structure: "layered" })) }]) {
    const { errors } = normalize({ ...draft, ...more }, { adopt: true });
    assert.match(errors.join(), /structure: unknown key/);
  }
});

test("structure-absent-unchanged: the list of apps and the handoff read as before without a value", () => {
  const dir = path.join(tmp(), "shop");
  write(dir, "workflow.config.json", JSON.stringify({ apps: [{ path: "backend", stack: "spring-boot", roles: ["server"] }, { path: "api", stack: "spring-boot", roles: ["server"], structure: "layered" }], sessions: { newTerminal: false } }));
  for (const at of ["backend", "api"]) write(dir, `${at}/build.gradle.kts`, "");
  assert.deepEqual(node("scripts/lib/apps.mjs", dir).stdout.split("\n").slice(0, 2), [
    `app: backend/ | stack: spring-boot | roles: server | reference: ${REFERENCE}`,
    `app: api/ | stack: spring-boot | roles: server | reference: ${REFERENCE} | structure: layered`,
  ]);
  write(dir, "TASKS.md", "# Tasks\n\n## Planned\n\n- [ ] T-010 [backend] Cart -> files: backend/src/, api/src/ -> verify: x\n");
  git(dir, "init", "-q", "-b", "main");
  commitAll(dir);
  const opened = spawnSync(process.execPath, [path.join(repo, "scripts/lib/session.mjs"), "open", "T-010"], { cwd: dir, encoding: "utf8", env });
  assert.equal(opened.status, 0, opened.stdout + opened.stderr);
  assert.match(read(`${dir}-T-010`, ".pmaster/handoff.md"), new RegExp(`^- Apps: backend/ \\(spring-boot; server; reference ${REFERENCE}\\), api/ \\(spring-boot; server; reference ${REFERENCE}; structure layered\\)$`, "m"));
});

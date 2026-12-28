// The design gate (T-206, product/features/design-gate): the plan gate hook also keeps the code of the screen apps closed
// until the design of the task in progress is approved, and closes it again when the approved drafts change.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync } from "node:fs";
import path from "node:path";
import { taskStage } from "../lib/status.mjs";
import { activeState } from "../lib/task-state.mjs";
import { canvasFiles, FRAME, indexPage, screenPage, shop, shopFolder, TASKS } from "./design-canvas-shop.mjs";
import { sh, write } from "./verify-helpers.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const lib = (name) => path.join(repo, "scripts/lib", name);
const read = (dir, file) => readFileSync(path.join(dir, file), "utf8");

const WEB = { path: "web", stack: "react-vite", roles: ["screen"] };
const BACKEND = { path: "backend", stack: "spring-boot", roles: ["server"] };
const config = (apps = [WEB, BACKEND], more = {}) => JSON.stringify({ design: "ai", docsLanguage: "ko", ...(apps && { apps }), ...more });
const PROGRESS = "product/features/coupon/progress.md";
const START = "- 2026-12-20 task: T-031\n- 2026-12-20 approved: intent and acceptance (3 items) by me\n";
const SKIP = "- 2026-12-21 design: 작은 기능이라 생략\n";
const PLAN = {
  "product/features/coupon/acceptance.json": '{"items":[]}',
  "product/features/coupon/intent.md": "<!-- pmx:ai-assumptions -->\n<!-- pmx:hard-decisions -->\n",
};
const undrawn = () => {
  const design = shop();
  delete design.screens.cart.draft;
  delete design.screens.coupon;
  for (const flow of design.flows) flow.steps = flow.steps.filter((step) => !step.draft);
  return design;
};
const project = ({ files = canvasFiles(), progress = START, apps, more, tasks = TASKS } = {}) =>
  shopFolder({ ...files, ...PLAN, "workflow.config.json": config(apps, more), "TASKS.md": tasks, [PROGRESS]: progress });

const hook = (dir, tool_name, tool_input) =>
  spawnSync(process.execPath, [lib("plan-gate.mjs")], { input: JSON.stringify({ cwd: dir, tool_name, tool_input }), encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: dir } });
const edit = (dir, file) => hook(dir, "Write", { file_path: path.join(dir, file), content: "x" });
const opens = (dir, file = "web/src/Cart.tsx", why = file) => { const r = edit(dir, file); assert.equal(r.status, 0, `${why}: ${r.stderr}`); };
const blocks = (dir, reason = /design/, file = "web/src/Cart.tsx") => {
  const r = edit(dir, file);
  assert.equal(r.status, 2, `${file} must be blocked`);
  assert.match(r.stderr, reason);
  return r.stderr;
};

const canvas = (dir, ...args) => spawnSync(process.execPath, [lib("design-canvas.mjs"), ...args], { cwd: dir, encoding: "utf8" });
const approvalLine = (dir, task = "T-031") => {
  const r = canvas(dir, "key", task);
  assert.equal(r.status, 0, r.stderr);
  const line = /^- \d{4}-\d{2}-\d{2} approval: design \S+ \(design:[0-9a-f]{12}\)$/m.exec(r.stdout)?.[0];
  assert.ok(line, r.stdout);
  return `${line}\n`;
};
const record = (dir, text) => write(dir, PROGRESS, read(dir, PROGRESS) + text);
const approve = (dir) => record(dir, approvalLine(dir));
const approved = (options) => { const dir = project(options); approve(dir); opens(dir); return dir; };
const commit = (dir) => sh(dir, "git init -q -b main && git config user.email t@t && git config user.name t && git add -A && git commit -qm init");
const redraw = (dir, change, at = "design") => { const design = shop(); change(design); write(dir, `${at}/index.html`, indexPage(design)); };
const CHANGED = /changed after (it was|the) approv/;

// ---------- dg-block ----------

test("dg-block: without an approved design the code of a screen app is closed, with the feature, the task and what to do", () => {
  const dir = project();
  const reason = blocks(dir);
  for (const word of [/"coupon"/, /T-031/, /web\/src\/Cart\.tsx/, /design-sync/, /approval: design coupon/]) assert.match(reason, word);
  blocks(dir, /design/, "web/src/Cart.test.tsx");
  assert.equal(hook(dir, "Bash", { command: "echo x > web/src/Cart.tsx" }).status, 2, "a shell redirect");
  assert.equal(hook(dir, "Bash", { command: "cd web && echo x | tee src/Cart.tsx" }).status, 2, "tee after cd");
});

test("dg-block: it is closed too when nothing was drawn, with or without a canvas", () => {
  blocks(project({ files: canvasFiles(undrawn()) }));
  blocks(project({ files: {} }));
});

test("dg-block: the design folder, the server, documents and plans stay open", () => {
  const dir = project();
  for (const file of ["design/index.html", "design/screens/cart.draft.html", "design/screens/cart.css", "backend/src/main/Coupon.kt", "docs/a.md", PROGRESS, "TASKS.md"]) opens(dir, file);
});

test("dg-block: the approval of these drafts opens it, the approval of another task does not", () => {
  const dir = project();
  const line = approvalLine(dir);
  for (const progress of [`- 2026-12-01 task: T-010\n${line}${START}`, `${START}- 2026-12-21 task: T-040\n${line}`, `${START}${line.replace("design coupon", "design reasons")}`]) {
    write(dir, PROGRESS, progress);
    blocks(dir);
  }
  write(dir, PROGRESS, START + line);
  opens(dir);
  write(dir, PROGRESS, `${START}${line.trimEnd()} by me\n`);
  opens(dir, undefined, "with the name of who approved");
});

test("dg-block: the approval of an earlier task does not open a new task that has drawn nothing", () => {
  blocks(project({ files: canvasFiles(undrawn()), progress: `- 2026-12-01 task: T-010\n- 2026-12-02 approval: design coupon\n${START}` }));
});

test("dg-block: without a line of its own the task gets nothing from the records of a task that is named", () => {
  const PLANNED = "- 2026-12-01 task: T-010\n- 2026-12-01 approved: intent and acceptance (3 items) by me\n";
  for (const line of [SKIP, "- 2026-12-02 approval: design coupon\n"]) blocks(project({ files: canvasFiles(undrawn()), progress: PLANNED + line }));
  opens(project({ files: canvasFiles(undrawn()), progress: `- 2026-12-01 approved: intent and acceptance (3 items) by me\n${SKIP}` }), undefined, "an older record, which names no task at all");
});

// ---------- dg-skip ----------

test("dg-skip: a small feature with its note, a bug, a project without a design step and a task without a feature are not held", () => {
  const files = canvasFiles(undrawn());
  opens(project({ files, progress: START + SKIP }), undefined, "small feature");
  opens(project({ files, progress: "- 2026-12-20 task: T-031\n- 2026-12-20 approved: acceptance (bug, 1 item) by me\n" }), undefined, "bug");
  opens(project({ files, progress: `${START}${SKIP}- 2026-12-22 task: T-031\n` }), undefined, "taken up again");
  opens(project({ more: { design: "none" } }), undefined, "design none");
  opens(project({ tasks: TASKS.replace(" -> feature: coupon", "") }), undefined, "no feature");
});

test("dg-skip: a note without a reason, in a comment or a code block, or of an earlier task does not count", () => {
  const files = canvasFiles(undrawn());
  for (const progress of [`${START}- 2026-12-21 design:\n`, `${START}- 2026-12-21 design: \n`, `${START}<!--\n${SKIP}-->\n`, `${START}\`\`\`\n${SKIP}\`\`\`\n`, `- 2026-12-01 task: T-010\n${SKIP}${START}`, `${START}- 2026-12-21 task: T-040\n${SKIP}`]) blocks(project({ files, progress }));
});

test("dg-skip: drafts that wait for their approval hold a bug and a task with a note too", () => {
  blocks(project({ progress: START + SKIP }));
  blocks(project({ progress: "- 2026-12-20 task: T-031\n- 2026-12-20 approved: acceptance (bug, 1 item) by me\n" }));
});

// ---------- dg-place ----------

test("dg-place: the apps of the project say what is a screen, also without a list and in an app that is both", () => {
  const files = canvasFiles(undrawn());
  const old = project({ files: { "frontend/package.json": "{}", "backend/gradlew": "" }, apps: null });
  blocks(old, /design/, "frontend/src/Cart.tsx");
  opens(old, "backend/src/main/Coupon.kt");
  const both = project({ files, apps: [{ path: "web", stack: "nextjs", roles: ["screen", "server"] }] });
  blocks(both, /design/, "web/app/api/route.ts");
  const several = project({ files, apps: [WEB, { path: "apps/admin", stack: "react-vite", roles: ["screen"] }, BACKEND] });
  blocks(several, /design/, "apps/admin/src/a.ts");
  opens(several, "apps/shared/a.ts");
});

test("dg-place: another spelling of the folder's name leads to the same files, where the disk takes both", (t) => {
  const dir = project({ files: { ...canvasFiles(undrawn()), "web/src/a.ts": "" } });
  if (!existsSync(path.join(dir, "WEB"))) return t.skip("this disk tells Web from web");
  blocks(dir, /design/, "Web/src/a.ts");
  blocks(dir, /design/, "WEB/src/new.ts");
});

test("dg-place: the whole design folder is open inside a screen app too, but not a link from it into the code", () => {
  const dir = project({ files: { ...canvasFiles(shop(), { at: "frontend/design" }), "frontend/package.json": "{}", "frontend/src/a.ts": "" }, apps: null });
  for (const file of ["index.html", "screens/cart.draft.html", "screens/cart.css", "screens/bread.png", "AGENTS.md"]) opens(dir, `frontend/design/${file}`);
  symlinkSync("../src", path.join(dir, "frontend/design/code"));
  blocks(dir, /design/, "frontend/design/code/a.ts");
  blocks(dir, /design/, "frontend/designs/a.ts");
});

test("dg-place: an app at the top of the repository does not hold what belongs to the whole project", () => {
  const dir = project({ files: canvasFiles(undrawn()), apps: [{ path: ".", stack: "nextjs", roles: ["screen"] }] });
  for (const file of ["src/Cart.tsx", "middleware.ts", "public/logo.png"]) blocks(dir, /design/, file);
  for (const file of ["docs/a.md", "scripts/a.mjs", ".github/workflows/ci.yml", "compose.yaml", "package.json", "README.md", "design/screens/a.css"]) opens(dir, file);
});

test("dg-place: the dotfiles and build files at the top are settings too, not those of a folder inside", () => {
  const dir = project({ files: canvasFiles(undrawn()), apps: [{ path: ".", stack: "nextjs", roles: ["screen"] }] });
  for (const file of [".gitignore", ".env.example", ".nvmrc", "Dockerfile", "Dockerfile.dev"]) opens(dir, file);
  for (const file of ["next.config.ts", "src/Dockerfile.tsx", "src/.hidden.ts"]) blocks(dir, /design/, file);
});

test("dg-place: a project without screens is as before", () => {
  const dir = project({ files: {}, apps: [BACKEND] });
  for (const file of ["backend/src/main/Coupon.kt", "web/src/Cart.tsx"]) opens(dir, file);
});

// ---------- dg-change ----------

const LOOK = { "design/screens/look.css": '@import "colors.css";\nbody { background: url("bread.png") }\n', "design/screens/colors.css": "body { color: #222 }\n", "design/screens/bread.png": "one", "design/screens/cup.svg": "<svg/>" };
const styled = () => ({ ...canvasFiles(), ...LOOK, "design/screens/cart.draft.html": screenPage("cart.draft", "장바구니", { more: '<link rel="stylesheet" href="look.css"><img src="cup.svg">' }) });

test("dg-change: any change of the approved drafts closes the code again and says why", () => {
  const changes = {
    "the page": (dir) => write(dir, "design/screens/cart.draft.html", `${read(dir, "design/screens/cart.draft.html")}<!-- x -->`),
    "a text of the list": (dir) => redraw(dir, (d) => { d.screens.cart.draft.does = "다른 말"; }),
    "a new way": (dir) => redraw(dir, (d) => { d.flows[0].steps.push({ from: "coupon", to: "home", did: "닫기 누름", draft: "T-031" }); }),
    "one more draft": (dir) => { redraw(dir, (d) => { d.screens.pay.draft = { task: "T-031", about: "쿠폰 값을 뺌" }; }); write(dir, "design/screens/pay.draft.html", screenPage("pay", "결제")); },
    "a style": (dir) => write(dir, "design/screens/look.css", "body { color: red }"),
    "a style that the style loads": (dir) => write(dir, "design/screens/colors.css", "body { color: red }"),
    "a picture of the style": (dir) => write(dir, "design/screens/bread.png", "two"),
    "a picture of the page": (dir) => write(dir, "design/screens/cup.svg", "<svg><g/></svg>"),
  };
  for (const [what, change] of Object.entries(changes)) {
    const dir = approved({ files: styled() });
    change(dir);
    assert.match(edit(dir, "web/src/Cart.tsx").stderr, CHANGED, what);
  }
});

test("dg-change: a text that the draft takes from the current screen is part of what was approved", () => {
  const cart = (change) => (d) => { delete d.screens.cart.draft.rules; delete d.screens.cart.draft.does; change(d.screens.cart); };
  const dir = project();
  redraw(dir, cart(() => {}));
  approve(dir);
  opens(dir);
  for (const change of [(screen) => { screen.rules = ["다른 규칙"]; }, (screen) => { screen.does = "다른 말"; }]) {
    redraw(dir, cart(change));
    blocks(dir, CHANGED);
  }
  redraw(dir, cart((screen) => { screen.applied = { date: "2026-12-22", task: "T-050" }; }));
  opens(dir, undefined, "when the current screen was applied is not shown in the draft");
});

test("dg-change: every way a page loads a file of the design folder counts", () => {
  const ways = {
    "an svg image": '<svg><image href="pic.png"/></svg>',
    "an svg use": '<svg><use href="pic.png#a"/></svg>',
    "image-set": "<style>p { background: image-set(\"other.png\" 1x, 'pic.png' 2x) }</style>",
    "image-set with url": '<style>p { background: -webkit-image-set(url("other.png") 1x, "pic.png" 2x) }</style>',
    "a name with an entity": '<img src="a&amp;b.png">',
    "a script's import": '<script type="module" src="a.js"></script>',
    "an import in the page": '<script type="module">import "./b.js";</script>',
  };
  for (const [what, more] of Object.entries(ways)) {
    const files = { "design/screens/pic.png": "one", "design/screens/a&b.png": "one", "design/screens/a.js": 'import { b } from "./b.js";\n', "design/screens/b.js": "export const b = 1;\n" };
    const dir = approved({ files: { ...canvasFiles(), ...files, "design/screens/cart.draft.html": screenPage("cart.draft", "장바구니", { more }) } });
    for (const file of ["pic.png", "a&b.png", "b.js"]) write(dir, `design/screens/${file}`, "two");
    assert.match(edit(dir, "web/src/Cart.tsx").stderr, CHANGED, what);
  }
});

test("dg-change: apply refuses drafts that changed after their approval, with the same reason", () => {
  const dir = approved();
  write(dir, "design/screens/cart.draft.html", `${read(dir, "design/screens/cart.draft.html")}<!-- x -->`);
  commit(dir);
  const r = canvas(dir, "apply", "T-031");
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, CHANGED);
  assert.equal(sh(dir, "git status --porcelain").stdout, "");
});

test("dg-change: approving the changed drafts opens it, and only the last approval counts", () => {
  const dir = approved();
  const first = read(dir, "design/screens/cart.draft.html");
  write(dir, "design/screens/cart.draft.html", `${first}<!-- x -->`);
  blocks(dir, CHANGED);
  approve(dir);
  opens(dir);
  write(dir, "design/screens/cart.draft.html", first);
  blocks(dir, CHANGED);
});

test("dg-change: the approval date, the drafts of others and a new version of pmaster's frame change nothing", () => {
  const dir = approved();
  redraw(dir, (d) => { d.screens.cart.draft.approved = "2026-12-21"; d.screens.cancel.draft.about = "다른 말"; });
  write(dir, "design/screens/cancel.draft.html", screenPage("cancel.draft", "취소"));
  write(dir, `${FRAME}/screen.js`, "// a new version\n");
  opens(dir);
  write(dir, "product/features/reasons/progress.md", `- 2026-12-20 task: T-040\n${approvalLine(dir, "T-040")}`);
  commit(dir);
  const r = canvas(dir, "apply", "T-040");
  assert.equal(r.status, 0, r.stderr);
  opens(dir, undefined, "another task's drafts became the current screens");
});

test("dg-change: approved drafts that are gone without apply, and a canvas that cannot be read, close it", () => {
  const gone = approved();
  write(gone, "design/index.html", indexPage(undrawn()));
  for (const id of ["cart", "coupon"]) rmSync(path.join(gone, `design/screens/${id}.draft.html`));
  blocks(gone, /drafts.*(gone|no longer)/);
  const given = approved();
  redraw(given, (d) => { for (const id of ["cart", "coupon"]) d.screens[id].draft.task = "T-040"; for (const s of d.flows[0].steps) if (s.draft) s.draft = "T-040"; });
  blocks(given, /drafts.*(gone|no longer)/);
  const unreadable = approved();
  write(unreadable, "design/index.html", indexPage(shop(), { json: "{ not json" }));
  blocks(unreadable, /cannot be read/);
  opens(unreadable, "design/index.html");
});

test("dg-change: neither a skip note nor a line without a key opens it when approved drafts are gone", () => {
  for (const line of [SKIP, "- 2026-12-22 approval: design coupon\n", `- 2026-12-22 approval: design coupon\n${SKIP}`]) {
    const dir = approved();
    write(dir, "design/index.html", indexPage(undrawn()));
    for (const id of ["cart", "coupon"]) rmSync(path.join(dir, `design/screens/${id}.draft.html`));
    record(dir, line);
    const reason = blocks(dir, /drafts.*(gone|no longer)/);
    assert.doesNotMatch(reason, /design: <why>/, "a note is not a way out here");
    assert.equal(stageOf(dir).key, "design");
  }
});

// ---------- dg-key ----------

const snapshot = (dir) => Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => [path.join(e.parentPath, e.name), readFileSync(path.join(e.parentPath, e.name), "utf8")]));

test("dg-key: the command shows the approval line of the drafts and changes no file; with the line apply works too", () => {
  const dir = project();
  const before = snapshot(dir);
  const line = approvalLine(dir);
  assert.match(line, /approval: design coupon \(design:/);
  assert.equal(approvalLine(dir), line, "the same drafts give the same key");
  assert.deepEqual(snapshot(dir), before);
  record(dir, line);
  opens(dir);
  commit(dir);
  const r = canvas(dir, "apply", "T-031");
  assert.equal(r.status, 0, r.stderr);
});

test("dg-key: drafts are not approved by a line without the key, and the reason says so", () => {
  const dir = project({ progress: `${START}- 2026-12-21 approval: design coupon by me\n` });
  blocks(dir, /design-canvas\.mjs key T-031/);
  assert.match(edit(dir, "web/src/Cart.tsx").stderr, /no design key/);
  commit(dir);
  const r = canvas(dir, "apply", "T-031");
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /no design key/);
});

test("dg-key: without drafts, or with a canvas that is wrong, there is no line", () => {
  const refuses = (dir, why, ...args) => {
    const r = canvas(dir, "key", ...args);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, why);
    assert.doesNotMatch(r.stdout, /approval:/);
  };
  refuses(project({ files: canvasFiles(undrawn()) }), /no draft/, "T-031");
  refuses(project({ files: {} }), /no design canvas/, "T-031");
  refuses(project({ files: { ...canvasFiles(), "design/screens/coupon.draft.html": null } }), /coupon\.draft\.html/, "T-031");
  refuses(project(), /which task/);
  refuses(project({ tasks: TASKS.replace(" -> feature: coupon", "") }), /names no feature/, "T-031");
});

test("dg-key: a design page from before the canvas is approved by a line without a key, as before", () => {
  const dir = project({ files: { "design/coupon/index.html": "<p>x</p>" } });
  blocks(dir);
  record(dir, "- 2026-12-21 approval: design coupon\n");
  opens(dir);
});

test("dg-key: only a design page from before the canvas, or screens applied before, make a line without a key enough", () => {
  const LINE = "- 2026-12-21 approval: design coupon\n";
  blocks(project({ files: canvasFiles(undrawn()), progress: START + LINE }), /no design key/);
  blocks(project({ files: {}, progress: START + LINE }), /no design key/);
  const removed = project({ progress: START + LINE });
  blocks(removed, /no design key/);
  write(removed, "design/index.html", indexPage(undrawn()));
  for (const id of ["cart", "coupon"]) rmSync(path.join(removed, `design/screens/${id}.draft.html`));
  blocks(removed, /no design key/);
  const applied = undrawn();
  applied.screens.cart.applied = { date: "2026-12-21", task: "T-031" };
  opens(project({ files: canvasFiles(applied), progress: START + LINE }), undefined, "applied before the update");
  opens(project({ files: { ...canvasFiles(undrawn()), "design/coupon/index.html": "<p>x</p>" }, progress: START + LINE }), undefined, "an old page beside a canvas");
});

test("dg-key: for a design page from before the canvas the reason and the command name the line without a key", () => {
  const dir = project({ files: { "design/coupon/index.html": "<p>x</p>" } });
  const reason = blocks(dir, /"- <date> approval: design coupon"/);
  assert.match(reason, /design\/coupon\//);
  assert.doesNotMatch(reason, /design-canvas\.mjs key/);
  assert.match(canvas(dir, "key", "T-031").stderr, /"- <date> approval: design coupon"/);
  assert.doesNotMatch(canvas(project({ files: {} }), "key", "T-031").stderr, /approval: design coupon/);
});

// ---------- dg-stage ----------

const stageOf = (dir) => taskStage(dir, activeState(dir).task);

test("dg-stage: a design that changed after its approval is the design stage again, in the words of docsLanguage", () => {
  for (const [docsLanguage, words] of [["ko", /승인.*바뀜/], ["en", /changed/], ["zh", /批准/]]) {
    const dir = approved({ more: { docsLanguage } });
    assert.notEqual(stageOf(dir).key, "design");
    write(dir, "design/screens/cart.draft.html", `${read(dir, "design/screens/cart.draft.html")}<!-- x -->`);
    assert.equal(stageOf(dir).key, "design");
    assert.match(stageOf(dir).detail, words);
    assert.equal(activeState(dir).feature.waiting, true, "the person's answer is awaited");
    approve(dir);
    assert.notEqual(stageOf(dir).key, "design");
  }
});

test("dg-stage: files in a screen app make it a screen task without a tag, as for the hook", () => {
  const tasks = (files) => TASKS.replace("- [ ] T-031 [frontend] 쿠폰 -> verify: x -> feature: coupon", `- [ ] T-031 쿠폰 -> verify: x -> feature: coupon -> files: ${files}`);
  const screen = project({ files: canvasFiles(undrawn()), tasks: tasks("web/, backend/src/") });
  assert.equal(stageOf(screen).key, "design");
  blocks(screen);
  record(screen, SKIP);
  assert.notEqual(stageOf(screen).key, "design");
  opens(screen);
  assert.notEqual(stageOf(project({ files: canvasFiles(undrawn()), tasks: tasks("backend/, design/") })).key, "design");
});

test("dg-stage: after apply the task can be built on, also when it comes back to In Progress", () => {
  const dir = approved();
  commit(dir);
  assert.equal(canvas(dir, "apply", "T-031").status, 0);
  assert.ok(!existsSync(path.join(dir, "design/screens/cart.draft.html")));
  assert.notEqual(stageOf(dir).key, "design");
  opens(dir);
  redraw(dir, () => {});
  for (const id of ["cart", "coupon"]) write(dir, `design/screens/${id}.draft.html`, screenPage(`${id}.draft`, "다시 그림"));
  blocks(dir, CHANGED);
});

test("dg-stage: a task that only added steps can be built on after apply too", () => {
  const design = undrawn();
  design.flows[0].steps.push({ from: "done", to: "home", did: "처음으로 누름", draft: "T-031" });
  const dir = approved({ files: canvasFiles(design) });
  commit(dir);
  const r = canvas(dir, "apply", "T-031");
  assert.equal(r.status, 0, r.stderr);
  opens(dir);
  assert.notEqual(stageOf(dir).key, "design");
});

test("dg-stage: a page or picture that cannot be read counts as changed, and ends nothing with an error", (t) => {
  for (const file of ["cart.draft.html", "bread.png"]) {
    const dir = approved({ files: styled() });
    rmSync(path.join(dir, "design/screens", file));
    write(dir, `design/screens/${file}/x`, "");
    blocks(dir, CHANGED);
    assert.equal(stageOf(dir).key, "design");
  }
  if (process.getuid?.() === 0) return t.skip("root reads every file");
  for (const file of ["cart.draft.html", "bread.png"]) {
    const dir = approved({ files: styled() });
    chmodSync(path.join(dir, "design/screens", file), 0);
    blocks(dir, CHANGED);
    assert.equal(stageOf(dir).key, "design");
  }
});

test("dg-stage: a broken canvas ends neither the hook nor the status with an error", () => {
  for (const json of ["{ not json", "null", '{"screens":{"cart":null},"flows":[null],"apps":[]}', '{"screens":[1],"flows":3}']) {
    const dir = project({ files: { "design/index.html": indexPage(shop(), { json }) } });
    blocks(dir);
    assert.equal(stageOf(dir).key, "design", json);
    record(dir, SKIP);
    opens(dir);
  }
  const folder = project({ files: { "design/index.html/x": "" } });
  blocks(folder);
  const lost = approved();
  renameSync(path.join(lost, "design/screens/cart.draft.html"), path.join(lost, "cart.html"));
  blocks(lost, CHANGED);
});

// ---------- dg-skills ----------

const skill = (name) => read(repo, `.claude/skills/${name}/SKILL.md`);

test("dg-skills: design-sync reads the skills of the design folder, below the project's rules", () => {
  const text = skill("design-sync");
  assert.match(text, /<design folder>\/\.claude\/skills\/\*\/SKILL\.md/);
  assert.match(text, /read .*whole .*follow/i);
  assert.match(text, /project's rules win/);
  assert.match(read(repo, "frontend/design/AGENTS.md"), /started at the root .*design-sync.* reads them/);
});

test("dg-skills: the approval line comes from the key command, a changed draft is shown again first, and autonomous work says who approved", () => {
  const text = skill("design-sync");
  assert.match(text, /design-canvas\.mjs key <task>/);
  assert.match(text, /only after .*(seen|saw) .*again/i);
  assert.match(text, /by 자율 작업/);
  assert.match(text, /no person has seen the design/);
  assert.match(read(repo, "frontend/design/AGENTS.md"), /autonomous work/);
  assert.match(skill("pmx-run"), /plan gate .*screen app.* until .*design/i);
});

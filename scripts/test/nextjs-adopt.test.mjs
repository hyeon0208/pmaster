// nextjs-adopt (T-065): connect a Next.js app that has its screens and its server code in one package, wherever it is
// in the repository. The sample apps are built in temp folders, never checked in.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { adoptFiles, analyze } from "../lib/install/adopt.mjs";
import { normalize } from "../lib/install/answers.mjs";
import { planFiles } from "../lib/install/install.mjs";
import { tempDir } from "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const env = { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" };
delete env.GITHUB_ACTIONS;
const git = (cwd, ...a) => spawnSync("git", a, { cwd, encoding: "utf8", env });
const adopt = (dir, ...args) => spawnSync(path.join(repo, "scripts/pmx-init"), ["--adopt", dir, ...args], { encoding: "utf8", env });
const read = (f) => readFileSync(path.join(repo, f), "utf8");
const skill = (name) => read(`.claude/skills/${name}/SKILL.md`);

const NEXT = JSON.stringify({ name: "web", scripts: { test: "node --test" }, dependencies: { next: "16.4.5", react: "19.3.0" } });
const VITE = JSON.stringify({ name: "screens", scripts: { check: "vitest run" }, dependencies: { react: "19.3.0" }, devDependencies: { vite: "8.2.0" } });
const SPRING = 'plugins { id("org.springframework.boot") version "4.1.3" }\n';
const PAGE = "export default function Page() {\n  return null\n}\n";
const ROUTE = "export async function GET() {\n  return Response.json({ ok: true })\n}\n";

function sample(files) {
  const dir = path.join(tempDir("nextjs-adopt-"), "shop");
  for (const [f, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    writeFileSync(path.join(dir, f), text);
  }
  git(dir, "init", "-q", "-b", "main");
  git(dir, "remote", "add", "origin", "https://github.com/someone/shop.git");
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "base");
  return dir;
}
const under = (dir, files) => Object.fromEntries(Object.entries(files).map(([f, text]) => [`${dir}/${f}`, text]));
// The draft as adopt reads it: frontend and backend come from its list of apps (app-folders-connect).
const draftOf = (dir) => normalize(analyze(dir).answers, { adopt: true });
// Answers from before there was a list.
const oldAnswers = (dir, stacks) => { const { apps, ...rest } = analyze(dir).answers; return { ...rest, ...stacks }; };
const stackOf = (files) => {
  const { answers, errors } = draftOf(sample(files));
  assert.deepEqual(errors, []);
  return { stack: [answers.frontend, answers.backend], places: answers.apps.map((a) => a.path), notes: analyze(sample(files)).notes.join("\n") };
};

test("nxa-find: one Next.js app is found wherever it is, and its server code is told by what Next.js itself defines", () => {
  const APPS = {
    "app/ at the root": { "package.json": NEXT, "app/page.tsx": PAGE },
    "src/app/": { "package.json": NEXT, "src/app/page.tsx": PAGE },
    "pages/": { "package.json": NEXT, "pages/index.jsx": PAGE },
    "apps/web in a monorepo": { "package.json": '{"workspaces":["apps/*"]}', "packages/broken/package.json": "{", "packages/ui/package.json": '{"name":"ui"}', ...under("apps/web", { "package.json": NEXT, "app/page.tsx": PAGE }) },
    "frontend/": under("frontend", { "package.json": NEXT, "src/app/page.tsx": PAGE }),
  };
  for (const [name, files] of Object.entries(APPS)) assert.deepEqual(stackOf(files).stack, ["nextjs", "none"], name);

  const SERVER = {
    "a route file": { "app/api/orders/route.ts": ROUTE },
    "a proxy file": { "proxy.ts": "export function proxy() {}\n" },
    "a middleware file": { "middleware.js": "export function middleware() {}\n" },
    "pages/api/": { "pages/api/orders.ts": "export default function handler() {}\n" },
    "a 'use server' file": { "lib/actions.ts": "'use server'\n\nexport async function save() {}\n" },
    "'use server' in a function": { "app/form/page.tsx": 'export default function Form() {\n  async function save() { "use server"; }\n  return null\n}\n' },
    "server-only": { "lib/data.ts": 'import "server-only"\n' },
    getServerSideProps: { "pages/orders.tsx": "export async function getServerSideProps() {\n  return { props: {} }\n}\n" },
    getStaticProps: { "pages/about.tsx": "export const getStaticProps = async () => ({ props: {} })\n" },
    "next/headers": { "lib/session.ts": "import {\n  cookies,\n} from 'next/headers'\n" },
    "'use cache'": { "lib/menu.ts": "export async function menu() {\n  'use cache'\n  return []\n}\n" },
    "'use cache: private'": { "lib/me.ts": "export async function me() {\n  'use cache: private'\n  return null\n}\n" },
  };
  for (const [name, files] of Object.entries(SERVER)) {
    assert.deepEqual(stackOf({ "package.json": NEXT, "app/page.tsx": PAGE, ...files }).stack, ["nextjs", "nextjs"], name);
  }
  assert.deepEqual(stackOf({ "package.json": NEXT, "src/app/page.tsx": PAGE, "src/proxy.ts": "export function proxy() {}\n" }).stack, ["nextjs", "nextjs"], "proxy next to src/app");
  assert.deepEqual(stackOf({
    "package.json": NEXT, "app/page.tsx": PAGE, "README.md": "'use server'\n", "lib/note.ts": "// import 'server-only'\n// 'use server'\nexport const text = 'getServerSideProps'\n",
    "lib/route.ts": "export const route = 1\n", "lib/proxy.ts": "export const proxy = 1\n", ...under("tools/mail", { "package.json": "{}", "send.ts": "import 'server-only'\n" }),
  }).stack, ["nextjs", "none"], "a comment, an ordinary file of that name and another package are not server code of the app");

  const spring = stackOf({ "backend/build.gradle.kts": SPRING, ...under("apps/web", { "package.json": NEXT, "app/page.tsx": PAGE, "app/api/route.ts": ROUTE }) });
  assert.deepEqual(spring.stack, ["nextjs", "spring-boot"]);

  const both = stackOf({ "package.json": NEXT, "app/page.tsx": PAGE, "src/app/page.tsx": PAGE, "src/app/api/route.ts": ROUTE });
  assert.deepEqual(both.stack, ["nextjs", "none"], "Next.js ignores src/app when app/ is there, so its route is not server code");
  assert.match(both.notes, /src\/app[^\n]*ignore|ignore[^\n]*src\/app/);
  // Next.js ignores src/pages only as routes: the app still runs what it imports from there.
  const layers = stackOf({ "package.json": NEXT, "app/page.tsx": PAGE, "src/pages/home/ui.tsx": PAGE, "src/pages/home/save.ts": "'use server'\n\nexport async function save() {}\n" });
  assert.deepEqual(layers.stack, ["nextjs", "nextjs"]);
});

test("nxa-ask: what cannot be decided is asked and not guessed, and the question reaches the person", () => {
  const two = { ...under("apps/web", { "package.json": NEXT, "app/page.tsx": PAGE, "app/api/route.ts": ROUTE }), ...under("apps/admin", { "package.json": NEXT, "src/app/page.tsx": PAGE }) };
  const several = stackOf(two);
  assert.deepEqual(several.places, ["apps/admin", "apps/web"], "several apps are all listed, and none is chosen");
  const line = several.notes.split("\n").find((l) => l.includes("apps/admin"));
  assert.match(line, /database/, "only what the files do not say is asked");
  assert.match(line, /roles/, "and what to write");

  const noFolder = stackOf({ "package.json": NEXT, "lib/a.ts": "export const a = 1\n" });
  assert.deepEqual(noFolder.stack, ["none", "none"]);
  assert.match(noFolder.notes, /next[^\n]*app\/[^\n]*pages\//);
  assert.deepEqual(stackOf(under("frontend", { "package.json": NEXT })).stack, ["none", "none"], "the same in frontend/");

  const vite = stackOf({ ...under("frontend", { "package.json": VITE, "src/main.tsx": PAGE }), ...under("apps/web", { "package.json": NEXT, "app/page.tsx": PAGE, "app/api/route.ts": ROUTE }) });
  assert.deepEqual(vite.stack, ["nextjs", "nextjs"]);
  assert.deepEqual(vite.places, ["apps/web", "frontend"], "the app in frontend/ does not hide the other one");

  const other = stackOf({ "backend/main.py": "print(1)\n", ...under("web", { "package.json": NEXT, "app/page.tsx": PAGE, "proxy.ts": "export function proxy() {}\n" }) });
  assert.deepEqual(other.stack, ["nextjs", "nextjs"]);
  assert.match(other.notes, /not in the list[^\n]*"backend"[^\n]*Which of them are apps/, "a server in backend/ of another stack is asked about");

  const dir = sample({ ...two, "backend/main.py": "print(1)\n" });
  const r = adopt(dir, "--print-answers");
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), analyze(dir).answers, "stdout is only the answers");
  assert.match(r.stderr, /apps\/admin/);
  assert.match(r.stderr, /not in the list[^\n]*"backend"/, "the notes about other stacks, too");
  assert.equal(git(dir, "status", "--porcelain").stdout, "");

  const step = skill("pmx-adopt").split(/^## /m).find((s) => s.startsWith("1. Answers"));
  assert.match(step, /To check/);
  assert.match(step, /[Aa]sk the person each/);
  assert.match(step, /[Dd]o not (go on|connect)[^\n]*(before|until)[^\n]*answer/);
});

test("nxa-no-server: an app without server code gets the screen side only, and the person is asked about direct reads", () => {
  const dir = sample({ "package.json": NEXT, "package-lock.json": "{}", "app/page.tsx": PAGE });
  const { answers } = draftOf(dir);
  assert.deepEqual([answers.frontend, answers.backend], ["nextjs", "none"]);
  assert.match(analyze(dir).notes.join("\n"), /database[^\n]*secret[^\n]*"server"[^\n]*roles/);
  const r = adopt(dir, "--yes");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const there = (f) => existsSync(path.join(dir, f));
  for (const f of [".claude/skills/fe-feat/SKILL.md", "docs/experts/frontend.md"]) assert.ok(there(f), f);
  for (const f of [".claude/skills/be-feat", "docs/experts/backend.md"]) assert.ok(!there(f), f);

  const line = skill("pmx-adopt").split("\n").find((l) => /database/.test(l) && /secret/.test(l)) ?? "";
  assert.match(line, /yes[^\n]*`"server"`[^\n]*`roles`/i);
});

const APPENDED = ["AGENTS.md", "CLAUDE.md", ".gitignore", "THIRD_PARTY_NOTICES.md"];

test("nxa-install: connecting for real gives both stage skills, leaves the app byte for byte, and CI installs in the right folder", () => {
  const app = {
    "package.json": `${JSON.stringify({ name: "shop", scripts: { test: "node --test" }, dependencies: { next: "16.4.5" } }, null, 4)}`, "package-lock.json": '{ "name": "shop", "lockfileVersion": 3 }',
    "app/page.tsx": PAGE, "app/api/orders/route.ts": ROUTE.replaceAll("\n", "\r\n"), "lib/actions.ts": "'use server'\nexport async function save() {}", "next.config.ts": "export default {}\n",
    "AGENTS.md": "# Shop\n", "CLAUDE.md": "- a line", ".gitignore": "node_modules/\n.next/\n", "public/logo.bin": "\u0000\u0001logo",
  };
  const dir = sample(app);
  const before = Object.fromEntries(Object.keys(app).map((f) => [f, readFileSync(path.join(dir, f))]));
  const pre = adopt(dir);
  assert.equal(pre.status, 0, pre.stdout + pre.stderr);
  assert.doesNotMatch(pre.stdout, /Java|[Kk]otlin|check:api/);
  const r = adopt(dir, "--yes");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  for (const f of [".claude/skills/be-feat/SKILL.md", ".claude/skills/fe-feat/SKILL.md", "docs/experts/backend.md", "docs/experts/frontend.md", "docs/experts/security.md"]) assert.ok(existsSync(path.join(dir, f)), f);
  const table = readFileSync(path.join(dir, "SKILLS.md"), "utf8");
  for (const s of ["be-feat", "fe-feat"]) assert.match(table, new RegExp(`\\| \`${s}\` \\|$`, "m"));
  assert.deepEqual(JSON.parse(readFileSync(path.join(dir, "workflow.config.json"), "utf8")).apps, [{ path: ".", stack: "nextjs", roles: ["screen", "server"] }]);
  const config = spawnSync(process.execPath, [path.join(repo, "scripts/check-config.mjs"), path.join(dir, "workflow.config.json")], { encoding: "utf8" });
  assert.equal(config.status, 0, config.stderr);
  for (const [f, data] of Object.entries(before)) if (!APPENDED.includes(f)) assert.ok(readFileSync(path.join(dir, f)).equals(data), `${f} changed`);
  const workflow = (d) => readFileSync(path.join(d, ".github/workflows/pmaster.yml"), "utf8");
  assert.doesNotMatch(workflow(dir), /java|cd frontend/i);
  assert.match(workflow(dir), /^\s*npm ci$/m);

  const lock = "{}";
  const mono = sample(under("apps/web", { "package.json": NEXT, "package-lock.json": lock, "app/page.tsx": PAGE, "app/api/route.ts": ROUTE }));
  const m = adopt(mono, "--yes");
  assert.equal(m.status, 0, m.stdout + m.stderr);
  const installs = (text) => text.split("\n").filter((l) => /^\s*\(cd .* && npm ci\)$/.test(l)).map((l) => l.trim());
  assert.deepEqual(installs(workflow(mono)), Array(2).fill("(cd apps/web && npm ci)"), "in both jobs");
  assert.match(m.stdout, /npm ci && \(cd apps\/web && npm ci\) && scripts\/verify --all/);
  assert.doesNotMatch(m.stdout, /cd frontend|assumes the frontend/);
  // pmx-update plans the same file later, when pmaster's own package.json is at the root.
  const later = adoptFiles(draftOf(mono).answers, mono, repo, { appPackage: false, ownDocs: false, docs: false }).files;
  assert.equal(later.get(".github/workflows/pmaster.yml").data.toString(), workflow(mono));

  const two = sample({ ...under("apps/my site", { "package.json": NEXT, "package-lock.json": lock, "app/page.tsx": PAGE }), ...under("apps/admin", { "package.json": NEXT, "pages/index.tsx": PAGE }) });
  const file = path.join(path.dirname(two), "answers.json");
  writeFileSync(file, JSON.stringify(oldAnswers(two, { frontend: "nextjs", backend: "none" })));
  const t = adopt(two, "--yes", "--answers", file);
  assert.equal(t.status, 0, t.stdout + t.stderr);
  assert.deepEqual([...new Set(installs(workflow(two)))], ["(cd apps/admin && npm ci)", "(cd 'apps/my site' && npm ci)"]);
  assert.match(t.stdout, /apps\/admin[^\n]*package-lock\.json/, "npm ci would fail there");

  // Where the frontend/ line or the root npm ci was right, it stays the only one: an update must not change the CI of a
  // project that was connected before. The apps those lines do not install are named.
  const site = { "package.json": NEXT, "package-lock.json": lock, "app/page.tsx": PAGE };
  for (const [name, files, want] of [
    ["frontend/ and another app", { ...under("frontend", site), ...under("docs-site", site) }, ["(cd frontend && npm ci)"]],
    ["a root package without workspaces", { "package.json": '{"name":"tools"}', "package-lock.json": lock, ...under("docs-site", site) }, []],
  ]) {
    const d = sample(files);
    const { notes, files: planned } = adoptFiles(oldAnswers(d, { frontend: "nextjs", backend: "none" }), d, repo, { appPackage: "package.json" in files, ownDocs: false });
    assert.deepEqual([...new Set(installs(planned.get(".github/workflows/pmaster.yml").data.toString()))], want, name);
    assert.match(notes.join("\n"), /docs-site[^\n]*\(cd docs-site && npm ci\)/, name);
  }
  const workspaces = sample({ "package.json": '{"workspaces":["apps/*"]}', "package-lock.json": lock, ...under("apps/web", { "package.json": NEXT, "app/page.tsx": PAGE }) });
  assert.doesNotMatch(adopt(workspaces).stdout, /cd apps\/web/, "the root npm ci installs a workspace");
});

const GUIDES = ["backend", "frontend", "security"];
const NEXT_REFERENCE = "docs/reference-code/frontend/nextjs/";
// The paragraph of a skill's opening (before its first step) that is about a Next.js app.
const nextParagraph = (name, key) => {
  const text = skill(name);
  const body = text.slice(text.indexOf("\n# "));
  return body.slice(0, body.search(/^1\. /m)).split("\n\n").find((p) => p.includes(`\`${key}\``) && p.includes("`nextjs`")) ?? "";
};

test("nxa-skills: in a Next.js app both stage skills read the server, security and screen guides and the Next.js reference", () => {
  for (const [name, key] of [["fe-feat", "stack.frontend"], ["be-feat", "stack.backend"]]) {
    const p = nextParagraph(name, key);
    for (const g of GUIDES) for (const root of ["docs", "product"]) assert.ok(p.includes(`\`${root}/experts/${g}.md\``), `${name}: ${root}/experts/${g}.md`);
    assert.match(p, /before you start/i, name);
    assert.match(p, /[Ss]kip [^.]*not (there|installed)/, name);
  }
  const be = nextParagraph("be-feat", "stack.backend");
  assert.match(be, /server code of the Next\.js app/);
  assert.match(be, /not a server folder of its own/);
  assert.ok(be.includes(`\`${NEXT_REFERENCE}`), "the reference");
  assert.match(be, /`Commands` section/, "and its check commands");

  const adoptLines = skill("pmx-adopt").split("\n");
  const server = adoptLines.find((l) => l.includes("`Server` section")) ?? "";
  assert.match(server, /server code/);
  assert.match(server, /[Cc]opy the rules and their source/);
  assert.ok(server.includes(`\`${NEXT_REFERENCE}server/[CONTEXT]_guidelines.md\``));
  assert.match(server, /input/);
  assert.match(server, /permission/);
  assert.match(server, /not an example/);
  assert.match(server, /tell the person/);
});

test("nxa-guide: the Next.js reference has the server side with its official sources, and a new project gets it", () => {
  const G = "[CONTEXT]_guidelines.md";
  const guide = read(`${NEXT_REFERENCE}server/${G}`);
  assert.ok(existsSync(path.join(repo, NEXT_REFERENCE, "server/[IGNORE]_deprecated.md")));
  const sections = Object.fromEntries(guide.split(/^## /m).slice(1).map((s) => [s.split("\n")[0], s]));
  const topic = (heading, ...words) => {
    const s = sections[heading] ?? "";
    assert.ok(s, `no section ${heading}`);
    assert.match(s, /https:\/\/nextjs\.org\/docs\/app\//, `${heading}: official source`);
    for (const w of words) assert.match(s, w, heading);
  };
  topic("Route Handlers", /permission/, /proxy/, /size/);
  topic("Server Actions", /signed in/, /permission|allowed/, /[Vv]alidate|[Cc]heck[^.]*input/);
  topic("Server-only code", /`server-only`/, /NEXT_PUBLIC_/);
  topic("Per-user data and caches", /use cache: remote/, /use cache: private/, /cacheComponents/);

  const first = read(`${NEXT_REFERENCE}${G}`);
  assert.ok(first.includes("`server/`"));
  assert.doesNotMatch(first, /The first version is frontend only/);
  const components = read(`${NEXT_REFERENCE}components/${G}`);
  assert.ok(components.includes(`server/${G}`));
  assert.doesNotMatch(components, /validate the input|check permissions|public HTTP endpoint/);

  const { answers, errors } = normalize({ name: "shop", githubOwner: "me", frontend: "nextjs", backend: "none" });
  assert.deepEqual(errors, []);
  const files = planFiles(answers);
  assert.equal(files.get(`${NEXT_REFERENCE}server/${G}`)?.data.toString(), guide);
  for (const [f, { data }] of files) {
    if (f.startsWith(NEXT_REFERENCE)) assert.doesNotMatch(data.toString(), /\b(prisma|drizzle|kysely|knex|typeorm|sequelize|mongoose|supabase)\b/i, f);
  }
});

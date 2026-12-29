// stack-structure (T-150): a new project gets the folder structure of its stack, and an existing one keeps its own.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { normalize } from "../lib/install/answers.mjs";
import { planFiles } from "../lib/install/install.mjs";
import { at, commitTag, digestOf, env, git, out, STUB_OK, update, write, wtOf } from "./pmx-update-helpers.mjs";
import { terminal } from "./terminal-screen.mjs";
import { tempDir } from "./temp-dir.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const read = (f) => readFileSync(path.join(repo, f), "utf8");
const TEMPLATE = "templates/frontend/nextjs";
const NEXT = "docs/reference-code/frontend/nextjs";
const VITE = "docs/reference-code/frontend/react-vite";
const G = "[CONTEXT]_guidelines.md";
const planned = (answers) => {
  const { answers: a, errors } = normalize({ name: "shop", githubOwner: "me", ...answers });
  assert.deepEqual(errors, []);
  return planFiles(a);
};
const text = (files, f) => files.get(f)?.data.toString();
const section = (doc, title) => {
  const from = doc.indexOf(`\n## ${title}\n`);
  assert.ok(from >= 0, `a "${title}" section`);
  const next = doc.indexOf("\n## ", from + 1);
  return doc.slice(from, next < 0 ? undefined : next);
};

// Lints a text with the config the project ships, as if it were the named file.
function lint(dir, file, code) {
  const r = spawnSync("npx", ["--no-install", "eslint", "--stdin", "--stdin-filename", file, "-f", "json"], { cwd: dir, input: code, encoding: "utf8" });
  assert.ok(r.stdout.startsWith("["), r.stdout + r.stderr);
  return JSON.parse(r.stdout)[0].messages.filter((m) => m.severity === 2).map((m) => m.message);
}

test("sst-server-only: a server file says server-only, 'use server' is only in the action files", () => {
  const dir = path.join(repo, TEMPLATE);
  const errors = (file, code) => lint(dir, file, code).join("\n");
  const BODY = "export async function listOrders() {\n  return []\n}\n";
  assert.match(errors("src/server/orders/order-service.ts", BODY), /import 'server-only'/);
  assert.equal(errors("src/server/orders/order-service.ts", `import 'server-only'\n${BODY}`), "");
  assert.match(errors("src/server/orders/order-actions.ts", `'use server'\n${BODY}`), /import 'server-only'/);
  assert.equal(errors("src/server/orders/order-actions.ts", `'use server'\nimport 'server-only'\n${BODY}`), "");
  assert.match(errors("src/server/orders/order-actions.ts", `import 'server-only'\n${BODY}`), /'use server'/);
  assert.match(errors("src/server/orders/order-service.ts", `'use server'\nimport 'server-only'\n${BODY}`), /-actions\.ts/);
  assert.match(errors("src/app/orders/page.tsx", "export default function Page() {\n  async function save() {\n    'use server'\n  }\n  return <form action={save} />\n}\n"), /-actions\.ts/);
  assert.equal(errors("src/server/orders/order-service.test.ts", BODY), "", "a test is not server code");
});

test("sst-server-only: the build stops browser code that imports a service, and passes the template as it is", () => {
  const dir = path.join(tempDir("pmx-sst-"), "app");
  const from = path.join(repo, TEMPLATE);
  assert.ok(existsSync(path.join(from, "node_modules/next")), `run npm ci in ${TEMPLATE} first`);
  cpSync(from, dir, { recursive: true, filter: (f) => !/\/(node_modules|\.next)$/.test(f) });
  // A real folder: Turbopack rejects packages that are linked from outside the app.
  const copied = [["-cR"], ["-R", "--reflink=auto"], ["-R"]].some((how) => spawnSync("cp", [...how, path.join(from, "node_modules"), path.join(dir, "node_modules")]).status === 0);
  assert.ok(copied);
  const build = () => {
    const r = spawnSync("npx", ["--no-install", "next", "build"], { cwd: dir, encoding: "utf8", env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" }, timeout: 240000 });
    return { status: r.status, said: r.stdout + r.stderr };
  };
  const good = build();
  assert.equal(good.status, 0, good.said);
  writeFileSync(path.join(dir, "src/components/health/health-leak.tsx"), "'use client'\nimport { getHealth } from '@/server/health/health-service'\n\nexport function HealthLeak() {\n  return <button onClick={() => getHealth()}>leak</button>\n}\n");
  const page = path.join(dir, "src/app/(app)/page.tsx");
  writeFileSync(page, `import { HealthLeak } from '@/components/health/health-leak'\n${readFileSync(page, "utf8").replace("</main>", "<HealthLeak /></main>")}`);
  const bad = build();
  assert.notEqual(bad.status, 0, bad.said);
  assert.match(bad.said, /server-only/);
});

test("sst-project: a new Next.js project has the folders of its structure and none of the old ones", () => {
  for (const backend of ["spring-boot", "none"]) {
    const files = planned({ frontend: "nextjs", backend, ...(backend === "none" ? {} : { kotlinPackage: "com.example.shop" }) });
    const src = [...files.keys()].filter((f) => f.startsWith("web/src/")).map((f) => f.slice("web/src/".length));
    const folders = new Set(src.map((f) => f.split("/")[0]));
    for (const f of ["app", "components", "server", "schemas"]) assert.ok(folders.has(f), f);
    for (const f of ["features", "platform", "shared"]) assert.ok(!folders.has(f), f);
    assert.deepEqual(src.filter((f) => /(^|\/)index\.tsx?$/.test(f)), []);
    for (const f of src.filter((x) => /^(components|server|schemas)\//.test(x))) assert.match(f, /^[a-z0-9-]+(\/[a-z0-9.-]+)+$/);
    const features = (area) => new Set(src.filter((f) => f.startsWith(`${area}/`)).map((f) => f.split("/")[1]));
    assert.ok(features("components").has("health") && features("server").has("health"));
    for (const f of src.filter((x) => x.startsWith("server/") && !x.includes(".test."))) assert.match(text(files, `web/src/${f}`), /^import 'server-only'$/m, f);
    const { scripts } = JSON.parse(text(files, "web/package.json"));
    if (backend === "none") assert.ok(!("api:types" in scripts) && !("check:api" in scripts));
    else for (const k of ["api:types", "check:api"]) assert.match(scripts[k], /-o src\/schemas\/api-schema\.d\.ts/, k);
    assert.ok(src.includes("schemas/api-schema.d.ts"));
    const rules = text(files, "web/AGENTS.md");
    for (const f of ["src/app", "src/components", "src/server", "src/schemas", "src/lib"]) assert.ok(rules.includes(f), f);
    for (const said of [/`components`[^\n]*-actions\.ts/, /repositor[^\n]*service/i, /`app`[^\n]*(repository|server\/db)/]) assert.match(rules, said);
    assert.doesNotMatch(rules, /src\/shared|src\/features|platform ->|-> platform/);
  }
});

test("sst-guide: the guide says what each folder and file is for, and keeps Next.js rules apart from our choices", () => {
  const first = read(`${NEXT}/${G}`);
  const ours = section(first, "Our structure");
  const official = section(first, "What Next.js says");
  for (const f of ["src/app/", "src/components/", "src/server/", "src/schemas/", "src/lib/", "order-actions.ts", "order-service.ts", "order-repository.ts", "order-list.tsx", "placeOrderAction", "findOrderById"]) assert.ok(ours.includes(f), f);
  assert.match(ours, /not (a )?Next\.js rules?/);
  assert.ok((official.match(/https:\/\/nextjs\.org\/docs\/app/g) ?? []).length >= 5);
  assert.doesNotMatch(official, /order-service|-repository/);
  assert.doesNotMatch(first, /`?platform`? ->|src\/shared|src\/features/);
  assert.deepEqual(readdirSync(path.join(repo, NEXT), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort(), ["app", "components", "lib", "schemas", "server"]);

  const guide = Object.fromEntries(["app", "components", "lib", "schemas", "server"].map((d) => [d, read(`${NEXT}/${d}/${G}`)]));
  assert.match(guide.app, /<Suspense/);
  assert.match(guide.app, /@\/server\/health\/health-service/, "the page reads through the service");
  assert.match(ours, /server\/integrations\/api-client\.ts/);
  assert.match(ours, /schemas\/api-schema\.d\.ts/);
  assert.match(guide.schemas, /api-schema\.d\.ts/);
  assert.match(guide.schemas, /imports? (nothing|only)[^\n]*lib/i);
  assert.match(guide.lib, /lib\/browser/);
  assert.match(guide.lib, /client-only/);
  assert.match(ours, /[Nn]o `index\.ts`/);
  assert.match(guide.server, /order-repository/);
  assert.match(guide.server, /placeOrderAction/);
  for (const [d, t] of Object.entries(guide)) assert.doesNotMatch(t, /\b(prisma|drizzle|kysely|knex|typeorm|sequelize|mongoose|supabase|zod|valibot)\b/i, d);
});

test("sst-guide: the guide names the way in for each case, and a route is not only for outside callers", () => {
  const first = read(`${NEXT}/${G}`);
  const ways = section(first, "Ways in");
  const row = (what) => ways.split("\n").find((l) => l.startsWith("|") && what.test(l)) ?? assert.fail(String(what));
  assert.match(row(/again/), /app\/api\/orders\/route\.ts/);
  assert.match(row(/download/), /route\.ts/);
  assert.match(row(/mobile app|payment/), /route\.ts/);
  assert.match(row(/[Cc]reate|change/), /order-actions\.ts/);
  assert.match(row(/first/), /page\.tsx[^|]*service/);
  assert.match(ways, /our (convention|choice)[^.]*not (a )?Next\.js rule/i);
  assert.match(ways, /check(s)? (the|its|their) input/);
  assert.match(ways, /service checks (the )?permission/);
  const intent = read("product/features/stack-structure/intent.md");
  const all = [first, ...["app", "components", "server", "schemas", "lib"].map((d) => read(`${NEXT}/${d}/${G}`)), read(`${TEMPLATE}/AGENTS.md`), read("scripts/lib/install/screen/text.mjs"), intent].join("\n");
  assert.doesNotMatch(all, /route\.ts[^\n]{0,60}(only for (outside|external)|outside callers only)|외부에서 부를 때만/);
});

test("ats-guide: the rules table and the guide say what an action may import, who reaches the database and what lint cannot see", () => {
  const rows = section(read(`${TEMPLATE}/AGENTS.md`), "Enforced Rules").split("\n").filter((l) => l.startsWith("|"));
  const lint = section(read(`${NEXT}/${G}`), "Our structure").split("Lint stops these:")[1];
  const rules = lint.split("\n").filter((l) => /^\d+\. /.test(l));
  for (const [where, lines] of [["AGENTS.md", rows], ["the guide", rules]]) {
    assert.ok(lines.some((l) => /action[^|]*imports[^|]*only services[^|]*`server\/auth`/i.test(l)), `${where}: what an action imports\n${lines.join("\n")}`);
    assert.ok(lines.some((l) => /`server\/db`[^|]*only[^|]*repositor[^|]*`server\/auth`/i.test(l)), `${where}: who imports server/db\n${lines.join("\n")}`);
  }
  assert.match(lint, /lint[^.]*only imports[^.]*not[^.]*permission/i);
  assert.match(lint, /`server\/auth`[^.]*sign-in and session/);
  assert.match(lint, /export[^.]*database client[^.]*repository function/i);
});

test("sst-guide: a connected app can take the server rules without our folder names", () => {
  const server = read(`${NEXT}/server/${G}`);
  assert.match(server, /connected[^\n]*keeps its own (layout|structure)/);
  assert.doesNotMatch(server, /@\/data\//);
  assert.match(server, /@\/server\/orders\/order-service/);
  for (const title of ["Route Handlers", "Server Actions", "Server-only code", "Per-user data and caches"]) {
    const rules = section(server, title).replace(/^```[^]*?^```$|https:\S+/gm, "");
    assert.doesNotMatch(rules, /\b(server|components|schemas|lib)\/\w|-service\b|-repository\b|-actions\b/, title);
  }
});

const textsOf = async () => (await import("../lib/install/screen/text.mjs")).TEXT;
async function wizard(lang, size) {
  const { runWizard } = await import("../lib/install/wizard.mjs");
  const t = terminal(size);
  runWizard({ input: t.input, output: t.output, githubLogin: "octo", env: { HOME: tempDir("pmx-sst-"), LANG: lang } }).catch(() => {});
  await t.press();
  return t;
}
const questionIn = (t, q) => Object.entries(q).find(([, x]) => t.text().includes(x.ask))?.[0];

test("sst-screen: moving over the screen stacks shows each one's folders, whole in a small window", async () => {
  const folders = (tree) => tree.join("\n").match(/[\w-]+(?=\/)/g);
  for (const lang of ["ko", "en", "zh"]) {
    const { q } = (await textsOf())[lang];
    const t = await wizard(lang, { columns: 80, rows: 24 });
    for (let i = 0; questionIn(t, q) !== "frontend"; i++) {
      assert.ok(i < 12, t.text());
      await t.press(...(questionIn(t, q) === "name" ? ["shop"] : []), "enter");
    }
    for (const value of ["react-vite", "nextjs"]) {
      const o = q.frontend.options[value];
      const seen = t.text();
      assert.ok(seen.includes(`● ${o.label}`), seen);
      assert.ok(o.tree?.length, `${lang} ${value} has a picture`);
      const plain = seen.replace(/\s+/g, "");
      for (const line of o.tree) assert.ok(seen.includes(line.trimEnd()), `${lang} ${value}: ${line}\n${seen}`);
      for (const line of o.lines) assert.ok(plain.includes(line.replace(/\s+/g, "")) || line.split(" ").every((w) => seen.includes(w)), `${lang} ${value}: ${line}`);
      assert.ok(seen.includes('"none"'), `${lang} ${value}: how to leave the design page out\n${seen}`);
      assert.doesNotMatch(seen, /│ … +│/, seen);

      const first = read(value === "nextjs" ? `${NEXT}/${G}` : `${VITE}/${G}`);
      for (const f of folders(o.tree)) if (!["src", "order", "orders"].includes(f)) assert.ok(new RegExp(`\\b${f}\\b`).test(first), `${value}: ${f} is in the guide`);
      await t.press("down");
    }
    const names = folders(q.frontend.options.nextjs.tree);
    for (const f of ["app", "components", "server", "schemas", "lib"]) assert.ok(names.includes(f), f);
    assert.ok(folders(q.frontend.options["react-vite"].tree).includes("integrations"));
  }
});

test("sst-screen: the structure is asked only for a server that has several, and pmx-start says the same", async () => {
  const { q } = (await textsOf()).en;
  for (const [keys, asked] of [[["down", "down"], false], [[], true]]) {
    const t = await wizard("en", { columns: 100, rows: 50 });
    const seen = [];
    for (let k; (k = questionIn(t, q)) && k !== "aiLevel";) {
      seen.push(k);
      await t.press(...(k === "name" ? ["shop"] : k === "shape" ? keys : []), "enter");
    }
    assert.ok(seen.includes("frontend"), seen.join());
    assert.equal(seen.includes("structure"), asked, seen.join());
  }
  const skill = read(".claude/skills/pmx-start/SKILL.md");
  const row = (key) => skill.split("\n").find((l) => l.startsWith(`| ${key} |`));
  assert.match(row("`frontend`"), /folder (tree|picture)[^|]*text\.mjs/);
  assert.match(row("`frontend`"), /do not ask/);
  assert.match(row("`structure`"), /only with a backend/);
});

test("sst-integrations: React + Vite calls the layer integrations, with the other layers as they were", () => {
  for (const dir of ["frontend", "examples/example-domain/frontend"]) {
    const rules = read(`${dir}/eslint.rules.js`);
    assert.ok(rules.includes("app -> pages -> features -> integrations -> shared"), dir);
    for (const f of ["eslint.rules.js", "eslint-rules.test.ts", ...(existsSync(path.join(repo, dir, "AGENTS.md")) ? ["AGENTS.md"] : [])]) {
      assert.doesNotMatch(read(`${dir}/${f}`), /'platform'|src\/platform|-> platform/, `${dir}/${f}`);
    }
    assert.deepEqual(readdirSync(path.join(repo, dir, "eslint-fixtures/boundaries/src")).sort(), ["features", "integrations", "pages", "shared"], dir);
  }
  const first = read(`${VITE}/${G}`);
  assert.ok(first.includes("app -> pages -> features -> integrations -> shared"));
  assert.deepEqual(readdirSync(path.join(repo, VITE), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort(), ["app", "features", "integrations", "pages", "shared"]);
  for (const d of ["app", "features", "integrations", "pages", "shared"]) assert.doesNotMatch(read(`${VITE}/${d}/${G}`), /\bplatform\b/i, d);
});

// pmaster with the real v2.0.0 and, on top of it, this working tree as v2.1.0.
function releases() {
  const src = path.join(tempDir("pmx-sst-"), "pmaster");
  git(path.dirname(src), "clone", "-q", "--no-checkout", repo, src);
  // The real releases after v2.0.0 come with the clone; v2.1.0 here is this working tree.
  git(src, "tag", "-d", ...out(src, "tag").split("\n").filter((t) => !["v1.0.0", "v2.0.0"].includes(t)));
  git(src, "checkout", "-q", "-b", "next", "v2.0.0");
  git(src, "rm", "-rq", ".");
  for (const f of out(repo, "ls-files", "-co", "--exclude-standard").split("\n").filter(Boolean)) {
    const file = f.startsWith('"') ? JSON.parse(f) : f;
    if (!existsSync(path.join(repo, file)) || !lstatSync(path.join(repo, file)).isFile()) continue;
    mkdirSync(path.dirname(path.join(src, file)), { recursive: true });
    copyFileSync(path.join(repo, file), path.join(src, file));
    chmodSync(path.join(src, file), lstatSync(path.join(repo, file)).mode & 0o777);
  }
  write(src, "scripts/verify", STUB_OK, 0o755);
  write(src, "scripts/lib/update/allowed_signers", "# no keys in the fixtures\n");
  commitTag(src, "v2.1.0");
  return src;
}

test("sst-update: a project of v2.0.0 keeps its folders, checks and guides over an update, and the skill fits both", () => {
  const skill = read(".claude/skills/fe-feat/SKILL.md");
  assert.doesNotMatch(skill, /src\/shared|src\/schemas|schema\.d\.ts/);
  assert.match(skill, /generated types[^\n]*guides? /);
  assert.ok(git(repo, "rev-parse", "-q", "--verify", "v2.0.0^{commit}").status === 0, "the tag v2.0.0 is here (git fetch --tags)");
  const oldGuides = git(repo, "grep", "-h", "schema.d.ts", "v2.0.0", "--", NEXT).stdout;
  assert.match(oldGuides, /shared\/api\/schema\.d\.ts/);
  assert.match(read(`${NEXT}/${G}`), /schemas\/api-schema\.d\.ts/);

  const src = releases();
  const old = at(src, "v2.0.0");
  for (const frontend of ["nextjs", "react-vite"]) {
    const dir = tempDir("pmx-sst-");
    const answers = path.join(dir, "answers.json");
    writeFileSync(answers, JSON.stringify({ name: "shop", githubOwner: "o", docsLanguage: "en", gitMode: "fast", backend: "spring-boot", kotlinPackage: "com.example.shop", frontend, design: "none", infra: "none" }));
    const proj = path.join(dir, "shop");
    const made = spawnSync(path.join(old, "scripts", "pmx-init"), ["--answers", answers, "--out", proj], { encoding: "utf8", env });
    assert.equal(made.status, 0, made.stdout + made.stderr);
    git(proj, "config", "--unset", "core.hooksPath");
    const args = ["--project", proj, "--source", src, "--to", "v2.1.0"];
    const script = path.join(src, "scripts", "pmx-update");
    const preview = update(proj, args, { script });
    assert.equal(preview.status, 0, preview.stdout + preview.stderr);
    const done = update(proj, [...args, "--yes", digestOf(preview), ...(/WEAKER/.test(preview.stdout) ? ["--accept-weaker"] : [])], { script });
    assert.equal(done.status, 0, done.stdout + done.stderr);
    const wt = wtOf(proj, "v2.1.0");
    git(wt, "add", "-A");
    assert.equal(out(wt, "diff", "--cached", "--name-only", "HEAD", "--", "frontend", "docs/reference-code"), "", frontend);
    const main = out(proj, "rev-parse", "HEAD");
    assert.equal(out(wt, "diff", "--name-only", main, "--", "frontend", "docs/reference-code"), "", frontend);
    assert.equal(readFileSync(path.join(wt, ".claude/skills/fe-feat/SKILL.md"), "utf8"), skill, "the new skill came");
    assert.match(readFileSync(path.join(wt, "frontend/eslint.rules.js"), "utf8"), /'platform'/, "the old checks stay");
  }
});

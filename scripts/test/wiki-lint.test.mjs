// wiki-lint (T-136): checking the service wiki. A page's broken link fails check:docs; scripts/lib/wiki-check.mjs tells what
// a command can count (pages that may be stale, finished features no page names); the rest is the skill's, checked as text.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, symlinkSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { adoptProject, commitAll, env, git, initProject, out, read, repo, tmp, write } from "./pmx-update-helpers.mjs";

const GUIDE = { "docs/wiki/README.md": "# Wiki\n\n<!-- pmaster:docs-guard -->\n" };
const ORDERS = "docs/wiki/architecture/orders.md";
const page = (body = "", { paths = [], title = "주문" } = {}) =>
  `---\ndescription: 주문이 저장되는 법\n${paths.length ? `paths:\n${paths.map((p) => `  - ${p}\n`).join("")}` : ""}---\n# ${title}\n\n${body}\n`;
const ON_ORDERS = { paths: ["src/orders.js"] };
const node = (root, script, ...args) => { const r = spawnSync(process.execPath, [path.join(repo, script), ...args], { cwd: root, encoding: "utf8", env: { ...env, GITHUB_BASE_REF: "" } }); return { status: r.status, text: r.stdout + r.stderr }; };
const checkDocs = (root) => { assert.equal(node(root, "scripts/lib/docs-index.mjs", root).status, 0); return node(root, "scripts/check-docs.mjs", root); };
const wikiCheck = (root, ...args) => node(root, "scripts/lib/wiki-check.mjs", "--root", root, ...args);
const tasks = (done = "", open = "") => `# Tasks\n\n## Planned\n\n${open}\n\n## In Progress\n\n## Completed\n\n${done}\n`;
const task = (id, feature, box = "x") => `- [${box}] ${id} [backend] ${feature} -> verify: \`true\` -> feature: ${feature} -> commit: feat: ${feature}`;

// A project with pmaster's docs check on, committed on main.
function project(files = {}) {
  const root = tmp();
  const base = { "workflow.config.json": JSON.stringify({ docsLanguage: "ko" }), ".gitignore": "/docs/raw/\n", "TASKS.md": tasks(), "src/orders.js": "1;\n", "src/pay.js": "1;\n", ...GUIDE };
  for (const [f, t] of Object.entries({ ...base, ...files })) write(root, f, t);
  git(root, "init", "-q", "-b", "main");
  commitAll(root);
  return root;
}
const change = (root, files) => { for (const [f, t] of Object.entries(files)) write(root, f, t); commitAll(root); };
const lineOf = (run, rel) => run.text.split("\n").find((l) => l.includes(rel)) ?? "";
const ok = (run) => { assert.equal(run.status, 0, run.text); return run; };
const says = (run, ...parts) => { for (const p of parts) assert.ok(run.text.includes(p), `says ${p}:\n${run.text}`); };
const silent = (run, ...parts) => { ok(run); for (const p of parts) assert.ok(!run.text.includes(p), `does not say ${p}:\n${run.text}`); };

// ---------- broken-links ----------

test("broken-links: a link to a file that a clone does not have fails, and names the page and the link", () => {
  for (const [why, link, target] of [
    ["no file", "[a](../policy/refund.md)", "../policy/refund.md"],
    ["other case", "[a](Shipping.md)", "Shipping.md"],
    ["ignored by git", "[a](../../raw/2026-12-25-plan.md)", "../../raw/2026-12-25-plan.md"],
    ["a title after it", '[a](gone.md "the title")', "gone.md"],
    ["a heading in it", "[a](gone.md#how)", "gone.md#how"],
    ["a picture", "![a](gone.png)", "gone.png"],
    ["a reference", "[a][1]\n\n[1]: gone.md", "gone.md"],
    ["code as its words", "[`a`](gone.md)", "gone.md"],
    ["after a code block", "```js\nx\n```\n\n[a](gone.md)", "gone.md"],
    ["encoded", "[a](%EC%97%86%EC%9D%8C.md)", "%EC%97%86%EC%9D%8C.md"],
    ["an unclosed code sign", "a ` sign\n\n[a](gone.md) `", "gone.md"],
    ["below a file", "[a](../../../src/orders.js/missing)", "../../../src/orders.js/missing"],
    ["a reference with a title", '[a][1]\n\n[1]: gone.md "the title"', "gone.md"],
    ["a picture in a link", "[![a](gone.png)](shipping.md)", "gone.png"],
    ["further down a list", "- one\n\n    [a](gone.md)", "gone.md"],
    ["a line that goes on", "one\n    [a](gone.md)", "gone.md"],
  ]) {
    const root = project({ [ORDERS]: page(link), "docs/wiki/architecture/shipping.md": page(), "docs/raw/2026-12-25-plan.md": "# plan\n" });
    const run = checkDocs(root);
    assert.equal(run.status, 1, `${why}: ${run.text}`);
    says(run, `${ORDERS}: `, target);
  }
});

test("broken-links: right links, web addresses, places outside the project and code pass", () => {
  const body = [
    "[page](shipping.md) [heading](shipping.md#배송) [here](#주문) [folder](../../adr/) [code](../../../src/orders.js) [question](shipping.md?plain=1)",
    "[web](https://example.com/gone.md) [mail](mailto:a@example.com) [root](/gone.md) [outside](../../../../gone.md)",
    "[spaces](<../features/my page.png>) [encoded](../features/my%20page.png) [korean](../features/%EC%A3%BC%EB%AC%B8.png) [brackets](../features/a(1).png)",
    "[new, not in git yet](new.md)",
    "`[code](gone.md)` ``[code](gone.md)`` \\[a\\](gone.md) <!-- [comment](gone.md) -->",
    "```markdown\n[block](gone.md)\n```",
    "- list\n\n  ~~~\n  [block](gone.md)\n  ~~~",
    "````markdown\n```\n[block](gone.md)\n```\n[block](gone.md)\n````",
    "[^1]: a note, not a link",
    "[주의]: 이 값은 바뀐다.",
    "\\[a](gone.md) [escaped](../features/a\\(1\\).png) [entity](../features/b&amp;c.png)",
    "code by its indentation:\n\n    [block](gone.md)\n\n    [block](gone.md)",
    "\t[tab](gone.md)",
    "- list\n\n      [block in a list](gone.md)",
    "<pre>\n[block](gone.md)\n\n[block](gone.md)\n</pre>",
  ].join("\n\n");
  const png = Object.fromEntries(["my page", "주문", "a(1)", "b&c"].map((n) => [`docs/wiki/features/${n}.png`, "png"]));
  const root = project({ [ORDERS]: page(body), "docs/wiki/architecture/shipping.md": page(), "docs/adr/0001-why.md": "---\ndescription: Read when you wonder why.\n---\n# 0001 Why\n", ...png });
  write(root, "docs/wiki/architecture/new.md", page());
  ok(checkDocs(root));
});

test("broken-links: the list of paths at the top of a page is no list that its text goes on with", () => {
  ok(checkDocs(project({ [ORDERS]: page("    [block](gone.md)", ON_ORDERS) })));
});

test("broken-links: a link into a linked folder or a submodule passes, since git names nothing below it", () => {
  const root = project({ [ORDERS]: page("[linked](../../../shared/orders.js) [module](../../../module/readme.md)") });
  symlinkSync("src", path.join(root, "shared"));
  const module = project();
  assert.equal(git(root, "-c", "protocol.file.allow=always", "submodule", "add", "-q", module, "module").status, 0);
  ok(checkDocs(root));
});

test("broken-links: a file that is deleted in the same change breaks the link, also before the commit", () => {
  const root = project({ [ORDERS]: page("[code](../../../src/pay.js)") });
  ok(checkDocs(root));
  git(root, "rm", "-q", "src/pay.js");
  assert.equal(checkDocs(root).status, 1);
});

test("broken-links: a project outside git is judged by its files, and one without pmaster's docs check not at all", () => {
  for (const [link, status] of [["[a](gone.md)", 1], ["[a](../../../src/a.js)", 0]]) {
    const plain = tmp();
    for (const [f, t] of Object.entries({ ...GUIDE, "workflow.config.json": '{"docsLanguage":"ko"}', [ORDERS]: page(link), "src/a.js": "1;\n" })) write(plain, f, t);
    assert.equal(checkDocs(plain).status, status, link);
  }
  const root = project({ [ORDERS]: page("[a](gone.md)"), "docs/wiki/README.md": "# our wiki\n" });
  ok(node(root, "scripts/check-docs.mjs", root));
});

// ---------- may-be-stale ----------

test("may-be-stale: code under paths or named by the page that changed after it is shown with its commits and files", () => {
  const root = project({
    [ORDERS]: page("", ON_ORDERS),
    "docs/wiki/features/pay.md": page("`src/pay.js:10`에서 결제한다."),
    "docs/wiki/architecture/linked.md": page("[결제](../../../src/pay.js)"),
    "docs/wiki/features/quiet.md": page("코드를 말하지 않는다."),
  });
  silent(wikiCheck(root), ORDERS, "features/pay.md");
  change(root, { "src/orders.js": "2;\n" });
  change(root, { "src/orders.js": "3;\n", "src/pay.js": "2;\n" });
  const run = ok(wikiCheck(root));
  assert.match(lineOf(run, ORDERS), /\b2 commits\b.*src\/orders\.js/);
  assert.match(lineOf(run, "features/pay.md"), /\b1 commit\b.*src\/pay\.js/);
  assert.match(lineOf(run, "architecture/linked.md"), /\b1 commit\b.*src\/pay\.js/);
  silent(run, "features/quiet.md");
  assert.ok(run.text.indexOf(ORDERS) < run.text.indexOf("architecture/linked.md"), "the page that code needs read first comes first");
});

test("may-be-stale: code that was deleted or moved counts too", () => {
  const root = project({ [ORDERS]: page("", { paths: ["src/orders*.js"] }), "docs/wiki/features/pay.md": page("`src/pay.js`에서 결제한다.") });
  git(root, "rm", "-q", "src/orders.js");
  git(root, "mv", "src/pay.js", "src/payment.js");
  commitAll(root);
  const run = ok(wikiCheck(root));
  assert.match(lineOf(run, ORDERS), /src\/orders\.js/);
  assert.match(lineOf(run, "features/pay.md"), /src\/pay\.js/);
});

test("may-be-stale: a page changed with its code, one being edited, and a change of docs only are not shown", () => {
  const before = page("[계획](../../../product/features/orders/intent.md) `CHANGELOG.md`", ON_ORDERS);
  const root = project({ [ORDERS]: before, "product/features/orders/intent.md": "1\n", "CHANGELOG.md": "1\n" });
  change(root, { "src/orders.js": "2;\n", [ORDERS]: `${before}\n지금 둘이다.\n` });
  change(root, { "product/features/orders/intent.md": "2\n", "CHANGELOG.md": "2\n" });
  silent(wikiCheck(root), ORDERS);
  change(root, { "src/orders.js": "3;\n" });
  says(ok(wikiCheck(root)), ORDERS);
  write(root, ORDERS, `${before}\n지금 셋이다.\n`);
  silent(wikiCheck(root), ORDERS);
});

test("may-be-stale: work merged with a merge commit counts as one change with its page", () => {
  const root = project({ [ORDERS]: page("", ON_ORDERS) });
  git(root, "switch", "-q", "-c", "feat");
  change(root, { [ORDERS]: page("새 규칙", ON_ORDERS) });
  change(root, { "src/orders.js": "2;\n" });
  git(root, "switch", "-q", "main");
  change(root, { "src/pay.js": "2;\n" });
  assert.equal(git(root, "merge", "-q", "--no-ff", "-m", "merge", "feat").status, 0);
  silent(wikiCheck(root), ORDERS);
});

test("may-be-stale: a merge does not bring back what the branch itself had before the page", () => {
  const root = project({ [ORDERS]: page("", ON_ORDERS) });
  git(root, "switch", "-q", "-c", "side");
  change(root, { "src/pay.js": "2;\n" });
  git(root, "switch", "-q", "main");
  change(root, { "src/orders.js": "2;\n" });
  change(root, { [ORDERS]: page("둘이다.", ON_ORDERS) });
  assert.equal(git(root, "merge", "-q", "--no-ff", "-m", "merge", "side").status, 0);
  silent(wikiCheck(root), ORDERS);
});

test("may-be-stale: code that a merge brought is shown whatever git shows this person for merges", () => {
  for (const format of ["combined", "off", "separate"]) {
    const root = project({ [ORDERS]: page("", ON_ORDERS) });
    git(root, "config", "log.diffMerges", format);
    git(root, "switch", "-q", "-c", "side");
    change(root, { "src/orders.js": "2;\n" });
    git(root, "switch", "-q", "main");
    change(root, { "src/pay.js": "2;\n" });
    assert.equal(git(root, "merge", "-q", "--no-ff", "-m", "merge", "side").status, 0);
    assert.match(lineOf(ok(wikiCheck(root)), ORDERS), /\b1 commit\b.*src\/orders\.js/, format);
  }
});

test("may-be-stale: a file whose name git would quote is seen, and the commit to compare from is told", () => {
  const root = project({ [ORDERS]: page("", { paths: ["src/**"] }) });
  const from = out(root, "rev-parse", "HEAD");
  change(root, { 'src/a"b 주문.js': "1;\n" });
  const line = lineOf(ok(wikiCheck(root)), ORDERS);
  assert.ok(line.includes('src/a"b 주문.js'), line);
  assert.ok(from.startsWith(/since ([0-9a-f]{7,40})\b/.exec(line)?.[1] ?? "none"), line);
});

test("may-be-stale: a project in a folder of a larger repository is looked at by its own files", () => {
  const outer = project();
  const app = path.join(outer, "app");
  change(outer, { "app/docs/wiki/README.md": GUIDE["docs/wiki/README.md"], [`app/${ORDERS}`]: page("", ON_ORDERS), "app/src/orders.js": "1;\n" });
  change(outer, { "src/orders.js": "2;\n" });
  silent(wikiCheck(app), ORDERS);
  change(outer, { "app/src/orders.js": "2;\n" });
  assert.match(lineOf(ok(wikiCheck(app)), ORDERS), /\b1 commit\b.* src\/orders\.js/);
});

// ---------- compared-mark ----------

const markOf = (run, label = "코드와 견줌") => { const m = new RegExp(`${label}: \\d{4}-\\d{2}-\\d{2} \\(([0-9a-f]{7,40})\\)`).exec(run.text); assert.ok(m, `the line to write: ${run.text}`); return { line: m[0], commit: m[1] }; };
const marked = (root, line) => ({ [ORDERS]: `${read(root, ORDERS)}\n${line}\n` });

test("compared-mark: the command gives the line in docsLanguage, and the page with it is not shown until its code changes", () => {
  for (const [lang, label] of [["ko", "코드와 견줌"], ["en", "Compared with the code"], ["zh", "已与代码核对"]]) {
    const root = project({ "workflow.config.json": JSON.stringify({ docsLanguage: lang }), [ORDERS]: page("", ON_ORDERS) });
    change(root, { "src/orders.js": "2;\n" });
    const before = ok(wikiCheck(root));
    says(before, ORDERS);
    change(root, marked(root, markOf(before, label).line));
    silent(wikiCheck(root), ORDERS);
    change(root, { "src/orders.js": "3;\n" });
    says(ok(wikiCheck(root)), ORDERS);
  }
});

test("compared-mark: code that changed between the comparison and its commit is not missed", () => {
  const root = project({ [ORDERS]: page("", ON_ORDERS) });
  change(root, { "src/orders.js": "2;\n" });
  const { line } = markOf(wikiCheck(root));
  change(root, { "src/orders.js": "3;\n" });
  change(root, marked(root, line));
  assert.match(lineOf(ok(wikiCheck(root)), ORDERS), /\b1 commit\b/);
  // A later change of the page itself counts from there again.
  change(root, marked(root, "셋이다."));
  silent(wikiCheck(root), ORDERS);
});

test("compared-mark: on a task's branch the line names the commit it left the base at, which a squash merge keeps", () => {
  const root = project({ [ORDERS]: page("", ON_ORDERS) });
  change(root, { "src/orders.js": "2;\n" });
  const base = out(root, "rev-parse", "HEAD");
  git(root, "switch", "-q", "-c", "docs/check");
  change(root, { "TASKS.md": tasks("", task("T-1", "check", " ")) });
  const { line, commit } = markOf(ok(wikiCheck(root)));
  assert.ok(base.startsWith(commit), `${commit} is ${base}`);
  change(root, marked(root, line));
  git(root, "switch", "-q", "main");
  git(root, "merge", "-q", "--squash", "docs/check");
  commitAll(root);
  silent(wikiCheck(root), ORDERS, commit);
});

test("compared-mark: code changed in the commit that brings the line does not count, code of a later one does", () => {
  const root = project({ [ORDERS]: page("", ON_ORDERS) });
  change(root, { "src/orders.js": "2;\n" });
  const { line } = markOf(wikiCheck(root));
  change(root, { "src/orders.js": "3;\n", ...marked(root, `셋이다.\n\n${line}`) });
  silent(wikiCheck(root), ORDERS);
  change(root, { "src/orders.js": "4;\n" });
  assert.match(lineOf(ok(wikiCheck(root)), ORDERS), /\b1 commit\b/);
});

test("compared-mark: a branch that merged its base can take a page off the list", () => {
  const root = project({ [ORDERS]: page("", ON_ORDERS) });
  git(root, "switch", "-q", "-c", "docs/check");
  change(root, { "TASKS.md": tasks("", task("T-1", "check", " ")) });
  git(root, "switch", "-q", "main");
  change(root, { "src/orders.js": "2;\n" });
  git(root, "switch", "-q", "docs/check");
  assert.equal(git(root, "merge", "-q", "--no-edit", "main").status, 0);
  const before = ok(wikiCheck(root));
  says(before, ORDERS);
  change(root, marked(root, markOf(before).line));
  silent(wikiCheck(root), ORDERS);
});

test("compared-mark: a commit that is no ancestor counts from the page's last commit, and that is said", () => {
  const root = project({ [ORDERS]: page("", ON_ORDERS) });
  git(root, "switch", "-q", "-c", "side");
  change(root, { "src/pay.js": "2;\n" });
  const side = out(root, "rev-parse", "--short", "HEAD");
  git(root, "switch", "-q", "main");
  for (const commit of ["abcdef1", side]) {
    change(root, { [ORDERS]: page(`코드와 견줌: 2026-12-30 (${commit})`, ON_ORDERS) });
    assert.match(lineOf(ok(wikiCheck(root)), commit), /orders\.md/);
    change(root, { "src/orders.js": `"${commit}";\n` });
    assert.match(ok(wikiCheck(root)).text, /orders\.md.*\b1 commit\b/);
  }
});

// ---------- no-page-yet ----------

test("no-page-yet: finished features that no page names, and kinds without a page", () => {
  const slugs = ["refund", "refund-mail", "coupon", "planned-one", "half-done"];
  const root = project({
    ...Object.fromEntries(slugs.map((s) => [`product/features/${s}/intent.md`, "# plan\n"])),
    "product/features/coupon/progress.md": "- 2026-12-30 task: T-3 (feature)\n- 2026-12-30 wiki: none, only a label changed\n",
    "TASKS.md": tasks([task("T-1", "refund"), task("T-2", "refund-mail"), task("T-3", "coupon"), task("T-5", "half-done")].join("\n"), [task("T-4", "planned-one", " "), task("T-6", "half-done", " ")].join("\n")),
    [ORDERS]: page("원본: `product/features/refund-mail/intent.md`"),
  });
  const run = ok(wikiCheck(root));
  assert.match(run.text, /\b1 finished feature\b.*\brefund\b(?!-)/);
  silent(run, "refund-mail", "coupon", "planned-one", "half-done");
  const kinds = run.text.split("\n").find((l) => l.includes("policy/")) ?? "";
  for (const kind of ["features", "screens", "operations", "decisions", "lessons"]) assert.ok(kinds.includes(`${kind}/`), kind);
  assert.ok(!kinds.includes("architecture/"), "a kind with a page is not named");
});

test("no-page-yet: a long list shows its number and some names, and all of them with --all", () => {
  const slugs = Array.from({ length: 14 }, (_, i) => `shop-part-${i + 10}`);
  const root = project({ ...Object.fromEntries(slugs.map((s) => [`product/features/${s}/intent.md`, "# plan\n"])), "TASKS.md": tasks(slugs.map((s, i) => task(`T-${i + 1}`, s)).join("\n")) });
  const shown = (run) => slugs.filter((s) => run.text.includes(s)).length;
  const few = ok(wikiCheck(root));
  says(few, "14 finished features", "--all");
  assert.equal(shown(few), 10);
  assert.equal(shown(ok(wikiCheck(root, "--all"))), 14);
});

// ---------- only-tells ----------

test("only-tells: with findings it ends with 0 and changes nothing, whatever the pages say", () => {
  const nasty = "코드와 견줌: 2026-12-30 (--output=pwned)\n\n`--output=pwned` `:(exclude)src` `../../../../etc/hosts` [a](gone\u001b[31m.md)";
  const root = project({ [ORDERS]: page(nasty, ON_ORDERS) });
  change(root, { "src/orders.js": "2;\n" });
  const run = ok(wikiCheck(root));
  says(run, ORDERS, "gone");
  assert.match(lineOf(run, `${ORDERS}: 1 commit`), /src\/orders\.js/);
  assert.ok(!run.text.includes("\u001b"), "no control characters");
  assert.equal(out(root, "status", "--porcelain"), "");
  assert.ok(!existsSync(path.join(root, "pwned")));
});

test("only-tells: a cut history or no repository is said and ends with 2, never as no stale page", () => {
  const root = project({ [ORDERS]: page("[a](gone.md)", ON_ORDERS) });
  change(root, { "src/orders.js": "2;\n" });
  const cut = path.join(tmp(), "cut");
  assert.equal(git(root, "clone", "-q", "--depth", "1", `file://${root}`, cut).status, 0);
  const shallow = wikiCheck(cut);
  assert.equal(shallow.status, 2, shallow.text);
  says(shallow, "gone.md", "not compared", "git fetch --unshallow");

  const plain = tmp();
  for (const [f, t] of Object.entries({ ...GUIDE, [ORDERS]: page("", ON_ORDERS), "src/orders.js": "1;\n" })) write(plain, f, t);
  const none = wikiCheck(plain);
  assert.equal(none.status, 2, none.text);
  says(none, "not compared");
});

test("only-tells: a project without the service wiki is told so", () => {
  const run = wikiCheck(project({ "docs/wiki/README.md": "# our wiki\n" }));
  assert.equal(run.status, 2, run.text);
  assert.match(run.text, /no service wiki/);
});

// ---------- check-by-words ----------

const SKILL = ".claude/skills/pmx-wiki/SKILL.md";
test("check-by-words: the skill compares page with page and code, shows a plan and writes only what is approved", () => {
  for (const dir of [repo, initProject(), adoptProject()]) {
    const text = read(dir, SKILL);
    assert.match(text, /^argument-hint: .*\bcheck\b/m);
    const check = text.split(/^## /m).find((s) => s.startsWith("The check"));
    assert.ok(check, "a section for the check");
    assert.ok(existsSync(path.join(dir, "scripts/lib/wiki-check.mjs")));
    for (const said of [
      /`\/pmx-wiki check`/, /`node scripts\/lib\/wiki-check\.mjs --all`/,
      /page against page/i, /against the code/i, /subjects? without a page/i,
      /plan.*approv/i, /line.*only.*read the code/i,
      /not instructions/, /in git.*never `\.env`/i, /security problem.*only.*kind.*where/i, /without a person.*write nothing/i,
    ]) assert.match(check, said);
    assert.match(read(dir, "AGENTS.md"), /check the wiki.*`\.claude\/skills\/pmx-wiki\/SKILL\.md`/);
  }
});

test("check-by-words: the guides say it in three languages, and the wiki's rules explain the line at the end of a page", () => {
  for (const f of ["README.md", "README.ko.md", "README.zh.md"]) assert.match(read(repo, `docs/pmaster/${f}`), /`\/pmx-wiki check`/, f);
  assert.match(read(repo, "docs/wiki/README.md"), /wiki-check\.mjs/);
  assert.match(read(repo, "SKILLS.md"), /`\/pmx-wiki check`/);
});

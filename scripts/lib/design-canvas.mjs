#!/usr/bin/env node
// The design canvas (docs/wiki/architecture/design-canvas.md): <design folder>/index.html, one page with every screen of the
// service in the order a user presses through them. The project writes the screens and flows (JSON in that page) and one
// page per screen in screens/; how it looks and moves is .claude/skills/design-sync/canvas/, the same in every project.
// A change to a screen is a draft (screens/<id>.draft.html) until its task is done.
// Usage, from the project root: node scripts/lib/design-canvas.mjs start          makes an empty canvas
//                               node scripts/lib/design-canvas.mjs key <task>     the approval line for the task's drafts as they are now
//                               node scripts/lib/design-canvas.mjs apply <task>   the task's drafts become the current screens
// npm run check:docs checks the canvas (canvasProblems).
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { designFolder, readConfig } from "./apps.mjs";
import { isLocal, placeOf, progressText } from "./records.mjs";
import { allOf, DESIGN_APPROVED, DESIGN_SKIPPED, ownRecords, rec, region } from "./task-records.mjs";
import { git } from "./verify/git.mjs";
import { readTasks } from "./verify/tasks.mjs";

const FRAME = ".claude/skills/design-sync/canvas";
const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'self' file: data: 'unsafe-inline'">`;
const LIST = /(<script type="application\/json" id="design-canvas">)([\s\S]*?)(<\/script>)/;
const IS_CANVAS = /\bid\s*=\s*["']?design-canvas(?![\w-])/i; // an index.html without it is the project's own page
const ID = /^[a-z0-9-]+$/;
const TASK = /^T-\d+$/;

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isText = (v) => typeof v === "string" && v.trim() !== "";
const read = (file) => (existsSync(file) ? readFileSync(file, "utf8") : null);
const idOf = (target) => target.split(":")[0]; // "cart:empty" is the screen cart in its state empty
const stateIn = (target) => target.split(":")[1];
const hasCurrent = (screen) => isText(screen.name); // a new screen has only its draft
const taskOf = (tasks, id) => tasks.find((t) => t.id === id);

// ---------- reading ----------

// { at, html, design } with design null when the list cannot be read; null when the project has no canvas.
function readCanvas(root) {
  if (readConfig(root).design === "none") return null;
  const at = designFolder(root);
  let html;
  try {
    html = read(path.join(root, at, "index.html"));
  } catch { // it is there and cannot be opened
    return { root, at, html: "", design: null };
  }
  if (html === null || !IS_CANVAS.test(html)) return null;
  try {
    return { root, at, html, design: JSON.parse(LIST.exec(html)[2]) };
  } catch {
    return { root, at, html, design: null };
  }
}

// What stops the rest from being read, in words. Empty: apps, screens and flows are there and have the right shape.
function shapeProblems(design) {
  if (!isObject(design) || !Array.isArray(design.apps) || !isObject(design.screens) || !Array.isArray(design.flows))
    return [`the JSON in <script type="application/json" id="design-canvas"> cannot be read. It needs "apps" (a list), "screens" (an object) and "flows" (a list), and "<" written as \\u003c`];
  const isNoText = (value) => value !== undefined && typeof value !== "string";
  const problems = ["name", "note"].filter((key) => isNoText(design[key])).map((key) => `the "${key}" of the canvas is not a text`);
  if (!design.apps.length) problems.push('"apps" is empty. Say at least one app the screens are for');
  for (const [i, app] of design.apps.entries())
    if (!isObject(app) || !isText(app.id) || !ID.test(app.id) || !isText(app.name) || !(app.width > 0) || !(app.height > 0)) problems.push(`apps[${i}] needs "id" (a-z, 0-9, -), "name", "width" and "height"`);
  for (const [id, screen] of Object.entries(design.screens)) {
    if (!ID.test(id)) problems.push(`the screen id "${id}" is also a file name: use only a-z, 0-9 and -`);
    if (!isObject(screen) || (screen.draft !== undefined && !isObject(screen.draft))) { problems.push(`the screen "${id}" is not an object, or its "draft" is not`); continue; }
    if (!isText(screen.name) && !isText(screen.draft?.name)) problems.push(`the screen "${id}" has no "name" (a new screen has it in its "draft")`);
    for (const version of [screen, screen.draft ?? {}]) {
      const { states, rules, apps, applied } = version;
      for (const key of ["name", "about", "does", "approved"]) if (isNoText(version[key])) problems.push(`the "${key}" of "${id}" is not a text`);
      if (applied !== undefined && (!isObject(applied) || isNoText(applied.date) || isNoText(applied.task))) problems.push(`the "applied" of "${id}" is { "date": "<date>", "task": "<task>" }`);
      if (states !== undefined && (!isObject(states) || Object.entries(states).some(([name, label]) => !ID.test(name) || !isText(label)))) problems.push(`the states of "${id}" are { "<a-z, 0-9, ->": "<name a person reads>" }`);
      if (rules !== undefined && (!Array.isArray(rules) || !rules.every(isText))) problems.push(`the rules of "${id}" are a list of sentences`);
      if (apps !== undefined && (!Array.isArray(apps) || apps.some((name) => !design.apps.some((app) => app?.id === name)))) problems.push(`the screen "${id}" names an app that "apps" does not have`);
      if (Array.isArray(apps) && !apps.length) problems.push(`the "apps" of the screen "${id}" are empty, so nobody sees it. Name one, or leave "apps" out for all`);
    }
  }
  for (const [i, flow] of design.flows.entries()) {
    if (!isObject(flow) || !isText(flow.name) || !Array.isArray(flow.steps)) { problems.push(`flows[${i}] needs "name" and "steps" (a list)`); continue; }
    if (flow.steps.some((step) => !isObject(step) || ![step.from, step.to, step.did].every(isText))) problems.push(`every step of the flow "${flow.name}" needs "from", "to" and "did" (what the user did)`);
  }
  return problems;
}

const pagesOf = (root, at) => {
  const dir = path.join(root, at, "screens");
  const files = existsSync(dir) ? readdirSync(dir, { recursive: true }) : [];
  const names = files.map((f) => f.split(path.sep).join("/")).filter((f) => /\.html?$/i.test(f) && statSync(path.join(dir, f)).isFile());
  return new Map(names.map((f) => [f, readFileSync(path.join(dir, f), "utf8")]));
};

// ---------- checking ----------

// The elements of a page as a browser reads them: [{ name, of: { <attribute>: value }, inside }]. inside: the text of an element
// that holds no other elements. What stands in a template is there too, but not in use (isIdle).
const PART = /<!--(?:-?>|[\s\S]*?(?:--!?>|$))|<([a-z][^\s\/>]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/gi;
const HOLDS_TEXT = /^(?:script|style|title|textarea|template|noscript)$/;
const IS_IDLE = /^(?:template|noscript)$/;
const ATTRIBUTE = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
function tagsOf(html, isIdle = false) {
  const tags = [], part = new RegExp(PART);
  for (let found = part.exec(html); found; found = part.exec(html)) {
    const name = found[1]?.toLowerCase();
    if (!name) continue; // a comment
    const start = part.lastIndex;
    if (HOLDS_TEXT.test(name)) {
      const end = html.slice(start).search(new RegExp(`</${name}`, "i"));
      part.lastIndex = end < 0 ? html.length : start + end;
    }
    const inside = html.slice(start, part.lastIndex);
    const of = Object.fromEntries([...found[2].matchAll(ATTRIBUTE)].reverse().map(([, key, a, b, c]) => [key.toLowerCase(), a ?? b ?? c ?? ""]));
    tags.push({ name, of, inside, isIdle }, ...(IS_IDLE.test(name) ? tagsOf(inside, true) : []));
  }
  return tags;
}

// What may stand before the CSP line: nothing that loads, and no text, which would end the head.
const PLAIN_TAG = String.raw`<(?:html|head|meta)(?:\s+[a-z:-]+(?:=(?:"[^"]*"|'[^']*'|[^\s"'<>]+))?)*\s*\/?>`;
const BEFORE_CSP = new RegExp(String.raw`^(?:\s|<!doctype[^>]*>|<!--(?!-?>)(?:(?!--!?>)[\s\S])*-->|<title>[^<]*<\/title>|(?!${CSP.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})${PLAIN_TAG})*`, "i");
const hasCsp = (html) => html.startsWith(CSP, BEFORE_CSP.exec(html)[0].length);

const loads = ({ name, of, isIdle }, file) => !isIdle &&
  (file.endsWith(".js") ? name === "script" && of.src === file && /^(?:text\/javascript)?$/i.test(of.type ?? "") : name === "link" && of.href === file && /^stylesheet$/i.test(of.rel ?? ""));
const elementFor = (file) => (file.endsWith(".js") ? `<script src="${file}"></script>` : `<link rel="stylesheet" href="${file}">`);

// An attribute may write any character by its number and some by a name, and a browser leaves out line ends in an address.
const NAMED = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">" };
const plain = (value) => value.replace(/&(?:#(?:x([\da-f]+)|(\d+));?|(amp|quot|apos|lt|gt);)/gi, (_, hex, number, name) => { if (name) return NAMED[name.toLowerCase()]; const code = hex ? parseInt(hex, 16) : Number(number); return code <= 0x10ffff ? String.fromCodePoint(code) : ""; }).replace(/[\t\r\n]/g, "");

// A page may name an address in its text and its links, but fetches nothing from one and does not go to one by itself.
const ADDRESS = /^\s*((?:https?:)?\/\/\S+)/i;
const FETCHES = /^(?:src|xlink:href|data|poster|action|formaction)$/;
const IN_STYLE = [/\burl\(\s*["']?\s*((?:https?:)?\/\/[^\s"')]+)/i, /@import\s+["']\s*((?:https?:)?\/\/[^\s"']+)/i, /\bimage-set\([^;}]*?["']\s*((?:https?:)?\/\/[^\s"']+)/i];
const IN_SCRIPT = /\b(?:location(?:\.href)?\s*=|location\.(?:assign|replace)\(|open\(|fetch\(|import\b\s*\(?|from\b)\s*["'`]\s*((?:https?:)?\/\/[^\s"'`]+)/i;
// What the attributes of an element fetch.
function fetchedBy({ name, of }) {
  const isLink = name === "a" || name === "area";
  const values = Object.entries(of).filter(([key]) => FETCHES.test(key) || (key === "href" && !isLink)).map(([, value]) => plain(value));
  return [...values, ...plain(of.srcset ?? "").split(",").map((one) => one.trim().split(/\s+/)[0])];
}
function addressesOf({ name, of, inside }) {
  const handlers = Object.entries(of).filter(([key]) => key.startsWith("on")).map(([, value]) => plain(value));
  const scripts = [name === "script" ? inside : "", ...handlers];
  return [
    ...fetchedBy({ name, of }).map((value) => ADDRESS.exec(value)),
    ...IN_STYLE.map((re) => re.exec(name === "style" ? inside : plain(of.style ?? ""))),
    ...scripts.map((script) => IN_SCRIPT.exec(script)),
  ].filter(Boolean).map(([, address]) => address);
}
const HOLDS_PAGE = /^(?:iframe|frame|object|embed)$/;

// The files of the project that a page loads (styles, scripts, pictures), and those that its styles and scripts load:
// [{ name, content }]. folder: where the page is.
const IN_CSS = [/@import\s+["']([^"']+)/gi, /\burl\(\s*(?:"([^"]+)"|'([^']+)'|([^"')\s]+))/gi];
const IMAGE_SET = /\bimage-set\(((?:[^()]|\([^()]*\))*)\)/gi; // its pictures may stand there as texts, without url()
const addressesInCss = (css) => [
  ...IN_CSS.flatMap((re) => [...css.matchAll(re)].map((found) => found.slice(1).find(Boolean))),
  ...[...css.matchAll(IMAGE_SET)].flatMap(([, set]) => [...set.matchAll(/"([^"]+)"|'([^']+)'/g)].map((found) => found[1] ?? found[2])),
];
const addressesInScript = (script) => [...script.matchAll(/\b(?:from|import)\s*\(?\s*["'`]([^"'`]+)/g)].map(([, address]) => address);
const decoded = (address) => { try { return decodeURI(address); } catch { return address; } };
// null: it is not there, is a folder, or cannot be read. Hooks come here, so none of these may end in an error.
const contentOf = (file) => { try { return statSync(file).isFile() ? readFileSync(file) : null; } catch { return null; } };
function filesOf(tags, folder) {
  const found = new Map();
  const add = (address, from) => {
    if (/^\s*(?:[a-z][\w+.-]*:|\/\/|#|$)/i.test(address)) return;
    const file = path.resolve(from, decoded(address.trim().replace(/[?#].*$/, "")));
    if (found.has(file)) return;
    const content = contentOf(file);
    if (!content) return;
    found.set(file, content);
    if (/\.css$/i.test(file)) for (const next of addressesInCss(content.toString())) add(next, path.dirname(file));
    if (/\.m?js$/i.test(file)) for (const next of addressesInScript(content.toString())) add(next, path.dirname(file));
  };
  for (const { name, of, inside } of tags) {
    const styles = addressesInCss(`${plain(of.style ?? "")}\n${name === "style" ? inside : ""}`);
    const scripts = name === "script" ? addressesInScript(inside) : [];
    for (const address of [...fetchedBy({ name, of }), ...styles, ...scripts]) add(address, folder);
  }
  return [...found].map(([name, content]) => ({ name, content }));
}

function pageProblems(html, files, folder) {
  const tags = tagsOf(html);
  const problems = files.filter((file) => !tags.some((tag) => loads(tag, file))).map((file) => `it does not load the canvas's own file. Write it exactly so: ${elementFor(file)}`);
  if (!hasCsp(html)) problems.push(`the line that stops requests to the internet is not where it works. Write ${CSP} in <head>, with nothing but other <meta> and the <title> before it (Content-Security-Policy)`);
  if (tags.some(({ name, of }) => name === "meta" && /^\s*refresh\s*$/i.test(of["http-equiv"] ?? ""))) problems.push('it goes to another page by itself (<meta http-equiv="refresh">). Remove that line');
  for (const name of new Set(tags.map((tag) => tag.name).filter((name) => HOLDS_PAGE.test(name)))) problems.push(`it holds another page (<${name}>), which is not checked. Put what it shows in the page itself`);
  for (const address of new Set(tags.flatMap(addressesOf))) problems.push(`it loads ${address} from the internet or goes there. Put what it needs in the page or in a file beside it`);
  for (const { name, content } of filesOf(tags, folder).filter((file) => /\.(?:css|m?js)$/i.test(file.name))) {
    const text = content.toString();
    const address = (/\.css$/i.test(name) ? IN_STYLE : [IN_SCRIPT]).map((re) => re.exec(text)?.[1]).find(Boolean);
    if (address) problems.push(`it uses ${path.relative(folder, name).split(path.sep).join("/")}, which loads ${address} from the internet or goes there. Put what it needs in a file beside it`);
  }
  return problems;
}

// What is wrong with where a press leads, or null. As in canvas.js: the draft for who looks at drafts, if there is one, else
// the current screen.
const asDraft = (screen) => ({ ...screen, ...screen.draft });
const seenAs = (screen, isDraft) => (screen.draft && (isDraft || !hasCurrent(screen)) ? asDraft(screen) : screen);
function targetProblem(screens, target, isDraft) {
  const id = idOf(target), state = stateIn(target);
  if (!Object.hasOwn(screens, id)) return `the screen "${id}", which is not in "screens"`;
  const seen = seenAs(screens[id], isDraft);
  return state === undefined || Object.hasOwn(seen.states ?? {}, state) ? null : `the state "${state}" of the screen "${id}", which has no such state`;
}

// A screen's versions: what each is called, and its apps. A draft may be for other apps than the current screen. As in canvas.js.
const versionsOf = (design, id) => {
  const screen = design.screens[id], every = design.apps.map((app) => app.id);
  return [
    ...(hasCurrent(screen) ? [{ what: `the screen "${id}"`, apps: screen.apps ?? every }] : []),
    ...(screen.draft ? [{ what: `the draft of the screen "${id}"`, apps: asDraft(screen).apps ?? every }] : []),
  ];
};
const appsWith = (design, id) => (Object.hasOwn(design.screens, id) ? versionsOf(design, id).flatMap((version) => version.apps) : []);
const isApart = (design, apps, target) => Object.hasOwn(design.screens, idOf(target)) && !appsWith(design, idOf(target)).some((app) => apps.includes(app));

function flowProblems(design) {
  const { screens, flows } = design;
  const problems = [], partners = new Map(Object.keys(screens).map((id) => [id, []])); // the screens it has a step with
  for (const flow of flows) for (const step of flow.steps) {
    if (step.from.includes(":")) problems.push(`the flow "${flow.name}" has a step from "${step.from}". A step starts at a screen, without a state: "${idOf(step.from)}"`);
    const [from, to] = [idOf(step.from), idOf(step.to)];
    partners.get(from)?.push(to);
    partners.get(to)?.push(from);
    if (Object.hasOwn(screens, from) && isApart(design, appsWith(design, from), to)) problems.push(`the flow "${flow.name}" goes from "${from}" to "${to}", and no app has both`);
    for (const target of [from, step.to]) {
      const problem = targetProblem(screens, target, step.draft !== undefined);
      if (problem) problems.push(`the flow "${flow.name}" goes to or from ${problem}`);
    }
  }
  const alone = [...partners].filter(([, others]) => !others.length).map(([id]) => `the screen "${id}" is in no flow, so nobody sees it. Add the step that leads to it, or remove the screen and its page`);
  const hidden = [...partners].filter(([, others]) => others.length).flatMap(([id, others]) => versionsOf(design, id).filter(({ apps }) => others.every((other) => isApart(design, apps, other))));
  return [...problems, ...alone, ...hidden.map(({ what }) => `${what} is on the board in none of its apps, because no screen beside it is in them. Add the step that leads to it there, or change its "apps"`)];
}

// Each problem of the pages in screens/: [name, what].
function screenProblems({ root, at, design, pages }) {
  const { apps, screens } = design;
  const problems = [];
  const wanted = new Map(); // the page of each version: { id, isDraft }
  for (const [id, screen] of Object.entries(screens)) {
    if (hasCurrent(screen)) wanted.set(`${id}.html`, { id, isDraft: false });
    if (screen.draft) wanted.set(`${id}.draft.html`, { id, isDraft: true });
  }
  const script = `${path.posix.relative(`${at}/screens`, FRAME)}/screen.js`;
  for (const [name, { id, isDraft }] of wanted) {
    const page = pages.get(name);
    if (page === undefined) { problems.push([name, `there is no such file, but ${at}/index.html lists this screen${isDraft ? "'s draft" : ""}`]); continue; }
    const tags = tagsOf(page), seen = seenAs(screens[id], isDraft);
    const valuesOf = (attribute) => tags.map(({ of }) => of[attribute]).filter((value) => value !== undefined);
    const missing = (attribute, isThere) => [...new Set(valuesOf(attribute).flatMap((value) => value.trim().split(/\s+/)))].filter((word) => !isThere(word));
    const messages = [
      ...pageProblems(page, [script], path.join(root, at, "screens")),
      ...valuesOf("data-go").map((target) => targetProblem(screens, target, isDraft) ?? (isApart(design, seen.apps ?? apps.map((app) => app.id), target) ? `the screen "${idOf(target)}", and no app has both screens` : null)).filter(Boolean).map((problem) => `a button goes to ${problem}`),
      ...missing("data-state", (state) => Object.hasOwn(seen.states ?? {}, state)).map((state) => `a part is for the state "${state}", which the "states" of this screen do not have`),
      ...missing("data-app", (name) => apps.some((app) => app.id === name)).map((name) => `a part is for the app "${name}", which "apps" does not have`),
    ];
    for (const message of messages) problems.push([name, message]);
  }
  const extra = [...pages.keys()].filter((name) => !wanted.has(name));
  return [...problems, ...extra.map((name) => [name, `${at}/index.html does not list it. Add the screen (or its "draft") there, or delete the file`])];
}

// Everything wrong with a canvas whose list has the right shape: [ "<file>: <what>" ].
function problemsOf({ root, at, html, design, pages, tasks }) {
  const up = path.posix.relative(at, FRAME);
  const ofIndex = [
    ...pageProblems(html.replace(LIST, ""), [`${up}/canvas.css`, `${up}/canvas.js`], path.join(root, at)),
    ...flowProblems(design),
    ...(tasks ? unknownDrafts(design, tasks) : []),
  ];
  return [...ofIndex.map((message) => `${at}/index.html: ${message}.`), ...screenProblems({ root, at, design, pages }).map(([name, message]) => `${at}/screens/${name}: ${message}.`)];
}

const unknownDrafts = (design, tasks) => draftsIn(design).filter(({ task }) => !taskOf(tasks, task)).map(({ task, where }) => `${where} is a draft of ${task ?? "no task"}, which the task list does not have. Write the task that makes it`);

// What is still a draft: [{ task, where }], screens first.
const draftsIn = ({ screens, flows }) => [
  ...Object.entries(screens).filter(([, screen]) => screen.draft).map(([id, screen]) => ({ task: screen.draft.task, where: `the screen "${id}"` })),
  ...flows.flatMap((flow) => flow.steps.filter((step) => step.draft !== undefined).map((step) => ({ task: step.draft, where: `the step "${step.did}"` }))),
];

function problemsIn(root, canvas, tasks) {
  const shape = shapeProblems(canvas.design);
  if (shape.length) return shape.map((message) => `${canvas.at}/index.html: ${message}.`);
  return problemsOf({ ...canvas, pages: pagesOf(root, canvas.at), tasks });
}

// For npm run check:docs. A project without a canvas has none. A task list that is not in the repository is not there where CI
// checks, so land looks at the tasks of the drafts then (draftProblems).
export function canvasProblems(root) {
  const canvas = readCanvas(root);
  if (!canvas) return [];
  if (placeOf(root).kind !== "repo") return problemsIn(root, canvas, null);
  const tasks = readTasks(root) ?? [];
  const problems = problemsIn(root, canvas, tasks);
  if (shapeProblems(canvas.design).length) return problems; // the drafts cannot be read either
  return [...problems, ...leftDrafts(canvas, tasks, ["Completed"])];
}

// For scripts/land: drafts of a task the list does not have, or of one that is done but whose drafts were not applied.
export function draftProblems(root) {
  const canvas = readCanvas(root);
  if (!canvas || !isLocal(root) || shapeProblems(canvas.design).length) return [];
  const tasks = readTasks(root) ?? [];
  return [...unknownDrafts(canvas.design, tasks).map((message) => `${canvas.at}/index.html: ${message}.`), ...leftDrafts(canvas, tasks, ["Waiting for Merge", "Completed"])];
}

function leftDrafts(canvas, tasks, sections) {
  const left = [...new Set(draftsIn(canvas.design).map((d) => d.task))].filter((id) => sections.includes(taskOf(tasks, id)?.section));
  return left.map((id) => `${canvas.at}/index.html: ${id} is completed, but its drafts are not the current screens yet. Run node scripts/lib/design-canvas.mjs apply ${id}.`);
}

// ---------- which features have a design ----------

const hasOwnPage = (root, slug) => existsSync(path.join(root, designFolder(root), slug)) && !(slug === "screens" && readCanvas(root));

// The tasks of this feature that have a draft on the canvas. Read by hooks: a canvas that cannot be read has none.
const isReadable = (canvas) => canvas !== null && !shapeProblems(canvas.design).length;
function draftTasks(root, slug, canvas) {
  if (!isReadable(canvas)) return [];
  const mine = new Set((readTasks(root) ?? []).filter((t) => t.feature === slug).map((t) => t.id));
  return [...new Set(draftsIn(canvas.design).map((d) => d.task))].filter((id) => mine.has(id));
}

// A feature has a design when it has a page of its own (<design folder>/<slug>/, as before the canvas) or a draft on the canvas.
// task: count only the drafts of this one. Another task of the feature may have drafts that wait for their own approval.
const draftsFor = (root, slug, task, canvas = readCanvas(root)) => draftTasks(root, slug, canvas).filter((id) => task === undefined || id === task);
export const hasDesign = (root, slug, task) => hasOwnPage(root, slug) || draftsFor(root, slug, task).length > 0;
// The line names the feature and is a record of its own, not an example in a comment or a code block.
const NO_RECORD = /(?:<!--[\s\S]*?-->|^```[\s\S]*?^```|(?:<!--|^```)[\s\S]*)/gm;
const approvalsIn = (records, slug) =>
  allOf(rec(`approv(?:al|ed): design ${slug}(?![\\w-])(?:.*?\\(design:([0-9a-f]{12})\\))?`), records.replace(NO_RECORD, "")).map((line) => ({ key: line[1] ?? null }));

// The design key: 12 characters worked out from everything a person sees in a task's drafts (the texts and steps of the list,
// the pages, and the files in the design folder that these load). A text the draft leaves out is the current screen's, as in
// canvas.js. The approval line has the key, so it approves these drafts only.
// Not in it: the date the canvas shows, the drafts of other tasks, and pmaster's own frame, which updates change.
function keyOf({ root, at, design }, task) {
  const folder = path.join(root, at), pages = path.join(folder, "screens");
  const drafts = Object.entries(design.screens).filter(([, screen]) => screen.draft?.task === task)
    .map(([id, screen]) => { const { draft, approved, applied, ...shown } = asDraft(screen); return [id, shown]; }).sort(([a], [b]) => (a < b ? -1 : 1));
  const steps = design.flows.flatMap((flow) => flow.steps.filter((step) => step.draft === task).map(({ from, to, did }) => [flow.name, from, to, did]));
  const files = new Map();
  for (const [id] of drafts) {
    const name = path.join(pages, `${id}.draft.html`), page = contentOf(name) ?? Buffer.alloc(0);
    files.set(name, page);
    for (const file of filesOf(tagsOf(page.toString()), pages)) if (file.name.startsWith(`${folder}${path.sep}`)) files.set(file.name, file.content);
  }
  const hash = createHash("sha256").update(JSON.stringify([drafts, steps]));
  for (const name of [...files.keys()].sort()) hash.update(`\n${path.relative(folder, name)} ${files.get(name).length}\n`).update(files.get(name));
  return hash.digest("hex").slice(0, 12);
}

// Why a design is not approved, for the model.
export const GAPS = {
  missing: "no design is approved, and no line says why it needs none",
  unapproved: "the drafts on the design canvas are not approved",
  unkeyed: "the approval line has no design key, so it does not say which drafts were approved",
  changed: "the drafts changed after the approval",
  gone: "the approved drafts are no longer on the design canvas, and nothing there is marked as applied by this task. Bring them back from git, or draw them again and get them approved",
  unreadable: "the design canvas cannot be read, so whether the approved drafts changed is unknown (npm run check:docs says what is wrong)",
};
const howToApproveDrafts = (root, slug, task) => `Show the drafts to the person with the line that "node scripts/lib/design-canvas.mjs key ${task}" prints, "- <date> approval: design ${slug} (design:<key>)". ` +
  (isLocal(root) ? `Only once they approve the drafts as they are now, record it on the task's own branch: scripts/pmx-task note "approval: design ${slug} (design:<key>)".`
    : `Only once they approve the drafts as they are now, write it in product/features/${slug}/progress.md, after "- <date> task: ${task}" and before the next task's line.`);
const howToApprovePage = (root, slug) => `The page in ${designFolder(root)}/${slug}/ is from before the design canvas and is approved without a key: show it to the person, and only once they approve it ${isLocal(root) ? `run scripts/pmx-task note "approval: design ${slug}"` : `write "- <date> approval: design ${slug}" in product/features/${slug}/progress.md, after this task's "- <date> task: <id>" line`}.`;
export const howToApprove = (root, slug, task, gap) => (gap === "missing" && hasOwnPage(root, slug) ? howToApprovePage(root, slug) : howToApproveDrafts(root, slug, task));

// Drafts need the approval of their own task, not one of the feature's other tasks.
function draftGap(canvas, slug, progress, task) {
  const approval = approvalsIn(ownRecords(progress, task), slug).at(-1);
  if (!approval) return "unapproved";
  if (!approval.key) return "unkeyed";
  return approval.key === keyOf(canvas, task) ? null : "changed";
}
const firstDraftGap = (root, slug, progress, task, canvas) => draftsFor(root, slug, task, canvas).map((id) => draftGap(canvas, slug, progress, id)).find(Boolean) ?? null;
export const isDesignWaiting = (root, slug, progress, task) => (hasOwnPage(root, slug) && !DESIGN_APPROVED.test(progress)) || firstDraftGap(root, slug, progress, task, readCanvas(root)) !== null;

// The records of a task without a "task:" line are known only when the file is so old that it names no task at all.
const NAMES_TASK = rec("task: T-\\d+\\b");
const recordsOf = (progress, task) => (NAMES_TASK.test(progress) ? ownRecords(progress, task) : region(progress, task).text);

// Whether apply made drafts of this task the current screens or steps.
const hasApplied = ({ design }, task) =>
  Object.values(design.screens).some(({ applied }) => applied?.task === task && !applied.withoutApproval) || design.flows.some((flow) => flow.steps.some((step) => step.applied === task));

// What still keeps the screens of this task from being built, a key of GAPS, or null. The one rule for the plan gate and the
// stage. A bug and a task with a "design: <why>" line go without a design, but not past drafts of their own, nor past drafts
// that were approved and are gone.
export function designGap(root, slug, progress, task, { isBug = false } = {}) {
  if (readConfig(root).design === "none") return null;
  const canvas = readCanvas(root);
  if (draftsFor(root, slug, task, canvas).length) return firstDraftGap(root, slug, progress, task, canvas);
  const records = recordsOf(progress, task), approvals = approvalsIn(records, slug);
  const hasKey = approvals.some(({ key }) => key);
  if (!hasKey && (isBug || DESIGN_SKIPPED.test(records.replace(NO_RECORD, "")))) return null;
  if (!approvals.length) return "missing";
  if (!hasKey && hasOwnPage(root, slug)) return null;
  if (canvas && !isReadable(canvas)) return "unreadable";
  if (canvas && hasApplied(canvas, task)) return null;
  return hasKey ? "gone" : "unkeyed";
}

// ---------- the commands ----------

// One screen and one step per line, so two tasks that change different screens do not touch the same line. A "<" could end
// the script element, so it is written as \u003c.
function listText({ apps, screens, flows, ...rest }) {
  const text = (value) => JSON.stringify(value);
  const rows = (list, pad) => list.map((row) => `\n${pad}${row}`).join(",");
  const parts = [
    ...Object.entries(rest).map(([key, value]) => `${text(key)}: ${text(value)}`),
    `"apps": [${rows(apps.map(text), "    ")}\n  ]`,
    `"screens": {${rows(Object.entries(screens).map(([id, screen]) => `${text(id)}: ${text(screen)}`), "    ")}\n  }`,
    `"flows": [${rows(flows.map(({ steps, ...flow }) => `${text(flow).slice(0, -1)},"steps":[${rows(steps.map(text), "      ")}\n    ]}`), "    ")}\n  ]`,
  ];
  return `{\n  ${parts.join(",\n  ")}\n}`.replaceAll("<", "\\u003c");
}

const TEXT = {
  ko: { title: "디자인 캔버스", web: "웹", note: "캔버스를 시작한 뒤 디자인한 화면만 있습니다. 서비스의 화면 전체가 아닙니다." },
  en: { title: "Design canvas", web: "Web", note: "Only the screens designed since this canvas was started, not every screen of the service." },
  zh: { title: "设计画布", web: "网页", note: "这里只有画布开始使用之后设计的界面，不是服务的全部界面。" },
};

const done = (message) => ({ code: 0, message });
const refused = (message) => ({ code: 1, message });

function start(root) {
  const config = readConfig(root);
  if (config.design === "none") return refused('design is "none" in workflow.config.json: this project has no design pages, so no canvas was made.');
  const at = designFolder(root), file = path.join(root, at, "index.html");
  if (readCanvas(root)) return done(`${at}/index.html is already the design canvas. Nothing was changed.`);
  if (existsSync(file)) return refused(`${at}/index.html is a page of the project's own and was not overwritten. Ask the person whether it may move, then run this again.`);
  const lang = config.docsLanguage in TEXT ? config.docsLanguage : "en";
  const T = TEXT[lang], up = path.posix.relative(at, FRAME);
  const hasOldPages = existsSync(path.join(root, at)) && readdirSync(path.join(root, at), { withFileTypes: true }).some((e) => e.isDirectory() && existsSync(path.join(root, at, e.name, "index.html")));
  const design = { name: T.title, ...(config.adopted === true || hasOldPages ? { note: T.note } : {}), apps: [{ id: "web", name: T.web, width: 1280, height: 800 }], screens: {}, flows: [] };
  mkdirSync(path.join(root, at, "screens"), { recursive: true });
  writeFileSync(file, `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${CSP}
<title>${T.title}</title>
<link rel="stylesheet" href="${up}/canvas.css">
</head>
<body>
<!-- Only the screens and flows are written here (.claude/skills/design-sync/SKILL.md). One screen and one step per line. -->
<script type="application/json" id="design-canvas">
${listText(design)}
</script>
<script src="${up}/canvas.js"></script>
</body>
</html>
`);
  return done(`Made ${at}/index.html. Write the screens and flows in it and one page per screen in ${at}/screens/.`);
}

// The approval line for the task's drafts as they are now. It changes nothing: whether to write it is the person's answer.
function key(root, task, date = new Date().toLocaleDateString("sv")) {
  if (!TASK.test(task ?? "")) return refused("say which task: node scripts/lib/design-canvas.mjs key T-001");
  const canvas = readCanvas(root);
  const tasks = readTasks(root) ?? [], slug = taskOf(tasks, task)?.feature;
  const ofPage = slug && hasOwnPage(root, slug) ? ` ${howToApprovePage(root, slug)}` : "";
  if (!canvas) return refused(`${task}: this project has no design canvas, so there are no drafts to approve.${ofPage}`);
  if (isReadable(canvas) && !draftsIn(canvas.design).some((d) => d.task === task)) return refused(`${task}: it has no draft on the design canvas, so there is nothing to approve.${ofPage}`);
  const problems = problemsIn(root, canvas, tasks);
  if (problems.length) return refused(`${task}: correct the canvas before you show it.\n${problems.join("\n")}`);
  if (!slug) return refused(noFeature(task));
  return done(`- ${date} approval: design ${slug} (design:${keyOf(canvas, task)})\n\nThis line is for the drafts of ${task} as they are now. ${howToApproveDrafts(root, slug, task)}`);
}
const noFeature = (task) => `The line of ${task} in the task list names no feature ("-> feature: <slug>"), so its line "- <date> approval: design <slug>" has no place.`;

// The design with the task's drafts as its current screens and steps, and the screens that changed.
function withApplied(design, task, date) {
  const ids = Object.keys(design.screens).filter((id) => design.screens[id].draft?.task === task);
  const screens = Object.fromEntries(Object.entries(design.screens).map(([id, screen]) => {
    if (!ids.includes(id)) return [id, screen];
    const { draft, applied, ...current } = screen;
    const { task: _, approved, ...changes } = draft;
    return [id, { ...current, ...changes, applied: { date, task } }];
  }));
  const flows = design.flows.map((flow) => ({ ...flow, steps: flow.steps.map(({ draft, ...step }) => (draft === undefined ? step : draft === task ? { ...step, applied: task } : { ...step, draft })) }));
  return { ids, design: { ...design, screens, flows } };
}

function apply(root, task, date = new Date().toLocaleDateString("sv")) {
  if (!TASK.test(task ?? "")) return refused("say which task: node scripts/lib/design-canvas.mjs apply T-001");
  const canvas = readCanvas(root);
  if (!canvas) return done(`${task}: this project has no design canvas, so there is nothing to apply.`);
  const tasks = readTasks(root) ?? [];
  const stop = (why) => refused(`${task}: nothing was changed.\n${why}`);
  const shape = shapeProblems(canvas.design);
  if (!shape.length && !draftsIn(canvas.design).some((d) => d.task === task)) return done(`${task}: it has no draft on the design canvas, so there is nothing to apply.`);
  const problems = problemsIn(root, canvas, tasks);
  if (problems.length) return stop(problems.join("\n"));

  const feature = taskOf(tasks, task).feature;
  const progress = feature ? progressText(root, feature) ?? "" : "";
  if (!feature) return stop(noFeature(task));
  const gap = draftGap(canvas, feature, progress, task);
  if (gap) return stop(`The design of this task is not approved: ${GAPS[gap]}. ${howToApproveDrafts(root, feature, task)}`);

  const { ids, design } = withApplied(canvas.design, task, date);
  const pages = pagesOf(root, canvas.at);
  const fileOf = (id, kind = "") => `${canvas.at}/screens/${id}${kind}.html`;
  for (const id of ids.filter((x) => pages.has(`${x}.html`))) {
    const isKept = git(root, ["ls-files", "--error-unmatch", "--", fileOf(id)]).ok; // git status is silent about an ignored file
    const changes = git(root, ["status", "--porcelain", "--", fileOf(id)]);
    if (!isKept || !changes.ok || changes.out) return stop(`${fileOf(id)} would be overwritten and is not in git as it is now. Commit it, or take its changes back first.`);
  }
  for (const id of ids) {
    pages.set(`${id}.html`, pages.get(`${id}.draft.html`));
    pages.delete(`${id}.draft.html`);
  }
  const after = problemsOf({ ...canvas, design, pages, tasks });
  if (after.length) return stop(`With these drafts as the current screens:\n${after.join("\n")}`);

  for (const id of ids) renameSync(path.join(root, fileOf(id, ".draft")), path.join(root, fileOf(id)));
  writeFileSync(path.join(root, canvas.at, "index.html"), canvas.html.replace(LIST, (_, open, __, close) => `${open}\n${listText(design)}\n${close}`));
  return done(`${task}: its drafts are now the current design (${ids.join(", ") || "only steps"}). Commit ${canvas.at}/ together with the code.`);
}

const isMain = (() => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) {
  const [command, task] = process.argv.slice(2);
  const commands = { start: () => start(process.cwd()), key: () => key(process.cwd(), task), apply: () => apply(process.cwd(), task) };
  const isRoot = existsSync("workflow.config.json");
  const { code, message } = Object.hasOwn(commands, command ?? "") ? (isRoot ? commands[command]() : refused("There is no workflow.config.json here. Run this from the project root.")) : refused("Usage: node scripts/lib/design-canvas.mjs start | key <task> | apply <task>");
  (code ? console.error : console.log)(message);
  process.exitCode = code;
}

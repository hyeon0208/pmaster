// The design canvas (T-205, product/features/design-canvas): one page with every screen of the service in the order a user
// presses through them. The page and its screens are opened with jsdom as files, the way a person opens them; size,
// overlap on a real screen and full screen are looked at in a browser (progress.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { adoptPlan, analyze } from "../lib/install/adopt.mjs";
import { normalize } from "../lib/install/answers.mjs";
import { planFiles } from "../lib/install/install.mjs";
import { statusText, taskStage } from "../lib/status.mjs";
import { activeState, featureState } from "../lib/task-state.mjs";
import { canvasFiles, CSP, FRAME, indexPage, jsonText, projectFiles, screenPage, shop, shopFolder, signed, TASKS } from "./design-canvas-shop.mjs";
import { tempDir } from "./temp-dir.mjs";
import { sh, tempProject, write } from "./verify-helpers.mjs";

const repo = path.join(import.meta.dirname, "..", "..");
const read = (dir, file) => readFileSync(path.join(dir, file), "utf8");
const canvas = (dir, ...args) => spawnSync(process.execPath, [path.join(repo, "scripts/lib/design-canvas.mjs"), ...args], { cwd: dir, encoding: "utf8" });
const checkDocs = (dir) => { const r = spawnSync(process.execPath, [path.join(repo, "scripts/check-docs.mjs"), dir], { encoding: "utf8" }); return { status: r.status, out: r.stdout + r.stderr }; };
const passes = (dir, why) => { const r = checkDocs(dir); assert.equal(r.status, 0, `${why ?? ""} ${r.out}`); };

// ---------- the page in jsdom ----------

function browser() {
  const { JSDOM, VirtualConsole } = createRequire(path.join(repo, "frontend", "package.json"))("jsdom");
  return { JSDOM, VirtualConsole };
}

const LABEL = 64;
// jsdom has no dialog, no full screen and no ResizeObserver, and names no sender of a message: `from` is the page that
// speaks next. As in a browser, a dialog tells later that it closed, and cannot fill the screen itself.
async function openPage(dir, { at = "design", hash = "" } = {}) {
  assert.ok(existsSync(path.join(repo, FRAME, "canvas.js")), `${FRAME}/canvas.js: the canvas is not there yet`);
  const { JSDOM, VirtualConsole } = browser();
  const file = path.join(dir, at, "index.html");
  const page = { from: null, errors: [], full: 0 };
  const virtualConsole = new VirtualConsole();
  // A screen's script that loads after its frame was replaced finds no document: jsdom only, a browser drops the script.
  const isGone = (e) => e.message.includes("reading 'createElement'");
  virtualConsole.on("jsdomError", (e) => { if (e.type === "unhandled-exception" && !isGone(e)) page.errors.push(e.message); });
  const dom = await JSDOM.fromFile(file, {
    url: pathToFileURL(file).href + hash, runScripts: "dangerously", resources: "usable", pretendToBeVisual: true, virtualConsole,
    beforeParse(window) {
      window.ResizeObserver = class { observe() {} };
      // jsdom lays nothing out: a label is as high as two lines of text for each way it names, a large page has 640x500.
      Object.defineProperty(window.HTMLElement.prototype, "offsetHeight", { get() { return this.matches(".dids") ? LABEL * this.children.length : 0; } });
      for (const [side, room] of [["clientWidth", 640], ["clientHeight", 500]]) Object.defineProperty(window.Element.prototype, side, { get() { return this.matches(".fit") ? room : 0; } });
      window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
      window.HTMLDialogElement.prototype.close = function () { if (this.open) { this.removeAttribute("open"); setTimeout(() => this.dispatchEvent(new window.Event("close"))); } };
      window.Element.prototype.requestFullscreen = async function () { if (this.localName === "dialog") throw new TypeError("Fullscreen request denied"); page.full++; };
      window.postMessage = (data) => window.dispatchEvent(new window.MessageEvent("message", { data, source: page.from }));
    },
  });
  const { window } = dom;
  const { document } = window;
  if (document.readyState !== "complete") await new Promise((done) => window.addEventListener("load", done, { once: true }));
  const all = (selector) => [...document.querySelectorAll(selector)];
  const one = (selector) => document.querySelector(selector);
  const texts = (selector) => all(selector).map((e) => e.textContent);
  const press = (selector, label) => {
    const found = all(selector).find((e) => label === undefined || e.textContent === label || e.getAttribute("aria-label") === label);
    assert.ok(found, `nothing to press: ${selector} ${label ?? ""}`);
    found.click();
  };
  const loaded = (frame) => new Promise((done) => (frame.contentDocument?.readyState === "complete" && frame.contentWindow.location.href !== "about:blank" ? done() : frame.addEventListener("load", done, { once: true })));
  // The pages shown large, once they are loaded.
  const shown = async () => {
    const frames = all("#show iframe");
    await Promise.all(frames.map(loaded));
    return frames;
  };
  const key = (name, target = one("#large")) => target.dispatchEvent(new target.ownerDocument.defaultView.KeyboardEvent("keydown", { key: name, bubbles: true }));
  return Object.assign(page, {
    window, document, all, one, texts, press, shown, key,
    card: (id, isDraft = false, app = "web") => one(`.card[data-screen="${id}"][data-draft="${isDraft}"][data-app="${app}"]`),
    inside: async (selector) => { const [frame] = await shown(); page.from = frame.contentWindow; return frame.contentDocument.querySelector(selector); },
    title: () => one("#screen-name").textContent,
    address: () => all("#show iframe").map((f) => f.getAttribute("src")),
    isLarge: () => one("#large").hasAttribute("open"),
  });
}
async function withPage(dir, options, use) {
  const page = await openPage(dir, options);
  try {
    await use(page);
    assert.deepEqual(page.errors, []);
  } finally {
    page.window.close();
  }
}
const number = (value) => Number.parseFloat(value);
const boxOf = (card) => {
  const frame = card.querySelector(".frame");
  return { id: card.dataset.screen, x: number(card.style.left), y: number(card.style.top), w: number(card.style.width), h: 88 + number(frame.style.height) };
};
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

// ---------- dc-board ----------

test("dc-board: each flow has its name, and its screens stand from left to right in the order a user presses", async () => {
  await withPage(shopFolder(), {}, (page) => {
    assert.deepEqual(page.texts(".lane"), ["빵 사기웹", "빵 사기모바일", "주문 취소하기웹", "주문 취소하기모바일"]);
    const x = (id, app) => boxOf(page.card(id, false, app)).x;
    for (const app of ["web", "mobile"]) {
      const order = ["home", "cart", "pay", "done"].map((id) => x(id, app));
      assert.deepEqual(order, [...order].sort((a, b) => a - b), app);
      assert.equal(new Set(order).size, 4, app);
      assert.equal(x("done", app), x("fail", app), "both follow the payment");
    }
  });
});

test("dc-board: a line says what the user did, a way back is written under the screen's name", async () => {
  await withPage(shopFolder(), {}, (page) => {
    const label = (from, to) => page.one(`.did[data-from="${from}"][data-to="${to}"]`)?.textContent;
    assert.equal(label("home", "cart"), "장바구니 누름");
    assert.equal(label("pay", "fail"), "카드 거절");
    assert.equal(label("fail", "pay"), undefined, "no line goes back");
    assert.match(page.card("fail").textContent, /다시 시도 누름 → 결제/);
    assert.match(page.card("cancel").textContent, /아니요 누름 → 주문 목록/);
  });
});

test("dc-board: each way to the next column has a line from the one screen to the other, a way back has none", async () => {
  await withPage(shopFolder(), {}, (page) => {
    const lines = page.all('#world .line[data-app="web"]');
    assert.deepEqual(lines.map((l) => `${l.dataset.from} ${l.dataset.to}`).sort(), ["cancel gone", "cart coupon", "cart pay", "home cart", "orders cancel", "pay done", "pay fail"]);
    for (const line of lines) {
      const [x1, y1, , , , , x2, y2] = line.getAttribute("d").match(/-?[\d.]+/g).map(Number);
      const boxes = (id) => [false, true].map((isDraft) => page.card(id, isDraft)).filter(Boolean).map(boxOf);
      const isBeside = (x, y, box) => (x === null || Math.abs(x) <= 20) && y > box.y + 88 && y < box.y + box.h;
      assert.ok(boxes(line.dataset.from).some((b) => isBeside(x1 - (b.x + b.w), y1, b)), `${line.dataset.from}: its line starts there`);
      assert.ok(boxes(line.dataset.to).some((b) => isBeside(b.x - x2, y2, b)), `${line.dataset.to}: the line ends there`);
    }
    assert.equal(page.all("#world .arrow").length, page.all("#world .line").length);
  });
});

test("dc-board: no label lies on another, on a screen or on a screen's name, also with several ways between two screens and lines that cross", async () => {
  const design = shop();
  const plain = (name) => ({ name, applied: { date: "2026-12-01", task: "T-010" } });
  for (const id of ["a", "b", "c", "d", "x", "y", "z"]) design.screens[id] = plain(id);
  const steps = (...pairs) => pairs.map(([from, to], i) => ({ from, to, did: `${from} ${to} ${i}` }));
  design.flows[0].steps.splice(0, 1, { from: "home", to: "cart:filled", did: "빵을 담고 누름" }, { from: "home", to: "cart:empty", did: "담지 않고 누름" });
  design.flows.push({ id: "cross", name: "엇갈림", steps: steps(["a", "b"], ["a", "c"], ["a", "d"], ...["b", "c", "d"].flatMap((from) => ["x", "y", "z", "z"].map((to) => [from, to]))) });
  design.flows.push({ id: "after", name: "다음", steps: steps(...Array.from({ length: 9 }, () => ["a", "b"])) }, { id: "last", name: "끝", steps: steps(["a", "b"]) });
  await withPage(shopFolder(canvasFiles(design)), {}, (page) => {
    assert.deepEqual(page.all('.dids[data-app="web"]')[0].querySelectorAll(".did").length, 2, "both ways stand in one label");
    for (const did of ["빵을 담고 누름", "담지 않고 누름"]) assert.equal(page.texts(".did").filter((t) => t === did).length, 2, did);
    const crossed = page.all('.dids[data-app="web"]').filter((e) => e.querySelector(".between"));
    assert.ok(crossed.some((e) => e.querySelector(".between").textContent === "c → x"), "beside lines that cross a label says between which screens it stands");
    assert.ok(!crossed.some((e) => e.querySelector('[data-from="a"], [data-from="home"], [data-from="pay"]')));
    const labels = page.all(".dids").map((e) => ({ x: number(e.style.left) - 110, y: number(e.style.top), w: 220, h: LABEL * e.children.length, text: e.textContent }));
    const named = page.all(".card").map((c) => ({ ...boxOf(c), text: c.dataset.screen })).flatMap((b) => [b, { ...b, w: b.w + 216, h: 88 }]);
    const titles = page.all(".lane").map((e) => ({ x: 0, y: number(e.style.top), w: 400, h: 90, text: e.textContent }));
    assert.ok(labels.length > 20, String(labels.length));
    for (const [i, a] of labels.entries()) for (const b of [...labels.slice(i + 1), ...named, ...titles]) assert.equal(overlap(a, b), false, `${JSON.stringify(a)} ${JSON.stringify(b)}`);
  });
});

test("dc-board: no two screens lie on each other, also in flows that branch, join, loop and start twice", async () => {
  const design = shop();
  const plain = (name) => ({ name, applied: { date: "2026-12-01", task: "T-010" } });
  for (const id of ["a", "b", "c", "d", "e", "f"]) design.screens[id] = plain(id);
  design.screens.n1 = { draft: { task: "T-031", name: "n1" } };
  design.screens.n2 = { draft: { task: "T-031", name: "n2" } };
  const steps = (...pairs) => pairs.map(([from, to]) => ({ from, to, did: `${from}${to}` }));
  design.flows.push({ id: "many", name: "여러 갈래", steps: steps(["a", "b"], ["a", "c"], ["a", "d"], ["b", "e"], ["c", "e"], ["d", "e"], ["e", "a"], ["f", "e"], ["a", "e"], ["n1", "n2"], ["n2", "b"], ["c", "n2"], ["e", "e"]) });
  await withPage(shopFolder(canvasFiles(design)), {}, (page) => {
    const boxes = page.all(".card").map(boxOf);
    assert.ok(boxes.length > 30, String(boxes.length));
    for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) assert.equal(overlap(a, b), false, `${JSON.stringify(a)} ${JSON.stringify(b)}`);
    assert.ok(boxOf(page.card("e")).x > boxOf(page.card("d")).x, "a screen where ways join comes after all of them");
  });
});

test("dc-board: web and mobile are both shown, one can be chosen, and one app alone has nothing to choose", async () => {
  await withPage(shopFolder(), {}, (page) => {
    const shownApps = () => [...new Set(page.all(".card").map((c) => c.dataset.app))];
    assert.deepEqual(shownApps(), ["web", "mobile"]);
    page.press("#apps button", "모바일");
    assert.deepEqual(shownApps(), ["mobile"]);
    page.press("#apps button", "모두");
    assert.deepEqual(shownApps(), ["web", "mobile"]);
  });
  const design = shop();
  design.apps = design.apps.slice(0, 1);
  await withPage(shopFolder(canvasFiles(design)), {}, (page) => {
    assert.ok(page.one("#apps").hidden);
    assert.ok(page.all(".card").length > 0);
  });
});

test("dc-board: dragging, the zoom buttons and a flow's name move the board", async () => {
  await withPage(shopFolder(), {}, (page) => {
    const place = () => page.one("#world").style.transform;
    const moves = (act, why) => { const before = place(); act(); assert.notEqual(place(), before, why); };
    const pointer = (type, target, x, y) => target.dispatchEvent(new page.window.PointerEvent(type, { bubbles: true, pointerId: 1, clientX: x, clientY: y }));
    moves(() => { pointer("pointerdown", page.one("#board"), 100, 100); pointer("pointermove", page.window, 160, 130); pointer("pointerup", page.window, 160, 130); }, "drag");
    page.card("home").click();
    assert.equal(page.isLarge(), false, "the end of a drag is not a press");
    const scale = () => number(/scale\((.+)\)/.exec(place())[1]);
    const first = scale();
    page.press("#zoom button", "크게");
    const larger = scale();
    assert.ok(larger > first);
    page.press("#zoom button", "작게");
    assert.ok(scale() < larger);
    moves(() => page.one("#board").dispatchEvent(new page.window.WheelEvent("wheel", { deltaY: 50, bubbles: true, cancelable: true })), "wheel");
    page.press("#flows button", "빵 사기");
    moves(() => page.press("#flows button", "주문 취소하기"), "to a flow");
    moves(() => page.press("#zoom button", "전체 보기"), "show all");
  });
});

test("dc-board: angle brackets, a closing script tag and quotes in the texts are shown as they are", async () => {
  const design = shop();
  const odd = `<b>굵게</b> </script><img src=x onerror="window.hit = 1"> "따옴표" '작은'`;
  Object.assign(design.screens.home, { name: odd, about: odd, does: odd, rules: [odd] });
  design.flows[0].steps[0].did = odd;
  design.flows[0].name = odd;
  await withPage(shopFolder(canvasFiles(design)), {}, (page) => {
    assert.equal(page.card("home").querySelector("strong").textContent, odd);
    assert.equal(page.one('.did[data-from="home"]').textContent, odd);
    page.card("home").click();
    assert.ok(page.one("#notes").textContent.includes(odd));
    assert.equal(page.all("b, img").length, 0);
    assert.equal(page.window.hit, undefined);
  });
});

test("dc-board: with no screen yet, or with a list that cannot be read, the page says so", async () => {
  const none = { ...shop(), screens: {}, flows: [] };
  await withPage(shopFolder(canvasFiles(none)), {}, (page) => assert.match(page.one(".notice").textContent, /아직 화면이 없습니다/));
  for (const json of ["{ not json", "null", '{"apps":1}', jsonText({ ...shop(), screens: { ...shop().screens, cart: null } })]) {
    await withPage(shopFolder({ "design/index.html": indexPage(shop(), { json }) }), {}, (page) => assert.match(page.one(".notice").textContent, /읽지 못했습니다.*check:docs/, json));
  }
});

test("dc-board: the buttons and headings are in the page's language", async () => {
  for (const [lang, walk, does] of [["ko", "처음부터 따라가 보기", "사용자가 하는 일"], ["en", "Walk through from the start", "What the user does"], ["zh", "从头走一遍", "用户做什么"]]) {
    await withPage(shopFolder(canvasFiles(shop(), { lang })), {}, (page) => {
      assert.equal(page.one("#walk").textContent, walk);
      page.card("home").click();
      assert.equal(page.one("#notes h3").textContent, does);
    });
  }
});

// ---------- dc-draft ----------

test("dc-draft: the current screen stays and its new draft stands under it with a tag", async () => {
  await withPage(shopFolder(), {}, (page) => {
    const [current, draft] = [boxOf(page.card("cart")), boxOf(page.card("cart", true))];
    assert.equal(current.x, draft.x);
    assert.ok(draft.y > current.y);
    assert.equal(page.card("cart", true).querySelector(".tag").textContent, "새 시안");
    assert.equal(page.card("cart").querySelector(".tag"), null);
    assert.match(page.card("cart").textContent, /담은 빵을 확인함/);
    assert.match(page.card("cart", true).textContent, /쿠폰을 넣을 수 있음/);
  });
});

test("dc-draft: a new screen and a new line are marked, and one press hides and shows them all", async () => {
  await withPage(shopFolder(), {}, (page) => {
    const drafts = () => page.all('.card[data-draft="true"]').length;
    const newLines = () => page.all(".did.new").map((e) => e.textContent);
    assert.equal(page.card("coupon"), null, "it has no current screen");
    assert.equal(page.card("coupon", true).querySelector(".tag").textContent, "새 시안");
    assert.ok(newLines().includes("쿠폰 넣기 누름"));
    assert.ok(!newLines().includes("결제하기 누름"));
    const [before, places] = [drafts(), page.all('.card[data-draft="false"]').map((c) => boxOf(c).x)];
    assert.equal(before, 6, "cart, coupon and cancel in two apps");
    page.one("#drafts").click();
    assert.equal(drafts(), 0);
    assert.deepEqual(newLines(), []);
    assert.deepEqual(page.all('.card[data-draft="false"]').map((c) => boxOf(c).x), places, "a draft moves no current screen");
    page.one("#drafts").click();
    assert.equal(drafts(), before);
  });
});

test("dc-draft: a new way back is marked under a current screen, and its other ways are not", async () => {
  const design = shop();
  design.flows[0].steps.push({ from: "done", to: "home", did: "빵 더 보기 누름", draft: "T-031" }, { from: "done", to: "cart", did: "다시 담기 누름" });
  await withPage(shopFolder(canvasFiles(design)), {}, (page) => {
    const ways = () => [...page.card("done").querySelectorAll(".way")].map((e) => [e.textContent, e.classList.contains("new")]);
    assert.deepEqual(ways(), [["새 시안 빵 더 보기 누름 → 첫 화면", true], ["다시 담기 누름 → 장바구니", false]]);
    page.one("#drafts").click();
    assert.deepEqual(ways(), [["다시 담기 누름 → 장바구니", false]]);
  });
});

test("dc-draft: a draft for other apps leaves the current screen where it is and shows where it will be", async () => {
  const shown = (page, id) => page.all(`.card[data-screen="${id}"]`).map((c) => `${c.dataset.app}${c.dataset.draft === "true" ? " draft" : ""}`).sort();
  const fewer = shop(); // the current screen is in every app, its draft only in the mobile one
  fewer.screens.cart.draft.apps = ["mobile"];
  await withPage(shopFolder(canvasFiles(fewer)), {}, (page) => {
    assert.deepEqual(shown(page, "cart"), ["mobile", "mobile draft", "web"]);
    assert.ok(page.card("home"));
    page.card("cart").click();
    assert.ok(page.one("#versions").hidden, "the web has one version");
    page.press("#close");
    page.one("#drafts").click();
    assert.deepEqual(shown(page, "cart"), ["mobile", "web"]);
  });
  const more = shop(); // the draft adds the mobile app
  Object.assign(more.screens.pay, { apps: ["web"], draft: { task: "T-031", apps: ["web", "mobile"] } });
  await withPage(shopFolder(canvasFiles(more)), {}, async (page) => {
    assert.deepEqual(shown(page, "pay"), ["mobile draft", "web", "web draft"]);
    page.card("cart", true, "mobile").click();
    page.press(".next button", "결제하기 누름결제, 새 시안");
    assert.equal(page.title(), "결제 새 시안");
    page.press("#close");
    page.one("#drafts").click();
    assert.deepEqual(shown(page, "pay"), ["web"]);
  });
  await withPage(shopFolder(canvasFiles(more)), { hash: "#pay/draft" }, (page) => assert.equal(page.title(), "결제 새 시안"));
});

test("dc-draft: with nothing but new drafts, hiding them says so on the board and there is nothing to walk through", async () => {
  for (const [lang, words] of [["ko", /지금 화면이 없습니다/], ["en", /no current screen/i], ["zh", /没有当前界面/]]) {
    const design = shop();
    design.screens = { a: { draft: { task: "T-031", name: "a" } }, b: { draft: { task: "T-031", name: "b" } } };
    design.flows = [{ id: "new", name: "새 흐름", steps: [{ from: "a", to: "b", did: "x", draft: "T-031" }] }];
    await withPage(shopFolder(canvasFiles(design, { lang })), {}, (page) => {
      const isTold = () => !page.one("#nothing").hidden;
      assert.equal(isTold(), false);
      page.one("#drafts").click();
      assert.equal(page.all(".card").length, 0);
      assert.equal(isTold(), true);
      assert.match(page.one("#nothing").textContent, words);
      assert.ok(page.one("#walk").disabled);
      page.one("#drafts").click();
      assert.equal(isTold(), false);
      assert.equal(page.one("#walk").disabled, false);
      page.press("#walk");
      assert.match(page.title(), /^a/);
    });
  }
});

test("dc-draft: hiding the drafts leaves every current screen, also one that only new lines lead to", async () => {
  const first = shop(); // the first task in a project whose screens are already there
  first.screens = { home: first.screens.home, coupon: first.screens.coupon };
  first.flows = [{ id: "buy", name: "빵 사기", steps: [{ from: "home", to: "coupon", did: "쿠폰 누름", draft: "T-031" }] }];
  await withPage(shopFolder(canvasFiles(first)), {}, (page) => {
    page.one("#drafts").click();
    assert.deepEqual(page.all(".card").map((c) => c.dataset.screen), ["home", "home"], "web and mobile");
    assert.ok(page.one("#nothing").hidden);
    assert.equal(page.all("#world .line, .did").length, 0);
    page.press("#walk");
    assert.equal(page.title(), "첫 화면");
  });

  const many = shop();
  let seed = 7;
  const below = (n) => (seed = (seed * 48271) % 2147483647) % n;
  many.screens = Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`s${i}`, below(3) ? { name: `s${i}`, ...(below(3) ? {} : { draft: { task: "T-031", about: "x" } }) } : { draft: { task: "T-031", name: `s${i}` } }]));
  many.flows = Array.from({ length: 10 }, (_, i) => ({ id: `f${i}`, name: `f${i}`, steps: Array.from({ length: 7 }, (__, j) => {
    const [from, to] = [`s${i * 4 + below(4)}`, `s${i * 4 + below(4)}`];
    return { from, to, did: `${j}`, ...(below(2) ? { draft: "T-031" } : {}) };
  }) }));
  const named = new Set(many.flows.flatMap((flow) => flow.steps.flatMap((step) => [step.from, step.to])));
  const current = Object.keys(many.screens).filter((id) => named.has(id) && many.screens[id].name);
  await withPage(shopFolder(canvasFiles(many)), {}, (page) => {
    const spots = () => new Map(page.all('.card[data-draft="false"][data-app="web"]').map((c) => [c.dataset.screen, boxOf(c).x]));
    const before = spots();
    page.one("#drafts").click();
    assert.deepEqual([...spots().keys()].sort(), [...current].sort());
    assert.deepEqual([...spots()].sort(), [...before].sort(), "each stays in its column");
    assert.equal(page.all('.card[data-draft="true"], .did.new').length, 0);
    const boxes = page.all(".card").map(boxOf);
    for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) assert.equal(overlap(a, b), false);
  });
});

test("dc-draft: with the drafts hidden the large view offers no draft, unless its address is opened", async () => {
  await withPage(shopFolder(), {}, async (page) => {
    page.one("#drafts").click();
    page.card("cart").click();
    assert.ok(page.one("#versions").hidden);
    const moved = new Promise((done) => page.window.addEventListener("hashchange", () => setTimeout(done, 10), { once: true }));
    page.window.location.hash = "#cart/draft";
    await moved;
    assert.equal(page.title(), "장바구니 새 시안");
    assert.equal(page.one("#versions").hidden, false);
  });
});

test("dc-draft: the notes of a draft name its task and say whether it is approved", async () => {
  await withPage(shopFolder(), {}, (page) => {
    page.card("cart", true).click();
    assert.match(page.one("#notes").textContent, /승인 기다리는 중/);
    assert.match(page.one("#notes").textContent, /T-031/);
  });
  const design = shop();
  design.screens.cart.draft.approved = "2026-12-21";
  await withPage(shopFolder(canvasFiles(design)), {}, (page) => {
    page.card("cart", true).click();
    assert.match(page.one("#notes").textContent, /승인함, 2026-12-21/);
    assert.doesNotMatch(page.one("#notes").textContent, /기다리는/);
  });
});

// ---------- dc-view ----------

test("dc-view: a press or Enter shows a screen large with its notes", async () => {
  await withPage(shopFolder(), {}, (page) => {
    page.card("cart").click();
    assert.ok(page.isLarge());
    assert.equal(page.title(), "장바구니");
    assert.deepEqual(page.texts("#notes h3"), ["사용자가 하는 일", "정한 것", "상태", "다음 화면"]);
    const notes = page.one("#notes").textContent;
    for (const text of ["수량을 확인하고 결제로 갑니다.", "비어 있으면 결제할 수 없습니다.", "적용됨", "T-010", "결제하기 누름"]) assert.ok(notes.includes(text), text);
    assert.ok(!notes.includes("쿠폰 넣기 누름"), "a way only the draft has");
    page.press("#close");
    assert.equal(page.isLarge(), false);
    page.key("Enter", page.card("pay"));
    assert.equal(page.title(), "결제");
  });
  const design = shop();
  design.screens.home.applied.withoutApproval = true;
  await withPage(shopFolder(canvasFiles(design)), {}, (page) => {
    page.card("home").click();
    assert.match(page.one("#notes").textContent, /디자인 승인 없이 고침/);
  });
});

test("dc-view: a large page fills the room it has, and the pages on the board take no press or focus", async () => {
  await withPage(shopFolder(), {}, (page) => {
    assert.ok(page.all(".card .frame").every((frame) => frame.hasAttribute("inert")));
    page.card("home").click();
    const frame = page.one("#show .frame");
    assert.equal(frame.hasAttribute("inert"), false);
    assert.deepEqual([frame.style.width, frame.style.height, frame.firstElementChild.style.transform], ["640px", "400px", "scale(0.5)"]);
  });
});

test("dc-view: a state is chosen, and the screen's page shows only that state's parts", async () => {
  await withPage(shopFolder(), {}, async (page) => {
    const visible = async () => { const [frame] = await page.shown(); return [...frame.contentDocument.querySelectorAll("[data-state]")].filter((e) => !e.hasAttribute("data-off")).map((e) => e.textContent); };
    page.card("cart").click();
    assert.deepEqual(page.texts("#states button"), ["담은 빵 있음", "비어 있음"]);
    assert.deepEqual(await visible(), ["소금빵 2개, 7,000원"]);
    page.press("#states button", "비어 있음");
    assert.deepEqual(await visible(), ["담은 빵이 없습니다."]);
    const phone = async () => (await page.inside('[data-app="mobile"]')).hasAttribute("data-off");
    assert.equal(await phone(), true, "a part for phones on the web");
    page.press("#close");
    page.card("cart", false, "mobile").click();
    assert.equal(await phone(), false);
  });
});

test("dc-view: a part for one app and one state shows only when both are chosen", async () => {
  const parts = '<i id="both" data-app="mobile" data-state="empty">x</i><i id="either" data-app="web mobile" data-state="filled empty">x</i>';
  const files = { ...canvasFiles(), "design/screens/cart.html": screenPage("cart", "장바구니", { more: parts }) };
  await withPage(shopFolder(files), {}, async (page) => {
    for (const [app, state, isShown] of [["web", "담은 빵 있음", false], ["web", "비어 있음", false], ["mobile", "담은 빵 있음", false], ["mobile", "비어 있음", true]]) {
      page.card("cart", false, app).click();
      page.press("#states button", state);
      assert.equal(!(await page.inside("#both")).hasAttribute("data-off"), isShown, `${app}, ${state}`);
      assert.equal((await page.inside("#either")).hasAttribute("data-off"), false, `${app}, ${state}`);
      page.press("#close");
    }
  });
});

test("dc-view: a screen with a draft is seen as current, as draft or side by side, first the one that was pressed", async () => {
  await withPage(shopFolder(), {}, (page) => {
    const chosen = () => page.all("#versions button").find((b) => b.getAttribute("aria-pressed") === "true").textContent;
    page.card("cart", true).click();
    assert.equal(chosen(), "새 시안");
    assert.match(page.address()[0], /^screens\/cart\.draft\.html#/);
    page.press("#states button", "쿠폰 넣음");
    page.press("#versions button", "지금 화면");
    assert.match(page.address()[0], /state=filled/, "the other version starts with its first state");
    page.press("#versions button", "나란히");
    assert.deepEqual(page.address().map((a) => a.split("#")[0]), ["screens/cart.html", "screens/cart.draft.html"]);
    page.press("#versions button", "지금 화면");
    assert.deepEqual(page.address().map((a) => a.split("#")[0]), ["screens/cart.html"]);
    page.press("#close");
    page.card("cart").click();
    assert.equal(chosen(), "지금 화면");
    page.press("#close");
    page.card("home").click();
    assert.ok(page.one("#versions").hidden, "nothing to choose");
  });
});

test("dc-view: the walk starts at the first screen, full screen, and the buttons in the screens lead on", async () => {
  await withPage(shopFolder(), {}, async (page) => {
    page.press("#walk");
    assert.equal(page.title(), "첫 화면");
    assert.ok(page.one("#large").classList.contains("full"));
    assert.equal(page.full, 1);
    (await page.inside("[data-go]")).click();
    assert.equal(page.title(), "장바구니", "from a current screen to a current screen");
    page.press("#versions button", "새 시안");
    (await page.inside('[data-go="coupon"]')).click();
    assert.equal(page.title(), "쿠폰 고르기 새 시안");
    (await page.inside("[data-go]")).click();
    assert.equal(page.title(), "장바구니 새 시안", "a draft leads to a draft");
    assert.match(page.address()[0], /state=used/);
    (await page.inside('[data-go="pay"]')).click();
    assert.equal(page.title(), "결제", "and to the current screen where there is none");
  });
});

test("dc-view: the back button and the arrow keys move along the flow, also from inside a screen", async () => {
  await withPage(shopFolder(), {}, async (page) => {
    page.card("home").click();
    assert.ok(page.one("#back").disabled);
    for (let i = 0; i < 3; i++) page.key("ArrowRight");
    assert.equal(page.title(), "주문 완료", "the way written first");
    page.press("#back");
    assert.equal(page.title(), "결제");
    page.key("ArrowLeft");
    assert.equal(page.title(), "장바구니");
    page.key("ArrowRight", await page.inside("button"));
    assert.equal(page.title(), "결제", "a key pressed inside the screen");
    page.key("ArrowLeft", await page.inside("input"));
    assert.equal(page.title(), "결제", "a key that moves in a text field");
    page.key("Escape", await page.inside("button"));
    assert.equal(page.isLarge(), false);
  });
});

test("dc-view: the keys work wherever the focus is, and only while a screen is large", async () => {
  await withPage(shopFolder(), {}, (page) => {
    const { body } = page.document; // a browser moves the focus here when the page that had it is replaced
    page.key("ArrowRight", body);
    assert.equal(page.isLarge(), false);
    page.card("home").click();
    page.key("ArrowRight", body);
    page.key("ArrowRight", body);
    assert.equal(page.title(), "결제");
    page.key("ArrowLeft", body);
    assert.equal(page.title(), "장바구니");
    page.press("#close");
    page.key("ArrowRight", body);
    assert.equal(page.isLarge(), false);
  });
});

test("dc-view: the walk starts in the app that has screens", async () => {
  const design = shop();
  for (const screen of Object.values(design.screens)) screen.apps = ["mobile"];
  await withPage(shopFolder(canvasFiles(design)), {}, (page) => {
    page.press("#walk");
    assert.equal(page.title(), "첫 화면");
    assert.match(page.address()[0], /app=mobile/);
  });
});

test("dc-view: a new way from a screen without a draft is offered, marked as new, and leads to the draft", async () => {
  const design = shop();
  design.screens.timeout = { draft: { task: "T-031", name: "응답 없음" } };
  design.flows[0].steps.push({ from: "pay", to: "timeout", did: "카드사 응답 없음", draft: "T-031" }, { from: "done", to: "cart:used", did: "쿠폰으로 다시", draft: "T-031" });
  await withPage(shopFolder(canvasFiles(design)), {}, (page) => {
    page.card("pay").click();
    assert.deepEqual(page.texts(".next strong"), ["카드 승인", "카드 거절", "새 시안 카드사 응답 없음"]);
    page.press("#hops button", "새 시안 카드사 응답 없음");
    assert.equal(page.title(), "응답 없음 새 시안");
    page.press("#close");
    page.card("done").click();
    page.key("ArrowRight");
    assert.equal(page.title(), "장바구니 새 시안");
    assert.match(page.address()[0], /state=used/);
    page.press("#close");
    page.one("#drafts").click();
    page.card("pay").click();
    assert.deepEqual(page.texts(".next strong"), ["카드 승인", "카드 거절"], "drafts are hidden");
  });
});

test("dc-view: the focus goes to the name of the screen that is shown, and stays on a choice that was pressed", async () => {
  await withPage(shopFolder(), {}, async (page) => {
    const focused = () => page.document.activeElement;
    const name = page.one("#screen-name");
    page.card("home").click();
    assert.equal(focused(), name);
    page.press(".next button");
    assert.equal(focused(), name);
    page.press("#states button", "비어 있음");
    assert.equal(focused().textContent, "비어 있음");
    page.press("#versions button", "새 시안");
    assert.equal(focused().textContent, "새 시안");
    page.press("#back");
    assert.equal(focused(), name, "the back button is off now");
    (await page.inside("[data-go]")).click();
    assert.equal(focused(), name);
  });
});

test("dc-view: links and forms in a screen do not leave it", async () => {
  const more = '<a id="link" href="https://example.com/">x</a><form id="form" action="#"><button>x</button></form>';
  await withPage(shopFolder(withScreen("home", more)), {}, async (page) => {
    page.card("home").click();
    for (const [selector, type] of [["#link", "click"], ["#form", "submit"]]) {
      const target = await page.inside(selector);
      const event = new target.ownerDocument.defaultView.Event(type, { bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      assert.ok(event.defaultPrevented, type);
    }
  });
});

test("dc-view: the address of a draft opens it at once", async () => {
  await withPage(shopFolder(), { hash: "#cart/draft" }, (page) => {
    assert.ok(page.isLarge());
    assert.equal(page.title(), "장바구니 새 시안");
  });
  await withPage(shopFolder(), { hash: "#cart" }, async (page) => {
    assert.equal(page.title(), "장바구니");
    const moved = new Promise((done) => page.window.addEventListener("hashchange", () => setTimeout(done, 10), { once: true }));
    page.window.location.hash = "#cancel/draft";
    await moved;
    assert.equal(page.title(), "주문 취소 새 시안", "another address while one is open");
    assert.equal(page.address().length, 1);
  });
  for (const hash of ["#nothing/draft", "#constructor", "#"]) await withPage(shopFolder(), { hash }, (page) => assert.equal(page.isLarge(), false, hash));
});

test("dc-view: a message from anywhere but the screen shown large, or to an unknown screen, does nothing", async () => {
  await withPage(shopFolder(), {}, async (page) => {
    page.card("cart").click();
    const [frame] = await page.shown();
    const say = (source, data) => { page.from = source; page.window.postMessage(data); };
    say(page.card("home").querySelector("iframe").contentWindow, { canvas: { go: "pay" } });
    say(page.window, { canvas: { go: "pay" } });
    say(null, { canvas: { go: "pay" } });
    for (const data of [{ canvas: { go: "nothing" } }, { canvas: { go: "__proto__" } }, { canvas: { go: 1 } }, { canvas: null }, null, "pay"]) say(frame.contentWindow, data);
    assert.equal(page.title(), "장바구니");
    say(frame.contentWindow, { canvas: { go: "pay" } });
    assert.equal(page.title(), "결제");
  });
});

// ---------- dc-apply ----------

const git = (dir) => sh(dir, "git init -q -b main && git config user.email t@t && git config user.name t && git add -A && git commit -qm init");
const repoOf = (files, more = {}) => { const dir = signed(shopFolder({ ...files, ...more })); git(dir); return dir; };
const designOf = (dir, at = "design") => JSON.parse(/<script type="application\/json" id="design-canvas">([\s\S]*?)<\/script>/.exec(read(dir, `${at}/index.html`))[1]);
const refuses = (dir, why, task = "T-031") => {
  const r = canvas(dir, "apply", task);
  assert.notEqual(r.status, 0, "it must refuse");
  assert.match(r.stdout + r.stderr, why);
  return r;
};
const nothingChanged = (dir) => assert.equal(sh(dir, "git status --porcelain").stdout, "");

test("dc-apply: the drafts of the task become the current screens, with their texts, the date and the task", () => {
  const dir = repoOf(canvasFiles());
  const drafts = ["cart", "coupon"].map((id) => [id, read(dir, `design/screens/${id}.draft.html`)]);
  const r = canvas(dir, "apply", "T-031");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  for (const [id, text] of drafts) {
    assert.equal(read(dir, `design/screens/${id}.html`), text, id);
    assert.equal(existsSync(path.join(dir, `design/screens/${id}.draft.html`)), false, id);
  }
  const { cart, coupon } = designOf(dir).screens;
  assert.deepEqual([cart.name, cart.about, cart.states], ["장바구니", "쿠폰을 넣을 수 있음", { filled: "담은 빵 있음", used: "쿠폰 넣음" }]);
  assert.equal(coupon.name, "쿠폰 고르기");
  for (const screen of [cart, coupon]) {
    assert.equal(screen.draft, undefined);
    assert.equal(screen.applied.task, "T-031");
    assert.match(screen.applied.date, /^\d{4}-\d{2}-\d{2}$/);
  }
});

test("dc-apply: texts with a closing script tag stay whole, and the approval date goes with the draft", async () => {
  const odd = '쿠폰 </script><b>"하나"</b>';
  const dir = repoOf(changed((d) => { Object.assign(d.screens.cart.draft, { about: odd, approved: "2026-12-21" }); d.flows[0].steps[0].did = odd; }));
  assert.equal(canvas(dir, "apply", "T-031").status, 0);
  const { screens, flows } = designOf(dir);
  assert.equal(screens.cart.about, odd);
  assert.equal(flows[0].steps[0].did, odd);
  assert.equal(screens.cart.approved, undefined);
  await withPage(dir, {}, (page) => assert.ok(page.card("cart")));
});

test("dc-apply: new lines lose their mark, and the drafts and lines of others stay as they were", () => {
  const dir = repoOf(canvasFiles());
  const before = read(dir, "design/index.html").split("\n");
  assert.equal(canvas(dir, "apply", "T-031").status, 0);
  const after = read(dir, "design/index.html").split("\n");
  assert.ok(designOf(dir).flows.flatMap((f) => f.steps).every((s) => s.draft === undefined));
  assert.equal(designOf(dir).screens.cancel.draft.task, "T-040");
  assert.ok(existsSync(path.join(dir, "design/screens/cancel.draft.html")));
  assert.equal(after.length, before.length);
  const changed = before.filter((line, i) => line !== after[i]);
  assert.equal(changed.length, 4, "two screens and two lines");
  assert.ok(changed.every((line) => line.includes("T-031")));
});

test("dc-apply: a missing draft file, uncommitted changes in the current screen or a broken canvas stop it before it changes anything", () => {
  const missing = repoOf({ ...canvasFiles(), "design/screens/coupon.draft.html": null });
  refuses(missing, /coupon\.draft\.html/);
  nothingChanged(missing);

  const dirty = repoOf(canvasFiles());
  write(dirty, "design/screens/cart.html", `${read(dirty, "design/screens/cart.html")}<!-- mine -->`);
  const before = sh(dirty, "git diff").stdout;
  refuses(dirty, /cart\.html.*commit/i);
  assert.equal(sh(dirty, "git diff").stdout, before);

  const design = shop();
  design.flows[1].steps.push({ from: "gone", to: "nowhere", did: "x" });
  const broken = repoOf(canvasFiles(design));
  refuses(broken, /nowhere/);
  nothingChanged(broken);

  const lost = shop(); // the draft has no state "empty" any more, but a step still leads to it
  lost.flows[0].steps.push({ from: "fail", to: "cart:empty", did: "x" });
  const later = repoOf(canvasFiles(lost));
  refuses(later, /empty/);
  nothingChanged(later);
});

test("dc-apply: without this task's design approval nothing changes, and an earlier task's approval does not count", () => {
  const plan = "- 2026-12-20 approved: intent and acceptance (3 items) by me\n";
  const earlier = `- 2026-12-01 task: T-010\n${plan}- 2026-12-02 approval: design coupon\n- 2026-12-20 task: T-031\n`;
  for (const progress of [`- 2026-12-20 task: T-031\n${plan}`, earlier, `${earlier}- 2026-12-21 decision: the line "approval: design coupon" comes later\n`]) {
    const dir = repoOf(canvasFiles(), { "product/features/coupon/progress.md": progress });
    refuses(dir, /approval: design/);
    nothingChanged(dir);
  }
  const dir = repoOf(canvasFiles(), { "product/features/coupon/progress.md": `${earlier}- 2026-12-21 approval: design coupon\n` });
  assert.equal(canvas(dir, "apply", "T-031").status, 0);
});

test("dc-apply: an approval written under another task, or under no task, does not count", () => {
  const plan = "- 2026-12-20 approved: intent and acceptance (3 items) by me\n", approval = "- 2026-12-21 approval: design coupon\n";
  for (const progress of [`- 2026-12-20 task: T-031\n${plan}- 2026-12-21 task: T-040\n${approval}`, `${plan}${approval}`]) {
    const dir = repoOf(canvasFiles(), { "product/features/coupon/progress.md": progress });
    refuses(dir, /approval: design/);
    nothingChanged(dir);
  }
  const dir = repoOf(canvasFiles(), { "product/features/coupon/progress.md": `- 2026-12-20 task: T-031\n${plan}${approval}- 2026-12-22 task: T-040\n` });
  assert.equal(canvas(dir, "apply", "T-031").status, 0, "its own approval, with another task after it");
});

test("dc-apply: the approval names the feature and is a line of its own; work that was taken up again keeps it", () => {
  const plan = "- 2026-12-20 task: T-031\n- 2026-12-20 approved: intent and acceptance (3 items) by me\n";
  for (const line of ["- 2026-12-21 approval: design reasons", "- 2026-12-21 approval: design-canvas waiting", "- 2026-12-21 approval: design not given yet", "- 2026-12-21 approval: design coupon-list", "<!--\n- 2026-12-21 approval: design coupon\n-->", "```\n- 2026-12-21 approval: design coupon\n```"]) {
    const dir = repoOf(canvasFiles(), { "product/features/coupon/progress.md": `${plan}${line}\n` });
    refuses(dir, /approval: design coupon/);
    nothingChanged(dir);
  }
  const again = repoOf(canvasFiles(), { "product/features/coupon/progress.md": `- 2026-12-01 task: T-010\n${plan}- 2026-12-21 approval: design coupon by me\n- 2026-12-22 task: T-031\n` });
  assert.equal(canvas(again, "apply", "T-031").status, 0);
});

test("dc-apply: a current screen that git does not have is not overwritten", () => {
  const dir = repoOf(canvasFiles(), { ".gitignore": "design/screens/cart.html\n" });
  const before = read(dir, "design/screens/cart.html");
  refuses(dir, /cart\.html.*commit/i);
  assert.equal(read(dir, "design/screens/cart.html"), before);
  nothingChanged(dir);
});

test("dc-apply: from a folder inside the project the commands refuse instead of finding nothing to do", () => {
  const dir = repoOf(canvasFiles());
  for (const args of [["apply", "T-031"], ["start"]]) {
    const r = canvas(path.join(dir, "design"), ...args);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /project root/);
  }
  nothingChanged(dir);
});

test("dc-apply: a task with no draft, and a project with no canvas, change nothing and succeed", () => {
  for (const [dir, task] of [[repoOf(canvasFiles()), "T-010"], [repoOf({}), "T-031"]]) {
    const r = canvas(dir, "apply", task);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /T-0\d\d/);
    nothingChanged(dir);
  }
  assert.notEqual(canvas(repoOf(canvasFiles()), "apply").status, 0, "it needs a task");
});

test("dc-apply: check:docs fails while a completed task's draft is left and names the command that ends it", () => {
  const moved = TASKS.replace(/- \[ \] (T-031 .*)\n/, "").replace(/(## Completed\n\n)/, "$1- [x] T-031 [frontend] 쿠폰 -> verify: x -> feature: coupon\n");
  const dir = repoOf(canvasFiles(), { "TASKS.md": moved });
  const r = checkDocs(dir);
  assert.equal(r.status, 1);
  assert.match(r.out, /node scripts\/lib\/design-canvas\.mjs apply T-031/);
  assert.equal(canvas(dir, "apply", "T-031").status, 0);
  passes(dir);
});

// ---------- dc-check ----------

const changed = (change) => { const design = shop(); change(design); return canvasFiles(design); };
const failsWith = (files, ...words) => {
  const r = checkDocs(shopFolder(files));
  assert.equal(r.status, 1, `should fail: ${words}`);
  for (const word of words) assert.ok(r.out.includes(word), `${word} is not in:\n${r.out}`);
};
const withScreen = (name, more) => ({ ...canvasFiles(), [`design/screens/${name}.html`]: screenPage(name, "x", { more }) });

test("dc-check: a whole canvas passes in both design folders", () => {
  passes(shopFolder());
  passes(shopFolder({ ...canvasFiles(shop(), { at: "frontend/design" }) }));
});

test("dc-check: broken lines, buttons and files are named with their screen", () => {
  failsWith(changed((d) => { d.flows[0].steps[0].to = "basket"; }), "basket");
  failsWith(changed((d) => { d.flows[0].steps[0].from = "house"; }), "house");
  failsWith(changed((d) => { d.flows[0].steps[0].to = "cart:lost"; }), "cart", "lost");
  failsWith(withScreen("home", '<button data-go="basket">x</button>'), "screens/home.html", "basket");
  failsWith(withScreen("home", '<button data-go="cart:lost">x</button>'), "screens/home.html", "lost");
  failsWith({ ...canvasFiles(), "design/screens/pay.html": null }, "screens/pay.html");
  failsWith({ ...canvasFiles(), "design/screens/cart.draft.html": null }, "screens/cart.draft.html");
  failsWith({ ...canvasFiles(), "design/screens/old.html": screenPage("old", "x") }, "screens/old.html");
  failsWith({ ...canvasFiles(), "design/screens/home.draft.html": screenPage("home", "x") }, "screens/home.draft.html");
  failsWith({ ...changed((d) => { d.screens.alone = { name: "혼자" }; }) }, "alone");
});

test("dc-check: a step from a state, and a way between screens that no app has together, are named", () => {
  failsWith(changed((d) => { d.flows[0].steps[3].from = "cart:filled"; }), "cart:filled");
  const apart = (d) => { d.screens.pay.apps = ["mobile"]; d.screens.done.apps = ["web"]; };
  failsWith(changed(apart), "design/index.html", "pay", "done");
  failsWith(changed(apart), "screens/pay.html", "done");
  passes(shopFolder(changed((d) => { d.screens.done.apps = ["mobile"]; })), "both have the mobile app");
  failsWith(changed((d) => { d.screens.pay.apps = []; }), "pay");
});

test("dc-check: a draft that no app shows on the board is named, one that only changes its apps passes", () => {
  failsWith(changed((d) => { d.screens.pay.draft = { task: "T-031", apps: ["mobile"] }; for (const id of ["cart", "done", "fail"]) { d.screens[id].apps = ["web"]; } }), "design/index.html", "draft", "pay");
  passes(shopFolder(changed((d) => { d.screens.cart.draft.apps = ["mobile"]; })));
  passes(shopFolder(changed((d) => { Object.assign(d.screens.pay, { apps: ["web"], draft: { task: "T-031", apps: ["web", "mobile"] } }); })));
});

test("dc-check: a page inside a screen, and a page beside the screens that the list does not name, fail", () => {
  for (const [tag, more] of [["iframe", '<iframe src="parts/x.html"></iframe>'], ["object", '<object data="x.html"></object>'], ["embed", '<embed src="x.html">']]) failsWith(withScreen("home", more), "screens/home.html", tag);
  for (const name of ["parts/x.html", "x.htm", "X.HTML"]) failsWith({ ...canvasFiles(), [`design/screens/${name}`]: "<p>x</p>" }, `screens/${name}`);
});

test("dc-check: only elements count, not what a script or a text says", () => {
  passes(shopFolder(withScreen("home", `<script>const q = ' data-go="zzz" data-state="zzz"';</script><p>url(https://example.com/a.png) &lt;img src="https://example.com"&gt;</p>`)));
  failsWith(withScreen("home", '<img alt="a > b" src="https://example.com/a.png">'), "example.com");
  failsWith(withScreen("home", '<img/src="https://example.com/a.png">'), "example.com");
  failsWith(withScreen("home", '<template><img src="https://example.com/a.png"></template>'), "example.com");
  failsWith(withScreen("home", '<p onclick="location.href=\'https://example.com\'">x</p>'), "example.com");
});

test("dc-check: a page with a long script is checked quickly", () => {
  const dir = shopFolder(withScreen("home", `<script>${"if (a<b && c<d) e = 'x';\n".repeat(40000)}</script>`));
  const start = performance.now();
  passes(dir);
  assert.ok(performance.now() - start < 10000, `${performance.now() - start} ms`);
});

test("dc-check: a part for a state or an app that is not there is named", () => {
  failsWith(withScreen("cart", '<p data-state="filled emty">x</p>'), "screens/cart.html", "emty");
  failsWith(withScreen("cart", '<p data-state="used">x</p>'), "screens/cart.html", "used");
  failsWith(withScreen("home", "<p data-app='mobil'>x</p>"), "screens/home.html", "mobil");
  passes(shopFolder(withScreen("cart.draft", '<p data-state="used filled" data-app="web mobile">x</p>')));
});

test("dc-check: the frame counts as loaded only by an element that loads it", () => {
  const screen = `../../${FRAME}/screen.js`, element = `<script src="${screen}"></script>`;
  const page = screenPage("home", "x"), index = canvasFiles()["design/index.html"];
  for (const instead of [`<p>"${screen}"</p>`, `<!-- ${element} -->`, `<script>const a = '<script src="${screen}">';</script>`, `<link rel="stylesheet" href="${screen}">`, `<template>${element}</template>`])
    failsWith({ ...canvasFiles(), "design/screens/home.html": page.replace(element, instead) }, "screens/home.html", screen);
  passes(shopFolder({ ...canvasFiles(), "design/screens/home.html": page.replace(element, `<script defer src='${screen}'></script>`) }), "written another way");
  for (const file of ["canvas.css", "canvas.js"]) {
    const line = index.split("\n").find((l) => l.includes(file));
    failsWith({ ...canvasFiles(), "design/index.html": index.replace(line, `<!-- ${line} -->`) }, "design/index.html", file);
  }
});

test("dc-check: the line that stops requests stands in the head before all that loads", () => {
  const put = (html, instead) => html.replace(`${CSP}\n`, "").replace(...instead);
  for (const instead of [["</head>", `${CSP}</head>`], ["<body>", `<body>${CSP}`], ["<title>", `<!-- ${CSP} --><title>`], ["<title>", `<script>const a = \`${CSP}\`;</script><title>`], ["<title>", `<img src="a.png">${CSP}<title>`], ["<title>", `</head>${CSP}<title>`], ["<title>", `text ${CSP}<title>`], ["<title>", `<!-- a --!><img src="a.png"><!-- -->${CSP}<title>`]]) {
    failsWith({ ...canvasFiles(), "design/screens/home.html": put(screenPage("home", "x"), instead) }, "screens/home.html", "Content-Security-Policy");
    failsWith({ ...canvasFiles(), "design/index.html": put(canvasFiles()["design/index.html"], instead) }, "design/index.html", "Content-Security-Policy");
  }
  passes(shopFolder({ ...canvasFiles(), "design/screens/home.html": put(screenPage("home", "x"), ["</title>", `</title><!-- mine -->${CSP}`]) }), "after the title");
});

test("dc-check: a page that leaves for an address outside by itself fails", () => {
  for (const more of [
    '<form action="https://example.com/pay"><button>x</button></form>', '<button formaction="//example.com/pay">x</button>',
    "<script>location.href = 'https://example.com'</script>", '<script>window.open("https://example.com")</script>', "<script>location.replace(`https://example.com`)</script>",
  ]) failsWith(withScreen("home", more), "screens/home.html", "example.com");
  failsWith(withScreen("home", '<meta http-equiv="refresh" content="0; url=https://example.com">'), "screens/home.html", "refresh");
  passes(shopFolder(withScreen("home", '<form action="#"><button>x</button></form><p>location: https://example.com</p>')));
});

test("dc-check: a canvas whose list is written a little differently is still checked", () => {
  const index = canvasFiles()["design/index.html"];
  for (const id of ['id = "design-canvas"', "ID='design-canvas'"]) failsWith({ ...canvasFiles(), "design/index.html": index.replace('id="design-canvas"', id) }, "design/index.html");
  failsWith(changed((d) => { delete d.apps[0].id; }), "apps[0]");
});

test("dc-check: anything fetched from outside, or no line that stops it, fails; a link in the text is fine", () => {
  for (const more of [
    '<script src="https://cdn.example.com/a.js"></script>', "<img src=//cdn.example.com/a.png>", '<link rel="stylesheet" href="https://fonts.example.com/css">',
    "<style>@import 'https://fonts.example.com/css';</style>", "<style>@font-face { src: url(https://fonts.example.com/a.woff2) }</style>", '<div style="background: url(\'http://example.com/a.png\')"></div>', '<img srcset="https://example.com/a.png 2x">',
  ]) failsWith(withScreen("home", more), "screens/home.html", "example.com");
  failsWith({ ...canvasFiles(), "design/screens/home.html": screenPage("home", "x").replace(CSP, "") }, "screens/home.html", "Content-Security-Policy");
  failsWith({ ...canvasFiles(), "design/index.html": canvasFiles()["design/index.html"].replace(CSP, "") }, "design/index.html", "Content-Security-Policy");
  passes(shopFolder(withScreen("home", '<a href="https://example.com/help">https://example.com/help</a>')));
});

test("dc-check: a style or script beside the page is read too, and what it imports", () => {
  const page = (more, files) => ({ ...withScreen("home", more), ...files });
  const link = '<link rel="stylesheet" href="shop.css?v=1">';
  failsWith(page(link, { "design/screens/shop.css": "@import 'https://fonts.example.com/css';" }), "screens/home.html", "shop.css", "fonts.example.com");
  failsWith(page(link, { "design/screens/shop.css": "@import '../look/font.css';", "design/look/font.css": "@import url(../screens/shop.css);\n@font-face { src: url(https://fonts.example.com/a.woff2) }" }), "look/font.css", "fonts.example.com");
  failsWith(page('<script src="shop.js"></script>', { "design/screens/shop.js": "location.href = 'https://example.com'" }), "shop.js", "example.com");
  passes(shopFolder(page(`${link}<script src="shop.js"></script><link rel="icon" href="data:,">`, { "design/screens/shop.css": "body { background: url(a.png) }", "design/screens/shop.js": "const help = 'https://example.com';" })));
});

test("dc-check: an address written in another way is found", () => {
  failsWith(withScreen("home", '<img src="&#104;ttps&#x3a;//example.com/a.png">'), "example.com");
  failsWith(withScreen("home", '<div style="background: image-set(\'a.png\' 1x, \'https://example.com/b.png\' 2x)"></div>'), "example.com");
});

test("dc-check: texts that are no text and a wrong date of use are named", () => {
  for (const [key, value] of [["about", 3], ["does", { a: 1 }], ["applied", "2026-12-01"], ["applied", { date: 1 }]]) failsWith(changed((d) => { d.screens.home[key] = value; }), '"home"', `"${key}"`);
  failsWith(changed((d) => { d.screens.cart.draft.does = ["x"]; }), '"cart"', '"does"');
  failsWith(changed((d) => { d.name = {}; }), '"name"');
});

test("dc-check: a list that cannot be read and a wrong path to the frame fail", () => {
  for (const json of ["{ not json", "null", "[]", '{"apps":[],"screens":[],"flows":{}}']) failsWith({ "design/index.html": indexPage(shop(), { json }) }, "design/index.html");
  failsWith({ ...canvasFiles(), "design/index.html": indexPage(shop(), { up: "../.." }) }, "design/index.html", `../${FRAME}/canvas.js`);
  failsWith({ ...canvasFiles(), "design/screens/home.html": screenPage("home", "x", { up: ".." }) }, "screens/home.html", `../../${FRAME}/screen.js`);
});

test("dc-check: a screen's id is lower-case letters, digits and - only", () => {
  for (const id of ["../secret", "Cart", "장바구니", "a b", "a.b", ""]) {
    failsWith({ ...canvasFiles(), "design/index.html": indexPage(changedDesign((d) => { d.screens[id] = { name: "x" }; d.flows[0].steps.push({ from: "home", to: id, did: "x" }); })) }, "design/index.html", `"${id}"`);
  }
});
function changedDesign(change) { const design = shop(); change(design); return design; }

test("dc-check: a draft of a task that TASKS.md does not have fails", () => {
  failsWith(changed((d) => { d.screens.cart.draft.task = "T-999"; }), "T-999");
  failsWith(changed((d) => { d.flows[0].steps[1].draft = "T-998"; }), "T-998");
  failsWith(changed((d) => { delete d.screens.cart.draft.task; }), "cart");
});

test("dc-check: a project without a canvas passes as before", () => {
  passes(shopFolder({}), "no design folder");
  passes(shopFolder({ "design/coupon/index.html": "<p>x</p>" }), "one page per feature");
  passes(shopFolder({ "design/index.html": '<script src="https://cdn.example.com/a.js"></script>', "design/screens/a.html": "x" }), "a page of its own");
  passes(shopFolder({ "workflow.config.json": JSON.stringify({ design: "none" }) }), "no design");
});

// ---------- dc-start ----------

test("dc-start: start makes a canvas in either design folder that opens and passes the check", async () => {
  for (const at of ["design", "frontend/design"]) {
    const dir = shopFolder({ [`${at}/AGENTS.md`]: "# rules\n" });
    const r = canvas(dir, "start");
    assert.equal(r.status, 0, r.stderr);
    assert.ok(r.stdout.includes(`${at}/index.html`), r.stdout);
    passes(dir, at);
    await withPage(dir, { at }, (page) => {
      assert.equal(page.document.documentElement.lang, "ko");
      assert.match(page.one(".notice").textContent, /아직 화면이 없습니다/);
    });
    const made = read(dir, `${at}/index.html`);
    write(dir, `${at}/index.html`, made.replace(/(id="design-canvas">)[\s\S]*?(<\/script>)/, (_, a, b) => `${a}\n${jsonText(shop())}\n${b}`));
    for (const [file, text] of Object.entries(canvasFiles(shop(), { at }))) if (!file.endsWith("/index.html")) write(dir, file, text);
    passes(dir, at);
    await withPage(dir, { at }, (page) => assert.ok(page.card("home"), at));
  }
});

test("dc-start: a page that is already there is not overwritten, and a project without design gets none", () => {
  for (const own of ["<p>mine</p>", canvasFiles()["design/index.html"]]) {
    const dir = shopFolder({ "design/index.html": own });
    const r = canvas(dir, "start");
    assert.match(r.stdout + r.stderr, /design\/index\.html/);
    assert.equal(read(dir, "design/index.html"), own);
  }
  const none = shopFolder({ "workflow.config.json": JSON.stringify({ design: "none" }) });
  const r = canvas(none, "start");
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /none/);
  assert.deepEqual(readdirSync(none).filter((f) => /design|frontend/.test(f)), []);
});

test("dc-start: the page is in the project's language, and a project that was there before is told what is missing", () => {
  const started = (files) => { const dir = shopFolder({ "design/AGENTS.md": "# rules\n", ...files }); assert.equal(canvas(dir, "start").status, 0); return { lang: /<html lang="(\w+)"/.exec(read(dir, "design/index.html"))[1], note: designOf(dir).note }; };
  const config = (more) => ({ "workflow.config.json": JSON.stringify({ design: "ai", ...more }) });
  assert.deepEqual(started(config({ docsLanguage: "en" })), { lang: "en", note: undefined });
  assert.equal(started(config({ docsLanguage: "zh" })).lang, "zh");
  assert.match(started(config({ docsLanguage: "en", adopted: true })).note, /not every screen/);
  assert.match(started({ ...config({ docsLanguage: "ko" }), "design/coupon/index.html": "x" }).note, /전체가 아닙니다/);
});

test("dc-start: a project with AI design gets the frame with the design skill, one without gets neither", () => {
  const raw = JSON.parse(read(repo, "scripts/test/fixtures/pmx-init/default.answers.json"));
  const answersOf = (answers, o) => { const r = normalize(answers, o); assert.deepEqual(r.errors, []); return r.answers; };
  const frame = (files) => [...files.keys()].filter((f) => f.startsWith(`${FRAME}/`)).map((f) => path.basename(f)).sort();
  const whole = ["canvas.css", "canvas.js", "screen.js"];
  assert.deepEqual(frame(planFiles(answersOf({ ...raw, design: "ai" }))), whole);
  assert.deepEqual(frame(planFiles(answersOf({ ...raw, design: "none" }))), []);
  const dir = tempDir("canvas-adopt-");
  write(dir, "README.md", "# shop\n");
  git(dir);
  const adopted = (design) => adoptPlan(answersOf({ ...analyze(dir).answers, apps: undefined, githubOwner: "me", backend: "spring-boot", frontend: "react-vite", infra: "none", design }, { adopt: true }), dir).create;
  assert.deepEqual(frame(adopted("ai")), whole);
  assert.deepEqual(frame(adopted("none")), []);
  assert.ok(adopted("ai").has("scripts/lib/design-canvas.mjs"));
});

test("dc-start: the design skill draws on the canvas only, and finishing a task applies its drafts", () => {
  const skill = read(repo, ".claude/skills/design-sync/SKILL.md");
  assert.match(skill, /node scripts\/lib\/design-canvas\.mjs start/);
  assert.match(skill, /only on the canvas/i);
  assert.doesNotMatch(skill, /Write `<design folder>\/<feature>\/index\.html`/);
  const finish = /## 4\. Finish the change\n([\s\S]*?)\n## /.exec(read(repo, ".claude/skills/pmx-run/SKILL.md"))[1];
  assert.match(finish, /node scripts\/lib\/design-canvas\.mjs apply/);
});

// ---------- dc-records ----------

const PLAN = {
  "product/features/coupon/acceptance.json": '{"items":[]}', "product/features/coupon/intent.md": "<!-- pmx:ai-assumptions -->\n<!-- pmx:hard-decisions -->\n",
  "product/features/coupon/progress.md": "- 2026-12-20 task: T-031\n- 2026-12-20 approved: intent and acceptance (3 items) by me\n",
};
const TASK = { id: "T-031", feature: "coupon", tags: [], areas: [] };
const others = () => canvasFiles(changedDesign((d) => { delete d.screens.cart.draft; delete d.screens.coupon; d.flows[0].steps = d.flows[0].steps.filter((s) => !s.draft); }));

test("dc-records: a draft on the canvas waits for its approval like a design page does", () => {
  const dir = tempProject({ ...projectFiles, ...canvasFiles(), ...PLAN });
  assert.equal(featureState(dir, "coupon").waiting, true);
  assert.equal(taskStage(dir, TASK).key, "design");
  write(dir, "product/features/coupon/progress.md", `${PLAN["product/features/coupon/progress.md"]}- 2026-12-21 approval: design coupon\n`);
  signed(dir);
  assert.equal(featureState(dir, "coupon").waiting, false);
  assert.notEqual(taskStage(dir, TASK).key, "design");
  write(dir, "product/features/coupon/progress.md", `- 2026-12-01 task: T-010\n- 2026-12-02 approval: design coupon\n${PLAN["product/features/coupon/progress.md"]}`);
  signed(dir);
  assert.equal(featureState(dir, "coupon").waiting, true, "the approval of an earlier task of the same feature");
});

test("dc-records: the design approval of another task, of no task, or a note that skips the design does not end the wait, for the stage too", () => {
  const plan = PLAN["product/features/coupon/progress.md"], approval = "- 2026-12-21 approval: design coupon\n";
  for (const progress of [`${plan}- 2026-12-21 task: T-040\n${approval}`, `- 2026-12-20 approved: intent and acceptance (3 items) by me\n${approval}`, `${plan}- 2026-12-21 design: 작은 기능이라 생략\n`]) {
    const dir = tempProject({ ...projectFiles, ...canvasFiles(), ...PLAN, "product/features/coupon/progress.md": progress });
    signed(dir);
    assert.equal(featureState(dir, "coupon").waiting, true, progress);
    assert.equal(taskStage(dir, TASK).key, "design", progress);
  }
});

test("dc-records: another task's draft in the same feature does not make the task in progress wait", () => {
  const both = TASKS.replace("feature: reasons", "feature: coupon");
  const files = { ...projectFiles, ...canvasFiles(), ...PLAN, "TASKS.md": both, "product/features/coupon/progress.md": `${PLAN["product/features/coupon/progress.md"]}- 2026-12-21 approval: design coupon\n` };
  const dir = signed(tempProject(files));
  assert.equal(activeState(dir).feature.waiting, false);
  assert.notEqual(taskStage(dir, TASK).key, "design");
  assert.equal(taskStage(dir, { ...TASK, id: "T-040" }).key, "design", "the other one waits");
  const undrawn = tempProject({ ...files, ...changed((d) => { delete d.screens.cart.draft; delete d.screens.coupon; d.flows[0].steps = d.flows[0].steps.filter((s) => !s.draft); }), "product/features/coupon/progress.md": PLAN["product/features/coupon/progress.md"] });
  assert.notEqual(taskStage(undrawn, TASK).key, "design", "a task without a screen");
});

test("dc-records: another feature's draft is not this feature's design", () => {
  const dir = tempProject({ ...projectFiles, ...others(), ...PLAN });
  assert.equal(featureState(dir, "coupon").waiting, false);
  assert.notEqual(taskStage(dir, TASK).key, "design");
  const screens = tempProject({ ...projectFiles, ...others(), ...PLAN, "product/features/screens/progress.md": "" });
  assert.notEqual(taskStage(screens, { ...TASK, feature: "screens" }).key, "design", "a feature with the name of the canvas's folder");
  assert.equal(featureState(tempProject({ ...projectFiles, ...others(), "product/features/screens/intent.md": PLAN["product/features/coupon/intent.md"], "product/features/screens/progress.md": PLAN["product/features/coupon/progress.md"] }), "screens").waiting, false);
});

test("dc-records: the plan review sees a feature with a draft on the canvas as one with a screen", () => {
  const lineup = (files) => {
    const dir = tempProject({ ...projectFiles, ...PLAN, ...files });
    const env = Object.fromEntries(Object.keys(process.env).filter((k) => k.startsWith("PMX_AUTO_")).map((k) => [k, ""]));
    const r = sh(dir, "scripts/review plan coupon --size large", { ...env, XDG_CONFIG_HOME: tempDir("no-answer-") });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.split("\n").filter((l) => /^\| \w+-\d+ \|/.test(l)).join("\n");
  };
  assert.match(lineup(canvasFiles()), /screen/);
  assert.doesNotMatch(lineup(others()), /screen/);
});

test("dc-records: a canvas that cannot be read stops neither the status nor the hooks", () => {
  for (const json of ["{ not json", "null", '{"screens":{"cart":null},"flows":[null],"apps":[]}', '{"screens":[1],"flows":3}']) {
    const dir = tempProject({ ...projectFiles, ...PLAN, "design/index.html": indexPage(shop(), { json }) });
    assert.equal(featureState(dir, "coupon").waiting, false, json);
    assert.ok(taskStage(dir, TASK).key, json);
    assert.match(statusText(dir), /T-031/, json);
  }
});

test("dc-records: a canvas file that cannot be opened stops neither the status nor the hooks, and the check says so", () => {
  const dir = tempProject({ ...projectFiles, ...PLAN, "design/index.html/x": "" });
  assert.equal(featureState(dir, "coupon").waiting, false);
  assert.match(statusText(dir), /T-031/);
  const r = checkDocs(dir);
  assert.equal(r.status, 1);
  assert.match(r.out, /design\/index\.html.*cannot be read/);
});

test("dc-records: a feature with a design page of its own is as before", () => {
  const dir = tempProject({ ...projectFiles, ...PLAN, "design/coupon/index.html": "<p>x</p>" });
  assert.equal(featureState(dir, "coupon").waiting, true);
  assert.equal(taskStage(dir, TASK).key, "design");
  write(dir, "product/features/coupon/progress.md", `${PLAN["product/features/coupon/progress.md"]}- 2026-12-21 approval: design coupon\n`);
  assert.equal(featureState(dir, "coupon").waiting, false);
});

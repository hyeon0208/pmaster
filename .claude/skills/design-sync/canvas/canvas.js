// The design canvas: every screen of the service on one board, joined in the order a user presses through them.
// pmaster's file, the same in every project. The project writes <design folder>/index.html (screens and flows, as the JSON
// in <script id="design-canvas">) and one page per screen in screens/. How to write them: ../SKILL.md. What is checked:
// scripts/lib/design-canvas.mjs. No request leaves the computer, so it opens from the disk. Texts of the project go in as
// text, never as HTML.
{
  const TEXT = {
    ko: { all: "모두", drafts: "새 시안 함께 보기", walk: "처음부터 따라가 보기", appChoice: "볼 앱", flows: "흐름으로 가기", board: "디자인 캔버스. 끌어서 움직이고 화면을 눌러 크게 봅니다", smaller: "작게", larger: "크게", fit: "전체 보기",
      draft: "새 시안", current: "지금 화면", pair: "나란히", versions: "볼 판", states: "화면 상태", back: "이전", full: "전체화면", withNotes: "설명 보기", close: "캔버스로", open: "크게 보기",
      does: "사용자가 하는 일", rules: "정한 것", status: "상태", now: "지금", waiting: "승인 기다리는 중", approved: "승인함", applied: "적용됨", unapproved: "적용됨. 디자인 승인 없이 고침", task: "작업", date: "날짜", app: "앱", becomes: "적용", becomesHow: "코드와 함께 머지되면 지금 화면이 됨", next: "다음 화면", end: "여기서 끝납니다.",
      empty: "아직 화면이 없습니다. 첫 화면을 디자인하면 여기에 보입니다.", nothing: "여기에 보일 지금 화면이 없습니다. '새 시안 함께 보기'를 켜거나 다른 앱을 골라 보세요.", broken: "index.html에 적은 화면과 흐름을 읽지 못했습니다. npm run check:docs가 고칠 곳을 알려 줍니다." },
    en: { all: "All", drafts: "Show new drafts", walk: "Walk through from the start", appChoice: "App to show", flows: "Go to a flow", board: "Design canvas. Drag to move, press a screen to see it large", smaller: "Smaller", larger: "Larger", fit: "Show all",
      draft: "New draft", current: "Current screen", pair: "Side by side", versions: "Version to show", states: "State of the screen", back: "Back", full: "Full screen", withNotes: "Show notes", close: "To the canvas", open: "Show large",
      does: "What the user does", rules: "What was decided", status: "Status", now: "Now", waiting: "Waiting for approval", approved: "Approved", applied: "In use", unapproved: "In use. Changed without a design approval", task: "Task", date: "Date", app: "App", becomes: "Takes effect", becomesHow: "Becomes the current screen when it is merged with its code", next: "Next screen", end: "It ends here.",
      empty: "No screens yet. The first screen you design shows here.", nothing: "There is no current screen to show here. Turn on 'Show new drafts' or choose another app.", broken: "The screens and flows in index.html could not be read. npm run check:docs says what to fix." },
    zh: { all: "全部", drafts: "同时显示新方案", walk: "从头走一遍", appChoice: "要看的应用", flows: "跳到流程", board: "设计画布。拖动可移动，点击界面可放大", smaller: "缩小", larger: "放大", fit: "查看全部",
      draft: "新方案", current: "当前界面", pair: "并排", versions: "要看的版本", states: "界面状态", back: "上一个", full: "全屏", withNotes: "显示说明", close: "回到画布", open: "放大查看",
      does: "用户做什么", rules: "已决定的事", status: "状态", now: "现在", waiting: "等待批准", approved: "已批准", applied: "已采用", unapproved: "已采用。未经设计批准修改", task: "任务", date: "日期", app: "应用", becomes: "生效", becomesHow: "与代码一起合并后成为当前界面", next: "下一个界面", end: "到此结束。",
      empty: "还没有界面。设计第一个界面后会显示在这里。", nothing: "这里没有当前界面。请打开“同时显示新方案”，或选择其他应用。", broken: "无法读取 index.html 中的界面和流程。npm run check:docs 会指出要修改的地方。" },
  };
  const T = TEXT[document.documentElement.lang] ?? TEXT.en;

  const SVG = "http://www.w3.org/2000/svg"; // a name, not an address: nothing is fetched
  const node = (made, attributes, children) => {
    for (const [name, value] of Object.entries(attributes)) {
      if (name === "style") Object.assign(made.style, value);
      else if (typeof value === "function") made.addEventListener(name, value);
      else if (value === true) made.setAttribute(name, "");
      else if (value !== false && value !== undefined) made.setAttribute(name, value);
    }
    made.append(...children.filter((child) => child !== null));
    return made;
  };
  const el = (tag, attributes = {}, ...children) => node(document.createElement(tag), attributes, children);
  const path = (attributes) => node(document.createElementNS(SVG, "path"), attributes, []);
  const px = (n) => `${n}px`;

  // ---------- what the project wrote ----------

  const read = () => {
    try {
      const { name = "", note = "", apps, screens, flows } = JSON.parse(document.getElementById("design-canvas").textContent);
      return Array.isArray(apps) && Array.isArray(flows) && typeof screens === "object" && screens ? { name, note, apps, screens, flows } : null;
    } catch {
      return null;
    }
  };
  const design = read();
  const { apps, screens, flows } = design ?? { apps: [], screens: {}, flows: [] };
  const idOf = (target) => target.split(":")[0]; // "cart:empty" is the screen cart in its state empty
  const stateIn = (target) => target.split(":")[1];
  const has = (id) => Object.hasOwn(screens, id);
  let screenVersions = {}; // each screen as it is now, and its draft: the same with what changes. null: there is none
  const versionsOf = ({ draft, ...current }) => ({ current: current.name ? current : null, draft: draft ? { ...current, ...draft } : null });
  const screenOf = (id, isDraft) => screenVersions[id][isDraft ? "draft" : "current"];
  const statesOf = (screen) => Object.entries(screen.states ?? {});
  const isIn = (id, isDraft, app) => { const screen = screenOf(id, isDraft); return Boolean(screen) && (screen.apps ?? [app.id]).includes(app.id); };
  const inApp = (id, app) => isIn(id, false, app) || isIn(id, true, app);
  const isNew = (step, app) => Boolean(step.draft) || !isIn(step.from, false, app) || !isIn(idOf(step.to), false, app);
  const stepsOf = (flow) => (flow.steps ?? []).filter((step) => has(step.from) && has(idOf(step.to)));
  // The steps of a flow in one app, also those of drafts that are hidden now: they still say where a current screen stands.
  const stepsIn = (flow, app) => stepsOf(flow).filter((step) => inApp(step.from, app) && inApp(idOf(step.to), app));
  const idsOf = (steps) => [...new Set(steps.flatMap((step) => [step.from, idOf(step.to)]))];
  // The version a way on leads to: whoever looks at drafts stays with drafts where there is one.
  const versionAfter = (id, isDraft, app) => (isDraft && isIn(id, true, app)) || !isIn(id, false, app);

  // Every way on from a screen, in all flows. A new way belongs to the draft of the screen it leaves, or to the current
  // screen when that has no draft.
  function waysFrom(id, isDraft, app) {
    const seen = new Set();
    const hasNew = isDraft || (withDrafts && !isIn(id, true, app));
    return flows.flatMap(stepsOf).filter((step) => {
      const key = `${step.to} ${step.did}`;
      if (step.from !== id || (!hasNew && isNew(step, app)) || !inApp(idOf(step.to), app) || seen.has(key)) return false;
      return seen.add(key);
    });
  }

  // ---------- where each screen stands ----------

  // The column of each screen: one after the last screen that leads to it. A step back to a screen on the way here moves
  // nothing. New screens come after and move no current screen.
  function columnsOf(steps, app) {
    const fixed = steps.filter((step) => !isNew(step, app));
    const visited = new Map(), order = [], back = new Set(), column = new Map();
    const visit = (id) => {
      visited.set(id, "open");
      for (const step of fixed.filter((s) => s.from === id)) {
        const to = idOf(step.to);
        if (visited.get(to) === "open") back.add(step);
        else if (!visited.has(to)) visit(to);
      }
      visited.set(id, "done");
      order.unshift(id);
    };
    for (const step of fixed) if (!visited.has(step.from)) visit(step.from);
    for (const id of order) {
      if (!column.has(id)) column.set(id, 0);
      for (const step of fixed) if (step.from === id && !back.has(step)) column.set(idOf(step.to), Math.max(column.get(idOf(step.to)) ?? 0, column.get(id) + 1));
    }
    const follow = () => {
      for (;;) {
        const step = steps.find((s) => column.has(s.from) && !column.has(idOf(s.to)));
        if (!step) return;
        column.set(idOf(step.to), column.get(step.from) + 1);
      }
    };
    follow();
    const isLedTo = (id) => steps.some((step) => idOf(step.to) === id && step.from !== id);
    const starts = [...new Set(steps.map((step) => step.from))];
    for (const id of [...starts.filter((s) => !isLedTo(s)), ...starts]) if (!column.has(id)) { column.set(id, 0); follow(); }
    return column;
  }

  // The places of a flow's cards: [{ id, isDraft, column, row }]. A draft stands under its current screen. With the drafts
  // hidden every current screen of the flow is still there, also one that only a new step names.
  function placesOf(steps, app) {
    const column = columnsOf(steps, app);
    const places = [];
    const placeOf = (id, isDraft) => places.find((p) => p.id === id && p.isDraft === isDraft);
    const visited = new Set();
    const put = (id, isDraft, from) => {
      let row = from;
      while (places.some((p) => p.column === column.get(id) && p.row === row)) row++;
      places.push({ id, isDraft, column: column.get(id), row });
    };
    const place = (id, row) => {
      visited.add(id);
      if (isIn(id, false, app)) put(id, false, row);
      if (withDrafts && isIn(id, true, app)) put(id, true, row);
      const ways = steps.filter((step) => step.from === id);
      for (const step of [...ways.filter((s) => !isNew(s, app)), ...ways.filter((s) => isNew(s, app))]) {
        const to = idOf(step.to), from = [placeOf(id, isNew(step, app)), placeOf(id, !isNew(step, app))].find(Boolean);
        if (column.get(to) === column.get(id) + 1 && !visited.has(to)) place(to, from?.row ?? row);
      }
    };
    const ids = idsOf(steps).sort((a, b) => column.get(a) - column.get(b));
    for (const id of ids) if (!visited.has(id)) place(id, Math.max(-1, ...places.map((p) => p.row)) + 1);
    return places;
  }

  // ---------- the board ----------

  const GAP = 240, CAPTION = 88, ROW_GAP = 140, LANE_TITLE = 130, LANE_GAP = 170, READABLE = 0.36;
  const cardScale = (app) => (app.width > 700 ? 0.36 : 0.42);
  let shownApp = null; // null: every app
  let withDrafts = true;
  let lanes = []; // [{ flow, x, y, w, h }]
  let view = { x: 0, y: 0, k: 0.5 };

  const button = (label, press, attributes = {}) => el("button", { type: "button", class: "button", click: press, ...attributes }, ...[label].flat());
  const world = el("div", { id: "world" });
  const flowButtons = el("nav", { id: "flows", "aria-label": T.flows });
  const nothing = el("p", { id: "nothing", class: "notice", role: "status", hidden: true }, T.nothing);
  const walkButton = button(T.walk, () => walk(), { id: "walk", class: "button main" });
  const board = el("main", { id: "board", "aria-label": T.board }, world, nothing, flowButtons, el("div", { id: "zoom" },
    button("−", () => zoom(0.8), { "aria-label": T.smaller }), button("+", () => zoom(1.25), { "aria-label": T.larger }), button(T.fit, () => showAll())));

  const addressOf = (id, isDraft, app, state, isLive) =>
    `screens/${id}${isDraft ? ".draft" : ""}.html#${new URLSearchParams({ app: app.id, ...(state ? { state } : {}), ...(isLive ? { live: "1" } : {}) })}`;
  const page = (id, isDraft, app, state, { k = 1, isLive = false } = {}) =>
    el("div", { class: "frame", style: { width: px(app.width * k), height: px(app.height * k) }, inert: !isLive },
      el("iframe", { src: addressOf(id, isDraft, app, state, isLive), title: screenOf(id, isDraft).name, width: app.width, height: app.height, loading: isLive ? undefined : "lazy", "data-draft": String(isDraft), style: { transform: `scale(${k})` } }));
  const tag = () => el("em", { class: "tag" }, T.draft);
  const nameWithTag = (id, isDraft) => [screenOf(id, isDraft).name, ...(isDraft ? [" ", tag()] : [])];
  // What the user does on a way on. Among the ways of a current screen a new one has the tag.
  const wayName = (step, isDraft, app) => [...(!isDraft && isNew(step, app) ? [tag(), " "] : []), step.did];
  // Where a way leads: a new way to the draft, like its line on the board.
  const after = (step, isDraft, app) => { const id = idOf(step.to), isNextDraft = versionAfter(id, isDraft || isNew(step, app), app); return { isNextDraft, name: screenOf(id, isNextDraft).name }; };

  function card({ id, isDraft }, app, { x, y, w }, waysBack) {
    const screen = screenOf(id, isDraft);
    const wayBack = (step) => el("span", { class: `way${!isDraft && isNew(step, app) ? " new" : ""}` }, ...wayName(step, isDraft, app), ` → ${after(step, isDraft, app).name}`);
    const under = waysBack.length ? waysBack.flatMap((step, i) => [i ? ", " : "", wayBack(step)]) : [screen.about ?? ""];
    const label = `${screen.name}${isDraft ? `, ${T.draft}` : ""}, ${app.name}. ${T.open}`;
    return el("div", { class: `card${isDraft ? " new" : ""}`, role: "button", tabindex: "0", "aria-label": label, "data-screen": id, "data-draft": String(isDraft), "data-app": app.id, style: { left: px(x), top: px(y - CAPTION), width: px(w) } },
      el("div", { class: "caption", style: { width: px(w + GAP - 24) } }, el("strong", {}, ...nameWithTag(id, isDraft)), el("span", {}, ...under)),
      page(id, isDraft, app, statesOf(screen)[0]?.[0], { k: cardScale(app) }));
  }

  // One flow in one app: its cards in columns and rows, and a line with what the user did to each screen of the next
  // column (one line for all ways between the same two cards). A way that goes elsewhere is written under the name of the
  // screen it leaves.
  function drawLane(flow, app, top) {
    const all = stepsIn(flow, app), steps = all.filter((step) => withDrafts || !isNew(step, app));
    const places = placesOf(all, app);
    if (!places.length) return null;
    const w = app.width * cardScale(app), h = app.height * cardScale(app);
    const spot = (p) => ({ x: p.column * (w + GAP), y: top + LANE_TITLE + p.row * (h + CAPTION + ROW_GAP) + CAPTION, w });
    const placeFor = (id, step) => [isNew(step, app), !isNew(step, app)].map((isDraft) => places.find((p) => p.id === id && p.isDraft === isDraft)).find(Boolean);
    const lines = [], labels = [], joined = new Map(), elsewhere = new Map(places.map((p) => [p, []]));
    for (const step of steps) {
      const from = placeFor(step.from, step), to = placeFor(idOf(step.to), step);
      if (to.column !== from.column + 1) { elsewhere.get(from).push(step); continue; }
      const key = `${places.indexOf(from)} ${places.indexOf(to)}`;
      joined.set(key, { from, to, ways: [...(joined.get(key)?.ways ?? []), step] });
    }
    const isCrossed = ({ from, to }) => [...joined.values()].some((other) => other.from.column === from.column && (other.from.row - from.row) * (other.to.row - to.row) < 0);
    for (const way of joined.values()) {
      const { from, to, ways } = way;
      const a = spot(from), b = spot(to), color = ways.every((step) => isNew(step, app)) ? "var(--new)" : "var(--ink)";
      const x1 = a.x + w + 10, y1 = a.y + h / 2, x2 = b.x - 16, y2 = b.y + h / 2, middle = (x1 + x2) / 2;
      lines.push(path({ class: "line", "data-from": from.id, "data-to": to.id, "data-app": app.id, d: `M${x1} ${y1}C${middle} ${y1} ${middle} ${y2} ${x2} ${y2}`, fill: "none", stroke: color, "stroke-width": 4 }),
        path({ class: "arrow", d: `M${x2 - 16} ${y2 - 12}L${x2 + 4} ${y2}L${x2 - 16} ${y2 + 12}z`, fill: color }));
      const node = el("div", { class: "dids", "data-app": app.id, style: { left: px(middle) } },
        ...ways.map((step) => el("div", { class: `did${isNew(step, app) ? " new" : ""}`, "data-from": step.from, "data-to": step.to }, step.did)),
        // Beside lines that cross, the place alone does not say which one a label is for.
        ...(isCrossed(way) ? [el("div", { class: "between" }, `${screenOf(from.id, from.isDraft).name} → ${screenOf(to.id, to.isDraft).name}`)] : []));
      labels.push({ node, column: from.column, straightAt: y1 === y2 ? y1 : null, topFor: (height) => (y1 === y2 ? y1 - 20 - height : y1 + (y2 - y1) * 0.4 - height / 2) });
    }
    for (const draft of places.filter((p) => p.isDraft && places.some((q) => q.id === p.id && !q.isDraft))) {
      const a = spot(places.find((p) => p.id === draft.id && !p.isDraft)), b = spot(draft);
      lines.push(path({ d: `M${a.x + w / 2} ${a.y + h + 10}V${b.y - CAPTION - 12}`, stroke: "var(--new)", "stroke-width": 4, "stroke-dasharray": "4 11", "stroke-linecap": "round" }));
    }
    const title = el("h2", { class: "lane", style: { left: 0, top: px(top) } }, flow.name, el("span", {}, app.name));
    const cards = [...places].sort((a, b) => a.column - b.column || a.row - b.row).map((p) => card(p, app, spot(p), elsewhere.get(p)));
    const most = (key) => Math.max(...places.map((p) => p[key])) + 1;
    const lane = { flow, x: 0, y: top, w: most("column") * (w + GAP) - GAP, h: LANE_TITLE + most("row") * (h + CAPTION + ROW_GAP) - ROW_GAP };
    const names = places.map((p) => ({ column: p.column, top: spot(p).y - CAPTION, bottom: spot(p).y }));
    return { lane, lines, labels, names, nodes: [title, ...cards, ...labels.map((label) => label.node)] };
  }

  // Puts each label as near to its line as it can stand without lying on another one, on a straight line or on a screen's
  // name, which may reach into the space between two columns. Their heights are known only on the page. A lane grows when they need more room.
  function placeLabels({ lane, labels, names }) {
    const SPACE = 6;
    const top = Math.min(...names.map((name) => name.top));
    const straight = labels.filter((label) => label.straightAt !== null);
    const takenIn = (column) => [{ top: -Infinity, bottom: top }, ...names.filter((name) => name.column === column), ...straight.filter((label) => label.column === column).map(({ straightAt }) => ({ top: straightAt - 14, bottom: straightAt + 14 }))];
    const columns = new Map(labels.map(({ column }) => [column, takenIn(column)]));
    for (const { node, column, topFor } of [...straight, ...labels.filter((label) => label.straightAt === null)]) {
      const height = node.offsetHeight, wanted = topFor(height), taken = columns.get(column);
      const isFree = (y) => taken.every((other) => y + height + SPACE <= other.top || y >= other.bottom + SPACE);
      const y = [wanted, ...taken.flatMap((other) => [other.top - height - SPACE, other.bottom + SPACE])].filter((x) => x > -Infinity && isFree(x)).sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted))[0];
      node.style.top = px(y);
      taken.push({ top: y, bottom: y + height });
      lane.h = Math.max(lane.h, y + height - lane.y);
    }
  }

  function draw() {
    lanes = [];
    const drawing = document.createElementNS(SVG, "svg");
    drawing.setAttribute("aria-hidden", "true");
    world.replaceChildren(drawing);
    for (const flow of flows) {
      for (const app of apps.filter((a) => shownApp === null || a === shownApp)) {
        const last = lanes.at(-1);
        const drawn = drawLane(flow, app, last ? last.y + last.h + LANE_GAP : 0);
        if (!drawn) continue;
        lanes.push(drawn.lane);
        drawing.append(...drawn.lines);
        world.append(...drawn.nodes);
        placeLabels(drawn);
      }
    }
    nothing.hidden = lanes.length > 0;
    walkButton.disabled = !lanes.length;
    const laneOf = (flow) => lanes.find((lane) => lane.flow === flow);
    flowButtons.replaceChildren(...flows.filter(laneOf).map((flow) => button(flow.name, () => showArea(laneOf(flow), READABLE))));
  }

  const move = (to) => { view = to; world.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.k})`; };
  function showArea(area, smallest = 0.08) {
    if (!area) return;
    const pad = 28, foot = 76, width = board.clientWidth, height = board.clientHeight;
    const k = Math.max(smallest, Math.min(1, (width - pad * 2) / area.w, (height - pad - foot) / area.h));
    const left = area.w * k <= width - pad * 2 ? (width - area.w * k) / 2 : pad;
    move({ k, x: left - area.x * k, y: pad - area.y * k });
  }
  const showAll = () => { if (lanes.length) showArea({ x: 0, y: 0, w: Math.max(...lanes.map((lane) => lane.w)), h: lanes.at(-1).y + lanes.at(-1).h }); };
  function zoom(by, x = board.clientWidth / 2, y = board.clientHeight / 2) {
    const k = Math.min(2, Math.max(0.08, view.k * by)), ratio = k / view.k;
    move({ k, x: x - (x - view.x) * ratio, y: y - (y - view.y) * ratio });
  }

  function movesByHand() {
    const fingers = new Map();
    let moved = 0, spread = 0;
    const onBoard = (x, y) => { const r = board.getBoundingClientRect(); return [x - r.left, y - r.top]; };
    board.addEventListener("pointerdown", (event) => {
      if (event.target.closest("#zoom, #flows")) return;
      if (!fingers.size) moved = 0;
      fingers.set(event.pointerId, [event.clientX, event.clientY]);
      spread = 0;
    });
    addEventListener("pointermove", (event) => {
      const before = fingers.get(event.pointerId);
      if (!before) return;
      const dx = event.clientX - before[0], dy = event.clientY - before[1];
      moved += Math.hypot(dx, dy);
      fingers.set(event.pointerId, [event.clientX, event.clientY]);
      if (moved < 6) return;
      board.classList.add("moving");
      if (fingers.size !== 2) return move({ ...view, x: view.x + dx, y: view.y + dy });
      const [a, b] = [...fingers.values()], distance = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (spread) zoom(distance / spread, ...onBoard((a[0] + b[0]) / 2, (a[1] + b[1]) / 2));
      spread = distance;
    });
    for (const end of ["pointerup", "pointercancel"]) addEventListener(end, (event) => { fingers.delete(event.pointerId); spread = 0; board.classList.remove("moving"); });
    board.addEventListener("wheel", (event) => {
      event.preventDefault();
      if (event.ctrlKey || event.metaKey) zoom(Math.exp(-event.deltaY * 0.01), ...onBoard(event.clientX, event.clientY));
      else move({ ...view, x: view.x - event.deltaX, y: view.y - event.deltaY });
    }, { passive: false });
    const openCard = (event) => {
      const pressed = event.target.closest(".card");
      if (pressed) open({ id: pressed.dataset.screen, isDraft: pressed.dataset.draft === "true", app: apps.find((app) => app.id === pressed.dataset.app) });
    };
    world.addEventListener("click", (event) => { if (moved < 6) openCard(event); });
    world.addEventListener("keydown", (event) => { if (["Enter", " "].includes(event.key)) { event.preventDefault(); openCard(event); } });
    world.addEventListener("focusin", (event) => { // the browser scrolls to a focused card; the board moves instead
      board.scrollTop = board.scrollLeft = 0;
      const at = event.target.getBoundingClientRect(), all = board.getBoundingClientRect();
      if (!event.target.matches(":focus-visible") || (at.left >= all.left && at.right <= all.right && at.top >= all.top && at.bottom <= all.bottom)) return;
      move({ ...view, x: view.x + all.left + all.width / 2 - (at.left + at.width / 2), y: view.y + all.top + all.height / 2 - (at.top + at.height / 2) });
    });
  }

  // ---------- one screen, large ----------

  let now = null; // { id, isDraft, app, state, isPair }
  let trail = [];
  const title = el("h2", { id: "screen-name", tabindex: "-1" });
  const hops = el("div", { id: "hops" });
  const versions = el("div", { class: "choice", id: "versions", role: "group", "aria-label": T.versions });
  const states = el("div", { class: "choice", id: "states", role: "group", "aria-label": T.states });
  const back = button(T.back, () => goBack(), { id: "back" });
  const full = button(T.full, () => fill(!large.classList.contains("full")), { id: "full" });
  const show = el("div", { id: "show" });
  const notes = el("aside", { id: "notes" });
  const sheet = el("div", { id: "sheet" }, // a browser fills the screen with this, never with a dialog itself
    el("div", { id: "bar" }, title, hops, versions, states, back, full, button(T.close, () => large.close(), { id: "close" })), show, notes);
  const large = el("dialog", { id: "large", "aria-labelledby": "screen-name" }, sheet);

  const choose = (group, options) => {
    group.hidden = options.length < 2;
    group.replaceChildren(...options.map(({ label, isOn, pick }) => el("button", { type: "button", "aria-pressed": String(isOn), click: pick }, label)));
  };

  function open({ id, isDraft, app, state }) {
    const isShownDraft = versionAfter(id, isDraft, app);
    const names = statesOf(screenOf(id, isShownDraft)).map(([name]) => name);
    trail = large.open ? [...trail, now] : [];
    now = { id, isDraft: isShownDraft, app, state: names.includes(state) ? state : names[0], isPair: false };
    if (!large.open) large.showModal();
    paint();
  }
  const go = (target, isDraft) => { if (has(idOf(target)) && inApp(idOf(target), now.app)) open({ id: idOf(target), state: stateIn(target), isDraft, app: now.app }); };
  const goAlong = (step) => go(step.to, now.isDraft || isNew(step, now.app));
  const goBack = () => { if (trail.length) { now = trail.pop(); paint(); } };

  // focused: what has the focus afterwards. The page and most buttons are made anew, so without it the focus is lost, and
  // nobody who listens to the page hears that the screen changed.
  function paint(focused = () => title) {
    const { id, isDraft, app, state, isPair } = now;
    const screen = screenOf(id, isDraft), ways = waysFrom(id, isDraft, app);
    const turn = (group, change) => () => { now = { ...now, ...change }; paint(() => group.querySelector("[aria-pressed=true]")); };
    const firstState = (draft) => statesOf(screenOf(id, draft))[0]?.[0];
    title.replaceChildren(...nameWithTag(id, isDraft));
    show.replaceChildren(...(isPair ? [false, true] : [isDraft]).map((draft) => el("figure", { class: draft ? "new" : "" },
      isPair ? el("figcaption", {}, draft ? T.draft : T.current) : null,
      el("div", { class: "fit" }, page(id, draft, app, isPair ? firstState(draft) : state, { isLive: true })))));
    choose(versions, (withDrafts || isDraft) && isIn(id, false, app) && isIn(id, true, app) ? [
      { label: T.current, isOn: !isPair && !isDraft, pick: turn(versions, { isDraft: false, isPair: false, state: firstState(false) }) },
      { label: T.draft, isOn: !isPair && isDraft, pick: turn(versions, { isDraft: true, isPair: false, state: firstState(true) }) },
      { label: T.pair, isOn: isPair, pick: turn(versions, { isDraft: true, isPair: true }) }] : []);
    choose(states, isPair ? [] : statesOf(screen).map(([name, label]) => ({ label, isOn: name === state, pick: turn(states, { state: name }) })));
    hops.replaceChildren(...(ways.length > 1 ? ways.map((step) => button(wayName(step, isDraft, app), () => goAlong(step))) : []));
    notes.replaceChildren(...notesOf(screen, ways));
    notes.scrollTop = 0;
    back.disabled = !trail.length;
    fitPages();
    focused().focus({ preventScroll: true });
  }

  function notesOf(screen, ways) {
    const { isDraft, app } = now;
    const facts = isDraft
      ? [[T.now, screen.approved ? `${T.approved}, ${screen.approved}` : T.waiting], [T.task, screen.task], [T.becomes, T.becomesHow]]
      : [[T.now, screen.applied?.withoutApproval ? T.unapproved : T.applied], [T.date, screen.applied?.date], [T.task, screen.applied?.task]];
    const nextName = (step) => { const { name, isNextDraft } = after(step, isDraft, app); return `${name}${isNextDraft ? `, ${T.draft}` : ""}`; };
    return [
      ...(screen.does ? [el("h3", {}, T.does), el("p", {}, screen.does)] : []),
      ...(screen.rules?.length ? [el("h3", {}, T.rules), el("ul", {}, ...screen.rules.map((rule) => el("li", {}, rule)))] : []),
      el("h3", {}, T.status), el("dl", {}, ...[...facts, [T.app, app.name]].filter(([, value]) => value).flatMap(([name, value]) => [el("dt", {}, name), el("dd", {}, value)])),
      el("h3", {}, T.next), ways.length
        ? el("div", { class: "next" }, ...ways.map((step) => el("button", { type: "button", click: () => goAlong(step) }, el("strong", {}, ...wayName(step, isDraft, app)), el("span", {}, nextName(step)))))
        : el("p", {}, T.end),
    ];
  }

  function fitPages() {
    if (!now) return;
    const { width, height } = now.app;
    for (const room of show.querySelectorAll(".fit")) {
      const k = Math.min(room.clientWidth / width, room.clientHeight / height, 1.4), frame = room.firstElementChild;
      if (k <= 0) continue;
      Object.assign(frame.style, { width: px(width * k), height: px(height * k) });
      frame.firstElementChild.style.transform = `scale(${k})`;
    }
  }

  function fill(isFull) {
    large.classList.toggle("full", isFull);
    full.textContent = isFull ? T.withNotes : T.full;
    if (isFull) sheet.requestFullscreen?.().catch(() => {}); // refused: it still fills the window
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    fitPages();
  }

  function onKey(key) {
    const [way] = waysFrom(now.id, now.isDraft, now.app);
    if (key === "ArrowRight" && way) goAlong(way);
    if (key === "ArrowLeft") goBack();
    if (key !== "Escape") return;
    if (large.classList.contains("full")) fill(false);
    else large.close();
  }

  function followsKeysAndPresses() {
    // On the document: the focus falls out of the dialog when the page that had it is replaced.
    document.addEventListener("keydown", (event) => { if (large.open && event.key.startsWith("Arrow")) onKey(event.key); });
    large.addEventListener("cancel", (event) => { event.preventDefault(); onKey("Escape"); });
    large.addEventListener("close", () => { // told a little later: a screen may be open again
      if (large.open) return;
      fill(false);
      show.replaceChildren();
      now = null;
    });
    document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && large.classList.contains("full")) fill(false); });
    addEventListener("message", ({ source, data }) => { // only from the page that is shown large
      const from = source && [...show.querySelectorAll("iframe")].find((frame) => frame.contentWindow === source);
      if (!from || !now) return;
      if (typeof data?.canvas?.go === "string") go(data.canvas.go, from.dataset.draft === "true");
      if (typeof data?.canvas?.key === "string") onKey(data.canvas.key);
    });
    new ResizeObserver(fitPages).observe(show);
  }

  // #cart opens that screen, #cart/draft its new draft: the link to show a person what waits for approval.
  function openFromAddress() {
    const [id, version] = location.hash.slice(1).split("/");
    if (!has(id)) return;
    const isDraft = version === "draft", app = apps.find((a) => isIn(id, isDraft, a)) ?? apps.find((a) => inApp(id, a));
    if (app) open({ id, isDraft, app });
  }

  function walk() {
    const byWidth = innerWidth < 600 ? [...apps].sort((a, b) => a.width - b.width) : apps;
    const starts = (shownApp ? [shownApp] : byWidth).flatMap((app) => idsOf(flows.flatMap((flow) => stepsIn(flow, app))).filter((id) => withDrafts || isIn(id, false, app)).slice(0, 1).map((id) => ({ id, isDraft: false, app })));
    if (!starts.length) return;
    open(starts[0]);
    fill(true);
  }

  // ---------- the page ----------

  const heading = el("h1", {}, design?.name || document.title, design?.note ? el("small", {}, design.note) : null);
  const say = (text) => document.body.replaceChildren(el("header", {}, heading), el("p", { class: "notice" }, text));

  function start() {
    if (!design) return say(T.broken);
    screenVersions = Object.fromEntries(Object.entries(screens).map(([id, screen]) => [id, versionsOf(screen)]));
    if (!apps.length || !flows.some((flow) => stepsOf(flow).length)) return say(T.empty);
    const appChoice = el("div", { class: "choice", id: "apps", role: "group", "aria-label": T.appChoice });
    const pickApp = (app) => { shownApp = app; choose(appChoice, optionsOfApps()); draw(); showArea(lanes[0], READABLE); };
    const optionsOfApps = () => (apps.length < 2 ? [] : [null, ...apps].map((app) => ({ label: app?.name ?? T.all, isOn: app === shownApp, pick: () => pickApp(app) })));
    const isAnyNew = Object.values(screenVersions).some((version) => version.draft) || flows.flatMap(stepsOf).some((step) => step.draft);
    const drafts = el("input", { type: "checkbox", id: "drafts", checked: true, change: () => { withDrafts = drafts.checked; draw(); } });
    document.body.append(
      el("header", {}, heading, appChoice, el("label", { class: "check", hidden: !isAnyNew }, drafts, T.drafts), walkButton),
      board, large);
    movesByHand();
    followsKeysAndPresses();
    pickApp(null);
    openFromAddress();
    addEventListener("hashchange", openFromAddress);
  }
  try {
    start();
  } catch (error) { // a list that can be read but has a hole in it, such as a screen that is null
    console.error(error);
    say(T.broken);
  }
}
